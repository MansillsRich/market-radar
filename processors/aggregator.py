import os

import psycopg
from pydantic import BaseModel, Field

_DEFAULT_DSN = "postgresql://market_radar:market_radar@localhost:5432/market_radar"
ALLOWED_WINDOWS: tuple[int, ...] = (30, 90, 180, 365)

LATAM_COUNTRIES: frozenset[str] = frozenset(
    {
        "CL",
        "AR",
        "MX",
        "CO",
        "PE",
        "BR",
        "UY",
        "CR",
        "EC",
        "BO",
        "PY",
        "PA",
        "GT",
        "DO",
        "SV",
        "HN",
        "NI",
        "VE",
    }
)

COUNTRY_NAMES_ES: dict[str, str] = {
    "CL": "Chile",
    "AR": "Argentina",
    "MX": "México",
    "CO": "Colombia",
    "PE": "Perú",
    "BR": "Brasil",
    "UY": "Uruguay",
    "CR": "Costa Rica",
    "EC": "Ecuador",
    "BO": "Bolivia",
    "PY": "Paraguay",
    "PA": "Panamá",
    "GT": "Guatemala",
    "DO": "Rep. Dominicana",
    "SV": "El Salvador",
    "HN": "Honduras",
    "NI": "Nicaragua",
    "VE": "Venezuela",
    "US": "Estados Unidos",
    "GB": "Reino Unido",
    "CA": "Canadá",
    "DE": "Alemania",
    "FR": "Francia",
    "AU": "Australia",
    "IN": "India",
    "SE": "Suecia",
    "NL": "Países Bajos",
    "IE": "Irlanda",
    "IL": "Israel",
    "JP": "Japón",
    "KR": "Corea del Sur",
    "CN": "China",
    "SG": "Singapur",
    "ES": "España",
    "IT": "Italia",
    "CH": "Suiza",
    "PL": "Polonia",
    "FI": "Finlandia",
    "NO": "Noruega",
    "DK": "Dinamarca",
    "NZ": "Nueva Zelanda",
    "EE": "Estonia",
    "PT": "Portugal",
    "AT": "Austria",
    "BE": "Bélgica",
    "CZ": "Chequia",
    "PH": "Filipinas",
    "ID": "Indonesia",
    "TW": "Taiwán",
    "HK": "Hong Kong",
    "AE": "Emiratos Árabes",
    "ZA": "Sudáfrica",
    "GLOBAL": "Global / Remoto",
}

IT_AREA_NAMES_ES: dict[str, str] = {
    "AI/ML": "IA y Machine Learning",
    "Generative AI": "IA Generativa",
    "Data Engineering": "Ingeniería de Datos",
    "Backend": "Desarrollo Backend",
    "Frontend": "Desarrollo Frontend y Móvil",
    "DevOps/Cloud": "DevOps y Nube",
    "Cybersecurity": "Ciberseguridad",
    "QA/Testing": "QA y Pruebas",
    "IT Support": "Soporte TI",
    "General Tech": "Tecnología General",
}

SIGNAL_TYPE_NAMES_ES: dict[str, str] = {
    "hiring_demand": "Demanda laboral",
    "layoff": "Despidos",
    "investment": "Inversión",
    "salary": "Salarios",
}

METRIC_UNIT_NAMES_ES: dict[str, str] = {
    "percentage": "%",
    "headcount": "vacantes / personas",
    "usd": "USD",
}

