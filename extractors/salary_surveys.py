import io
import json
import logging
import re
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import pandas as pd
import requests

from extractors.base import BaseExtractor
from extractors.latam_jobs import LatamJobsExtractor
from models.schemas import ITArea, MarketSignal

logger = logging.getLogger(__name__)

_CACHE_DIR = Path(__file__).resolve().parent.parent / ".cache" / "salary_surveys"
_CACHE_TTL_SECONDS = 12 * 3600

_FX_TO_USD: dict[str, float] = {
    "USD": 1.0,
    "EUR": 1.08,
    "GBP": 1.27,
    "CHF": 1.13,
    "CAD": 0.72,
    "AUD": 0.65,
}

_SYSARMY_ROLE_MAP: tuple[tuple[ITArea, tuple[str, ...]], ...] = (
    ("Generative AI", ("llm", "genai", "generative ai")),
    ("AI/ML", ("machine learning", "ai", "ml", "data scientist", "ciencia de datos")),
    ("Data Engineering", ("data engineer", "bi analyst", "data analyst", "dba", "datos")),
    ("Cybersecurity", ("infosec", "security", "seguridad", "ciberseguridad", "pentester")),
    ("DevOps/Cloud", ("devops", "sre", "sysadmin", "infraestructura", "cloud", "architect", "networking")),
    ("QA/Testing", ("qa", "tester", "testing", "quality")),
    ("IT Support", ("helpdesk", "soporte", "support", "technical leader")),
    ("Frontend", ("ux", "ui", "frontend", "front-end", "mobile", "designer")),
    ("Backend", ("developer", "programador", "software", "backend", "back-end", "fullstack")),
)

_SYSARMY_SKIP_ROLES: tuple[str, ...] = (
    "hrbp",
    "recruiter",
    "rrhh",
    "recursos humanos",
    "sales",
    "ventas",
    "marketing",
    "legal",
    "contable",
    "administrativ",
)

_HIMALAYAS_LOC_MAP: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("CL", ("chile",)),
    ("MX", ("mexico", "méxico")),
    ("AR", ("argentina",)),
    ("CO", ("colombia",)),
    ("BR", ("brazil", "brasil")),
    ("PE", ("peru", "perú")),
    ("UY", ("uruguay",)),
    ("CR", ("costa rica",)),
    ("US", ("united states", "usa")),
    ("CA", ("canada",)),
    ("GB", ("united kingdom", "uk")),
    ("DE", ("germany", "deutschland")),
    ("FR", ("france",)),
    ("NL", ("netherlands",)),
    ("ES", ("spain", "españa")),
    ("AU", ("australia",)),
    ("CH", ("switzerland",)),
    ("SG", ("singapore",)),
    ("JP", ("japan",)),
    ("IN", ("india",)),
)

_TECH_FILTER_RE = re.compile(
    r"\b(?:engineer|engineering|developer|software|backend|back-end|frontend|front-end|"
    r"fullstack|full-stack|devops|sre|cloud|architect|data|ml|ai|llm|machine learning|"
    r"cybersecurity|security|qa|test|sysadmin|platform|mobile|ios|android|python|"
    r"java|golang|rust|react|node|kubernetes|terraform|tech|it |sap|analyst|scrum)\b",
    re.IGNORECASE,
)


