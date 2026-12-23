import logging
import os
import re
from calendar import timegm
from datetime import date, datetime, timedelta, timezone

import feedparser
import requests

from extractors.base import BaseExtractor
from extractors.latam_jobs import LatamJobsExtractor
from models.schemas import MarketSignal

logger = logging.getLogger(__name__)

_KEYWORDS: tuple[str, ...] = (
    "sueldo",
    "salario",
    "lucas",
    "palos",
    "usd",
    "dólares",
    "dolares",
    "despido",
    "despidos",
    "layoff",
    "recorte",
    "oferta",
    "pega",
    "chamba",
    "vacante",
    "contratando",
)

_LAYOFF_RE = re.compile(r"\b(?:despidos?|layoffs?|recortes?|echaron|desvinculaci[oó]n)\b", re.IGNORECASE)
_HIRING_RE = re.compile(r"\b(?:oferta|pega|chamba|vacante|contratando|buscamos|busco dev)\b", re.IGNORECASE)
_HEADCOUNT_RE = re.compile(r"\b(\d{1,4})\s*(?:personas|devs|empleados|roles|trabajadores)\b", re.IGNORECASE)

_USD_RE = re.compile(r"(?:us\$|usd)\s*([\d]+(?:[.,]\d+)?)\s*(k|mil)?", re.IGNORECASE)
_PALOS_RE = re.compile(r"(\d+(?:[.,]\d+)?)\s*(?:palos?|millones?|m)\b", re.IGNORECASE)
_LUCAS_RE = re.compile(r"(\d{3,4}(?:[.,]\d+)?)\s*lucas\b", re.IGNORECASE)
_LOCAL_NUM_RE = re.compile(r"\$\s*(\d{1,3}(?:[.,]\d{3})+|\d{2,3}\s*k)\b", re.IGNORECASE)


