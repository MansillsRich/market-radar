import io
import logging
from datetime import date, timedelta

import pandas as pd
import requests

from extractors.base import BaseExtractor
from models.schemas import ITArea, MarketSignal

logger = logging.getLogger(__name__)


class IndeedHiringLabExtractor(BaseExtractor):
    BASE_URL = "https://raw.githubusercontent.com/hiring-lab/ai-tracker/main"
    FILES: tuple[tuple[str, ITArea], ...] = (
        ("AI_posting.csv", "AI/ML"),
        ("GenAI_posting.csv", "Generative AI"),
    )

    def __init__(self, days_back: int | None = 90, timeout: int = 30) -> None:
        self.days_back = days_back
        self.timeout = timeout

    def extract(self) -> list[MarketSignal]:
        cutoff = (
            date.today() - timedelta(days=self.days_back)
            if self.days_back is not None
            else None
        )
        signals: list[MarketSignal] = []

        for filename, it_area in self.FILES:
            try:
                signals.extend(self._extract_file(filename, it_area, cutoff))
            except Exception as exc:
                logger.warning("Skipping %s: %s", filename, exc)

        return signals

    def _extract_file(
        self, filename: str, it_area: ITArea, cutoff: date | None
    ) -> list[MarketSignal]:
        url = f"{self.BASE_URL}/{filename}"
        resp = requests.get(url, timeout=self.timeout)
        resp.raise_for_status()

        df = pd.read_csv(io.StringIO(resp.text))
        share_col = self._find_share_column(list(df.columns))
        country_col = "jobcountry" if "jobcountry" in df.columns else "country"
        if "date" not in df.columns or country_col not in df.columns:
            raise ValueError(f"Unexpected columns in {filename}: {list(df.columns)}")

        df["date"] = pd.to_datetime(df["date"], errors="coerce").dt.date
        df[share_col] = pd.to_numeric(df[share_col], errors="coerce")
        df = df.dropna(subset=["date", country_col, share_col])

        if cutoff is not None:
            df = df[df["date"] >= cutoff]

        results: list[MarketSignal] = []
        for row in df.itertuples(index=False):
            event_date = getattr(row, "date")
            country = str(getattr(row, country_col)).strip().upper()
            val = float(getattr(row, share_col))
            results.append(
                MarketSignal(
                    event_date=event_date,
                    source="indeed_hiring_lab",
                    country=country,
                    it_area=it_area,
                    signal_type="hiring_demand",
                    metric_value=round(val, 4),
                    metric_unit="percentage",
                    ai_related=True,
                    ai_exposure_score=10,
                    raw_summary=(
                        f"Indeed Hiring Lab {it_area} share of job postings "
                        f"in {country}: {val:.4f}%"
                    ),
                )
            )
        return results

    @staticmethod
    def _find_share_column(columns: list[str]) -> str:
        for col in columns:
            if "_share" in col.lower():
                return col
        for col in columns:
            if "share" in col.lower():
                return col
        raise ValueError(f"No share column found in {columns}")
