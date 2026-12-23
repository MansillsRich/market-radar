import re
from datetime import date, timedelta
from typing import Any

import psycopg

from processors.aggregator import (
    COUNTRY_NAMES_ES,
    IT_AREA_NAMES_ES,
    LATAM_COUNTRIES,
    METRIC_UNIT_NAMES_ES,
    SIGNAL_TYPE_NAMES_ES,
    translate_area,
    translate_country,
    translate_signal_type,
    translate_source,
)

_URL_RE = re.compile(r"https?://\S+")
_URL_HOST_RE = re.compile(r"https?://[^/\s]+")
_NON_ALNUM_RE = re.compile(r"[^a-z0-9]+")

_MONTH_NAMES_ES: dict[int, str] = {
    1: "Ene",
    2: "Feb",
    3: "Mar",
    4: "Abr",
    5: "May",
    6: "Jun",
    7: "Jul",
    8: "Ago",
    9: "Sep",
    10: "Oct",
    11: "Nov",
    12: "Dic",
}

AREA_ALIASES: dict[str, str] = {
    "devops": "DevOps/Cloud",
    "devops/cloud": "DevOps/Cloud",
    "ai_ml": "AI/ML",
    "ai/ml": "AI/ML",
    "aiml": "AI/ML",
    "genai": "Generative AI",
    "gen_ai": "Generative AI",
    "generative ai": "Generative AI",
    "data": "Data Engineering",
    "data engineering": "Data Engineering",
    "backend": "Backend",
    "frontend": "Frontend",
    "cyber": "Cybersecurity",
    "cybersecurity": "Cybersecurity",
    "qa": "QA/Testing",
    "qa/testing": "QA/Testing",
    "support": "IT Support",
    "it support": "IT Support",
    "general": "General Tech",
    "general tech": "General Tech",
}

SENIORITY_LABELS_ES: dict[str, str] = {
    "jr": "Junior / Trainee",
    "mid": "Semi-Senior (Mid)",
    "sr": "Senior / Lead",
    "all": "Todos los niveles",
}

SENIORITY_SHORT_ES: dict[str, str] = {
    "jr": "Junior",
    "mid": "Mid",
    "sr": "Senior",
}

SKILL_SPECS: tuple[tuple[str, re.Pattern[str], bool], ...] = (
    ("Python", re.compile(r"\bpython\b", re.IGNORECASE), False),
    ("AWS", re.compile(r"\b(?:aws|amazon[- ]web[- ]services|eks|lambda)\b", re.IGNORECASE), False),
    ("Docker", re.compile(r"\b(?:docker|containers?|contenedores)\b", re.IGNORECASE), False),
    ("Kubernetes", re.compile(r"\b(?:kubernetes|k8s)\b", re.IGNORECASE), False),
    ("Java", re.compile(r"\bjava\b(?![- ]*script)", re.IGNORECASE), False),
    ("TypeScript", re.compile(r"\b(?:typescript|ts)\b", re.IGNORECASE), False),
    ("React", re.compile(r"\b(?:react(?:\.?js|[- ]native)?|next\.?js|nextjs)\b", re.IGNORECASE), False),
    ("Node.js", re.compile(r"\b(?:node\.?js|nodejs|nestjs|express\.?js)\b", re.IGNORECASE), False),
    ("Go", re.compile(r"\bgolang\b|\bgo[- ](?:developer|engineer|backend|lang|microservices)\b", re.IGNORECASE), True),
    ("SQL", re.compile(r"\b(?:sql|mysql|sql[- ]server|bigquery|snowflake|dbt|redshift)\b", re.IGNORECASE), False),
    ("PostgreSQL", re.compile(r"\b(?:postgresql|postgres)\b", re.IGNORECASE), False),
    ("Terraform", re.compile(r"\b(?:terraform|iac|opentofu)\b", re.IGNORECASE), False),
    (
        "LLM / IA",
        re.compile(
            r"\b(?:llm|llms|rag|langchain|openai|anthropic|pytorch|tensorflow|"
            r"machine[- ]learning|deep[- ]learning|gen[- ]?ai|generative[- ]ai|"
            r"ia[- ]generativa|ia[- ]ag[eé]ntica|ai[- ]engineer|ml[- ]engineer|"
            r"nlp|computer[- ]vision)\b",
            re.IGNORECASE,
        ),
        False,
    ),
    ("Spring Boot", re.compile(r"\b(?:spring[- ]?boot|spring[- ]framework|spring[- ]cloud)\b", re.IGNORECASE), False),
    ("FastAPI", re.compile(r"\bfastapi\b", re.IGNORECASE), False),
)
_GO_TITLE_RE = re.compile(r"\bGo\b")

_JR_RE = re.compile(
    r"\b(?:junior|jr\.?|trainee|intern|internship|practicante|pr[aá]ctica|"
    r"entry[- ]level|graduado|graduate|nivel[- ]1|n1|associate)\b|\b[01]a exp\b",
    re.IGNORECASE,
)
_SR_RE = re.compile(
    r"\b(?:senior|sr\.?|lead|staff|principal|architect|arquitecto|head|manager|"
    r"director|jefe|tech[- ]lead|l[ií]der|especialista|vp|cto|iii)\b|\b(?:[5-9]|\d{2})a exp\b",
    re.IGNORECASE,
)

_REMOTE_RE = re.compile(r"\b(?:remote|remoto|remota|teletrabajo|anywhere|worldwide|wfh)\b", re.IGNORECASE)
_HYBRID_RE = re.compile(r"\b(?:hybrid|h[ií]brido|h[ií]brida)\b", re.IGNORECASE)

_PAREN_IGNORE_RE = re.compile(
    r"^(?:remote|remoto|hybrid|h[ií]brido|onsite|presencial|full[- ]?time|part[- ]?time|"
    r"m/w/d|w/m/d|f/m/x|d/f/m|all genders|ux/ui|ui/ux|react|ts|js|python|java|node|"
    r"aws|gcp|azure|kubernetes|devops|ml|ai|ia|llm|rag|c#|php|go|rust|net|\.net|"
    r"sql|dbt|etl|bi|qa|sre|biling[uü]e|english|ingl[eé]s|espa[nñ]ol|chile|latam|"
    r"santiago|mexico|argentina|colombia|usa|us|eu|emea|est|cet|pst|"
    r"backend|frontend|fullstack|full-stack|mobile|ios|android|senior|junior|mid|lead)"
    r"(?:[\s/·,+\-&]+.*)?$",
    re.IGNORECASE,
)

_GENERIC_COMPANY_TOKENS = frozenset(
    {
        "chile",
        "latam",
        "global",
        "remote",
        "remoto",
        "empresa",
        "verificada",
        "getonboard",
        "remoteok",
        "remotive",
        "arbeitnow",
        "himalayas",
        "sysarmy",
        "encuesta",
        "tech",
        "labs",
        "group",
        "corp",
        "inc",
        "llc",
        "gmbh",
        "saas",
        "fintech",
        "startup",
        "software",
        "systems",
        "solutions",
        "services",
        "digital",
        "cloud",
        "data",
        "global",
        "international",
        "senior",
        "junior",
        "engineer",
        "developer",
        "not specified",
    }
)