class RedditLatamExtractor(BaseExtractor):
    SUBREDDITS: tuple[tuple[str, str], ...] = (
        ("chileIT", "CL"),
        ("taquerosprogramadores", "MX"),
        ("devsarg", "AR"),
    )

    def __init__(self, days_back: int | None = 60, timeout: int = 6) -> None:
        self.days_back = days_back
        self.timeout = timeout
        self._headers = {
            "User-Agent": "python:market-radar:v3.1 (local labor analytics)",
            "Accept": "application/json",
        }
        self._fx_per_usd: dict[str, float] = {
            "CL": float(os.getenv("CLP_PER_USD", "950")),
            "MX": float(os.getenv("MXN_PER_USD", "20")),
            "AR": float(os.getenv("ARS_PER_USD", "1100")),
        }

    def extract(self) -> list[MarketSignal]:
        cutoff = (
            date.today() - timedelta(days=self.days_back)
            if self.days_back is not None
            else None
        )
        signals: list[MarketSignal] = []

        for subreddit, country in self.SUBREDDITS:
            posts = self._fetch_posts(subreddit)
            if not posts:
                continue
            for post in posts:
                signal = self._parse_post(post, subreddit, country, cutoff)
                if signal is not None:
                    signals.append(signal)

        return signals

    def _fetch_posts(self, subreddit: str) -> list[dict[str, object]]:
        json_url = f"https://www.reddit.com/r/{subreddit}/new.json?limit=50"
        try:
            resp = requests.get(json_url, headers=self._headers, timeout=self.timeout)
            if resp.status_code == 200:
                children = resp.json().get("data", {}).get("children", [])
                return [
                    {
                        "title": str((c.get("data") or {}).get("title", "")),
                        "text": str((c.get("data") or {}).get("selftext", "")),
                        "url": f"https://www.reddit.com{(c.get('data') or {}).get('permalink', '')}",
                        "created_utc": (c.get("data") or {}).get("created_utc"),
                    }
                    for c in children
                ]
        except Exception:
            pass

        rss_url = f"https://www.reddit.com/r/{subreddit}/new/.rss"
        try:
            resp = requests.get(
                rss_url,
                headers={"User-Agent": self._headers["User-Agent"]},
                timeout=self.timeout,
            )
            if resp.status_code == 200:
                parsed = feedparser.parse(resp.content)
                return [
                    {
                        "title": str(e.get("title", "")),
                        "text": re.sub(r"<[^>]+>", " ", str(e.get("summary", ""))),
                        "url": str(e.get("link", "")),
                        "created_utc": timegm(e.published_parsed)
                        if getattr(e, "published_parsed", None)
                        else None,
                    }
                    for e in parsed.entries
                ]
            logger.warning(
                "Reddit r/%s omitido (HTTP %s sin auth).",
                subreddit,
                resp.status_code,
            )
        except Exception as exc:
            logger.warning("Reddit r/%s falló: %s", subreddit, exc)

        return []

    def _parse_post(
        self,
        post: dict[str, object],
        subreddit: str,
        country: str,
        cutoff: date | None,
    ) -> MarketSignal | None:
        title = str(post.get("title", "")).strip()
        text = str(post.get("text", "")).strip()
        url = str(post.get("url", "")).strip()
        combined = f"{title} {text}".strip()
        lower = combined.lower()

        if not title or not any(kw in lower for kw in _KEYWORDS):
            return None

        created = post.get("created_utc")
        if isinstance(created, (int, float)) and created > 0:
            event_date = datetime.fromtimestamp(created, tz=timezone.utc).date()
        else:
            event_date = date.today()
        if cutoff is not None and event_date < cutoff:
            return None

        it_area = LatamJobsExtractor._classify_area(f" {lower} ", "General Tech")
        ai_related = it_area in ("AI/ML", "Generative AI") or LatamJobsExtractor._is_ai_related(f" {lower} ")
        source = f"reddit_{subreddit.lower()}"
        tail = f" | {url}" if url else ""

        if _LAYOFF_RE.search(lower):
            hc = _HEADCOUNT_RE.search(lower)
            val = float(hc.group(1)) if hc else 0.0
            return MarketSignal(
                event_date=event_date,
                source=source,
                country=country,
                it_area=it_area,
                signal_type="layoff",
                metric_value=val,
                metric_unit="headcount",
                ai_related=ai_related,
                ai_exposure_score=7 if ai_related else 4,
                raw_summary=f"{title}{tail}",
            )

        salary_usd = self._extract_monthly_usd(combined, country)
        if salary_usd is not None:
            return MarketSignal(
                event_date=event_date,
                source=source,
                country=country,
                it_area=it_area,
                signal_type="salary",
                metric_value=round(salary_usd, 2),
                metric_unit="usd",
                ai_related=ai_related,
                ai_exposure_score=8 if ai_related else 5,
                raw_summary=f"Referencia salarial en r/{subreddit}: {title}{tail}",
            )

        if _HIRING_RE.search(lower):
            return MarketSignal(
                event_date=event_date,
                source=source,
                country=country,
                it_area=it_area,
                signal_type="hiring_demand",
                metric_value=1.0,
                metric_unit="headcount",
                ai_related=ai_related,
                ai_exposure_score=8 if ai_related else 5,
                raw_summary=f"{title}{tail}",
            )

        return None

    def _extract_monthly_usd(self, text: str, country: str) -> float | None:
        rate = self._fx_per_usd.get(country, 1.0)

        m_usd = _USD_RE.search(text)
        if m_usd:
            val = float(m_usd.group(1).replace(",", "."))
            if m_usd.group(2):
                val *= 1000.0
            if val > 25_000:
                val /= 12.0
            if 300 <= val <= 25_000:
                return val

        if country == "CL":
            m_palos = _PALOS_RE.search(text)
            if m_palos:
                clp = float(m_palos.group(1).replace(",", ".")) * 1_000_000.0
                usd = clp / rate
                if 300 <= usd <= 25_000:
                    return usd
            m_lucas = _LUCAS_RE.search(text)
            if m_lucas:
                clp = float(m_lucas.group(1).replace(",", ".")) * 1_000.0
                usd = clp / rate
                if 300 <= usd <= 25_000:
                    return usd

        m_loc = _LOCAL_NUM_RE.search(text)
        if m_loc and rate > 1:
            raw = m_loc.group(1).lower().replace(" ", "")
            if raw.endswith("k"):
                local_val = float(raw[:-1]) * 1_000.0
            else:
                local_val = float(raw.replace(".", "").replace(",", ""))
            usd = local_val / rate
            if 300 <= usd <= 25_000:
                return usd

        return None
