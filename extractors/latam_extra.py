import html
import logging
import os
import re
from calendar import timegm
from datetime import date, datetime, timedelta, timezone

import feedparser
import requests

from extractors.base import BaseExtractor
from extractors.latam_jobs import LatamJobsExtractor
from models.schemas import ITArea, MarketSignal

logger = logging.getLogger(__name__)

_SPANISH_MONTHS: dict[str, int] = {
    "enero": 1,
    "febrero": 2,
    "marzo": 3,
    "abril": 4,
    "mayo": 5,
    "junio": 6,
    "julio": 7,
    "agosto": 8,
    "septiembre": 9,
    "setiembre": 9,
    "octubre": 10,
    "noviembre": 11,
    "diciembre": 12,
}

_ES_DATE_RE = re.compile(
    r"(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})",
    re.IGNORECASE,
)

_CHILE_IT_ROLE_RE = re.compile(
    r"\b(?:desarrollador\w*|programador\w*|ingenier[oa]\s+(?:de\s+|en\s+)?(?:software|sistemas|datos|ti|it|cloud|devops|qa|redes|infraestructura|ciberseguridad|seguridad|inform[aá]tic\w*|computaci[oó]n|ia|ml|back|front|full)|"
    r"developer|software|backend|back-end|frontend|front-end|fullstack|full-stack|devops|sre|sysadmin|"
    r"administrador\w*\s+(?:de\s+)?(?:sistemas|redes|bd|bases?\s+de\s+datos|cloud|wintel|linux|windows|sap|servidores)|"
    r"analista\s+(?:programador|funcional|de\s+sistemas|de\s+datos|ti|it|qa|soporte|ciberseguridad|seguridad|bi|business intelligence)|"
    r"soporte\s+(?:ti|it|t[eé]cnico|inform[aá]tico|n[123]|nivel\s*[123])|help\s*desk|service\s*desk|"
    r"data\s+(?:engineer|scientist|analyst)|cient[ií]fico\s+de\s+datos|arquitect[oa]\s+(?:de\s+)?(?:software|cloud|datos|soluciones|ti)|"
    r"qa|tester|testing|automatizador|ciberseguridad|cybersecurity|pentest\w*|soc|siem|devsecops|"
    r"scrum|product\s+owner|tech\s+lead|python|java|javascript|typescript|react|angular|vue|node|php|dotnet|\.net|c#|golang|sql|aws|azure|gcp|kubernetes|docker|sap|power\s*bi|inform[aá]tic\w*|linux|wintel|cloud|ia|ai|llm)\b",
    re.IGNORECASE,
)

_CLP_SALARY_RE = re.compile(
    r"(?:\$|clp\s*)\s*(\d{1,2}(?:[.,]\d{3}){2}|\d{3}[.,]\d{3})\b",
    re.IGNORECASE,
)

_WWR_LOC_KEEP_RE = re.compile(
    r"\b(?:anywhere|worldwide|latin\s*america|latam|south\s*america|americas|chile|"
    r"argentina|mexico|colombia|brazil|peru|uruguay|costa\s*rica|all\s*countries|global)\b",
    re.IGNORECASE,
)

_GEO_MAP: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("CL", ("chile", "santiago")),
    ("AR", ("argentina", "buenos aires")),
    ("MX", ("mexico", "méxico", "cdmx")),
    ("CO", ("colombia", "bogota", "bogotá", "medellin", "medellín")),
    ("BR", ("brazil", "brasil", "são paulo", "sao paulo")),
    ("PE", ("peru", "perú", "lima")),
    ("UY", ("uruguay", "montevideo")),
    ("CR", ("costa rica",)),
)

_CHILE_FX_CLP = 950.0


