import logging
import re
import unicodedata
from calendar import timegm
from datetime import date, datetime, timedelta, timezone

import feedparser
import requests

from extractors.base import BaseExtractor
from models.schemas import ITArea, MarketSignal

logger = logging.getLogger(__name__)

_COUNTRY_ALIASES: dict[str, str] = {
    "chile": "CL",
    "chilena": "CL",
    "chileno": "CL",
    "santiago": "CL",
    "argentina": "AR",
    "argentino": "AR",
    "buenos aires": "AR",
    "mexico": "MX",
    "méxico": "MX",
    "mexicana": "MX",
    "mexicano": "MX",
    "cdmx": "MX",
    "colombia": "CO",
    "colombiana": "CO",
    "colombiano": "CO",
    "bogota": "CO",
    "bogotá": "CO",
    "medellin": "CO",
    "medellín": "CO",
    "peru": "PE",
    "perú": "PE",
    "peruana": "PE",
    "peruano": "PE",
    "lima": "PE",
    "brazil": "BR",
    "brasil": "BR",
    "brasileña": "BR",
    "brasileño": "BR",
    "são paulo": "BR",
    "sao paulo": "BR",
    "uruguay": "UY",
    "uruguaya": "UY",
    "montevideo": "UY",
    "costa rica": "CR",
    "ecuador": "EC",
    "bolivia": "BO",
    "paraguay": "PY",
    "panama": "PA",
    "panamá": "PA",
    "guatemala": "GT",
    "dominican republic": "DO",
    "república dominicana": "DO",
    "el salvador": "SV",
    "honduras": "HN",
    "nicaragua": "NI",
    "venezuela": "VE",
    "united states": "US",
    "usa": "US",
    "united kingdom": "GB",
    "spain": "ES",
    "españa": "ES",
    "remote": "GLOBAL",
    "remoto": "GLOBAL",
}

_CATEGORY_TO_AREA: dict[str, ITArea] = {
    "machine-learning-ai": "AI/ML",
    "data-science-analytics": "Data Engineering",
    "programming": "Backend",
    "mobile-developer": "Frontend",
    "sysadmin-devops-qa": "DevOps/Cloud",
    "cybersecurity": "Cybersecurity",
    "technical-support": "IT Support",
    "design-ux": "Frontend",
}

_AREA_RULES: tuple[tuple[ITArea, tuple[str, ...]], ...] = (
    (
        "Generative AI",
        (
            "generative ai",
            "genai",
            "gen ai",
            "llm",
            "ia generativa",
            "agéntica",
            "agentic",
            "rag",
            "prompt engineer",
            "chatgpt",
            "openai",
            "claude",
        ),
    ),
    (
        "AI/ML",
        (
            "machine learning",
            "artificial intelligence",
            "inteligencia artificial",
            "mlops",
            "ai engineer",
            "ingeniero ia",
            "deep learning",
            "nlp",
            "computer vision",
            " agi",
            " ia ",
        ),
    ),
    (
        "Data Engineering",
        (
            "data engineer",
            "data science",
            "data scientist",
            "analytics",
            "analítica",
            "ingeniero de datos",
            "científico de datos",
            "bigquery",
            "snowflake",
            "etl",
            "bi ",
        ),
    ),
    (
        "Cybersecurity",
        (
            "cybersecurity",
            "ciberseguridad",
            "devsecops",
            "infosec",
            "ciso",
            "soc ",
            "pentest",
            "security engineer",
            "seguridad cloud",
        ),
    ),
    (
        "DevOps/Cloud",
        (
            "devops",
            "sre",
            "kubernetes",
            "terraform",
            "cloud architect",
            "data center",
            "datacenter",
            "infrastructure",
            "infraestructura",
            "platform engineer",
            "sysadmin",
        ),
    ),
    (
        "QA/Testing",
        (
            "qa ",
            "qa/",
            "quality assurance",
            "test engineer",
            "automation tester",
            "testing",
            "calidad de software",
        ),
    ),
    (
        "IT Support",
        (
            "it support",
            "soporte ti",
            "soporte técnico",
            "help desk",
            "service desk",
            "technical support",
        ),
    ),
    (
        "Frontend",
        (
            "frontend",
            "front-end",
            "react",
            "vue",
            "angular",
            "next.js",
            "nextjs",
            "ios",
            "android",
            "flutter",
            "mobile",
            "ui/ux",
        ),
    ),
    (
        "Backend",
        (
            "backend",
            "back-end",
            "full-stack",
            "fullstack",
            "golang",
            "python",
            "node.js",
            "java ",
            "kotlin",
            "ruby",
            "software engineer",
            "desarrollador",
        ),
    ),
)