SOURCE_NAMES_ES: dict[str, str] = {
    "getonboard": "GetOnBoard",
    "indeed_hiring_lab": "Indeed Hiring Lab",
    "ailayoffs_register": "Registro AI Layoffs",
    "latam_rss_startupslatam": "StartupsLatam",
    "latam_rss_latamlist": "LatamList",
    "latam_rss_contxto": "Contxto",
    "latam_rss_google_news": "Google News CL/LATAM",
    "latam_rss_google_news_cl_latam": "Google News CL/LATAM",
    "latam_rss_google_news_cl_empleo_ti": "Google News Empleo TI CL",
    "latam_rss_google_news_latam_rondas": "Google News Rondas LATAM",
    "latam_rss_google_news_latam_despidos": "Google News Despidos LATAM",
    "rss_techcrunch": "TechCrunch",
    "rss_the_verge": "The Verge",
    "rss_hacker_news": "Hacker News",
    "reddit_chileit": "Reddit r/chileIT",
    "reddit_taquerosprogramadores": "Reddit r/taquerosprogramadores",
    "reddit_devsarg": "Reddit r/devsarg",
    "remotive": "Remotive",
    "remoteok": "RemoteOK",
    "arbeitnow": "Arbeitnow",
    "hn_whoishiring": "HN Who is Hiring",
    "sysarmy_openqube": "Sysarmy / Openqube AR",
    "devitjobs_us": "DevITjobs US",
    "germantechjobs_de": "GermanTechJobs DE",
    "devitjobs_uk": "DevITjobs UK",
    "swissdevjobs_ch": "SwissDevJobs CH",
    "himalayas": "Himalayas",
    "chiletrabajos": "ChileTrabajos TI",
    "jobicy": "Jobicy LATAM",
    "weworkremotely": "WeWorkRemotely",
    "adzuna": "Adzuna",
}