def extract_url_and_summary(raw_summary: str) -> tuple[str, str | None]:
    match = _URL_RE.search(raw_summary)
    if not match:
        return raw_summary.strip(), None
    url = match.group(0).rstrip(").,;")
    cleaned = raw_summary.replace(f"| {match.group(0)}", "").replace(match.group(0), "")
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" |—-")
    return cleaned or raw_summary.strip(), url


def searchable_signal_text(raw_summary: str) -> str:
    return _URL_HOST_RE.sub(" ", raw_summary)


def resolve_area_param(area: str | None) -> str | None:
    if not area:
        return None
    raw = area.strip()
    if not raw or raw.lower() == "all":
        return None
    if raw in IT_AREA_NAMES_ES:
        return raw
    low = raw.lower()
    if low in AREA_ALIASES:
        return AREA_ALIASES[low]
    for code, es_name in IT_AREA_NAMES_ES.items():
        if es_name.lower() == low or code.lower() == low:
            return code
    return None


def region_sql_clause(
    region: str = "global",
    country: str | None = None,
    alias: str = "",
) -> tuple[list[str], list[Any]]:
    col = f"{alias}.country" if alias else "country"
    if country and country.strip():
        return [f"{col} = %s"], [country.strip().upper()]
    if region == "chile":
        return [f"{col} = 'CL'"], []
    if region == "latam":
        return [f"{col} = ANY(%s)"], [sorted(LATAM_COUNTRIES)]
    return [], []


def extract_skills(raw_summary: str) -> list[str]:
    cleaned = searchable_signal_text(raw_summary)
    title_part = raw_summary.split("|", 1)[0]
    title_clean = re.sub(r"https?://\S+", " ", title_part)
    found: list[str] = []
    for name, pattern, check_go_title in SKILL_SPECS:
        if pattern.search(cleaned) or (check_go_title and _GO_TITLE_RE.search(title_clean)):
            found.append(name)
    return found


def classify_seniority(raw_summary: str) -> str:
    cleaned = searchable_signal_text(raw_summary)
    if _JR_RE.search(cleaned):
        return "jr"
    if _SR_RE.search(cleaned):
        return "sr"
    return "mid"


def _norm_company(name: str) -> str:
    tok = _NON_ALNUM_RE.sub(" ", name.lower()).strip()
    parts = [p for p in tok.split() if len(p) >= 3 and p not in _GENERIC_COMPANY_TOKENS]
    return " ".join(parts[:2])


def _extract_company_from_event(signal_type: str, source: str, raw_summary: str) -> str:
    head = raw_summary.split("|", 1)[0].strip()
    if signal_type == "layoff":
        if source == "ailayoffs_register":
            return head.split("(", 1)[0].split("layoff", 1)[0].strip()
        m = re.match(r"^([A-Z][\w.&'-]+(?:\s+[A-Z][\w.&'-]+)?)\s+(?:recorta|despide|lays|cuts|fires|announces|plans)", head)
        if m:
            return m.group(1).strip()
        return head.split(":", 1)[0].split("-", 1)[0].strip()[:40]
    if signal_type == "investment":
        m = re.match(
            r"^([A-Z][\w.&'-]+(?:\s+[A-Z][\w.&'-]+)?)(?:,|\s+(?:raises|secures|closes|lands|levanta|cierra|obtiene|recauda|capt[oó]))",
            head,
        )
        if m:
            return m.group(1).strip()
    return ""