class LatamExtraJobsExtractor(BaseExtractor):
    CHILETRABAJOS_BASE = "https://www.chiletrabajos.cl/trabajos/informatica"
    JOBICY_URL = "https://jobicy.com/api/v2/remote-jobs"
    WWR_FEEDS: tuple[tuple[str, ITArea], ...] = (
        ("https://weworkremotely.com/categories/remote-back-end-programming-jobs.rss", "Backend"),
        ("https://weworkremotely.com/categories/remote-front-end-programming-jobs.rss", "Frontend"),
        ("https://weworkremotely.com/categories/remote-devops-sysadmin-jobs.rss", "DevOps/Cloud"),
        ("https://weworkremotely.com/categories/remote-full-stack-programming-jobs.rss", "Backend"),
    )

    def __init__(self, days_back: int | None = 90, timeout: int = 12) -> None:
        self.days_back = days_back
        self.timeout = timeout
        self._headers = {
            "User-Agent": "MarketRadar/3.4 (+https://github.com/market-radar)",
            "Accept": "text/html,application/json,application/xml;q=0.9,*/*;q=0.8",
        }

    def extract(self) -> list[MarketSignal]:
        cutoff = (
            date.today() - timedelta(days=self.days_back)
            if self.days_back is not None
            else None
        )
        signals: list[MarketSignal] = []

        for name, fn in (
            ("ChileTrabajos TI", self._extract_chiletrabajos),
            ("Jobicy LATAM", self._extract_jobicy),
            ("WeWorkRemotely", self._extract_wwr),
            ("Adzuna", self._extract_adzuna),
        ):
            try:
                batch = fn(cutoff)
                logger.info("LatamExtraJobsExtractor[%s] extrajo %d señales", name, len(batch))
                signals.extend(batch)
            except Exception as exc:
                logger.warning("LatamExtraJobsExtractor[%s] omitido: %s", name, exc)

        return signals

    def _extract_chiletrabajos(self, cutoff: date | None) -> list[MarketSignal]:
        results: list[MarketSignal] = []
        seen_urls: set[str] = set()

        for offset in (0, 30, 60, 90, 120):
            url = self.CHILETRABAJOS_BASE if offset == 0 else f"{self.CHILETRABAJOS_BASE}/{offset}"
            resp = requests.get(url, headers=self._headers, timeout=self.timeout)
            if resp.status_code != 200:
                logger.warning("ChileTrabajos offset=%d status=%d; abortando", offset, resp.status_code)
                break

            body_low = resp.text.lower()
            if "cf-challenge" in body_low or "just a moment" in body_low or "turnstile" in body_low:
                logger.warning("ChileTrabajos devolvió gate anti-bot; abortando limpiamente")
                break

            chunks = resp.text.split('class="job-item')[1:]
            if not chunks:
                break

            page_in_range = 0
            for chunk in chunks:
                m_link = re.search(
                    r'<h2[^>]*class="[^"]*title[^"]*"[^>]*>\s*<a[^>]+href="(https://www\.chiletrabajos\.cl/trabajo/[^"]+)"[^>]*>([\s\S]*?)</a>',
                    chunk,
                    re.IGNORECASE,
                )
                if not m_link:
                    continue
                job_url = m_link.group(1).strip()
                if job_url in seen_urls:
                    continue

                title = self._clean_html(m_link.group(2)).rstrip("….")
                title = re.sub(r"\s+", " ", title).strip()
                if not title:
                    continue

                m_date = _ES_DATE_RE.search(chunk)
                if not m_date:
                    continue
                ev_date = self._parse_spanish_date(m_date.group(1), m_date.group(2), m_date.group(3))
                if ev_date is None:
                    continue
                if cutoff is not None and ev_date < cutoff:
                    continue
                page_in_range += 1

                m_desc = re.search(r'<p[^>]*class="description"[^>]*>([\s\S]*?)</p>', chunk, re.IGNORECASE)
                desc = self._clean_html(m_desc.group(1)) if m_desc else ""
                desc = re.sub(r"\bVer\s+m[aá]s\b", "", desc, flags=re.IGNORECASE).strip()

                combined = f"{title} {desc}"
                if not _CHILE_IT_ROLE_RE.search(combined):
                    continue

                seen_urls.add(job_url)

                company = ""
                city = ""
                m_meta = re.search(r'<h3[^>]*class="meta"[^>]*>([\s\S]*?)</h3>', chunk, re.IGNORECASE)
                if m_meta:
                    meta_html = m_meta.group(1)
                    m_city = re.search(r'<a[^>]+/ciudad/[^>]+>([\s\S]*?)</a>', meta_html, re.IGNORECASE)
                    if m_city:
                        city = self._clean_html(m_city.group(1)).strip(" ,")
                    co_part = re.sub(r'<a[^>]+/ciudad/[^>]+>[\s\S]*?</a>', "", meta_html, flags=re.IGNORECASE)
                    company = self._clean_html(co_part).strip(" ,")

                mod = self._detect_modality(combined)
                eng = "Inglés B2+" if self._requires_english(combined) else ""
                meta_parts: list[str] = []
                if mod:
                    meta_parts.append(f"Mod: {mod}")
                if city:
                    meta_parts.append(f"Ciudad: {city}")
                if eng:
                    meta_parts.append(f"Idioma: {eng}")
                meta_str = f" [{' | '.join(meta_parts)}]" if meta_parts else ""

                it_area = LatamJobsExtractor._classify_area(f" {combined} ", "General Tech")
                ai_related = it_area in ("AI/ML", "Generative AI") or LatamJobsExtractor._is_ai_related(f" {combined} ")
                exposure = 9 if it_area == "Generative AI" else (8 if ai_related else 5)
                label_co = f" ({company})" if company else ""

                results.append(
                    MarketSignal(
                        event_date=ev_date,
                        source="chiletrabajos",
                        country="CL",
                        it_area=it_area,
                        signal_type="hiring_demand",
                        metric_value=1.0,
                        metric_unit="headcount",
                        ai_related=ai_related,
                        ai_exposure_score=exposure,
                        raw_summary=f"{title}{label_co} — oferta en ChileTrabajos TI{meta_str} | {job_url}",
                    )
                )

                usd_sal = self._extract_clp_salary_usd(combined)
                if usd_sal is not None:
                    results.append(
                        MarketSignal(
                            event_date=ev_date,
                            source="chiletrabajos",
                            country="CL",
                            it_area=it_area,
                            signal_type="salary",
                            metric_value=round(usd_sal, 2),
                            metric_unit="usd",
                            ai_related=ai_related,
                            ai_exposure_score=exposure,
                            raw_summary=f"Salario mensual {title}{label_co}: USD {usd_sal:,.0f}{meta_str} | {job_url}",
                        )
                    )

            if cutoff is not None and page_in_range == 0:
                break

        return results

    def _extract_jobicy(self, cutoff: date | None) -> list[MarketSignal]:
        queries = (
            {"count": 50, "geo": "latam", "industry": "dev"},
            {"count": 50, "geo": "latam", "industry": "data-science"},
            {"count": 50, "geo": "mexico", "industry": "dev"},
            {"count": 50, "geo": "argentina", "industry": "dev"},
            {"count": 50, "geo": "brazil", "industry": "dev"},
        )
        seen_ids: set[str] = set()
        results: list[MarketSignal] = []

        for params in queries:
            try:
                resp = requests.get(
                    self.JOBICY_URL,
                    params=params,
                    headers=self._headers,
                    timeout=self.timeout,
                )
                if resp.status_code != 200:
                    continue
                jobs = resp.json().get("jobs", [])
            except Exception as exc:
                logger.warning("Jobicy %s falló: %s", params, exc)
                continue

            for job in jobs:
                jid = str(job.get("id", "")).strip()
                if not jid or jid in seen_ids:
                    continue
                seen_ids.add(jid)

                title = self._clean_html(str(job.get("jobTitle", ""))).strip()
                if not title:
                    continue
                pub_raw = str(job.get("pubDate", ""))
                try:
                    ev_date = datetime.fromisoformat(pub_raw.replace("Z", "+00:00")).date()
                except ValueError:
                    continue
                if cutoff is not None and ev_date < cutoff:
                    continue

                geo_raw = str(job.get("jobGeo", "")).strip()
                country = self._map_geo(geo_raw)
                company = self._clean_html(str(job.get("companyName", ""))).strip()
                level = str(job.get("jobLevel", "")).strip()
                excerpt = self._clean_html(str(job.get("jobExcerpt", "")))[:240]
                industry = " ".join(str(x) for x in (job.get("jobIndustry") or []))
                url = str(job.get("url", "")).strip()

                combined = f"{title} {industry} {excerpt}"
                it_area = LatamJobsExtractor._classify_area(f" {combined} ", "General Tech")
                ai_related = it_area in ("AI/ML", "Generative AI") or LatamJobsExtractor._is_ai_related(f" {combined} ")
                exposure = 9 if it_area == "Generative AI" else (8 if ai_related else 5)

                meta_parts = ["Mod: Remoto", "Idioma: Inglés B2+"]
                if level and level.lower() not in ("any", ""):
                    meta_parts.append(f"Nivel: {level}")
                if geo_raw:
                    meta_parts.append(f"Geo: {geo_raw[:40]}")
                meta_str = f" [{' | '.join(meta_parts)}]"
                label_co = f" ({company})" if company else ""
                tail = f" | {url}" if url else ""

                results.append(
                    MarketSignal(
                        event_date=ev_date,
                        source="jobicy",
                        country=country,
                        it_area=it_area,
                        signal_type="hiring_demand",
                        metric_value=1.0,
                        metric_unit="headcount",
                        ai_related=ai_related,
                        ai_exposure_score=exposure,
                        raw_summary=f"{title}{label_co} — oferta remota en Jobicy{meta_str}{tail}",
                    )
                )

                s_min = job.get("annualSalaryMin")
                s_max = job.get("annualSalaryMax")
                s_vals = [float(v) for v in (s_min, s_max) if isinstance(v, (int, float)) and v > 0]
                if s_vals:
                    curr = str(job.get("salaryCurrency") or "USD").upper()
                    fx = {"USD": 1.0, "EUR": 1.08, "GBP": 1.27, "CAD": 0.72}.get(curr, 1.0)
                    monthly = ((sum(s_vals) / len(s_vals)) * fx) / 12.0
                    if 300 <= monthly <= 25_000:
                        results.append(
                            MarketSignal(
                                event_date=ev_date,
                                source="jobicy",
                                country=country,
                                it_area=it_area,
                                signal_type="salary",
                                metric_value=round(monthly, 2),
                                metric_unit="usd",
                                ai_related=ai_related,
                                ai_exposure_score=exposure,
                                raw_summary=f"Salario {title}{label_co}: USD {monthly:,.0f}/mes{meta_str}{tail}",
                            )
                        )

        return results

    def _extract_wwr(self, cutoff: date | None) -> list[MarketSignal]:
        results: list[MarketSignal] = []
        seen_urls: set[str] = set()

        for feed_url, default_area in self.WWR_FEEDS:
            try:
                resp = requests.get(feed_url, headers=self._headers, timeout=self.timeout)
                if resp.status_code != 200:
                    continue
                parsed = feedparser.parse(resp.content)
            except Exception as exc:
                logger.warning("WeWorkRemotely %s falló: %s", feed_url, exc)
                continue

            for entry in parsed.entries[:80]:
                link = str(entry.get("link", "")).strip()
                if not link or link in seen_urls:
                    continue

                struct = getattr(entry, "published_parsed", None) or getattr(entry, "updated_parsed", None)
                if struct is None:
                    continue
                ev_date = datetime.fromtimestamp(timegm(struct), tz=timezone.utc).date()
                if cutoff is not None and ev_date < cutoff:
                    continue

                region_raw = str(entry.get("region", "")).strip()
                raw_title = str(entry.get("title", "")).strip()
                desc = self._clean_html(str(entry.get("summary", "")))[:260]
                if region_raw and not _WWR_LOC_KEEP_RE.search(region_raw):
                    continue
                if not region_raw and not _WWR_LOC_KEEP_RE.search(f"{raw_title} {desc}"):
                    continue

                seen_urls.add(link)
                if ":" in raw_title:
                    company, title = raw_title.split(":", 1)
                    company = company.strip()
                    title = title.strip()
                else:
                    company = ""
                    title = raw_title
                if not title:
                    continue

                country = self._map_geo(f"{region_raw} {title}")
                it_area = LatamJobsExtractor._classify_area(f" {title} {desc} ", default_area)
                ai_related = it_area in ("AI/ML", "Generative AI") or LatamJobsExtractor._is_ai_related(f" {title} {desc} ")
                exposure = 9 if it_area == "Generative AI" else (8 if ai_related else 5)
                label_co = f" ({company})" if company else ""
                meta_str = " [Mod: Remoto | Idioma: Inglés B2+]"

                results.append(
                    MarketSignal(
                        event_date=ev_date,
                        source="weworkremotely",
                        country=country,
                        it_area=it_area,
                        signal_type="hiring_demand",
                        metric_value=1.0,
                        metric_unit="headcount",
                        ai_related=ai_related,
                        ai_exposure_score=exposure,
                        raw_summary=f"{title}{label_co} — oferta remota en WeWorkRemotely{meta_str} | {link}",
                    )
                )

        return results

    def _extract_adzuna(self, cutoff: date | None) -> list[MarketSignal]:
        app_id = os.getenv("ADZUNA_APP_ID", "").strip()
        app_key = os.getenv("ADZUNA_APP_KEY", "").strip()
        if not app_id or not app_key:
            return []

        results: list[MarketSignal] = []
        for country_code in ("br", "mx"):
            url = f"https://api.adzuna.com/v1/api/jobs/{country_code}/search/1"
            try:
                resp = requests.get(
                    url,
                    params={
                        "app_id": app_id,
                        "app_key": app_key,
                        "results_per_page": 50,
                        "what": "software developer",
                    },
                    headers=self._headers,
                    timeout=self.timeout,
                )
                if resp.status_code != 200:
                    continue
                items = resp.json().get("results", [])
            except Exception as exc:
                logger.warning("Adzuna %s falló: %s", country_code, exc)
                continue

            iso_country = country_code.upper()
            for item in items:
                title = self._clean_html(str(item.get("title", ""))).strip()
                created = str(item.get("created", ""))
                try:
                    ev_date = datetime.fromisoformat(created.replace("Z", "+00:00")).date()
                except ValueError:
                    continue
                if cutoff is not None and ev_date < cutoff:
                    continue
                company = str((item.get("company") or {}).get("display_name", "")).strip()
                link = str(item.get("redirect_url", "")).strip()
                it_area = LatamJobsExtractor._classify_area(f" {title} ", "Backend")
                ai_related = it_area in ("AI/ML", "Generative AI")
                label_co = f" ({company})" if company else ""
                tail = f" | {link}" if link else ""
                results.append(
                    MarketSignal(
                        event_date=ev_date,
                        source="adzuna",
                        country=iso_country,
                        it_area=it_area,
                        signal_type="hiring_demand",
                        metric_value=1.0,
                        metric_unit="headcount",
                        ai_related=ai_related,
                        ai_exposure_score=8 if ai_related else 5,
                        raw_summary=f"{title}{label_co} — oferta en Adzuna{tail}",
                    )
                )
        return results

    @staticmethod
    def _clean_html(raw: str) -> str:
        txt = html.unescape(re.sub(r"<[^>]+>", " ", raw or ""))
        return re.sub(r"\s+", " ", txt).strip()

    @staticmethod
    def _parse_spanish_date(day_s: str, month_s: str, year_s: str) -> date | None:
        m = _SPANISH_MONTHS.get(month_s.strip().lower())
        if not m:
            return None
        try:
            return date(int(year_s), m, int(day_s))
        except ValueError:
            return None

    @staticmethod
    def _map_geo(raw: str) -> str:
        low = raw.lower()
        for code, aliases in _GEO_MAP:
            for alias in aliases:
                if re.search(rf"\b{re.escape(alias)}\b", low):
                    return code
        return "GLOBAL"

    @staticmethod
    def _detect_modality(text: str) -> str:
        low = text.lower()
        if re.search(r"\b(?:remoto|remota|remote|teletrabajo|home\s*office)\b", low):
            return "Remoto"
        if re.search(r"\b(?:h[ií]brid[oa]|hybrid|semipresencial)\b", low):
            return "Híbrido"
        if re.search(r"\b(?:presencial|en\s+terreno|on[- ]?site)\b", low):
            return "Presencial"
        return ""

    @staticmethod
    def _requires_english(text: str) -> bool:
        return bool(
            re.search(
                r"\b(?:ingl[eé]s\s*(?:avanzado|fluido|conversacional|b2|c1|c2|intermedio[- ]alto)|biling[uü]e|bilingual|english\s+(?:fluent|advanced|required))\b",
                text,
                re.IGNORECASE,
            )
        )

    @staticmethod
    def _extract_clp_salary_usd(text: str) -> float | None:
        m = _CLP_SALARY_RE.search(text)
        if not m:
            return None
        digits = m.group(1).replace(".", "").replace(",", "")
        try:
            clp = float(digits)
        except ValueError:
            return None
        if 450_000 <= clp <= 12_000_000:
            return clp / _CHILE_FX_CLP
        return None