AREA_TRENDS_30D_VIEW_SQL = """
CREATE OR REPLACE VIEW area_trends_30d AS
WITH recent AS (
    SELECT *
    FROM market_signals
    WHERE event_date >= CURRENT_DATE - INTERVAL '30 days'
),
prior_demand AS (
    SELECT
        country,
        it_area,
        AVG(metric_value) FILTER (WHERE metric_unit = 'percentage') AS prior_pct_demand,
        COALESCE(SUM(metric_value) FILTER (WHERE metric_unit = 'headcount'), 0)::DOUBLE PRECISION AS prior_headcount_demand
    FROM market_signals
    WHERE signal_type = 'hiring_demand'
      AND event_date >= CURRENT_DATE - INTERVAL '60 days'
      AND event_date < CURRENT_DATE - INTERVAL '30 days'
    GROUP BY country, it_area
),
demand_bounds AS (
    SELECT DISTINCT ON (country, it_area)
        country,
        it_area,
        metric_value AS first_demand
    FROM recent
    WHERE signal_type = 'hiring_demand'
      AND metric_unit = 'percentage'
    ORDER BY country, it_area, event_date ASC, id ASC
),
demand_latest AS (
    SELECT DISTINCT ON (country, it_area)
        country,
        it_area,
        metric_value AS last_demand
    FROM recent
    WHERE signal_type = 'hiring_demand'
      AND metric_unit = 'percentage'
    ORDER BY country, it_area, event_date DESC, id DESC
),
salaries_90d AS (
    SELECT
        country,
        it_area,
        ROUND(AVG(metric_value)::NUMERIC, 2)::DOUBLE PRECISION AS avg_salary,
        ROUND((PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY metric_value))::NUMERIC, 2)::DOUBLE PRECISION AS median_salary,
        ROUND(
            (CASE
                WHEN COUNT(*) >= 5 THEN PERCENTILE_CONT(0.10) WITHIN GROUP (ORDER BY metric_value)
                ELSE MIN(metric_value)
            END)::NUMERIC,
            2
        )::DOUBLE PRECISION AS min_salary,
        ROUND(
            (CASE
                WHEN COUNT(*) >= 5 THEN PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY metric_value)
                ELSE MAX(metric_value)
            END)::NUMERIC,
            2
        )::DOUBLE PRECISION AS max_salary,
        MIN(metric_unit) AS salary_unit,
        COUNT(*)::BIGINT AS salary_samples,
        ARRAY_AGG(DISTINCT source ORDER BY source) AS salary_sources
    FROM market_signals
    WHERE signal_type = 'salary'
      AND metric_value >= 300
      AND metric_value <= 25000
      AND event_date >= CURRENT_DATE - INTERVAL '90 days'
    GROUP BY country, it_area
),
agg AS (
    SELECT
        r.country,
        r.it_area,
        COUNT(*)::BIGINT AS total_signals_30d,
        COUNT(DISTINCT r.source)::BIGINT AS source_count,
        ARRAY_AGG(DISTINCT r.source ORDER BY r.source) AS sources,
        AVG(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'percentage') AS recent_pct_demand,
        COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'headcount'), 0)::DOUBLE PRECISION AS recent_headcount_demand,
        COUNT(*) FILTER (WHERE r.signal_type = 'hiring_demand') AS demand_signals,
        COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'layoff'), 0)::DOUBLE PRECISION AS total_layoffs,
        COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'layoff' AND r.ai_related), 0)::DOUBLE PRECISION AS ai_layoffs,
        COUNT(*) FILTER (WHERE r.signal_type = 'investment') AS investment_signals
    FROM recent r
    GROUP BY r.country, r.it_area
),
metrics AS (
    SELECT
        a.country,
        a.it_area,
        a.total_signals_30d,
        a.source_count,
        a.sources,
        COALESCE(
            CASE
                WHEN p.prior_pct_demand IS NOT NULL AND p.prior_pct_demand > 0 AND a.recent_pct_demand IS NOT NULL
                    THEN ((a.recent_pct_demand - p.prior_pct_demand) / p.prior_pct_demand) * 100.0
                WHEN db.first_demand IS NOT NULL AND db.first_demand > 0 AND dl.last_demand IS NOT NULL
                    AND dl.last_demand <> db.first_demand
                    THEN ((dl.last_demand - db.first_demand) / db.first_demand) * 100.0
                WHEN p.prior_headcount_demand IS NOT NULL AND p.prior_headcount_demand > 0
                    THEN ((a.recent_headcount_demand - p.prior_headcount_demand) / GREATEST(p.prior_headcount_demand + 10.0, 20.0)) * 100.0
                ELSE 0.0
            END,
            0.0
        ) AS demand_pct_change,
        COALESCE(a.recent_pct_demand, 0.0) AS recent_pct_demand,
        a.recent_headcount_demand,
        a.demand_signals,
        a.total_layoffs,
        a.ai_layoffs,
        a.investment_signals,
        s.avg_salary,
        s.median_salary,
        s.min_salary,
        s.max_salary,
        s.salary_unit,
        COALESCE(s.salary_samples, 0)::BIGINT AS salary_samples,
        COALESCE(s.salary_sources, ARRAY[]::TEXT[]) AS salary_sources
    FROM agg a
    LEFT JOIN prior_demand p ON p.country = a.country AND p.it_area = a.it_area
    LEFT JOIN demand_bounds db ON db.country = a.country AND db.it_area = a.it_area
    LEFT JOIN demand_latest dl ON dl.country = a.country AND dl.it_area = a.it_area
    LEFT JOIN salaries_90d s ON s.country = a.country AND s.it_area = a.it_area
)
SELECT
    country,
    it_area,
    ROUND(demand_pct_change::NUMERIC, 2)::DOUBLE PRECISION AS demand_pct_change,
    ROUND(total_layoffs::NUMERIC, 0)::BIGINT AS total_layoffs,
    ROUND(ai_layoffs::NUMERIC, 0)::BIGINT AS ai_layoffs,
    investment_signals,
    ROUND(
        GREATEST(
            -100.0,
            LEAST(
                100.0,
                LEAST(45.0, GREATEST(-45.0, demand_pct_change * 0.75))
                * (
                    CASE
                        WHEN recent_pct_demand > 0 THEN 1.0
                        ELSE LEAST(1.0, recent_headcount_demand / 15.0)
                    END
                )
                + CASE
                    WHEN demand_pct_change >= 0 THEN
                        LEAST(
                            20.0,
                            COALESCE(recent_pct_demand * 1.6, 0.0)
                            + CASE
                                WHEN recent_headcount_demand > 0
                                    THEN (LN(1.0 + recent_headcount_demand) / LN(101.0)) * 18.0
                                ELSE 0.0
                            END
                        )
                    ELSE 0.0
                END
                + LEAST(25.0, (LN(1.0 + investment_signals) / LN(21.0)) * 25.0)
                - LEAST(80.0, (LN(1.0 + ai_layoffs) / LN(1001.0)) * 80.0)
                - LEAST(20.0, (LN(1.0 + GREATEST(0.0, total_layoffs - ai_layoffs)) / LN(1001.0)) * 20.0)
            )
        )::NUMERIC,
        2
    )::DOUBLE PRECISION AS opportunity_score,
    demand_signals,
    total_signals_30d,
    CASE
        WHEN total_signals_30d >= 15 THEN 'alta'
        WHEN total_signals_30d >= 5 THEN 'media'
        ELSE 'baja'
    END AS sample_confidence,
    avg_salary,
    salary_unit,
    salary_samples,
    source_count,
    sources,
    min_salary,
    median_salary,
    max_salary,
    salary_sources
FROM metrics
ORDER BY opportunity_score DESC, demand_pct_change DESC, country ASC, it_area ASC;
"""

