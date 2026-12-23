import json
import logging
import os
import re
import subprocess
import threading
import time
from collections import deque
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal

import psycopg
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from main import run_pipeline
from processors.aggregator import (
    ALLOWED_WINDOWS,
    AREA_TRENDS_30D_VIEW_SQL,
    IT_AREA_NAMES_ES,
    LATAM_COUNTRIES,
    SIGNAL_TYPE_NAMES_ES,
    AreaTrend,
    explain_trend_es,
    get_area_trends,
    translate_area,
    translate_country,
    translate_source,
)
from processors.analytics import (
    get_enriched_signals,
    get_history_series,
    get_region_area_summary,
    get_seniority_analytics,
    get_skills_analytics,
    search_market,
)

load_dotenv()

PROJECT_ROOT = Path(__file__).resolve().parent.parent
FRONTEND_DIR = PROJECT_ROOT / "frontend"
_DEFAULT_DSN = "postgresql://market_radar:market_radar@localhost:5432/market_radar"
_URL_RE = re.compile(r"https?://\S+")

app = FastAPI(title="Market Radar API", version="3.0.0")
if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")

_pipeline_lock = threading.Lock()
_pipeline_state: dict[str, Any] = {
    "running": False,
    "started_at": None,
    "finished_at": None,
    "last_result": None,
    "error": None,
    "logs": deque(maxlen=80),
}


class PipelineRunRequest(BaseModel):
    days_back: int = Field(default=90, ge=1, le=365)
    skip_llm: bool = True
    include_reddit: bool = False


class _MemoryLogHandler(logging.Handler):
    def emit(self, record: logging.LogRecord) -> None:
        ts = datetime.now().strftime("%H:%M:%S")
        msg = f"[{ts}] {record.levelname}: {record.getMessage()}"
        with _pipeline_lock:
            _pipeline_state["logs"].append(msg)


def _get_dsn() -> str:
    return os.getenv("DATABASE_URL", _DEFAULT_DSN)


def _run_cmd(args: list[str], timeout: int = 30) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        args,
        cwd=str(PROJECT_ROOT),
        capture_output=True,
        text=True,
        timeout=timeout,
    )


def _check_docker() -> tuple[bool, str]:
    try:
        res = _run_cmd(["docker", "info", "--format", "{{.ServerVersion}}"], timeout=6)
        if res.returncode == 0 and res.stdout.strip():
            return True, res.stdout.strip()
        return False, (res.stderr or "Docker Desktop no responde.").strip()
    except FileNotFoundError:
        return False, "Docker CLI no está instalado."
    except subprocess.TimeoutExpired:
        return False, "Docker Desktop tardó demasiado en responder."


def _check_postgres_container() -> str:
    try:
        res = _run_cmd(["docker", "compose", "ps", "--format", "json", "postgres"], timeout=8)
        raw = res.stdout.strip()
        if not raw:
            return "stopped"
        if raw.startswith("["):
            entries = json.loads(raw)
        else:
            entries = [json.loads(line) for line in raw.splitlines() if line.strip()]
        if not entries:
            return "stopped"
        state = str(entries[0].get("State", "")).lower()
        health = str(entries[0].get("Health", "")).lower()
        if state == "running":
            return "running" if not health or health == "healthy" else "starting"
        return state or "stopped"
    except Exception:
        return "unknown"