def _build_pulse_context(conn: psycopg.Connection[Any]) -> dict[str, Any]:
    layoff_companies: set[str] = set()
    invest_companies: set[str] = set()
    sector_stats: dict[tuple[str, str], dict[str, float]] = {}

    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT signal_type, source, country, it_area, metric_value, raw_summary
            FROM market_signals
            WHERE signal_type IN ('layoff', 'investment')
              AND event_date >= CURRENT_DATE - INTERVAL '365 days';
            """
        )
        for stype, src, country, area, val, raw in cur.fetchall():
            co = _extract_company_from_event(stype, src, str(raw))
            key = _norm_company(co)
            if len(key) >= 4 and key not in _GENERIC_COMPANY_TOKENS:
                if stype == "layoff":
                    layoff_companies.add(key)
                else:
                    invest_companies.add(key)

            s = sector_stats.setdefault((country, area), {"layoffs": 0.0, "invest": 0.0, "demand": 0.0})
            if stype == "layoff":
                s["layoffs"] += max(1.0, float(val or 0.0))
            else:
                s["invest"] += 1.0

        cur.execute(
            """
            SELECT country, it_area, COUNT(*)::DOUBLE PRECISION
            FROM market_signals
            WHERE signal_type = 'hiring_demand'
              AND source <> 'indeed_hiring_lab'
              AND event_date >= CURRENT_DATE - INTERVAL '90 days'
            GROUP BY country, it_area;
            """
        )
        for country, area, cnt in cur.fetchall():
            s = sector_stats.setdefault((country, area), {"layoffs": 0.0, "invest": 0.0, "demand": 0.0})
            s["demand"] = float(cnt or 0.0)

    return {
        "layoff_companies": layoff_companies,
        "invest_companies": invest_companies,
        "sector_stats": sector_stats,
    }


def _resolve_pulse(
    ctx: dict[str, Any],
    company: str,
    country: str,
    it_area: str,
) -> dict[str, str]:
    key = _norm_company(company)
    if len(key) >= 4:
        first = key.split()[0]
        if key in ctx["layoff_companies"] or (len(first) >= 5 and first in ctx["layoff_companies"]):
            return {
                "state": "layoff",
                "badge": "🔴 Recortes",
                "detail": f"Señal reciente de despidos asociada a {company}.",
            }
        if key in ctx["invest_companies"] or (len(first) >= 5 and first in ctx["invest_companies"]):
            return {
                "state": "expand",
                "badge": "🟢 Expansión",
                "detail": f"Señal reciente de inversión o ronda en {company}.",
            }

    stats = ctx["sector_stats"].get((country, it_area), {"layoffs": 0.0, "invest": 0.0, "demand": 0.0})
    if stats["layoffs"] >= 5 and stats["invest"] == 0:
        return {
            "state": "layoff",
            "badge": "🔴 Recortes",
            "detail": f"Sector {translate_area(it_area)} en {translate_country(country)} registra despidos en 365d.",
        }
    if stats["invest"] > 0 or stats["demand"] >= 20:
        reason = (
            f"{int(stats['invest'])} señal(es) de inversión en el sector"
            if stats["invest"] > 0
            else f"{int(stats['demand'])} vacantes activas en 90d"
        )
        return {
            "state": "expand",
            "badge": "🟢 Expansión",
            "detail": f"Sector en expansión ({reason}).",
        }
    return {
        "state": "stable",
        "badge": "🟡 Estable",
        "detail": "Sin alertas recientes de despidos ni rondas para esta empresa.",
    }


def _extract_company_from_slug(url: str | None) -> str | None:
    if not url or "getonbrd.com/jobs/" not in url:
        return None
    slug = url.split("/jobs/", 1)[1].split("?", 1)[0].strip("/")
    parts = [p for p in slug.split("-") if p]
    if len(parts) < 3:
        return None
    return None


def parse_offer_metadata(
    source: str,
    country: str,
    raw_summary: str,
    url: str | None,
) -> tuple[str, str, str]:
    text, _ = extract_url_and_summary(raw_summary)
    is_salary_row = text.startswith("Salario ")
    clean = re.sub(r"^Salario\s+", "", text).strip()

    company = ""
    title = clean

    if source == "hn_whoishiring":
        if is_salary_row:
            m = re.search(r"HN Who is Hiring\s*\((.+)\)\s*:\s*USD", clean, re.IGNORECASE)
            if m:
                segs = [s.strip() for s in m.group(1).split("|") if s.strip()]
                company = segs[0] if segs else "Startup HN"
                title = segs[1] if len(segs) > 1 else segs[0]
            else:
                company = "Startup HN"
                title = re.sub(r":\s*USD\s*[\d,.]+/mes.*$", "", clean).strip()
        else:
            body = re.sub(r"^HN Who is Hiring:\s*", "", clean, flags=re.IGNORECASE)
            segs = [s.strip() for s in body.split("|") if s.strip()]
            company = segs[0] if segs else "Startup HN"
            title = segs[1] if len(segs) > 1 else body[:90]
    elif source == "sysarmy_openqube":
        company = "Encuesta Sysarmy"
        title = re.sub(r"^Encuesta Sysarmy\s+\d+\s*#\d+:\s*", "", clean).split("—", 1)[0].strip()
    else:
        title_no_tail = re.sub(r"\s*—\s*oferta.*$", "", clean, flags=re.IGNORECASE)
        title_no_tail = re.sub(r":\s*USD\s*[\d,.]+/mes.*$", "", title_no_tail, flags=re.IGNORECASE).strip()

        parens = list(re.finditer(r"\(([^()]{2,55})\)\s*$", title_no_tail))
        if parens:
            cand = parens[-1].group(1).strip()
            if not _PAREN_IGNORE_RE.match(cand):
                company = cand
                title = title_no_tail[: parens[-1].start()].strip(" -—|")
            else:
                title = title_no_tail
        else:
            title = title_no_tail

        if not company:
            slug_co = _extract_company_from_slug(url)
            if slug_co:
                company = slug_co
            else:
                company = translate_source(source)

    title = re.sub(r"\s+", " ", title).strip(" -—|:") or clean[:100]
    company = re.sub(r"\s+", " ", company).strip(" -—|:") or translate_source(source)

    searchable = searchable_signal_text(raw_summary)
    if source in ("remotive", "remoteok", "himalayas") or country == "GLOBAL" or _REMOTE_RE.search(searchable):
        modality = "Remoto"
    elif _HYBRID_RE.search(searchable):
        modality = "Híbrido"
    else:
        modality = "Presencial"

    return title[:120], company[:60], modality


def _round_opt(val: Any) -> float | None:
    return round(float(val), 2) if val is not None else None


def get_region_area_summary(
    dsn: str,
    region: str = "latam",
    window_days: int = 90,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    salary_window = max(window_days, 90)
    clauses, reg_params = region_sql_clause(region)
    where_reg = f"AND {' AND '.join(clauses)}" if clauses else ""

    sql_area = f"""
        WITH bounds AS (
            SELECT
                CURRENT_DATE - make_interval(days => %s) AS start_date,
                CURRENT_DATE - make_interval(days => %s * 2) AS prior_start_date,
                CURRENT_DATE - make_interval(days => GREATEST(1, %s / 2)) AS midpoint_date,
                CURRENT_DATE - make_interval(days => %s) AS salary_start_date
        ),
        recent AS (
            SELECT m.*
            FROM market_signals m, bounds b
            WHERE m.event_date >= b.start_date
            {where_reg}
        ),
        prior_d AS (
            SELECT
                m.it_area,
                AVG(m.metric_value) FILTER (WHERE m.metric_unit = 'percentage') AS prior_pct,
                COALESCE(SUM(m.metric_value) FILTER (WHERE m.metric_unit = 'headcount'), 0)::DOUBLE PRECISION AS prior_hc
            FROM market_signals m, bounds b
            WHERE m.signal_type = 'hiring_demand'
              AND m.event_date >= b.prior_start_date
              AND m.event_date < b.start_date
              {where_reg}
            GROUP BY m.it_area
        ),
        sal AS (
            SELECT
                m.it_area,
                COUNT(*)::BIGINT AS samples,
                AVG(m.metric_value) AS avg_sal,
                PERCENTILE_CONT(0.10) WITHIN GROUP (ORDER BY m.metric_value) AS p10_sal,
                PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY m.metric_value) AS p50_sal,
                PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY m.metric_value) AS p90_sal
            FROM market_signals m, bounds b
            WHERE m.signal_type = 'salary'
              AND m.metric_value BETWEEN 300 AND 25000
              AND m.event_date >= b.salary_start_date
              {where_reg}
            GROUP BY m.it_area
        ),
        agg AS (
            SELECT
                r.it_area,
                COUNT(*)::BIGINT AS total_signals,
                COUNT(DISTINCT r.source)::BIGINT AS source_count,
                ARRAY_AGG(DISTINCT r.source ORDER BY r.source) AS sources,
                AVG(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'percentage') AS recent_pct,
                AVG(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'percentage' AND r.event_date < b.midpoint_date) AS first_half_pct,
                AVG(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'percentage' AND r.event_date >= b.midpoint_date) AS second_half_pct,
                COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'headcount'), 0)::DOUBLE PRECISION AS recent_hc,
                COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'headcount' AND r.event_date < b.midpoint_date), 0)::DOUBLE PRECISION AS first_half_hc,
                COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'headcount' AND r.event_date >= b.midpoint_date), 0)::DOUBLE PRECISION AS second_half_hc,
                COUNT(*) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.source <> 'indeed_hiring_lab')::BIGINT AS offer_count,
                COUNT(*) FILTER (WHERE r.signal_type = 'hiring_demand')::BIGINT AS demand_signals,
                COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'layoff'), 0)::DOUBLE PRECISION AS total_layoffs,
                COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'layoff' AND r.ai_related), 0)::DOUBLE PRECISION AS ai_layoffs,
                COUNT(*) FILTER (WHERE r.signal_type = 'investment')::BIGINT AS investment_signals,
                AVG(r.ai_exposure_score) AS avg_ai_exp
            FROM recent r, bounds b
            GROUP BY r.it_area
        )
        SELECT
            a.it_area,
            a.total_signals,
            a.source_count,
            a.sources,
            a.offer_count,
            a.demand_signals,
            ROUND(
                COALESCE(
                    CASE
                        WHEN p.prior_pct IS NOT NULL AND p.prior_pct > 0 AND a.recent_pct IS NOT NULL
                            THEN ((a.recent_pct - p.prior_pct) / GREATEST(p.prior_pct, 1.0)) * 100.0
                        WHEN a.first_half_pct IS NOT NULL AND a.first_half_pct > 0 AND a.second_half_pct IS NOT NULL
                            THEN ((a.second_half_pct - a.first_half_pct) / GREATEST(a.first_half_pct, 1.0)) * 100.0
                        WHEN p.prior_hc IS NOT NULL AND p.prior_hc > 0
                            THEN ((a.recent_hc - p.prior_hc) / GREATEST(p.prior_hc + 10.0, 20.0)) * 100.0
                        WHEN a.first_half_hc > 0
                            THEN ((a.second_half_hc - a.first_half_hc) / GREATEST(a.first_half_hc + 10.0, 20.0)) * 100.0
                        ELSE 0.0
                    END,
                    0.0
                )::NUMERIC,
                2
            )::DOUBLE PRECISION AS demand_pct_change,
            a.recent_pct,
            a.recent_hc,
            ROUND(a.total_layoffs::NUMERIC, 0)::BIGINT AS total_layoffs,
            ROUND(a.ai_layoffs::NUMERIC, 0)::BIGINT AS ai_layoffs,
            a.investment_signals,
            COALESCE(s.samples, 0)::BIGINT AS salary_samples,
            s.avg_sal,
            s.p10_sal,
            s.p50_sal,
            s.p90_sal,
            a.avg_ai_exp
        FROM agg a
        LEFT JOIN prior_d p ON p.it_area = a.it_area
        LEFT JOIN sal s ON s.it_area = a.it_area
        ORDER BY a.offer_count DESC, a.total_signals DESC;
    """

    sql_band = f"""
        SELECT
            COUNT(*)::BIGINT,
            AVG(metric_value),
            PERCENTILE_CONT(0.10) WITHIN GROUP (ORDER BY metric_value),
            PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY metric_value),
            PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY metric_value)
        FROM market_signals
        WHERE signal_type = 'salary'
          AND metric_value BETWEEN 300 AND 25000
          AND event_date >= CURRENT_DATE - make_interval(days => %s)
          {where_reg};
    """

    area_params = [window_days, window_days, window_days, salary_window] + reg_params + reg_params + reg_params
    band_params = [salary_window] + reg_params

    with psycopg.connect(dsn, connect_timeout=4) as conn:
        with conn.cursor() as cur:
            cur.execute(sql_area, area_params)
            area_rows = cur.fetchall()
            cur.execute(sql_band, band_params)
            band_row = cur.fetchone()

    import math

    summaries: list[dict[str, Any]] = []
    for r in area_rows:
        it_area = str(r[0])
        total_sig = int(r[1] or 0)
        source_count = int(r[2] or 0)
        sources = list(r[3]) if r[3] else []
        offer_count = int(r[4] or 0)
        demand_signals = int(r[5] or 0)
        d_pct = float(r[6] or 0.0)
        recent_pct = float(r[7] or 0.0)
        recent_hc = float(r[8] or 0.0)
        total_layoffs = int(r[9] or 0)
        ai_layoffs = int(r[10] or 0)
        inv_signals = int(r[11] or 0)
        sal_samples = int(r[12] or 0)
        insufficient = sal_samples < 3
        avg_ai_exp = float(r[17]) if r[17] is not None else 5.0

        vol_weight = 1.0 if recent_pct > 0 else min(1.0, recent_hc / 15.0)
        base_d = max(-45.0, min(45.0, d_pct * 0.75)) * vol_weight
        bonus_d = 0.0
        if d_pct >= 0:
            bonus_d = min(
                20.0,
                (recent_pct * 1.6) + ((math.log1p(recent_hc) / math.log(101.0)) * 18.0 if recent_hc > 0 else 0.0),
            )
        inv_b = min(25.0, (math.log1p(inv_signals) / math.log(21.0)) * 25.0)
        ai_l_pen = min(80.0, (math.log1p(ai_layoffs) / math.log(1001.0)) * 80.0)
        other_l = max(0.0, total_layoffs - ai_layoffs)
        other_l_pen = min(20.0, (math.log1p(other_l) / math.log(1001.0)) * 20.0)
        opp_score = round(max(-100.0, min(100.0, base_d + bonus_d + inv_b - ai_l_pen - other_l_pen)), 2)

        conf = "alta" if total_sig >= 15 else ("media" if total_sig >= 5 else "baja")

        summaries.append(
            {
                "it_area": it_area,
                "it_area_es": translate_area(it_area),
                "demand_signals": offer_count if offer_count > 0 else demand_signals,
                "offer_count": offer_count,
                "demand_pct_change": round(d_pct, 2),
                "total_signals": total_sig,
                "total_layoffs": total_layoffs,
                "ai_layoffs": ai_layoffs,
                "investment_signals": inv_signals,
                "opportunity_score": opp_score,
                "sample_confidence": conf,
                "source_count": source_count,
                "sources_es": [translate_source(s) for s in sources],
                "avg_ai_exposure_pct": round(min(100.0, max(5.0, avg_ai_exp * 10.0)), 1),
                "salary_samples": sal_samples,
                "insufficient_sample": insufficient,
                "p10_salary": None if insufficient else _round_opt(r[14]),
                "median_salary": None if insufficient else _round_opt(r[15]),
                "p90_salary": None if insufficient else _round_opt(r[16]),
                "avg_salary": None if insufficient else _round_opt(r[13]),
            }
        )

    summaries.sort(key=lambda x: (x["opportunity_score"], x["offer_count"]), reverse=True)

    b_samples = int(band_row[0] or 0) if band_row else 0
    b_insuff = b_samples < 3
    region_band = {
        "samples": b_samples,
        "insufficient_sample": b_insuff,
        "avg": None if b_insuff else _round_opt(band_row[1]),
        "p10": None if b_insuff else _round_opt(band_row[2]),
        "p50": None if b_insuff else _round_opt(band_row[3]),
        "p90": None if b_insuff else _round_opt(band_row[4]),
    }
    return summaries, region_band


def get_history_series(
    dsn: str,
    region: str = "chile",
    area: str | None = "all",
    months: int = 12,
) -> dict[str, Any]:
    area_code = resolve_area_param(area)
    clauses, params = region_sql_clause(region, alias="m")
    if area_code:
        clauses.append("m.it_area = %s")
        params.append(area_code)
    where_extra = f"AND {' AND '.join(clauses)}" if clauses else ""

    sql = f"""
        WITH month_grid AS (
            SELECT generate_series(
                DATE_TRUNC('month', CURRENT_DATE)::DATE - make_interval(months => %s - 1),
                DATE_TRUNC('month', CURRENT_DATE)::DATE,
                INTERVAL '1 month'
            )::DATE AS m_start
        ),
        monthly AS (
            SELECT
                DATE_TRUNC('month', m.event_date)::DATE AS m_start,
                COUNT(*) FILTER (WHERE m.signal_type = 'hiring_demand' AND m.source <> 'indeed_hiring_lab')::BIGINT AS offer_volume,
                COUNT(*) FILTER (WHERE m.signal_type = 'hiring_demand')::BIGINT AS demand_total,
                COUNT(*) FILTER (WHERE m.signal_type = 'salary' AND m.metric_value BETWEEN 300 AND 25000)::BIGINT AS salary_samples,
                PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY m.metric_value)
                    FILTER (WHERE m.signal_type = 'salary' AND m.metric_value BETWEEN 300 AND 25000) AS median_salary,
                COUNT(*) FILTER (WHERE m.signal_type = 'layoff')::BIGINT AS layoff_signals,
                COUNT(*) FILTER (WHERE m.signal_type = 'layoff' AND m.ai_related)::BIGINT AS ai_layoff_signals,
                COALESCE(SUM(m.metric_value) FILTER (WHERE m.signal_type = 'layoff' AND m.ai_related), 0)::DOUBLE PRECISION AS ai_layoff_hc
            FROM market_signals m
            WHERE m.event_date >= DATE_TRUNC('month', CURRENT_DATE)::DATE - make_interval(months => %s - 1)
            {where_extra}
            GROUP BY 1
        )
        SELECT
            g.m_start,
            COALESCE(t.offer_volume, 0)::BIGINT,
            COALESCE(t.demand_total, 0)::BIGINT,
            COALESCE(t.salary_samples, 0)::BIGINT,
            t.median_salary,
            COALESCE(t.layoff_signals, 0)::BIGINT,
            COALESCE(t.ai_layoff_signals, 0)::BIGINT,
            COALESCE(t.ai_layoff_hc, 0)::DOUBLE PRECISION
        FROM month_grid g
        LEFT JOIN monthly t ON t.m_start = g.m_start
        ORDER BY g.m_start ASC;
    """

    with psycopg.connect(dsn, connect_timeout=4) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, [months, months] + params)
            rows = cur.fetchall()

    series: list[dict[str, Any]] = []
    prev_offer: int | None = None
    prev_sal: float | None = None

    for r in rows:
        m_dt: date = r[0]
        offers = int(r[1] or 0)
        demand_total = int(r[2] or 0)
        sal_n = int(r[3] or 0)
        insuff = sal_n < 3
        med_sal = None if insuff else _round_opt(r[4])
        layoffs = int(r[5] or 0)
        ai_layoffs = int(r[6] or 0)
        ai_layoff_hc = int(round(float(r[7] or 0.0)))

        offer_pct = (
            round(((offers - prev_offer) / max(prev_offer, 1)) * 100.0, 1)
            if prev_offer is not None and prev_offer > 0
            else None
        )
        sal_pct = (
            round(((med_sal - prev_sal) / prev_sal) * 100.0, 1)
            if med_sal is not None and prev_sal is not None and prev_sal > 0
            else None
        )

        label = _MONTH_NAMES_ES[m_dt.month]
        series.append(
            {
                "month": m_dt.strftime("%Y-%m"),
                "label_es": label,
                "full_label_es": f"{label} {m_dt.year}",
                "offer_volume": offers,
                "demand_signals_total": demand_total,
                "salary_samples": sal_n,
                "insufficient_salary_sample": insuff,
                "median_salary_usd": med_sal,
                "offer_pct_change": offer_pct,
                "salary_pct_change": sal_pct,
                "layoff_signals": layoffs,
                "ai_layoff_signals": ai_layoffs,
                "ai_layoff_headcount": ai_layoff_hc,
            }
        )
        prev_offer = offers
        if med_sal is not None:
            prev_sal = med_sal

    non_zero_offers = [s["offer_volume"] for s in series if s["offer_volume"] > 0]
    period_offer_pct: float | None = None
    if len(non_zero_offers) >= 2:
        first_o = non_zero_offers[0]
        last_o = series[-1]["offer_volume"]
        period_offer_pct = round(((last_o - first_o) / max(first_o, 1)) * 100.0, 1)

    valid_sal_pts = [s["median_salary_usd"] for s in series if s["median_salary_usd"] is not None]
    period_sal_pct: float | None = None
    if len(valid_sal_pts) >= 2:
        period_sal_pct = round(((valid_sal_pts[-1] - valid_sal_pts[0]) / valid_sal_pts[0]) * 100.0, 1)

    if period_offer_pct is not None and period_offer_pct >= 20:
        badge = "Tendencia alcista sostenida"
    elif period_offer_pct is not None and period_offer_pct >= 0:
        badge = "Crecimiento estable"
    elif period_offer_pct is not None:
        badge = "En enfriamiento"
    else:
        badge = "Historial parcial"

    return {
        "region": region,
        "area": area_code or "all",
        "area_es": translate_area(area_code) if area_code else "Todas las áreas TI",
        "months": months,
        "range_label_es": f"{series[0]['full_label_es']} – {series[-1]['full_label_es']}" if series else "",
        "valid_salary_months": len(valid_sal_pts),
        "period_offer_pct_change": period_offer_pct,
        "period_salary_pct_change": period_sal_pct,
        "trend_badge_es": badge,
        "series": series,
    }


def _percentile(values: list[float], p: float) -> float:
    s = sorted(values)
    if not s:
        return 0.0
    if len(s) == 1:
        return s[0]
    k = (len(s) - 1) * p
    f = int(k)
    c = min(f + 1, len(s) - 1)
    if f == c:
        return s[f]
    return s[f] + (s[c] - s[f]) * (k - f)


def get_skills_analytics(
    dsn: str,
    region: str = "chile",
    days: int = 90,
) -> dict[str, Any]:
    clauses, reg_params = region_sql_clause(region)
    where_reg = f"AND {' AND '.join(clauses)}" if clauses else ""

    sql = f"""
        SELECT event_date, signal_type, metric_value, raw_summary
        FROM market_signals
        WHERE signal_type IN ('hiring_demand', 'salary')
          AND source <> 'indeed_hiring_lab'
          AND event_date >= CURRENT_DATE - make_interval(days => %s)
          {where_reg};
    """

    today = date.today()
    curr_cutoff = today - timedelta(days=days)

    with psycopg.connect(dsn, connect_timeout=4) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, [days * 2] + reg_params)
            rows = cur.fetchall()

    curr_offer_keys: set[str] = set()
    curr_sal_count = 0
    stats: dict[str, dict[str, Any]] = {
        name: {"curr_offers": set(), "prev_mentions": 0, "curr_mentions": 0, "salaries": []}
        for name, _, _ in SKILL_SPECS
    }

    for ev_date, stype, mval, raw_summary in rows:
        raw = str(raw_summary)
        _, url = extract_url_and_summary(raw)
        is_curr = ev_date >= curr_cutoff
        dedup_key = url or raw[:120]

        if is_curr:
            if stype == "hiring_demand":
                curr_offer_keys.add(dedup_key)
            elif stype == "salary" and 300 <= float(mval or 0) <= 25000:
                curr_sal_count += 1

        matched = extract_skills(raw)
        if not matched:
            continue

        for sk in matched:
            bucket = stats[sk]
            if is_curr:
                bucket["curr_mentions"] += 1
                if stype == "hiring_demand":
                    bucket["curr_offers"].add(dedup_key)
                elif stype == "salary" and 300 <= float(mval or 0) <= 25000:
                    bucket["salaries"].append(float(mval))
            else:
                bucket["prev_mentions"] += 1

    total_active_offers = len(curr_offer_keys)
    items: list[dict[str, Any]] = []
    for name, _, _ in SKILL_SPECS:
        b = stats[name]
        offer_m = len(b["curr_offers"])
        mentions = b["curr_mentions"]
        prev_m = b["prev_mentions"]
        presence_pct = round((offer_m / total_active_offers) * 100.0, 1) if total_active_offers > 0 else 0.0
        growth_pct = round(((mentions - prev_m) / max(prev_m + 3, 5)) * 100.0, 1) if (mentions > 0 or prev_m > 0) else 0.0

        sals: list[float] = b["salaries"]
        sal_n = len(sals)
        insuff = sal_n < 3
        items.append(
            {
                "name": name,
                "mentions": mentions,
                "offer_mentions": offer_m,
                "presence_pct": presence_pct,
                "growth_pct": growth_pct,
                "salary_samples": sal_n,
                "insufficient_sample": insuff,
                "p10_salary_usd": None if insuff else round(_percentile(sals, 0.10), 2),
                "median_salary_usd": None if insuff else round(_percentile(sals, 0.50), 2),
                "p90_salary_usd": None if insuff else round(_percentile(sals, 0.90), 2),
            }
        )

    items.sort(key=lambda x: (not x["insufficient_sample"], x["median_salary_usd"] or 0.0, x["mentions"]), reverse=True)

    return {
        "region": region,
        "days": days,
        "total_active_offers": total_active_offers,
        "total_salary_samples": curr_sal_count,
        "skills": items,
    }


def get_seniority_analytics(
    dsn: str,
    region: str = "chile",
    days: int = 90,
) -> dict[str, Any]:
    clauses, reg_params = region_sql_clause(region)
    where_reg = f"AND {' AND '.join(clauses)}" if clauses else ""

    sql = f"""
        SELECT it_area, signal_type, metric_value, raw_summary
        FROM market_signals
        WHERE signal_type IN ('hiring_demand', 'salary')
          AND source <> 'indeed_hiring_lab'
          AND event_date >= CURRENT_DATE - make_interval(days => %s)
          {where_reg};
    """

    with psycopg.connect(dsn, connect_timeout=4) as conn:
        with conn.cursor() as cur:
            cur.execute(sql, [days] + reg_params)
            rows = cur.fetchall()

    buckets: dict[str, dict[str, Any]] = {}
    for area, stype, mval, raw_summary in rows:
        lvl = classify_seniority(str(raw_summary))
        d = buckets.setdefault(
            area,
            {
                "offers": {"jr": 0, "mid": 0, "sr": 0},
                "sals": {"jr": [], "mid": [], "sr": [], "all": []},
            },
        )
        if stype == "hiring_demand":
            d["offers"][lvl] += 1
        elif stype == "salary" and 300 <= float(mval or 0) <= 25000:
            v = float(mval)
            d["sals"][lvl].append(v)
            d["sals"]["all"].append(v)

    def _band_obj(lvl_key: str, offers_n: int, vals: list[float]) -> dict[str, Any]:
        n = len(vals)
        insuff = n < 3
        return {
            "level": lvl_key,
            "label_es": SENIORITY_LABELS_ES[lvl_key],
            "offers": offers_n,
            "salary_samples": n,
            "insufficient_sample": insuff,
            "p10_usd": None if insuff else round(_percentile(vals, 0.10), 2),
            "median_usd": None if insuff else round(_percentile(vals, 0.50), 2),
            "p90_usd": None if insuff else round(_percentile(vals, 0.90), 2),
            "avg_usd": None if insuff else round(sum(vals) / n, 2),
        }

    areas_out: list[dict[str, Any]] = []
    for area, d in buckets.items():
        oc = d["offers"]
        total_o = oc["jr"] + oc["mid"] + oc["sr"]
        if total_o > 0:
            jr_p = round((oc["jr"] / total_o) * 100.0, 1)
            mid_p = round((oc["mid"] / total_o) * 100.0, 1)
            sr_p = round(max(0.0, 100.0 - jr_p - mid_p), 1)
        else:
            jr_p = mid_p = sr_p = 0.0

        areas_out.append(
            {
                "it_area": area,
                "it_area_es": translate_area(area),
                "total_offers": total_o,
                "offer_counts": oc,
                "distribution_pct": {"jr": jr_p, "mid": mid_p, "sr": sr_p},
                "bands": {
                    "all": _band_obj("all", total_o, d["sals"]["all"]),
                    "jr": _band_obj("jr", oc["jr"], d["sals"]["jr"]),
                    "mid": _band_obj("mid", oc["mid"], d["sals"]["mid"]),
                    "sr": _band_obj("sr", oc["sr"], d["sals"]["sr"]),
                },
            }
        )

    areas_out.sort(key=lambda x: (x["total_offers"], x["bands"]["all"]["salary_samples"]), reverse=True)
    return {
        "region": region,
        "days": days,
        "areas": areas_out,
    }


def _area_salary_refs(conn: psycopg.Connection[Any], region: str, country: str | None) -> dict[str, dict[str, Any]]:
    clauses, reg_params = region_sql_clause(region, country)
    where_reg = f"AND {' AND '.join(clauses)}" if clauses else ""
    with conn.cursor() as cur:
        cur.execute(
            f"""
            SELECT
                it_area,
                COUNT(*)::BIGINT,
                PERCENTILE_CONT(0.10) WITHIN GROUP (ORDER BY metric_value),
                PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY metric_value),
                PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY metric_value)
            FROM market_signals
            WHERE signal_type = 'salary'
              AND metric_value BETWEEN 300 AND 25000
              AND event_date >= CURRENT_DATE - INTERVAL '180 days'
              {where_reg}
            GROUP BY it_area;
            """,
            reg_params,
        )
        refs: dict[str, dict[str, Any]] = {}
        for area, n, p10, p50, p90 in cur.fetchall():
            cnt = int(n or 0)
            refs[area] = {
                "samples": cnt,
                "p10": _round_opt(p10) if cnt >= 3 else None,
                "p50": _round_opt(p50) if cnt >= 3 else None,
                "p90": _round_opt(p90) if cnt >= 3 else None,
            }
        return refs


def get_enriched_signals(
    dsn: str,
    region: str = "latam",
    country: str | None = None,
    signal_type: str | None = None,
    type_filter: str | None = None,
    it_area: str | None = None,
    days_back: int | None = None,
    q: str | None = None,
    limit: int = 60,
) -> dict[str, Any]:
    clauses: list[str] = []
    params: list[Any] = []

    if days_back is not None:
        clauses.append("event_date >= CURRENT_DATE - make_interval(days => %s)")
        params.append(days_back)

    reg_clauses, reg_params = region_sql_clause(region, country)
    clauses.extend(reg_clauses)
    params.extend(reg_params)

    resolved_area = resolve_area_param(it_area)
    if resolved_area:
        clauses.append("it_area = %s")
        params.append(resolved_area)

    mapped_types: list[str] = []
    is_job_feed = False
    if type_filter:
        tmap = {
            "job": "hiring_demand",
            "jobs": "hiring_demand",
            "hiring_demand": "hiring_demand",
            "salary": "salary",
            "layoff": "layoff",
            "investment": "investment",
        }
        for tok in type_filter.split(","):
            key = tok.strip().lower()
            if key in ("job", "jobs"):
                is_job_feed = True
            if key in tmap and tmap[key] not in mapped_types:
                mapped_types.append(tmap[key])
    elif signal_type:
        mapped_types = [signal_type]

    if mapped_types:
        clauses.append("signal_type = ANY(%s)")
        params.append(mapped_types)

    if is_job_feed:
        clauses.append("source <> 'indeed_hiring_lab'")
        clauses.append("source <> 'sysarmy_openqube'")

    if q and q.strip():
        like = f"%{q.strip()}%"
        clauses.append("(raw_summary ILIKE %s OR it_area ILIKE %s OR source ILIKE %s OR country ILIKE %s)")
        params.extend([like, like, like, like])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    fetch_limit = min(limit * 2, 600) if is_job_feed else limit
    sql = f"""
        SELECT
            id, event_date, source, country, it_area, signal_type,
            metric_value, metric_unit, ai_related, ai_exposure_score, raw_summary
        FROM market_signals
        {where_sql}
        ORDER BY event_date DESC, id DESC
        LIMIT %s;
    """
    params.append(fetch_limit)

    with psycopg.connect(dsn, connect_timeout=4) as conn:
        pulse_ctx = _build_pulse_context(conn)
        area_refs = _area_salary_refs(conn, region, country)
        with conn.cursor() as cur:
            cur.execute(sql, params)
            rows = cur.fetchall()

    signals: list[dict[str, Any]] = []
    if is_job_feed:
        by_url: dict[str, dict[str, Any]] = {}
        order_keys: list[str] = []
        for row in rows:
            sid, ev_dt, src, ctry, area, stype, mval, munit, ai_rel, ai_exp, raw = row
            raw_s = str(raw)
            summary_es, url = extract_url_and_summary(raw_s)
            key = url or f"id:{sid}"
            sal_val = float(mval) if stype == "salary" and 300 <= float(mval or 0) <= 25000 else None

            if key in by_url:
                item = by_url[key]
                if sal_val is not None and item["salary_usd"] is None:
                    item["salary_usd"] = round(sal_val, 2)
                if stype == "hiring_demand" and item["signal_type"] == "salary":
                    title, company, modality = parse_offer_metadata(src, ctry, raw_s, url)
                    item["title"] = title
                    item["company"] = company
                    item["modality"] = modality
                    item["signal_type"] = "hiring_demand"
                    item["signal_type_es"] = translate_signal_type("hiring_demand")
                    item["summary"] = summary_es
                for sk in extract_skills(raw_s):
                    if sk not in item["skills"]:
                        item["skills"].append(sk)
                continue

            title, company, modality = parse_offer_metadata(src, ctry, raw_s, url)
            sen_key = classify_seniority(raw_s)
            pulse = _resolve_pulse(pulse_ctx, company, ctry, area)
            ref = area_refs.get(area, {"p10": None, "p50": None, "p90": None})

            item = {
                "id": int(sid),
                "event_date": ev_dt.isoformat(),
                "source": src,
                "source_es": translate_source(src),
                "country": ctry,
                "country_es": translate_country(ctry),
                "region_group": "Chile" if ctry == "CL" else ("LATAM" if ctry in LATAM_COUNTRIES else "Global"),
                "it_area": area,
                "it_area_es": translate_area(area),
                "signal_type": stype,
                "signal_type_es": translate_signal_type(stype),
                "metric_value": float(mval),
                "metric_unit": munit,
                "metric_unit_es": METRIC_UNIT_NAMES_ES.get(munit, munit),
                "ai_related": bool(ai_rel),
                "ai_exposure_score": ai_exp,
                "summary": summary_es,
                "url": url,
                "title": title,
                "company": company,
                "seniority": SENIORITY_SHORT_ES[sen_key],
                "seniority_key": sen_key,
                "modality": modality,
                "skills": extract_skills(raw_s),
                "salary_usd": round(sal_val, 2) if sal_val is not None else None,
                "area_p10": ref["p10"],
                "area_p50": ref["p50"],
                "area_p90": ref["p90"],
                "pulse_state": pulse["state"],
                "pulse_badge": pulse["badge"],
                "pulse_detail": pulse["detail"],
            }
            by_url[key] = item
            order_keys.append(key)

        signals = [by_url[k] for k in order_keys[:limit]]
    else:
        for row in rows:
            sid, ev_dt, src, ctry, area, stype, mval, munit, ai_rel, ai_exp, raw = row
            raw_s = str(raw)
            summary_es, url = extract_url_and_summary(raw_s)
            title, company, modality = parse_offer_metadata(src, ctry, raw_s, url)
            sen_key = classify_seniority(raw_s)
            pulse = _resolve_pulse(pulse_ctx, company, ctry, area)
            ref = area_refs.get(area, {"p10": None, "p50": None, "p90": None})
            sal_val = float(mval) if stype == "salary" and 300 <= float(mval or 0) <= 25000 else None

            signals.append(
                {
                    "id": int(sid),
                    "event_date": ev_dt.isoformat(),
                    "source": src,
                    "source_es": translate_source(src),
                    "country": ctry,
                    "country_es": translate_country(ctry),
                    "region_group": "Chile" if ctry == "CL" else ("LATAM" if ctry in LATAM_COUNTRIES else "Global"),
                    "it_area": area,
                    "it_area_es": translate_area(area),
                    "signal_type": stype,
                    "signal_type_es": translate_signal_type(stype),
                    "metric_value": float(mval),
                    "metric_unit": munit,
                    "metric_unit_es": METRIC_UNIT_NAMES_ES.get(munit, munit),
                    "ai_related": bool(ai_rel),
                    "ai_exposure_score": ai_exp,
                    "summary": summary_es,
                    "url": url,
                    "title": title,
                    "company": company,
                    "seniority": SENIORITY_SHORT_ES[sen_key],
                    "seniority_key": sen_key,
                    "modality": modality,
                    "skills": extract_skills(raw_s),
                    "salary_usd": round(sal_val, 2) if sal_val is not None else None,
                    "area_p10": ref["p10"],
                    "area_p50": ref["p50"],
                    "area_p90": ref["p90"],
                    "pulse_state": pulse["state"],
                    "pulse_badge": pulse["badge"],
                    "pulse_detail": pulse["detail"],
                }
            )

    return {
        "region": region,
        "count": len(signals),
        "signals": signals,
        "countries": [
            {"code": k, "name_es": v} for k, v in sorted(COUNTRY_NAMES_ES.items(), key=lambda x: x[1])
        ],
    }


def _format_signal_metric_es(stype: str, mval: float, munit: str) -> str:
    if stype == "salary" and munit == "usd":
        return f"US$ {round(mval):,}/mes".replace(",", ".")
    if stype == "investment" and munit == "usd":
        if mval >= 1_000_000:
            return f"US$ {mval / 1_000_000:.1f}M"
        if mval >= 1_000:
            return f"US$ {round(mval / 1_000):,}K".replace(",", ".")
        return f"US$ {round(mval):,}".replace(",", ".")
    if stype == "layoff":
        return f"{int(round(mval)):,} roles".replace(",", ".") if mval > 0 else "Alerta IA"
    return "Vacante activa"


def search_market(dsn: str, q: str = "", limit: int = 20) -> dict[str, Any]:
    query = q.strip()
    q_low = query.lower()
    results: list[dict[str, Any]] = []

    if not query:
        for code in ("DevOps/Cloud", "AI/ML", "Backend"):
            results.append(
                {
                    "kind": "area",
                    "kind_es": "Área TI",
                    "id": f"area:{code}",
                    "title": translate_area(code),
                    "subtitle": "Explorar bandas P10·P50·P90 y auditoría",
                    "country": "CL",
                    "country_es": "Chile",
                    "it_area": code,
                    "it_area_es": translate_area(code),
                    "skill": None,
                    "metric_label": "Panorama",
                    "event_date": None,
                    "source_es": "Market Radar",
                    "url": None,
                }
            )
        for sk in ("Python", "AWS", "LLM / IA"):
            results.append(
                {
                    "kind": "skill",
                    "kind_es": "Tecnología",
                    "id": f"skill:{sk}",
                    "title": sk,
                    "subtitle": "Filtrar ofertas reales con esta tecnología",
                    "country": None,
                    "country_es": "Todas",
                    "it_area": None,
                    "it_area_es": None,
                    "skill": sk,
                    "metric_label": "Stack",
                    "event_date": None,
                    "source_es": "Skills",
                    "url": None,
                }
            )
        sql_recent = """
            SELECT id, event_date, source, country, it_area, signal_type, metric_value, metric_unit, raw_summary
            FROM market_signals
            WHERE source <> 'indeed_hiring_lab'
              AND signal_type IN ('hiring_demand', 'salary', 'investment', 'layoff')
            ORDER BY event_date DESC, id DESC
            LIMIT %s;
        """
        with psycopg.connect(dsn, connect_timeout=4) as conn:
            with conn.cursor() as cur:
                cur.execute(sql_recent, (max(4, limit - len(results)),))
                rows = cur.fetchall()
    else:
        for code, es_name in IT_AREA_NAMES_ES.items():
            if q_low in code.lower() or q_low in es_name.lower():
                results.append(
                    {
                        "kind": "area",
                        "kind_es": "Área TI",
                        "id": f"area:{code}",
                        "title": es_name,
                        "subtitle": "Abrir auditoría y bandas salariales del área",
                        "country": "CL",
                        "country_es": "Chile",
                        "it_area": code,
                        "it_area_es": es_name,
                        "skill": None,
                        "metric_label": "Área",
                        "event_date": None,
                        "source_es": "Market Radar",
                        "url": None,
                    }
                )
        for name, _, _ in SKILL_SPECS:
            if q_low in name.lower():
                results.append(
                    {
                        "kind": "skill",
                        "kind_es": "Tecnología",
                        "id": f"skill:{name}",
                        "title": name,
                        "subtitle": "Ver ofertas activas que solicitan esta tecnología",
                        "country": None,
                        "country_es": "Todas",
                        "it_area": None,
                        "it_area_es": None,
                        "skill": name,
                        "metric_label": "Stack",
                        "event_date": None,
                        "source_es": "Skills",
                        "url": None,
                    }
                )

        remaining = max(1, limit - len(results))
        or_clauses = [
            "raw_summary ILIKE %s",
            "it_area ILIKE %s",
            "source ILIKE %s",
            "country ILIKE %s",
        ]
        like = f"%{query}%"
        params: list[Any] = [like, like, like, like]

        if any(w in q_low for w in ("despido", "layoff", "recorte")):
            or_clauses.append("signal_type = 'layoff'")
        if any(w in q_low for w in ("inversión", "inversion", "ronda", "funding")):
            or_clauses.append("signal_type = 'investment'")
        if any(w in q_low for w in ("salario", "sueldo", "salary")):
            or_clauses.append("signal_type = 'salary'")

        matched_countries = [c for c, es in COUNTRY_NAMES_ES.items() if q_low in es.lower()]
        if matched_countries:
            or_clauses.append("country = ANY(%s)")
            params.append(matched_countries[:6])

        matched_areas = [c for c, es in IT_AREA_NAMES_ES.items() if q_low in es.lower()]
        if matched_areas:
            or_clauses.append("it_area = ANY(%s)")
            params.append(matched_areas)

        sql_q = f"""
            SELECT id, event_date, source, country, it_area, signal_type, metric_value, metric_unit, raw_summary
            FROM market_signals
            WHERE source <> 'indeed_hiring_lab'
              AND ({' OR '.join(or_clauses)})
            ORDER BY event_date DESC, id DESC
            LIMIT %s;
        """
        params.append(remaining)
        with psycopg.connect(dsn, connect_timeout=4) as conn:
            with conn.cursor() as cur:
                cur.execute(sql_q, params)
                rows = cur.fetchall()

    kind_map = {
        "hiring_demand": ("job", "Oferta"),
        "salary": ("salary", "Salario"),
        "investment": ("investment", "Inversión"),
        "layoff": ("layoff", "Despido"),
    }
    for sid, ev_dt, src, ctry, area, stype, mval, munit, raw in rows:
        if len(results) >= limit:
            break
        raw_s = str(raw)
        summary_es, url = extract_url_and_summary(raw_s)
        title, company, _ = parse_offer_metadata(src, ctry, raw_s, url)
        kind, kind_es = kind_map.get(stype, ("job", SIGNAL_TYPE_NAMES_ES.get(stype, stype)))
        display_title = title if stype in ("hiring_demand", "salary") else summary_es[:110]
        results.append(
            {
                "kind": kind,
                "kind_es": kind_es,
                "id": int(sid),
                "title": display_title,
                "subtitle": f"{company} · {translate_country(ctry)} · {translate_area(area)}",
                "country": ctry,
                "country_es": translate_country(ctry),
                "it_area": area,
                "it_area_es": translate_area(area),
                "skill": None,
                "metric_label": _format_signal_metric_es(stype, float(mval or 0), str(munit)),
                "event_date": ev_dt.isoformat(),
                "source_es": translate_source(src),
                "url": url,
            }
        )

    return {"q": query, "count": len(results), "results": results}