AREA_TRENDS_WINDOW_FUNC_SQL = """
DROP FUNCTION IF EXISTS get_area_trends_window(INTEGER);

CREATE OR REPLACE FUNCTION get_area_trends_window(p_window_days INTEGER DEFAULT 90)
RETURNS TABLE (
    country TEXT,
    it_area TEXT,
    demand_pct_change DOUBLE PRECISION,
    total_layoffs BIGINT,
    ai_layoffs BIGINT,
    investment_signals BIGINT,
    opportunity_score DOUBLE PRECISION,
    demand_signals BIGINT,
    total_signals_30d BIGINT,
    sample_confidence TEXT,
    avg_salary DOUBLE PRECISION,
    salary_unit TEXT,
    salary_samples BIGINT,
    source_count BIGINT,
    sources TEXT[],
    min_salary DOUBLE PRECISION,
    median_salary DOUBLE PRECISION,
    max_salary DOUBLE PRECISION,
    salary_sources TEXT[]
)
LANGUAGE sql
STABLE
AS $$
WITH bounds AS (
    SELECT
        CURRENT_DATE - make_interval(days => p_window_days) AS start_date,
        CURRENT_DATE - make_interval(days => p_window_days * 2) AS prior_start_date,
        CURRENT_DATE - make_interval(days => GREATEST(1, p_window_days / 2)) AS midpoint_date,
        CURRENT_DATE - make_interval(days => GREATEST(p_window_days, 90)) AS salary_start_date
),
recent AS (
    SELECT m.*
    FROM market_signals m, bounds b
    WHERE m.event_date >= b.start_date
),
prior_demand AS (
    SELECT
        m.country,
        m.it_area,
        AVG(m.metric_value) FILTER (WHERE m.metric_unit = 'percentage') AS prior_pct_demand,
        COALESCE(SUM(m.metric_value) FILTER (WHERE m.metric_unit = 'headcount'), 0)::DOUBLE PRECISION AS prior_headcount_demand
    FROM market_signals m, bounds b
    WHERE m.signal_type = 'hiring_demand'
      AND m.event_date >= b.prior_start_date
      AND m.event_date < b.start_date
    GROUP BY m.country, m.it_area
),
demand_bounds AS (
    SELECT DISTINCT ON (r.country, r.it_area)
        r.country,
        r.it_area,
        r.metric_value AS first_demand
    FROM recent r
    WHERE r.signal_type = 'hiring_demand'
      AND r.metric_unit = 'percentage'
    ORDER BY r.country, r.it_area, r.event_date ASC, r.id ASC
),
demand_latest AS (
    SELECT DISTINCT ON (r.country, r.it_area)
        r.country,
        r.it_area,
        r.metric_value AS last_demand
    FROM recent r
    WHERE r.signal_type = 'hiring_demand'
      AND r.metric_unit = 'percentage'
    ORDER BY r.country, r.it_area, r.event_date DESC, r.id DESC
),
salaries_window AS (
    SELECT
        m.country,
        m.it_area,
        ROUND(AVG(m.metric_value)::NUMERIC, 2)::DOUBLE PRECISION AS avg_salary,
        ROUND((PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY m.metric_value))::NUMERIC, 2)::DOUBLE PRECISION AS median_salary,
        ROUND(
            (CASE
                WHEN COUNT(*) >= 5 THEN PERCENTILE_CONT(0.10) WITHIN GROUP (ORDER BY m.metric_value)
                ELSE MIN(m.metric_value)
            END)::NUMERIC,
            2
        )::DOUBLE PRECISION AS min_salary,
        ROUND(
            (CASE
                WHEN COUNT(*) >= 5 THEN PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY m.metric_value)
                ELSE MAX(m.metric_value)
            END)::NUMERIC,
            2
        )::DOUBLE PRECISION AS max_salary,
        MIN(m.metric_unit) AS salary_unit,
        COUNT(*)::BIGINT AS salary_samples,
        ARRAY_AGG(DISTINCT m.source ORDER BY m.source) AS salary_sources
    FROM market_signals m, bounds b
    WHERE m.signal_type = 'salary'
      AND m.metric_value >= 300
      AND m.metric_value <= 25000
      AND m.event_date >= b.salary_start_date
    GROUP BY m.country, m.it_area
),
agg AS (
    SELECT
        r.country,
        r.it_area,
        COUNT(*)::BIGINT AS total_signals_w,
        COUNT(DISTINCT r.source)::BIGINT AS source_count,
        ARRAY_AGG(DISTINCT r.source ORDER BY r.source) AS sources,
        AVG(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'percentage') AS recent_pct_demand,
        AVG(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'percentage' AND r.event_date < b.midpoint_date) AS first_half_pct,
        AVG(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'percentage' AND r.event_date >= b.midpoint_date) AS second_half_pct,
        COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'headcount'), 0)::DOUBLE PRECISION AS recent_headcount_demand,
        COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'headcount' AND r.event_date < b.midpoint_date), 0)::DOUBLE PRECISION AS first_half_hc,
        COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'hiring_demand' AND r.metric_unit = 'headcount' AND r.event_date >= b.midpoint_date), 0)::DOUBLE PRECISION AS second_half_hc,
        COUNT(*) FILTER (WHERE r.signal_type = 'hiring_demand') AS demand_signals,
        COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'layoff'), 0)::DOUBLE PRECISION AS total_layoffs,
        COALESCE(SUM(r.metric_value) FILTER (WHERE r.signal_type = 'layoff' AND r.ai_related), 0)::DOUBLE PRECISION AS ai_layoffs,
        COUNT(*) FILTER (WHERE r.signal_type = 'investment') AS investment_signals
    FROM recent r, bounds b
    GROUP BY r.country, r.it_area
),
metrics AS (
    SELECT
        a.country,
        a.it_area,
        a.total_signals_w,
        a.source_count,
        a.sources,
        COALESCE(
            CASE
                WHEN p.prior_pct_demand IS NOT NULL AND p.prior_pct_demand > 0 AND a.recent_pct_demand IS NOT NULL
                    THEN ((a.recent_pct_demand - p.prior_pct_demand) / GREATEST(p.prior_pct_demand, 1.0)) * 100.0
                WHEN a.first_half_pct IS NOT NULL AND a.first_half_pct > 0 AND a.second_half_pct IS NOT NULL
                    THEN ((a.second_half_pct - a.first_half_pct) / GREATEST(a.first_half_pct, 1.0)) * 100.0
                WHEN db.first_demand IS NOT NULL AND db.first_demand > 0 AND dl.last_demand IS NOT NULL
                    AND dl.last_demand <> db.first_demand
                    THEN ((dl.last_demand - db.first_demand) / GREATEST(db.first_demand, 1.0)) * 100.0
                WHEN p.prior_headcount_demand IS NOT NULL AND p.prior_headcount_demand > 0
                    THEN ((a.recent_headcount_demand - p.prior_headcount_demand) / GREATEST(p.prior_headcount_demand + 10.0, 20.0)) * 100.0
                WHEN a.first_half_hc > 0
                    THEN ((a.second_half_hc - a.first_half_hc) / GREATEST(a.first_half_hc + 10.0, 20.0)) * 100.0
                ELSE 0.0
            END,
            0.0
        ) AS demand_pct_change,
        COALESCE(a.recent_pct_demand, 0.0) AS recent_pct_demand,
        a.recent_headcount_demand,
        a.demand_signals,
        a.total_layoffs,
        a.ai_layoffs,
        a.investment_signals,
        s.avg_salary,
        s.median_salary,
        s.min_salary,
        s.max_salary,
        s.salary_unit,
        COALESCE(s.salary_samples, 0)::BIGINT AS salary_samples,
        COALESCE(s.salary_sources, ARRAY[]::TEXT[]) AS salary_sources
    FROM agg a
    LEFT JOIN prior_demand p ON p.country = a.country AND p.it_area = a.it_area
    LEFT JOIN demand_bounds db ON db.country = a.country AND db.it_area = a.it_area
    LEFT JOIN demand_latest dl ON dl.country = a.country AND dl.it_area = a.it_area
    LEFT JOIN salaries_window s ON s.country = a.country AND s.it_area = a.it_area
)
SELECT
    m.country,
    m.it_area,
    ROUND(m.demand_pct_change::NUMERIC, 2)::DOUBLE PRECISION AS demand_pct_change,
    ROUND(m.total_layoffs::NUMERIC, 0)::BIGINT AS total_layoffs,
    ROUND(m.ai_layoffs::NUMERIC, 0)::BIGINT AS ai_layoffs,
    m.investment_signals,
    ROUND(
        GREATEST(
            -100.0,
            LEAST(
                100.0,
                LEAST(45.0, GREATEST(-45.0, m.demand_pct_change * 0.75))
                * (
                    CASE
                        WHEN m.recent_pct_demand > 0 THEN 1.0
                        ELSE LEAST(1.0, m.recent_headcount_demand / 15.0)
                    END
                )
                + CASE
                    WHEN m.demand_pct_change >= 0 THEN
                        LEAST(
                            20.0,
                            COALESCE(m.recent_pct_demand * 1.6, 0.0)
                            + CASE
                                WHEN m.recent_headcount_demand > 0
                                    THEN (LN(1.0 + m.recent_headcount_demand) / LN(101.0)) * 18.0
                                ELSE 0.0
                            END
                        )
                    ELSE 0.0
                END
                + LEAST(25.0, (LN(1.0 + m.investment_signals) / LN(21.0)) * 25.0)
                - LEAST(80.0, (LN(1.0 + m.ai_layoffs) / LN(1001.0)) * 80.0)
                - LEAST(20.0, (LN(1.0 + GREATEST(0.0, m.total_layoffs - m.ai_layoffs)) / LN(1001.0)) * 20.0)
            )
        )::NUMERIC,
        2
    )::DOUBLE PRECISION AS opportunity_score,
    m.demand_signals,
    m.total_signals_w AS total_signals_30d,
    CASE
        WHEN m.total_signals_w >= 15 THEN 'alta'
        WHEN m.total_signals_w >= 5 THEN 'media'
        ELSE 'baja'
    END AS sample_confidence,
    m.avg_salary,
    m.salary_unit,
    m.salary_samples,
    m.source_count,
    m.sources,
    m.min_salary,
    m.median_salary,
    m.max_salary,
    m.salary_sources
FROM metrics m
ORDER BY opportunity_score DESC, demand_pct_change DESC, m.country ASC, m.it_area ASC;
$$;
"""

