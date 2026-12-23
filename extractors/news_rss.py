import logging
import re
from calendar import timegm
from datetime import date, datetime, timedelta, timezone

import feedparser

from extractors.base import BaseExtractor
from extractors.latam_jobs import LatamJobsExtractor
from models.schemas import MarketSignal
from processors.llm_classifier import LLMClassifier

logger = logging.getLogger(__name__)

_USD_MILLIONS_RE = re.compile(
    r"(?:US\$|\$|USD\s*)\s*([\d]+(?:[.,]\d+)?)\s*(?:m|mm|mn|millones|million|b|billion)\b",
    re.IGNORECASE,
)
_HEADCOUNT_RE = re.compile(
    r"\b([\d]{1,3}(?:[.,]\d{3})*|[\d]{2,5})\s*(?:jobs|roles|employees|workers|people|staff|personas|empleados)\b",
    re.IGNORECASE,
)


class NewsRSSExtractor(BaseExtractor):
    FEEDS: tuple[tuple[str, str], ...] = (
        ("techcrunch", "https://techcrunch.com/feed/"),
        ("the_verge", "https://www.theverge.com/rss/index.xml"),
        ("hacker_news", "https://hnrss.org/frontpage"),
    )
    KEYWORDS: tuple[str, ...] = (
        "layoff",
        "layoffs",
        "job cuts",
        "hiring",
        "ai investment",
        "funding",
        "data center",
        "raises",
    )

    def __init__(
        self,
        days_back: int | None = 90,
        classifier: LLMClassifier | None = None,
    ) -> None:
        self.days_back = days_back
        self.classifier = classifier or LLMClassifier()

    def extract(self) -> list[MarketSignal]:
        cutoff = (
            date.today() - timedelta(days=self.days_back)
            if self.days_back is not None
            else None
        )
        signals: list[MarketSignal] = []

        for source, url in self.FEEDS:
            try:
                parsed = feedparser.parse(url)
            except Exception as exc:
                logger.warning("Failed to parse feed %s: %s", source, exc)
                continue

            for entry in parsed.entries:
                title = str(entry.get("title", "")).strip()
                raw_desc = str(entry.get("summary", entry.get("description", "")))
                summary = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", raw_desc)).strip()
                link = str(entry.get("link", "")).strip()
                combined = f"{title} {summary}".lower()

                if not self._matches_keywords(combined):
                    continue
                if not LatamJobsExtractor._is_valid_tech_news(combined):
                    continue

                event_date = self._parse_date(entry)
                if cutoff is not None and event_date < cutoff:
                    continue

                signal: MarketSignal | None = None
                if self.classifier.available:
                    signal = self.classifier.classify(
                        title=title,
                        summary=summary,
                        source=f"rss_{source}",
                        event_date=event_date,
                    )
                if signal is None and not self.classifier.available:
                    signal = self._rule_based_classify(
                        title=title,
                        summary=summary,
                        link=link,
                        source=f"rss_{source}",
                        event_date=event_date,
                    )
                if signal is not None:
                    signals.append(signal)

        return signals

    def _matches_keywords(self, text: str) -> bool:
        return any(kw in text for kw in self.KEYWORDS)

    @staticmethod
    def _rule_based_classify(
        title: str,
        summary: str,
        link: str,
        source: str,
        event_date: date,
    ) -> MarketSignal | None:
        text = f"{title} {summary}"
        lower = text.lower()

        if any(k in lower for k in ("layoff", "layoffs", "job cuts", "despidos")):
            signal_type = "layoff"
            hc = _HEADCOUNT_RE.search(text)
            metric_value = float(hc.group(1).replace(".", "").replace(",", "")) if hc else 0.0
            metric_unit = "headcount"
        elif any(k in lower for k in ("funding", "raises", "ai investment", "data center", "series ")):
            signal_type = "investment"
            m = _USD_MILLIONS_RE.search(text)
            if m:
                num = float(m.group(1).replace(",", "."))
                mult = 1_000_000_000 if re.search(r"(?:b|billion)\b", m.group(0), re.IGNORECASE) else 1_000_000
                metric_value = round(num * mult, 2)
            else:
                metric_value = 0.0
            metric_unit = "usd"
        elif "hiring" in lower:
            signal_type = "hiring_demand"
            metric_value = 1.0
            metric_unit = "headcount"
        else:
            return None

        it_area = LatamJobsExtractor._classify_area(f" {lower} ", "General Tech")
        ai_related = it_area in ("AI/ML", "Generative AI") or LatamJobsExtractor._is_ai_related(f" {lower} ")
        country = LatamJobsExtractor._detect_country(lower)
        tail = f" | {link}" if link else ""

        return MarketSignal(
            event_date=event_date,
            source=source,
            country=country,
            it_area=it_area,
            signal_type=signal_type,
            metric_value=metric_value,
            metric_unit=metric_unit,
            ai_related=ai_related,
            ai_exposure_score=8 if ai_related else 4,
            raw_summary=f"{title}{tail}",
        )

    @staticmethod
    def _parse_date(entry: object) -> date:
        struct = getattr(entry, "published_parsed", None) or getattr(
            entry, "updated_parsed", None
        )
        if struct is not None:
            return datetime.fromtimestamp(timegm(struct), tz=timezone.utc).date()
        return date.today()
