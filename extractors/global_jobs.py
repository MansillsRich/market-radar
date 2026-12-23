import html
import logging
import re
from datetime import date, datetime, timedelta, timezone

import requests

from extractors.base import BaseExtractor
from extractors.latam_jobs import LatamJobsExtractor
from models.schemas import ITArea, MarketSignal

logger = logging.getLogger(__name__)

_LOC_RULES: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("CL", ("chile", "santiago")),
    ("MX", ("mexico", "méxico", "cdmx", "guadalajara", "monterrey")),
    ("AR", ("argentina", "buenos aires")),
    ("CO", ("colombia", "bogota", "bogotá", "medellin", "medellín")),
    ("BR", ("brazil", "brasil", "são paulo", "sao paulo")),
    ("PE", ("peru", "perú", "lima")),
    ("UY", ("uruguay", "montevideo")),
    ("CR", ("costa rica",)),
    ("US", ("united states", "usa", "u.s.", "us only", "san francisco", "new york", "nyc", "seattle", "austin", "boston", "los angeles", "chicago", "california", "bay area")),
    ("GB", ("united kingdom", "uk", "london", "manchester", "edinburgh", "england")),
    ("DE", ("germany", "deutschland", "berlin", "munich", "münchen", "hamburg", "frankfurt", "cologne", "köln", "stuttgart", "düsseldorf", "dusseldorf")),
    ("FR", ("france", "paris", "lyon", "toulouse")),
    ("CA", ("canada", "toronto", "vancouver", "montreal", "ottawa")),
    ("AU", ("australia", "sydney", "melbourne", "brisbane")),
    ("NL", ("netherlands", "amsterdam", "rotterdam", "utrecht", "eindhoven")),
    ("ES", ("spain", "españa", "madrid", "barcelona", "valencia")),
    ("CH", ("switzerland", "zurich", "zürich", "geneva")),
    ("AT", ("austria", "vienna", "wien")),
    ("IE", ("ireland", "dublin")),
    ("SG", ("singapore",)),
    ("JP", ("japan", "tokyo")),
    ("IN", ("india", "bangalore", "bengaluru", "mumbai", "hyderabad", "pune")),
    ("PL", ("poland", "warsaw", "krakow")),
)

_TECH_ROLE_RE = re.compile(
    r"\b(?:engineer|engineering|developer|programmer|software|backend|back-end|frontend|"
    r"front-end|fullstack|full-stack|devops|sre|cloud|architect|data|ml|ai|llm|genai|"
    r"machine learning|cybersecurity|security|qa|test|sysadmin|platform|mobile|ios|"
    r"android|python|golang|rust|java|typescript|react|kubernetes|terraform|it support|"
    r"tech lead|cto|vp eng|entwickler|informatik)\b",
    re.IGNORECASE,
)

_ANNUAL_SAL_RE = re.compile(
    r"(?:(€|EUR|£|GBP|CAD|\$|USD)\s*)?"
    r"(\d{1,3}(?:[.,]\d{3})+|\d{2,3}(?:\.\d+)?)\s*(k)?\s*"
    r"(?:[-–—]|to)\s*"
    r"(?:(€|EUR|£|GBP|CAD|\$|USD)\s*)?"
    r"(\d{1,3}(?:[.,]\d{3})+|\d{2,3}(?:\.\d+)?)\s*(k)?\s*"
    r"(€|EUR|£|GBP|CAD|USD)?\b",
    re.IGNORECASE,
)

_SINGLE_ANNUAL_SAL_RE = re.compile(
    r"(?:(€|EUR|£|GBP|CAD|\$|USD)\s*)"
    r"(\d{1,3}(?:[.,]\d{3})+|\d{2,3})\s*(k)?"
    r"(?!\s*(?:m|mm|mn|b|bn|million|billion)\b)"
    r"(?:\s*(?:/\s*(?:yr|year|año)|per\s+year|annual(?:ly)?))?\b",
    re.IGNORECASE,
)