_SELECT_TRENDS_WINDOW_SQL = """
SELECT
    country,
    it_area,
    demand_pct_change,
    total_layoffs,
    ai_layoffs,
    investment_signals,
    opportunity_score,
    demand_signals,
    total_signals_30d,
    sample_confidence,
    avg_salary,
    salary_unit,
    salary_samples,
    source_count,
    sources,
    min_salary,
    median_salary,
    max_salary,
    salary_sources
FROM get_area_trends_window(%s)
ORDER BY opportunity_score DESC, demand_pct_change DESC, country ASC, it_area ASC;
"""


class AreaTrend(BaseModel):
    country: str
    it_area: str
    demand_pct_change: float
    total_layoffs: int
    ai_layoffs: int
    investment_signals: int
    opportunity_score: float
    demand_signals: int = 0
    total_signals_30d: int = 0
    sample_confidence: str = "baja"
    avg_salary: float | None = None
    min_salary: float | None = None
    median_salary: float | None = None
    max_salary: float | None = None
    salary_unit: str | None = None
    salary_samples: int = 0
    salary_sources: list[str] = Field(default_factory=list)
    source_count: int = 0
    sources: list[str] = Field(default_factory=list)


def translate_country(code: str) -> str:
    return COUNTRY_NAMES_ES.get(code.upper(), code.upper())