def _fetch_db_stats() -> dict[str, Any]:
    latam_list = sorted(LATAM_COUNTRIES)
    try:
        with psycopg.connect(_get_dsn(), connect_timeout=3) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT
                        COUNT(*)::BIGINT,
                        COUNT(*) FILTER (WHERE country = 'CL')::BIGINT,
                        COUNT(*) FILTER (WHERE country = ANY(%s))::BIGINT,
                        MAX(created_at),
                        MAX(event_date),
                        COUNT(DISTINCT source)::BIGINT,
                        COALESCE(SUM(metric_value) FILTER (WHERE signal_type = 'layoff' AND ai_related AND event_date >= CURRENT_DATE - INTERVAL '365 days'), 0)::DOUBLE PRECISION,
                        COALESCE(SUM(metric_value) FILTER (WHERE signal_type = 'layoff' AND event_date >= CURRENT_DATE - INTERVAL '365 days'), 0)::DOUBLE PRECISION
                    FROM market_signals;
                    """,
                    (latam_list,),
                )
                row = cur.fetchone()
                cur.execute(
                    """
                    SELECT source, COUNT(*)::BIGINT
                    FROM market_signals
                    GROUP BY source
                    ORDER BY 2 DESC;
                    """
                )
                src_rows = cur.fetchall()
        by_source = [
            {"source": s, "source_es": translate_source(s), "count": int(c or 0)}
            for s, c in src_rows
        ]
        return {
            "connected": True,
            "total_signals": int(row[0] or 0) if row else 0,
            "chile_signals": int(row[1] or 0) if row else 0,
            "latam_signals": int(row[2] or 0) if row else 0,
            "last_updated": row[3].isoformat() if row and row[3] else None,
            "latest_event_date": row[4].isoformat() if row and row[4] else None,
            "source_count": int(row[5] or 0) if row else 0,
            "ai_layoffs_365d": int(round(float(row[6] or 0))) if row else 0,
            "total_layoffs_365d": int(round(float(row[7] or 0))) if row else 0,
            "by_source": by_source,
        }
    except Exception as exc:
        return {
            "connected": False,
            "total_signals": 0,
            "chile_signals": 0,
            "latam_signals": 0,
            "last_updated": None,
            "latest_event_date": None,
            "source_count": 0,
            "ai_layoffs_365d": 0,
            "total_layoffs_365d": 0,
            "by_source": [],
            "db_error": str(exc),
        }


def _count_total_signals() -> int | None:
    try:
        with psycopg.connect(_get_dsn(), connect_timeout=3) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*)::BIGINT FROM market_signals;")
                row = cur.fetchone()
                return int(row[0] or 0) if row else 0
    except Exception:
        return None


def _pipeline_snapshot() -> dict[str, Any]:
    with _pipeline_lock:
        return {
            "running": _pipeline_state["running"],
            "started_at": _pipeline_state["started_at"],
            "finished_at": _pipeline_state["finished_at"],
            "last_result": _pipeline_state["last_result"],
            "error": _pipeline_state["error"],
            "logs": list(_pipeline_state["logs"]),
        }


def _status_payload() -> dict[str, Any]:
    docker_up, docker_detail = _check_docker()
    pg_state = _check_postgres_container() if docker_up else "docker_down"
    db = _fetch_db_stats()
    return {
        "docker_running": docker_up,
        "docker_version": docker_detail if docker_up else None,
        "docker_error": None if docker_up else docker_detail,
        "postgres_state": pg_state,
        "postgres_running": db["connected"] or pg_state == "running",
        "db_connected": db["connected"],
        "total_signals": db["total_signals"],
        "chile_signals": db["chile_signals"],
        "latam_signals": db["latam_signals"],
        "last_updated": db["last_updated"],
        "latest_event_date": db["latest_event_date"],
        "source_count": db["source_count"],
        "ai_layoffs_365d": db["ai_layoffs_365d"],
        "total_layoffs_365d": db["total_layoffs_365d"],
        "by_source": db["by_source"],
        "pipeline": _pipeline_snapshot(),
    }


def _filter_by_region(
    trends: list[AreaTrend],
    region: str,
    country: str | None,
    it_area: str | None,
) -> list[AreaTrend]:
    out = trends
    if country:
        target = country.strip().upper()
        out = [t for t in out if t.country == target]
    elif region == "chile":
        out = [t for t in out if t.country == "CL"]
    elif region == "latam":
        out = [t for t in out if t.country in LATAM_COUNTRIES]

    if it_area:
        out = [t for t in out if t.it_area == it_area]
    return out


def _execute_pipeline_worker(
    days_back: int,
    skip_llm: bool,
    include_reddit: bool = False,
) -> None:
    handler = _MemoryLogHandler()
    root_logger = logging.getLogger()
    root_logger.addHandler(handler)
    prev_level = root_logger.level
    if prev_level > logging.INFO or prev_level == logging.NOTSET:
        root_logger.setLevel(logging.INFO)

    try:
        before_count = _count_total_signals()
        with _pipeline_lock:
            _pipeline_state["logs"].append(
                f"[{datetime.now().strftime('%H:%M:%S')}] INFO: Iniciando recolección "
                f"(últimos {days_back} días, LLM={'desactivado' if skip_llm else 'activo'}, "
                f"Reddit={'sí' if include_reddit else 'no'})..."
            )

        res = run_pipeline(
            days_back=days_back,
            dry_run=False,
            skip_llm=skip_llm,
            include_reddit=include_reddit,
        )
        after_count = _count_total_signals()
        real_inserted = (
            max(0, after_count - before_count)
            if before_count is not None and after_count is not None
            else res["inserted"]
        )
        summary = {
            "extracted": res["extracted"],
            "inserted": real_inserted,
            "by_extractor": res["by_extractor"],
            "errors": res["errors"],
            "total_in_db": after_count,
        }
        with _pipeline_lock:
            _pipeline_state["last_result"] = summary
            _pipeline_state["logs"].append(
                f"[{datetime.now().strftime('%H:%M:%S')}] INFO: Finalizado. "
                f"{res['extracted']} extraídas · {real_inserted} nuevas guardadas."
            )
    except Exception as exc:
        with _pipeline_lock:
            _pipeline_state["error"] = str(exc)
            _pipeline_state["logs"].append(
                f"[{datetime.now().strftime('%H:%M:%S')}] ERROR: {exc}"
            )
    finally:
        root_logger.removeHandler(handler)
        root_logger.setLevel(prev_level)
        with _pipeline_lock:
            _pipeline_state["running"] = False
            _pipeline_state["finished_at"] = datetime.now(timezone.utc).isoformat()


def _extract_url_and_summary(raw_summary: str) -> tuple[str, str | None]:
    match = _URL_RE.search(raw_summary)
    if not match:
        return raw_summary.strip(), None
    url = match.group(0).rstrip(").,;")
    cleaned = raw_summary.replace(f"| {match.group(0)}", "").replace(match.group(0), "")
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" |—-")
    return cleaned or raw_summary.strip(), url


@app.get("/", include_in_schema=False)
def serve_index() -> FileResponse:
    index_path = FRONTEND_DIR / "index.html"
    if not index_path.exists():
        raise HTTPException(status_code=404, detail="Interfaz web no encontrada.")
    return FileResponse(str(index_path))


@app.get("/api/status")
def api_status() -> dict[str, Any]:
    return _status_payload()


@app.post("/api/docker/start")
def api_docker_start() -> dict[str, Any]:
    docker_up, docker_detail = _check_docker()
    if not docker_up:
        raise HTTPException(
            status_code=503,
            detail=f"Docker Desktop no está disponible: {docker_detail}",
        )

    res = _run_cmd(["docker", "compose", "up", "-d", "postgres"], timeout=60)
    if res.returncode != 0:
        raise HTTPException(
            status_code=500,
            detail=f"No se pudo iniciar PostgreSQL: {(res.stderr or res.stdout).strip()}",
        )

    connected = False
    for _ in range(15):
        try:
            with psycopg.connect(_get_dsn(), connect_timeout=2) as conn:
                with conn.cursor() as cur:
                    cur.execute(AREA_TRENDS_30D_VIEW_SQL)
                conn.commit()
            connected = True
            break
        except Exception:
            time.sleep(1)

    status = _status_payload()
    status["message"] = (
        "PostgreSQL iniciado y listo para consultas."
        if connected
        else "Contenedor PostgreSQL iniciado; aún completando arranque."
    )
    return status


@app.post("/api/docker/stop")
def api_docker_stop() -> dict[str, Any]:
    res = _run_cmd(["docker", "compose", "stop", "postgres"], timeout=30)
    if res.returncode != 0:
        raise HTTPException(
            status_code=500,
            detail=f"No se pudo detener PostgreSQL: {(res.stderr or res.stdout).strip()}",
        )
    status = _status_payload()
    status["message"] = "PostgreSQL detenido correctamente."
    return status


@app.post("/api/pipeline/run", status_code=202)
def api_pipeline_run(body: PipelineRunRequest) -> dict[str, Any]:
    db = _fetch_db_stats()
    if not db["connected"]:
        raise HTTPException(
            status_code=503,
            detail="PostgreSQL no está encendido. Presiona «Encender Docker» primero.",
        )

    with _pipeline_lock:
        if _pipeline_state["running"]:
            raise HTTPException(
                status_code=409,
                detail="Ya hay una recolección en ejecución.",
            )
        _pipeline_state["running"] = True
        _pipeline_state["started_at"] = datetime.now(timezone.utc).isoformat()
        _pipeline_state["finished_at"] = None
        _pipeline_state["error"] = None
        _pipeline_state["logs"].clear()

    thread = threading.Thread(
        target=_execute_pipeline_worker,
        args=(body.days_back, body.skip_llm, body.include_reddit),
        daemon=True,
    )
    thread.start()

    return {
        "status": "started",
        "message": "Recolección iniciada en segundo plano.",
        "days_back": body.days_back,
        "skip_llm": body.skip_llm,
    }


@app.get("/api/pipeline/status")
def api_pipeline_status() -> dict[str, Any]:
    return _pipeline_snapshot()


@app.get("/api/trends")
def api_trends(
    region: Literal["chile", "latam", "global"] = "latam",
    window_days: int = Query(default=90),
    country: str | None = Query(default=None, max_length=10),
    it_area: str | None = Query(default=None, max_length=40),
) -> dict[str, Any]:
    if window_days not in ALLOWED_WINDOWS:
        raise HTTPException(
            status_code=422,
            detail=f"window_days debe ser uno de {list(ALLOWED_WINDOWS)}.",
        )
    try:
        all_trends = get_area_trends(_get_dsn(), window_days=window_days)
        area_summary, region_salary_band = get_region_area_summary(
            _get_dsn(),
            region=region,
            window_days=window_days,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Base de datos no disponible. Enciende Docker/PostgreSQL ({exc})",
        )

    region_trends = _filter_by_region(all_trends, region, country, it_area)
    db = _fetch_db_stats()
    region_total_signals = sum(t.total_signals_30d for t in region_trends)

    growing = [t for t in region_trends if t.opportunity_score >= 0]
    top_growth = max(growing, key=lambda t: t.opportunity_score, default=None)
    top_ai_layoff = max(
        (t for t in region_trends if t.ai_layoffs > 0),
        key=lambda t: t.ai_layoffs,
        default=None,
    )
    top_salary = max(
        (t for t in region_trends if t.median_salary is not None and t.salary_samples >= 3),
        key=lambda t: t.median_salary or 0.0,
        default=None,
    )

    items = [
        {
            "country": t.country,
            "country_es": translate_country(t.country),
            "it_area": t.it_area,
            "it_area_es": translate_area(t.it_area),
            "demand_pct_change": t.demand_pct_change,
            "demand_signals": t.demand_signals,
            "total_signals_30d": t.total_signals_30d,
            "sample_confidence": t.sample_confidence,
            "total_layoffs": t.total_layoffs,
            "ai_layoffs": t.ai_layoffs,
            "investment_signals": t.investment_signals,
            "avg_salary": t.avg_salary,
            "min_salary": t.min_salary,
            "median_salary": t.median_salary,
            "max_salary": t.max_salary,
            "salary_unit": t.salary_unit,
            "salary_samples": t.salary_samples,
            "salary_sources_es": [translate_source(s) for s in t.salary_sources],
            "source_count": t.source_count,
            "sources_es": [translate_source(s) for s in t.sources],
            "opportunity_score": t.opportunity_score,
            "status": "crecimiento" if t.opportunity_score >= 0 else "contracción",
            "explanation_es": explain_trend_es(t, window_days=window_days),
        }
        for t in region_trends
    ]

    available_countries = sorted(
        {
            (t.country, translate_country(t.country))
            for t in (
                all_trends
                if region == "global"
                else [t for t in all_trends if (t.country == "CL" if region == "chile" else t.country in LATAM_COUNTRIES)]
            )
        },
        key=lambda x: x[1],
    )
    available_areas = [
        {"value": code, "label": label} for code, label in IT_AREA_NAMES_ES.items()
    ]

    return {
        "region": region,
        "window_days": window_days,
        "salary_window_days": max(window_days, 90),
        "kpis": {
            "total_signals": region_total_signals,
            "all_signals": db["total_signals"],
            "areas_tracked": len(region_trends),
            "growing_count": len(growing),
            "contracting_count": len(region_trends) - len(growing),
            "top_growth_area": (
                {
                    "country_es": translate_country(top_growth.country),
                    "it_area_es": translate_area(top_growth.it_area),
                    "score": top_growth.opportunity_score,
                    "explanation_es": explain_trend_es(top_growth, window_days=window_days),
                }
                if top_growth
                else None
            ),
            "top_ai_layoff_area": (
                {
                    "country_es": translate_country(top_ai_layoff.country),
                    "it_area_es": translate_area(top_ai_layoff.it_area),
                    "ai_layoffs": top_ai_layoff.ai_layoffs,
                }
                if top_ai_layoff
                else None
            ),
            "top_salary_area": (
                {
                    "country_es": translate_country(top_salary.country),
                    "it_area_es": translate_area(top_salary.it_area),
                    "min_salary": top_salary.min_salary,
                    "median_salary": top_salary.median_salary,
                    "max_salary": top_salary.max_salary,
                    "avg_salary": top_salary.avg_salary,
                    "salary_unit": top_salary.salary_unit,
                    "salary_samples": top_salary.salary_samples,
                }
                if top_salary
                else None
            ),
            "last_updated": db["last_updated"],
            "latest_event_date": db["latest_event_date"],
        },
        "trends": items,
        "area_summary": area_summary,
        "region_salary_band": region_salary_band,
        "filters": {
            "countries": [{"code": c, "name_es": n} for c, n in available_countries],
            "it_areas": available_areas,
            "signal_types": [
                {"value": k, "label": v} for k, v in SIGNAL_TYPE_NAMES_ES.items()
            ],
        },
    }


@app.get("/api/signals")
def api_signals(
    region: Literal["chile", "latam", "global"] = "latam",
    country: str | None = Query(default=None, max_length=10),
    signal_type: str | None = Query(default=None, max_length=30),
    type: str | None = Query(default=None, max_length=60),
    it_area: str | None = Query(default=None, max_length=40),
    days_back: int | None = Query(default=None, ge=1, le=365),
    q: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=60, ge=1, le=300),
) -> dict[str, Any]:
    try:
        return get_enriched_signals(
            _get_dsn(),
            region=region,
            country=country,
            signal_type=signal_type,
            type_filter=type,
            it_area=it_area,
            days_back=days_back,
            q=q,
            limit=limit,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Base de datos no disponible ({exc})",
        )


@app.get("/api/history")
def api_history(
    region: Literal["chile", "latam", "global"] = "chile",
    area: str = Query(default="all", max_length=50),
    months: int = Query(default=12, ge=3, le=24),
) -> dict[str, Any]:
    try:
        return get_history_series(_get_dsn(), region=region, area=area, months=months)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Base de datos no disponible ({exc})",
        )


@app.get("/api/skills")
def api_skills(
    region: Literal["chile", "latam", "global"] = "chile",
    days: int = Query(default=90, ge=7, le=365),
    area: str | None = Query(default=None, max_length=40),
    include_all: bool = Query(default=False),
) -> dict[str, Any]:
    try:
        return get_skills_analytics(
            _get_dsn(),
            region=region,
            days=days,
            area=area,
            include_all=include_all,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Base de datos no disponible ({exc})",
        )


@app.get("/api/seniority")
def api_seniority(
    region: Literal["chile", "latam", "global"] = "chile",
    days: int = Query(default=90, ge=7, le=365),
) -> dict[str, Any]:
    try:
        return get_seniority_analytics(_get_dsn(), region=region, days=days)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Base de datos no disponible ({exc})",
        )


@app.get("/api/search")
def api_search(
    q: str = Query(default="", max_length=100),
    limit: int = Query(default=20, ge=1, le=50),
) -> dict[str, Any]:
    try:
        return search_market(_get_dsn(), q=q, limit=limit)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Base de datos no disponible ({exc})",
        )