_MONTHLY_SAL_RE = re.compile(
    r"(?:(€|EUR|£|GBP|CAD|\$|USD)\s*)"
    r"(\d{1,2}(?:[.,]\d{3})|\d{3,5}|\d{1,2}(?:\.\d+)?k)\s*"
    r"(?:/\s*(?:mo|month|mes)|per\s+month|monthly|mensual)\b",
    re.IGNORECASE,
)

_CURR_TO_USD: dict[str, float] = {
    "$": 1.0,
    "usd": 1.0,
    "€": 1.08,
    "eur": 1.08,
    "£": 1.27,
    "gbp": 1.27,
    "cad": 0.72,
}


class GlobalJobsExtractor(BaseExtractor):
    REMOTIVE_URL = "https://remotive.com/api/remote-jobs"
    REMOTEOK_URL = "https://remoteok.com/api"
    ARBEITNOW_URL = "https://www.arbeitnow.com/api/job-board-api"
    HN_SEARCH_URL = "https://hn.algolia.com/api/v1/search_by_date"

    def __init__(self, days_back: int | None = 60, timeout: int = 15) -> None:
        self.days_back = days_back
        self.timeout = timeout
        self._headers = {
            "User-Agent": "MarketRadar/3.1 (+https://github.com/market-radar)",
            "Accept": "application/json",
        }

    def extract(self) -> list[MarketSignal]:
        cutoff = (
            date.today() - timedelta(days=self.days_back)
            if self.days_back is not None
            else None
        )
        signals: list[MarketSignal] = []

        for name, fn in (
            ("Remotive", self._extract_remotive),
            ("RemoteOK", self._extract_remoteok),
            ("Arbeitnow", self._extract_arbeitnow),
            ("HN Who is Hiring", self._extract_hn_hiring),
        ):
            try:
                batch = fn(cutoff)
                logger.info("GlobalJobsExtractor[%s] extrajo %d señales", name, len(batch))
                signals.extend(batch)
            except Exception as exc:
                logger.warning("GlobalJobsExtractor[%s] falló: %s", name, exc)

        return signals

    def _extract_remotive(self, cutoff: date | None) -> list[MarketSignal]:
        resp = requests.get(self.REMOTIVE_URL, headers=self._headers, timeout=self.timeout)
        resp.raise_for_status()
        jobs = resp.json().get("jobs", [])

        results: list[MarketSignal] = []
        for job in jobs[:300]:
            title = str(job.get("title", "")).strip()
            category = str(job.get("category", "")).strip()
            tags = " ".join(str(t) for t in (job.get("tags") or []))
            if not title or not _TECH_ROLE_RE.search(f"{title} {category} {tags}"):
                continue

            event_date = self._parse_iso_date(job.get("publication_date"))
            if cutoff is not None and event_date < cutoff:
                continue

            loc_raw = str(job.get("candidate_required_location", ""))
            country = self._detect_location(loc_raw)
            it_area = LatamJobsExtractor._classify_area(f" {title} {tags} {category} ", "General Tech")
            ai_related = it_area in ("AI/ML", "Generative AI") or LatamJobsExtractor._is_ai_related(f" {title} {tags} ")
            company = str(job.get("company_name", "")).strip()
            url = str(job.get("url", "")).strip()
            tail = f" | {url}" if url else ""
            label_co = f" ({company})" if company else ""

            results.append(
                MarketSignal(
                    event_date=event_date,
                    source="remotive",
                    country=country,
                    it_area=it_area,
                    signal_type="hiring_demand",
                    metric_value=1.0,
                    metric_unit="headcount",
                    ai_related=ai_related,
                    ai_exposure_score=9 if it_area == "Generative AI" else (8 if ai_related else 5),
                    raw_summary=f"{title}{label_co} — oferta remota en Remotive{tail}",
                )
            )

            sal_raw = str(job.get("salary", "")).strip()
            sal_usd = self._parse_salary_text(sal_raw)
            if sal_usd is None:
                desc_clean = html.unescape(re.sub(r"<[^>]+>", " ", str(job.get("description", ""))))
                sal_usd = self._parse_salary_text(desc_clean[:1200])
            if sal_usd is not None:
                results.append(
                    MarketSignal(
                        event_date=event_date,
                        source="remotive",
                        country=country,
                        it_area=it_area,
                        signal_type="salary",
                        metric_value=round(sal_usd, 2),
                        metric_unit="usd",
                        ai_related=ai_related,
                        ai_exposure_score=8 if ai_related else 5,
                        raw_summary=f"Salario {title}{label_co}: USD {sal_usd:,.0f}/mes{tail}",
                    )
                )

        return results

    def _extract_remoteok(self, cutoff: date | None) -> list[MarketSignal]:
        resp = requests.get(self.REMOTEOK_URL, headers=self._headers, timeout=self.timeout)
        resp.raise_for_status()
        payload = resp.json()

        results: list[MarketSignal] = []
        for job in payload:
            if not isinstance(job, dict) or not job.get("position"):
                continue

            title = str(job.get("position", "")).strip()
            tags = " ".join(str(t) for t in (job.get("tags") or []))
            if not _TECH_ROLE_RE.search(f"{title} {tags}"):
                continue

            event_date = self._parse_iso_date(job.get("date"))
            if cutoff is not None and event_date < cutoff:
                continue

            country = self._detect_location(str(job.get("location", "")))
            it_area = LatamJobsExtractor._classify_area(f" {title} {tags} ", "General Tech")
            ai_related = it_area in ("AI/ML", "Generative AI") or LatamJobsExtractor._is_ai_related(f" {title} {tags} ")
            company = str(job.get("company", "")).strip()
            url = str(job.get("url") or job.get("apply_url") or "").strip()
            tail = f" | {url}" if url else ""
            label_co = f" ({company})" if company else ""

            results.append(
                MarketSignal(
                    event_date=event_date,
                    source="remoteok",
                    country=country,
                    it_area=it_area,
                    signal_type="hiring_demand",
                    metric_value=1.0,
                    metric_unit="headcount",
                    ai_related=ai_related,
                    ai_exposure_score=9 if it_area == "Generative AI" else (8 if ai_related else 5),
                    raw_summary=f"{title}{label_co} — oferta en RemoteOK{tail}",
                )
            )

            sal_vals = [
                float(v)
                for v in (job.get("salary_min"), job.get("salary_max"))
                if isinstance(v, (int, float)) and v > 0
            ]
            monthly: float | None = None
            if sal_vals:
                mid = sum(sal_vals) / len(sal_vals)
                cand = mid / 12.0 if mid > 25_000 else mid
                if 300 <= cand <= 25_000:
                    monthly = cand
            if monthly is None:
                desc_clean = html.unescape(re.sub(r"<[^>]+>", " ", str(job.get("description", ""))))
                monthly = self._parse_salary_text(desc_clean[:1200])
            if monthly is not None:
                results.append(
                    MarketSignal(
                        event_date=event_date,
                        source="remoteok",
                        country=country,
                        it_area=it_area,
                        signal_type="salary",
                        metric_value=round(monthly, 2),
                        metric_unit="usd",
                        ai_related=ai_related,
                        ai_exposure_score=8 if ai_related else 5,
                        raw_summary=f"Salario {title}{label_co}: USD {monthly:,.0f}/mes{tail}",
                    )
                )

        return results

    def _extract_arbeitnow(self, cutoff: date | None) -> list[MarketSignal]:
        results: list[MarketSignal] = []
        for page in range(1, 7):
            resp = requests.get(
                self.ARBEITNOW_URL,
                params={"page": page},
                headers=self._headers,
                timeout=self.timeout,
            )
            resp.raise_for_status()
            jobs = resp.json().get("data", [])
            if not jobs:
                break

            page_in_range = 0
            for job in jobs:
                title = str(job.get("title", "")).strip()
                tags = " ".join(str(t) for t in (job.get("tags") or []))
                if not title or not _TECH_ROLE_RE.search(f"{title} {tags}"):
                    continue

                ts = job.get("created_at")
                if isinstance(ts, (int, float)) and ts > 0:
                    event_date = datetime.fromtimestamp(ts, tz=timezone.utc).date()
                else:
                    event_date = date.today()
                if cutoff is not None and event_date < cutoff:
                    continue
                page_in_range += 1

                loc_raw = str(job.get("location", "")).strip()
                country = self._detect_location(loc_raw)
                if country == "GLOBAL" and ("(m/w/d)" in title.lower() or "m/f/d" in title.lower()):
                    country = "DE"

                it_area = LatamJobsExtractor._classify_area(f" {title} {tags} ", "General Tech")
                ai_related = it_area in ("AI/ML", "Generative AI") or LatamJobsExtractor._is_ai_related(f" {title} {tags} ")
                company = str(job.get("company_name", "")).strip()
                url = str(job.get("url", "")).strip()
                tail = f" | {url}" if url else ""
                label_co = f" ({company})" if company else ""

                results.append(
                    MarketSignal(
                        event_date=event_date,
                        source="arbeitnow",
                        country=country,
                        it_area=it_area,
                        signal_type="hiring_demand",
                        metric_value=1.0,
                        metric_unit="headcount",
                        ai_related=ai_related,
                        ai_exposure_score=9 if it_area == "Generative AI" else (8 if ai_related else 5),
                        raw_summary=f"{title}{label_co} — oferta en Arbeitnow{tail}",
                    )
                )

                desc_clean = html.unescape(re.sub(r"<[^>]+>", " ", str(job.get("description", ""))))
                sal_usd = self._parse_salary_text(desc_clean[:1200])
                if sal_usd is not None:
                    results.append(
                        MarketSignal(
                            event_date=event_date,
                            source="arbeitnow",
                            country=country,
                            it_area=it_area,
                            signal_type="salary",
                            metric_value=round(sal_usd, 2),
                            metric_unit="usd",
                            ai_related=ai_related,
                            ai_exposure_score=8 if ai_related else 5,
                            raw_summary=f"Salario {title}{label_co}: USD {sal_usd:,.0f}/mes{tail}",
                        )
                    )

            if cutoff is not None and page_in_range == 0:
                break

        return results

    def _extract_hn_hiring(self, cutoff: date | None) -> list[MarketSignal]:
        resp = requests.get(
            self.HN_SEARCH_URL,
            params={
                "query": '"Ask HN: Who is hiring"',
                "tags": "story,author_whoishiring",
                "hitsPerPage": 16,
            },
            headers=self._headers,
            timeout=self.timeout,
        )
        resp.raise_for_status()
        stories = resp.json().get("hits", [])

        story_cutoff = cutoff - timedelta(days=32) if cutoff is not None else None
        results: list[MarketSignal] = []

        for story in stories:
            title_s = str(story.get("title", "")).lower()
            if "who is hiring" not in title_s:
                continue
            story_id = str(story.get("objectID", "")).strip()
            if not story_id.isdigit():
                continue
            story_date = self._parse_iso_date(story.get("created_at"))
            if story_cutoff is not None and story_date < story_cutoff:
                continue

            parent_int = int(story_id)
            for page in (0, 1):
                c_resp = requests.get(
                    self.HN_SEARCH_URL,
                    params={
                        "tags": f"comment,story_{story_id}",
                        "hitsPerPage": 200,
                        "page": page,
                    },
                    headers=self._headers,
                    timeout=self.timeout,
                )
                c_resp.raise_for_status()
                c_data = c_resp.json()
                comments = c_data.get("hits", [])
                if not comments:
                    break

                for c in comments:
                    if c.get("parent_id") != parent_int:
                        continue
                    raw_html = str(c.get("comment_text") or "")
                    text = html.unescape(re.sub(r"<[^>]+>", " ", raw_html))
                    text = re.sub(r"\s+", " ", text).strip()
                    if len(text) < 25:
                        continue

                    header_line = text[:160]
                    if "|" not in header_line and not _TECH_ROLE_RE.search(text):
                        continue

                    event_date = self._parse_iso_date(c.get("created_at"))
                    if cutoff is not None and event_date < cutoff:
                        continue

                    country = self._detect_location(header_line)
                    it_area: ITArea = LatamJobsExtractor._classify_area(f" {text[:400]} ", "General Tech")
                    ai_related = it_area in ("AI/ML", "Generative AI") or LatamJobsExtractor._is_ai_related(f" {text[:400]} ")
                    obj_id = str(c.get("objectID", "")).strip()
                    url = f"https://news.ycombinator.com/item?id={obj_id}" if obj_id else ""
                    short = header_line[:110].strip()
                    tail = f" | {url}" if url else ""

                    results.append(
                        MarketSignal(
                            event_date=event_date,
                            source="hn_whoishiring",
                            country=country,
                            it_area=it_area,
                            signal_type="hiring_demand",
                            metric_value=1.0,
                            metric_unit="headcount",
                            ai_related=ai_related,
                            ai_exposure_score=9 if it_area == "Generative AI" else (8 if ai_related else 5),
                            raw_summary=f"HN Who is Hiring: {short}{tail}",
                        )
                    )

                    sal_usd = self._parse_salary_text(text[:500])
                    if sal_usd is not None:
                        results.append(
                            MarketSignal(
                                event_date=event_date,
                                source="hn_whoishiring",
                                country=country,
                                it_area=it_area,
                                signal_type="salary",
                                metric_value=round(sal_usd, 2),
                                metric_unit="usd",
                                ai_related=ai_related,
                                ai_exposure_score=8 if ai_related else 5,
                                raw_summary=f"Salario HN Who is Hiring ({short[:70]}): USD {sal_usd:,.0f}/mes{tail}",
                            )
                        )

                nb_pages = int(c_data.get("nbPages") or 1)
                if page + 1 >= nb_pages:
                    break

        return results

    @staticmethod
    def _detect_location(raw: str) -> str:
        lower = raw.lower()
        for code, aliases in _LOC_RULES:
            for alias in aliases:
                if re.search(rf"\b{re.escape(alias)}\b", lower):
                    return code
        return "GLOBAL"

    @staticmethod
    def _parse_salary_text(text: str) -> float | None:
        if not text:
            return None

        m_mo = _MONTHLY_SAL_RE.search(text)
        if m_mo:
            curr, raw = m_mo.groups()
            fx = _CURR_TO_USD.get(curr.lower(), 1.0)
            raw_low = raw.lower()
            if raw_low.endswith("k"):
                val = float(raw_low[:-1]) * 1_000.0
            else:
                val = float(raw_low.replace(".", "").replace(",", "")) if ("," in raw_low or "." in raw_low) else float(raw_low)
            usd = val * fx
            if 400 <= usd <= 25_000:
                return usd

        for m in _ANNUAL_SAL_RE.finditer(text):
            c1, n1_raw, k1, c2, n2_raw, k2, c3 = m.groups()
            curr = (c1 or c2 or c3 or "").lower()
            if not curr or curr not in _CURR_TO_USD:
                continue
            vals: list[float] = []
            has_any_k = bool(k1 or k2)
            for raw, has_k in ((n1_raw, k1), (n2_raw, k2)):
                num = (
                    float(raw.replace(",", "").replace(".", ""))
                    if ("," in raw or raw.count(".") > 1 or (raw.count(".") == 1 and len(raw.split(".")[1]) == 3))
                    else float(raw)
                )
                if has_k or (has_any_k and num < 500):
                    num *= 1_000.0
                vals.append(num)
            avg = (sum(vals) / len(vals)) * _CURR_TO_USD[curr]
            if 36_000 <= avg <= 300_000:
                return avg / 12.0

        for m in _SINGLE_ANNUAL_SAL_RE.finditer(text):
            curr, raw, has_k = m.groups()
            fx = _CURR_TO_USD.get((curr or "").lower())
            if fx is None:
                continue
            num = (
                float(raw.replace(",", "").replace(".", ""))
                if ("," in raw or raw.count(".") > 1 or (raw.count(".") == 1 and len(raw.split(".")[1]) == 3))
                else float(raw)
            )
            if has_k:
                num *= 1_000.0
            usd = num * fx
            if 36_000 <= usd <= 300_000:
                return usd / 12.0

        return None

    @staticmethod
    def _parse_iso_date(raw: object) -> date:
        if isinstance(raw, str) and raw:
            try:
                return datetime.fromisoformat(raw.replace("Z", "+00:00")).date()
            except ValueError:
                pass
        return date.today()