_INVESTMENT_KWS: tuple[str, ...] = (
    "inversión",
    "inversion",
    "invertir",
    "ronda",
    "financiamiento",
    "financiación",
    "levanta",
    "levantó",
    "seed",
    "pre-seed",
    "serie a",
    "serie b",
    "serie c",
    "series a",
    "series b",
    "raises",
    "secures",
    "funding",
    "debt financing",
    "data center",
    "datacenter",
    "centro de datos",
)

_LAYOFF_KWS: tuple[str, ...] = (
    "despidos",
    "despido",
    "despide",
    "recorte",
    "recortes",
    "reestructuración",
    "layoff",
    "layoffs",
    "job cuts",
    "workforce reduction",
)

_AI_KWS: tuple[str, ...] = (
    "ai",
    "ia",
    "artificial intelligence",
    "inteligencia artificial",
    "llm",
    "genai",
    "agentes de ia",
    "machine learning",
    "chatgpt",
    "data center",
    "datacenter",
    "centro de datos",
)

_TECH_REQUIRED_RE = re.compile(
    r"\b(?:software|ia|ai|inteligencia artificial|artificial intelligence|fintech|saas|"
    r"cloud|ciberseguridad|cybersecurity|startup|startups|desarrollador|desarrolladores|"
    r"developer|developers|ingeniero|engineer|tecnología|tecnologia|tecnológico|tecnologico|"
    r"technology|data|datos|devops|tech|machine learning|llm|robots|robótica|semiconductores|"
    r"data center|datacenter|centro de datos)\b",
    re.IGNORECASE,
)

_NON_TECH_EXCLUSIONS: tuple[str, ...] = (
    "inmobiliaria",
    "inmobiliario",
    "construcción",
    "construccion",
    "turismo",
    "gastronomía",
    "gastronomia",
    "minería tradicional",
    "mineria tradicional",
    "retail físico",
    "retail fisico",
    "bienes raíces",
    "bienes raices",
    "vivienda",
    "hotelería",
    "hoteleria",
)

_STRONG_SOFTWARE_AI_RE = re.compile(
    r"\b(?:software|inteligencia artificial|artificial intelligence|ia|ai|saas|llm|"
    r"machine learning|ciberseguridad|cybersecurity|devops|cloud|data center|datacenter|"
    r"centro de datos|fintech|algoritmo|plataforma digital)\b",
    re.IGNORECASE,
)

_USD_MILLIONS_RE = re.compile(
    r"(?:US\$|\$|USD\s*)\s*([\d]+(?:[.,]\d+)?)\s*(?:m|mm|mn|millones|million)\b",
    re.IGNORECASE,
)
_USD_THOUSANDS_RE = re.compile(
    r"(?:US\$|\$|USD\s*)\s*([\d]+(?:[.,]\d+)?)\s*(?:k|mil)\b",
    re.IGNORECASE,
)
_USD_RAW_RE = re.compile(r"(?:US\$|USD\s*)\s*([\d]{1,3}(?:[.,]\d{3})+)", re.IGNORECASE)
_HEADCOUNT_RE = re.compile(
    r"\b([\d]{1,3}(?:[.,]\d{3})*|[\d]{2,5})\s*(?:personas|empleados|trabajadores|roles|puestos|jobs|employees|workers)\b",
    re.IGNORECASE,
)