def translate_area(area: str) -> str:
    return IT_AREA_NAMES_ES.get(area, area)


def translate_signal_type(signal_type: str) -> str:
    return SIGNAL_TYPE_NAMES_ES.get(signal_type, signal_type)


def translate_source(source: str) -> str:
    return SOURCE_NAMES_ES.get(source, source)


def explain_trend_es(trend: AreaTrend, window_days: int = 90) -> str:
    reasons: list[str] = []
    if trend.demand_pct_change > 0:
        reasons.append(f"Demanda subió +{trend.demand_pct_change:.1f}% en {window_days}d")
    elif trend.demand_pct_change < 0:
        reasons.append(f"Demanda cayó {trend.demand_pct_change:.1f}% en {window_days}d")
    elif trend.demand_signals > 0:
        label = "señal activa" if trend.demand_signals == 1 else "señales activas"
        reasons.append(f"{trend.demand_signals} {label} de contratación")

    if trend.investment_signals > 0:
        label = "señal" if trend.investment_signals == 1 else "señales"
        reasons.append(f"{trend.investment_signals} {label} de inversión")

    if trend.ai_layoffs > 0:
        label = "despido ligado a IA" if trend.ai_layoffs == 1 else "despidos ligados a IA"
        reasons.append(f"{trend.ai_layoffs:,} {label}".replace(",", "."))
    elif trend.total_layoffs > 0:
        label = "despido registrado" if trend.total_layoffs == 1 else "despidos registrados"
        reasons.append(f"{trend.total_layoffs:,} {label}".replace(",", "."))

    if not reasons:
        return f"Actividad estable sin variación relevante en los últimos {window_days} días."
    return " · ".join(reasons)