class SalarySurveysExtractor(BaseExtractor):
    SYSARMY_CSV_URL = (
        "https://raw.githubusercontent.com/msolesp/openqube2026.01/main/data/2026.01CLEAN.csv"
    )
    SYSARMY_MEP_URL = (
        "https://raw.githubusercontent.com/msolesp/openqube2026.01/main/data/evolucion_mep.csv"
    )
    DEVIT_BOARDS: tuple[tuple[str, str, str, float, str], ...] = (
        ("devitjobs_us", "https://devitjobs.us/api/jobsLight", "US", 1.0, "https://devitjobs.us/jobs"),
        ("germantechjobs_de", "https://germantechjobs.de/api/jobsLight", "DE", 1.08, "https://germantechjobs.de/jobs"),
        ("devitjobs_uk", "https://devitjobs.uk/api/jobsLight", "GB", 1.27, "https://devitjobs.uk/jobs"),
        ("swissdevjobs_ch", "https://swissdevjobs.ch/api/jobsLight", "CH", 1.13, "https://swissdevjobs.ch/jobs"),
    )
    HIMALAYAS_URL = "https://himalayas.app/jobs/api"

    def __init__(self, days_back: int | None = 365, timeout: int = 15) -> None:
        self.days_back = days_back
        self.timeout = timeout
        self._headers = {
            "User-Agent": "MarketRadar/3.3 (+https://github.com/market-radar)",
            "Accept": "application/json,text/csv,*/*",
        }

    def extract(self) -> list[MarketSignal]:
        cutoff = (
            date.today() - timedelta(days=self.days_back)
            if self.days_back is not None
            else None
        )
        signals: list[MarketSignal] = []

        for name, fn in (
            ("Sysarmy/Openqube AR", lambda: self._extract_sysarmy(cutoff)),
            ("DevITjobs Boards", lambda: self._extract_devit_boards(cutoff)),
            ("Himalayas", lambda: self._extract_himalayas(cutoff)),
        ):
            try:
                batch = fn()
                logger.info("SalarySurveysExtractor[%s] extrajo %d señales", name, len(batch))
                signals.extend(batch)
            except Exception as exc:
                logger.warning("SalarySurveysExtractor[%s] omitido: %s", name, exc)

        return signals

    def _fetch_text_cached(self, cache_key: str, url: str) -> str:
        _CACHE_DIR.mkdir(parents=True, exist_ok=True)
        cache_path = _CACHE_DIR / cache_key
        if cache_path.exists():
            age = time.time() - cache_path.stat().st_mtime
            if age < _CACHE_TTL_SECONDS:
                return cache_path.read_text(encoding="utf-8")

        resp = requests.get(url, headers=self._headers, timeout=self.timeout)
        resp.raise_for_status()
        text = resp.text
        try:
            cache_path.write_text(text, encoding="utf-8")
        except OSError:
            pass
        return text

    def _get_latest_mep_rate(self) -> float:
        try:
            text = self._fetch_text_cached("openqube_mep.csv", self.SYSARMY_MEP_URL)
            for line in text.splitlines()[1:6]:
                parts = line.split(",")
                if len(parts) >= 2:
                    raw = line.split('"')[1] if '"' in line else parts[1]
                    val = float(raw.replace(".", "").replace(",", "."))
                    if 800 <= val <= 3000:
                        return val
        except Exception:
            pass
        return 1420.0

    def _extract_sysarmy(self, cutoff: date | None) -> list[MarketSignal]:
        mep_rate = self._get_latest_mep_rate()
        csv_text = self._fetch_text_cached("openqube_2026_01.csv", self.SYSARMY_CSV_URL)
        df = pd.read_csv(io.StringIO(csv_text))

        sal_col = "ultimo_salario_mensual_o_retiro_bruto_en_pesos_argentinos"
        fx_col = "si_tu_sueldo_esta_dolarizado_cual_fue_el_ultimo_valor_del_dolar_que_tomaron"
        ai_col = "que_tanto_estas_usando_copilotchatgpt_u_otras_herramientas_de_ia_para_tu_trabajo"

        if sal_col not in df.columns or "trabajo_de" not in df.columns:
            return []

        df = df[df.get("dedicacion", "Full-Time").astype(str).str.contains("Full", case=False, na=True)]
        candidates: list[MarketSignal] = []

        for idx, row in df.iterrows():
            role = str(row.get("trabajo_de", "")).strip()
            role_low = role.lower()
            if not role or any(skip in role_low for skip in _SYSARMY_SKIP_ROLES):
                continue

            ts_raw = row.get("timestamp")
            parsed_ts = pd.to_datetime(ts_raw, errors="coerce")
            if pd.isna(parsed_ts):
                continue
            event_date = parsed_ts.date()
            if cutoff is not None and event_date < cutoff:
                continue

            sal_ars = pd.to_numeric(row.get(sal_col), errors="coerce")
            if pd.isna(sal_ars) or sal_ars <= 0:
                continue

            fx_val = pd.to_numeric(str(row.get(fx_col, "")).replace(",", "."), errors="coerce")
            rate = float(fx_val) if (not pd.isna(fx_val) and 900 <= fx_val <= 2500) else mep_rate
            usd_monthly = float(sal_ars) / rate
            if not (300 <= usd_monthly <= 25_000):
                continue

            it_area = self._map_sysarmy_area(role_low)
            ai_raw = pd.to_numeric(row.get(ai_col), errors="coerce")
            exposure = int(min(10, max(0, round(float(ai_raw) * 2)))) if not pd.isna(ai_raw) else 5
            ai_related = exposure >= 6 or it_area in ("AI/ML", "Generative AI")
            exp_years = row.get("anos_de_experiencia")
            exp_label = f", {int(exp_years)}a exp" if pd.notna(exp_years) else ""

            candidates.append(
                MarketSignal(
                    event_date=event_date,
                    source="sysarmy_openqube",
                    country="AR",
                    it_area=it_area,
                    signal_type="salary",
                    metric_value=round(usd_monthly, 2),
                    metric_unit="usd",
                    ai_related=ai_related,
                    ai_exposure_score=exposure,
                    raw_summary=(
                        f"Encuesta Sysarmy 2026 #{idx}: {role}{exp_label} — "
                        f"USD {usd_monthly:,.0f}/mes bruto | https://sueldos.openqube.io/encuesta-sueldos-2026.01/"
                    ),
                )
            )

        max_rows = 600
        if len(candidates) <= max_rows:
            return candidates
        step = len(candidates) / max_rows
        return [candidates[int(i * step)] for i in range(max_rows)]

    def _extract_devit_boards(self, cutoff: date | None) -> list[MarketSignal]:
        results: list[MarketSignal] = []

        for source, url, country, fx_to_usd, link_base in self.DEVIT_BOARDS:
            try:
                raw_text = self._fetch_text_cached(f"{source}.json", url)
                jobs = json.loads(raw_text)
            except Exception as exc:
                logger.warning("SalarySurveysExtractor[%s] falló: %s", source, exc)
                continue

            board_items: list[tuple[date, MarketSignal]] = []
            for job in jobs:
                if not isinstance(job, dict) or job.get("isPaused"):
                    continue
                s_from = job.get("annualSalaryFrom")
                s_to = job.get("annualSalaryTo")
                vals = [float(v) for v in (s_from, s_to) if isinstance(v, (int, float)) and v > 0]
                if not vals:
                    continue

                active_raw = str(job.get("activeFrom", ""))
                try:
                    event_date = datetime.fromisoformat(active_raw.replace("Z", "+00:00")).date()
                except ValueError:
                    event_date = date.today()
                if cutoff is not None and event_date < cutoff:
                    continue

                annual_local = sum(vals) / len(vals)
                usd_monthly = (annual_local * fx_to_usd) / 12.0
                if not (300 <= usd_monthly <= 25_000):
                    continue

                title = str(job.get("name", "")).strip()
                company = str(job.get("company", "")).strip()
                tech_cat = str(job.get("techCategory", "")).strip()
                techs = " ".join(str(t) for t in (job.get("technologies") or []))
                if not title:
                    continue

                it_area = LatamJobsExtractor._classify_area(f" {title} {tech_cat} {techs} ", "Backend")
                ai_related = it_area in ("AI/ML", "Generative AI") or LatamJobsExtractor._is_ai_related(f" {title} {techs} ")
                job_slug = str(job.get("jobUrl", "")).strip()
                link = str(job.get("redirectJobUrl") or (f"{link_base}/{job_slug}" if job_slug else link_base)).strip()
                label_co = f" ({company})" if company else ""

                board_items.append(
                    (
                        event_date,
                        MarketSignal(
                            event_date=event_date,
                            source=source,
                            country=country,
                            it_area=it_area,
                            signal_type="salary",
                            metric_value=round(usd_monthly, 2),
                            metric_unit="usd",
                            ai_related=ai_related,
                            ai_exposure_score=9 if it_area == "Generative AI" else (8 if ai_related else 5),
                            raw_summary=f"Salario {title}{label_co}: USD {usd_monthly:,.0f}/mes | {link}",
                        ),
                    )
                )

            board_items.sort(key=lambda x: x[0], reverse=True)
            results.extend(sig for _, sig in board_items[:250])

        return results

    def _extract_himalayas(self, cutoff: date | None) -> list[MarketSignal]:
        results: list[MarketSignal] = []

        for offset in range(0, 160, 20):
            resp = requests.get(
                self.HIMALAYAS_URL,
                params={"limit": 20, "offset": offset},
                headers=self._headers,
                timeout=self.timeout,
            )
            resp.raise_for_status()
            jobs = resp.json().get("jobs", [])
            if not jobs:
                break

            page_in_range = 0
            for job in jobs:
                title = str(job.get("title", "")).strip()
                cats = " ".join(str(c) for c in (job.get("categories") or []))
                if not title or not _TECH_FILTER_RE.search(f"{title} {cats}"):
                    continue

                pub_ts = job.get("pubDate")
                if isinstance(pub_ts, (int, float)) and pub_ts > 0:
                    event_date = datetime.fromtimestamp(pub_ts, tz=timezone.utc).date()
                else:
                    event_date = date.today()
                if cutoff is not None and event_date < cutoff:
                    continue
                page_in_range += 1

                vals = [
                    float(v)
                    for v in (job.get("minSalary"), job.get("maxSalary"))
                    if isinstance(v, (int, float)) and v > 0
                ]
                if not vals:
                    continue

                currency = str(job.get("currency") or "USD").upper().strip()
                fx = _FX_TO_USD.get(currency)
                if fx is None:
                    continue
                mid = (sum(vals) / len(vals)) * fx
                monthly_usd = mid / 12.0 if mid > 25_000 else mid
                if not (300 <= monthly_usd <= 25_000):
                    continue

                locs = job.get("locationRestrictions") or []
                country = self._map_himalayas_location(locs)
                it_area = LatamJobsExtractor._classify_area(f" {title} {cats} ", "General Tech")
                ai_related = it_area in ("AI/ML", "Generative AI") or LatamJobsExtractor._is_ai_related(f" {title} {cats} ")
                company = str(job.get("companyName", "")).strip()
                url = str(job.get("guid") or job.get("applicationLink") or "").strip()
                tail = f" | {url}" if url else ""
                label_co = f" ({company})" if company else ""

                results.append(
                    MarketSignal(
                        event_date=event_date,
                        source="himalayas",
                        country=country,
                        it_area=it_area,
                        signal_type="salary",
                        metric_value=round(monthly_usd, 2),
                        metric_unit="usd",
                        ai_related=ai_related,
                        ai_exposure_score=9 if it_area == "Generative AI" else (8 if ai_related else 5),
                        raw_summary=f"Salario {title}{label_co}: USD {monthly_usd:,.0f}/mes{tail}",
                    )
                )

            if cutoff is not None and page_in_range == 0:
                break

        return results

    @staticmethod
    def _map_sysarmy_area(role_low: str) -> ITArea:
        for area, kws in _SYSARMY_ROLE_MAP:
            if any(kw in role_low for kw in kws):
                return area
        return "General Tech"

    @staticmethod
    def _map_himalayas_location(locs: list[object]) -> str:
        if not locs:
            return "GLOBAL"
        blob = " ".join(str(x).lower() for x in locs)
        for code, aliases in _HIMALAYAS_LOC_MAP:
            if any(a in blob for a in aliases):
                return code
        return "GLOBAL"