class LatamJobsExtractor(BaseExtractor):
    GETONBOARD_BASE = "https://www.getonbrd.com/api/v0/categories"
    CATEGORIES: tuple[str, ...] = (
        "machine-learning-ai",
        "data-science-analytics",
        "programming",
        "mobile-developer",
        "sysadmin-devops-qa",
        "cybersecurity",
        "technical-support",
        "design-ux",
    )
    LATAM_FEEDS: tuple[tuple[str, str], ...] = (
        ("startupslatam", "https://startupslatam.com/feed/"),
        ("latamlist", "https://latamlist.com/feed/"),
        ("contxto", "https://contxto.com/en/feed/"),
        (
            "google_news_cl_latam",
            "https://news.google.com/rss/search?q=(despidos+OR+inversi%C3%B3n+OR+ronda+OR+financiamiento)+tecnolog%C3%ADa+IA+(Chile+OR+Latinoam%C3%A9rica)&hl=es-419&gl=CL&ceid=CL:es-419",
        ),
        (
            "google_news_cl_empleo_ti",
            "https://news.google.com/rss/search?q=(contrataci%C3%B3n+OR+empleo+OR+demanda+OR+sueldos)+(software+OR+TI+OR+IA+OR+data+center)+Chile&hl=es-419&gl=CL&ceid=CL:es-419",
        ),
        (
            "google_news_latam_rondas",
            "https://news.google.com/rss/search?q=(startup+OR+fintech+OR+SaaS+OR+IA)+(ronda+OR+levanta+OR+inversi%C3%B3n)+(Latinoam%C3%A9rica+OR+M%C3%A9xico+OR+Colombia+OR+Argentina+OR+Per%C3%BA)&hl=es-419&gl=CL&ceid=CL:es-419",
        ),
        (
            "google_news_latam_despidos",
            "https://news.google.com/rss/search?q=(despidos+OR+recorte+OR+reestructuraci%C3%B3n)+(startup+OR+tech+OR+software+OR+IA)+(Chile+OR+Latinoam%C3%A9rica+OR+M%C3%A9xico+OR+Colombia+OR+Brasil+OR+Argentina)&hl=es-419&gl=CL&ceid=CL:es-419",
        ),
    )

    def __init__(self, days_back: int | None = 90, timeout: int = 20) -> None:
        self.days_back = days_back
        self.timeout = timeout
        self._headers = {
            "User-Agent": "MarketRadar/1.0 (+https://github.com/market-radar)",
            "Accept": "application/json",
        }

    def extract(self) -> list[MarketSignal]:
        cutoff = (
            date.today() - timedelta(days=self.days_back)
            if self.days_back is not None
            else None
        )
        signals: list[MarketSignal] = []
        seen_job_ids: set[str] = set()

        for category in self.CATEGORIES:
            try:
                signals.extend(self._extract_getonboard_category(category, cutoff, seen_job_ids))
            except Exception as exc:
                logger.warning("GetOnBoard category %s failed: %s", category, exc)

        for query in ("Chile", "Mexico", "Colombia", "Peru", "Argentina", "Uruguay", "Brasil"):
            try:
                signals.extend(self._extract_getonboard_search(query, cutoff, seen_job_ids))
            except Exception as exc:
                logger.warning("GetOnBoard search %s failed: %s", query, exc)

        seen_rss_titles: set[str] = set()
        for feed_name, feed_url in self.LATAM_FEEDS:
            try:
                signals.extend(self._extract_rss_feed(feed_name, feed_url, cutoff, seen_rss_titles))
            except Exception as exc:
                logger.warning("LATAM RSS feed %s failed: %s", feed_name, exc)

        return signals

    def _job_item_to_signals(
        self,
        item: dict[str, object],
        default_area: ITArea,
        cutoff: date | None,
        seen_job_ids: set[str],
    ) -> tuple[bool, list[MarketSignal]]:
        job_id = str(item.get("id", "")).strip()
        if job_id and job_id in seen_job_ids:
            return True, []

        attrs = item.get("attributes") or {}
        if not isinstance(attrs, dict):
            return False, []
        title = str(attrs.get("title", "")).strip()
        if not title:
            return False, []

        pub_ts = attrs.get("published_at")
        if isinstance(pub_ts, (int, float)) and pub_ts > 0:
            event_date = datetime.fromtimestamp(pub_ts, tz=timezone.utc).date()
        else:
            event_date = date.today()
        if cutoff is not None and event_date < cutoff:
            return False, []

        if job_id:
            seen_job_ids.add(job_id)

        raw_countries = attrs.get("countries") or ["Remote"]
        codes = self._normalize_countries(raw_countries if isinstance(raw_countries, list) else ["Remote"])
        company = ""
        comp_obj = attrs.get("company")
        if isinstance(comp_obj, dict):
            comp_data = comp_obj.get("data") or {}
            if isinstance(comp_data, dict):
                company = str((comp_data.get("attributes") or {}).get("name", "")).strip()

        tags_list: list[str] = []
        tags_obj = attrs.get("tags")
        if isinstance(tags_obj, dict):
            for td in (tags_obj.get("data") or [])[:8]:
                if isinstance(td, dict):
                    tn = str((td.get("attributes") or {}).get("name", "")).strip()
                    if tn:
                        tags_list.append(tn)

        remote_mod = str(attrs.get("remote_modality") or "").lower()
        is_remote = bool(attrs.get("remote")) or "fully_remote" in remote_mod or "remote" in remote_mod
        if "hybrid" in remote_mod:
            mod_label = "Híbrido"
        elif is_remote:
            mod_label = "Remoto"
        else:
            mod_label = "Presencial"

        sen_label = ""
        sen_obj = attrs.get("seniority")
        if isinstance(sen_obj, dict):
            sen_data = sen_obj.get("data") or {}
            if isinstance(sen_data, dict):
                sen_label = str((sen_data.get("attributes") or {}).get("name", "")).strip()

        lang_raw = str(attrs.get("lang") or "").lower()
        eng_flag = "Inglés B2+" if lang_raw == "en" else ""

        links_obj = item.get("links") or {}
        link = str(links_obj.get("public_url", "")).strip() if isinstance(links_obj, dict) else ""
        tags_blob = " ".join(tags_list)
        text_blob = f" {title} {attrs.get('description_headline', '')} {tags_blob} "
        it_area = self._classify_area(text_blob, default_area)
        ai_related = it_area in ("AI/ML", "Generative AI") or self._is_ai_related(text_blob)
        exposure = 9 if it_area == "Generative AI" else (8 if ai_related else 5)

        meta_parts: list[str] = [f"Mod: {mod_label}"]
        if sen_label:
            meta_parts.append(f"Nivel: {sen_label}")
        if eng_flag:
            meta_parts.append(f"Idioma: {eng_flag}")
        if tags_list:
            meta_parts.append(f"Tags: {', '.join(tags_list[:6])}")
        meta_str = f" [{' | '.join(meta_parts)}]"

        label_company = f" ({company})" if company else ""
        summary_tail = f" | {link}" if link else ""
        raw_summary = f"{title}{label_company} — oferta publicada en GetOnBoard{meta_str}{summary_tail}"
        avg_sal = self._compute_salary(attrs.get("min_salary"), attrs.get("max_salary"))

        out: list[MarketSignal] = []
        for code in codes:
            out.append(
                MarketSignal(
                    event_date=event_date,
                    source="getonboard",
                    country=code,
                    it_area=it_area,
                    signal_type="hiring_demand",
                    metric_value=1.0,
                    metric_unit="headcount",
                    ai_related=ai_related,
                    ai_exposure_score=exposure,
                    raw_summary=raw_summary,
                )
            )
            if avg_sal is not None:
                out.append(
                    MarketSignal(
                        event_date=event_date,
                        source="getonboard",
                        country=code,
                        it_area=it_area,
                        signal_type="salary",
                        metric_value=round(avg_sal, 2),
                        metric_unit="usd",
                        ai_related=ai_related,
                        ai_exposure_score=exposure,
                        raw_summary=(
                            f"Salario mensual {title}{label_company}: "
                            f"USD {avg_sal:,.0f}{meta_str}{summary_tail}"
                        ),
                    )
                )
        return True, out

    def _extract_getonboard_search(
        self, query: str, cutoff: date | None, seen_job_ids: set[str]
    ) -> list[MarketSignal]:
        url = (
            f'https://www.getonbrd.com/api/v0/search/jobs?query={query}'
            '&per_page=100&page=1&expand=["company","modality","tags","seniority"]'
        )
        resp = requests.get(url, headers=self._headers, timeout=self.timeout)
        resp.raise_for_status()
        items = resp.json().get("data", [])
        results: list[MarketSignal] = []
        for item in items:
            _, sigs = self._job_item_to_signals(item, "General Tech", cutoff, seen_job_ids)
            results.extend(sigs)
        return results

    def _extract_getonboard_category(
        self, category: str, cutoff: date | None, seen_job_ids: set[str]
    ) -> list[MarketSignal]:
        results: list[MarketSignal] = []
        default_area = _CATEGORY_TO_AREA.get(category, "General Tech")

        for page in range(1, 6):
            url = (
                f'{self.GETONBOARD_BASE}/{category}/jobs?per_page=100&page={page}'
                '&expand=["company","modality","tags","seniority"]'
            )
            resp = requests.get(url, headers=self._headers, timeout=self.timeout)
            resp.raise_for_status()
            payload = resp.json()
            items = payload.get("data", [])
            if not items:
                break

            meta = payload.get("meta") or {}
            total_pages = int(meta.get("total_pages") or 1)
            page_in_range = 0

            for item in items:
                in_range, sigs = self._job_item_to_signals(item, default_area, cutoff, seen_job_ids)
                if in_range:
                    page_in_range += 1
                results.extend(sigs)

            if page >= total_pages or (cutoff is not None and page_in_range == 0):
                break

        return results

    def _extract_rss_feed(
        self,
        feed_name: str,
        feed_url: str,
        cutoff: date | None,
        seen_rss_titles: set[str],
    ) -> list[MarketSignal]:
        resp = requests.get(
            feed_url,
            headers={"User-Agent": self._headers["User-Agent"]},
            timeout=self.timeout,
        )
        resp.raise_for_status()
        parsed = feedparser.parse(resp.content)
        canonical_source = (
            "latam_rss_google_news"
            if feed_name.startswith("google_news_")
            else f"latam_rss_{feed_name}"
        )

        results: list[MarketSignal] = []
        for entry in parsed.entries[:80]:
            title = str(entry.get("title", "")).strip()
            clean_title = self._strip_media_suffix(title)
            norm_key = self._normalize_title(clean_title)
            if not norm_key or norm_key in seen_rss_titles:
                continue

            desc = re.sub(r"<[^>]+>", " ", str(entry.get("summary", entry.get("description", ""))))
            desc = re.sub(r"\s+", " ", desc).strip()
            link = str(entry.get("link", "")).strip()

            combined = f"{clean_title} {desc}".lower()
            if not self._is_valid_tech_news(combined):
                continue
            is_layoff = any(kw in combined for kw in _LAYOFF_KWS)
            is_investment = any(kw in combined for kw in _INVESTMENT_KWS)
            if not is_layoff and not is_investment:
                continue

            event_date = self._parse_rss_date(entry)
            if cutoff is not None and event_date < cutoff:
                continue

            seen_rss_titles.add(norm_key)
            country = self._detect_country(combined)
            it_area = self._classify_area(f" {combined} ", "General Tech")
            ai_related = it_area in ("AI/ML", "Generative AI") or self._is_ai_related(f" {combined} ")
            exposure = 8 if ai_related else 4

            if is_layoff:
                signal_type = "layoff"
                headcount = self._extract_headcount(f"{clean_title} {desc}")
                metric_value = headcount if headcount is not None else 0.0
                metric_unit = "headcount"
            else:
                signal_type = "investment"
                usd_val = self._extract_usd_amount(f"{clean_title} {desc}")
                metric_value = usd_val if usd_val is not None else 0.0
                metric_unit = "usd"

            tail = f" | {link}" if link else ""
            raw_summary = f"{clean_title}{tail}"

            results.append(
                MarketSignal(
                    event_date=event_date,
                    source=canonical_source,
                    country=country,
                    it_area=it_area,
                    signal_type=signal_type,
                    metric_value=metric_value,
                    metric_unit=metric_unit,
                    ai_related=ai_related,
                    ai_exposure_score=exposure,
                    raw_summary=raw_summary,
                )
            )

        return results

    @staticmethod
    def _strip_media_suffix(title: str) -> str:
        return re.sub(r"\s+[-–—|]\s+[^-–—|]{2,50}$", "", title).strip()

    @staticmethod
    def _normalize_title(title: str) -> str:
        decomposed = unicodedata.normalize("NFKD", title.lower())
        ascii_only = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
        return re.sub(r"[^a-z0-9]+", " ", ascii_only).strip()

    @staticmethod
    def _normalize_countries(raw_list: list[str]) -> list[str]:
        codes: list[str] = []
        for raw in raw_list:
            key = str(raw).strip().lower()
            code = _COUNTRY_ALIASES.get(key)
            if code is None and len(key) == 2 and key.isalpha():
                code = key.upper()
            if code and code not in codes:
                codes.append(code)
        return codes or ["GLOBAL"]

    @staticmethod
    def _detect_country(text_lower: str) -> str:
        for alias, code in _COUNTRY_ALIASES.items():
            if code == "GLOBAL":
                continue
            if re.search(rf"\b{re.escape(alias)}\b", text_lower):
                return code
        return "GLOBAL"

    @staticmethod
    def _classify_area(text: str, default: ITArea) -> ITArea:
        lower = text.lower()
        for area, keywords in _AREA_RULES:
            if any(kw in lower for kw in keywords):
                return area
        return default

    @staticmethod
    def _is_valid_tech_news(text_lower: str) -> bool:
        if any(excl in text_lower for excl in _NON_TECH_EXCLUSIONS):
            if not _STRONG_SOFTWARE_AI_RE.search(text_lower):
                return False
        return bool(_TECH_REQUIRED_RE.search(text_lower))

    @staticmethod
    def _is_ai_related(text: str) -> bool:
        lower = text.lower()
        return any(
            re.search(rf"\b{re.escape(kw.strip())}\b", lower) for kw in _AI_KWS
        )

    @staticmethod
    def _compute_salary(min_sal: object, max_sal: object) -> float | None:
        vals = [
            float(v)
            for v in (min_sal, max_sal)
            if isinstance(v, (int, float)) and v > 0
        ]
        if not vals:
            return None
        return sum(vals) / len(vals)

    @staticmethod
    def _extract_usd_amount(text: str) -> float | None:
        match = _USD_MILLIONS_RE.search(text)
        if match:
            return round(float(match.group(1).replace(",", ".")) * 1_000_000, 2)
        match = _USD_THOUSANDS_RE.search(text)
        if match:
            return round(float(match.group(1).replace(",", ".")) * 1_000, 2)
        match = _USD_RAW_RE.search(text)
        if match:
            digits = match.group(1).replace(".", "").replace(",", "")
            return float(digits)
        return None

    @staticmethod
    def _extract_headcount(text: str) -> float | None:
        match = _HEADCOUNT_RE.search(text)
        if match:
            raw = match.group(1).replace(".", "").replace(",", "")
            val = float(raw)
            if 1 <= val <= 100_000:
                return val
        return None

    @staticmethod
    def _parse_rss_date(entry: object) -> date:
        struct = getattr(entry, "published_parsed", None) or getattr(
            entry, "updated_parsed", None
        )
        if struct is not None:
            return datetime.fromtimestamp(timegm(struct), tz=timezone.utc).date()
        return date.today()