def get_area_trends(
    database_url: str | None = None,
    window_days: int = 90,
) -> list[AreaTrend]:
    if window_days not in ALLOWED_WINDOWS:
        raise ValueError(f"window_days inválido: {window_days}. Permitidos: {ALLOWED_WINDOWS}")
    dsn = database_url or os.getenv("DATABASE_URL", _DEFAULT_DSN)
    with psycopg.connect(dsn) as conn:
        with conn.cursor() as cur:
            cur.execute(AREA_TRENDS_30D_VIEW_SQL)
            cur.execute(AREA_TRENDS_WINDOW_FUNC_SQL)
            cur.execute(_SELECT_TRENDS_WINDOW_SQL, (window_days,))
            rows = cur.fetchall()
        conn.commit()

    return [
        AreaTrend(
            country=row[0],
            it_area=row[1],
            demand_pct_change=float(row[2]),
            total_layoffs=int(row[3]),
            ai_layoffs=int(row[4]),
            investment_signals=int(row[5]),
            opportunity_score=float(row[6]),
            demand_signals=int(row[7] or 0),
            total_signals_30d=int(row[8] or 0),
            sample_confidence=str(row[9] or "baja"),
            avg_salary=float(row[10]) if row[10] is not None else None,
            salary_unit=str(row[11]) if row[11] is not None else None,
            salary_samples=int(row[12] or 0),
            source_count=int(row[13] or 0),
            sources=list(row[14]) if row[14] else [],
            min_salary=float(row[15]) if row[15] is not None else None,
            median_salary=float(row[16]) if row[16] is not None else None,
            max_salary=float(row[17]) if row[17] is not None else None,
            salary_sources=list(row[18]) if row[18] else [],
        )
        for row in rows
    ]


def _render_table(title: str, rows: list[AreaTrend]) -> str:
    header = (
        f"{'País':<16} {'Área TI':<26} {'Demanda %':>9} "
        f"{'Despidos':>9} {'Desp. IA':>9} {'Invers.':>7} {'Puntaje':>8}"
    )
    sep = "-" * len(header)
    lines = [title, sep, header, sep]
    if not rows:
        lines.append("(sin datos en los últimos 30 días)")
    else:
        for r in rows:
            lines.append(
                f"{translate_country(r.country):<16} "
                f"{translate_area(r.it_area):<26} "
                f"{r.demand_pct_change:>+8.2f}% "
                f"{r.total_layoffs:>9,d} {r.ai_layoffs:>9,d} "
                f"{r.investment_signals:>7d} {r.opportunity_score:>+8.2f}"
            )
    return "\n".join(lines)


def format_report(
    trends: list[AreaTrend],
    top_n: int = 10,
    window_days: int = 90,
) -> str:
    growing = [t for t in trends if t.opportunity_score >= 0][:top_n]
    contracting = sorted(
        (t for t in trends if t.opportunity_score < 0),
        key=lambda t: t.opportunity_score,
    )[:top_n]

    sections = [
        _render_table(f"TOP ÁREAS TI EN CRECIMIENTO (últimos {window_days} días)", growing),
        _render_table(f"TOP ÁREAS TI EN CONTRACCIÓN (últimos {window_days} días)", contracting),
    ]
    return "\n\n".join(sections)
