import io
import logging
import re
from datetime import date, timedelta

import pandas as pd
import requests

from extractors.base import BaseExtractor
from models.schemas import ITArea, MarketSignal

logger = logging.getLogger(__name__)

_COUNTRY_MAP: dict[str, str] = {
    "united states": "US",
    "usa": "US",
    "u.s.": "US",
    "united kingdom": "GB",
    "uk": "GB",
    "canada": "CA",
    "germany": "DE",
    "france": "FR",
    "australia": "AU",
    "india": "IN",
    "sweden": "SE",
    "netherlands": "NL",
    "ireland": "IE",
    "israel": "IL",
    "japan": "JP",
    "south korea": "KR",
    "china": "CN",
    "singapore": "SG",
    "brazil": "BR",
    "brasil": "BR",
    "mexico": "MX",
    "méxico": "MX",
    "chile": "CL",
    "argentina": "AR",
    "colombia": "CO",
    "costa rica": "CR",
    "peru": "PE",
    "perú": "PE",
    "uruguay": "UY",
    "ecuador": "EC",
    "bolivia": "BO",
    "paraguay": "PY",
    "venezuela": "VE",
    "panama": "PA",
    "panamá": "PA",
    "guatemala": "GT",
    "dominican republic": "DO",
    "república dominicana": "DO",
    "el salvador": "SV",
    "honduras": "HN",
    "nicaragua": "NI",
    "spain": "ES",
    "italy": "IT",
    "switzerland": "CH",
    "poland": "PL",
    "finland": "FI",
    "norway": "NO",
    "denmark": "DK",
    "new zealand": "NZ",
    "estonia": "EE",
    "portugal": "PT",
    "austria": "AT",
    "belgium": "BE",
    "czech": "CZ",
    "philippines": "PH",
    "indonesia": "ID",
    "taiwan": "TW",
    "hong kong": "HK",
    "united arab emirates": "AE",
    "south africa": "ZA",
}

_AREA_RULES: tuple[tuple[ITArea, tuple[str, ...]], ...] = (
    ("Generative AI", ("generative ai", "genai", "llm", "foundation model")),
    ("AI/ML", ("artificial intelligence", "machine learning", "ai/ml", "mlops")),
    ("Data Engineering", ("data engineer", "data science", "analytics", "business intelligence")),
    ("Cybersecurity", ("cybersecurity", "security", "soc", "infosec")),
    ("DevOps/Cloud", ("devops", "cloud", "infrastructure", "sre", "platform")),
    ("QA/Testing", ("qa", "quality assurance", "testing", "test engineer")),
    ("IT Support", ("help desk", "it support", "service desk", "technical support", "customer support")),
    ("Frontend", ("frontend", "front-end", "ui/ux", "web developer")),
    ("Backend", ("backend", "back-end", "software engineering", "engineering", "developer", "r&d")),
)

_NUM_RE = re.compile(r"[\d,]+")


class LayoffsExtractor(BaseExtractor):
    REGISTER_URL = "https://ailayoffs.org/api/register.csv"

    def __init__(self, days_back: int | None = 90, timeout: int = 30) -> None:
        self.days_back = days_back
        self.timeout = timeout

    def extract(self) -> list[MarketSignal]:
        cutoff = (
            date.today() - timedelta(days=self.days_back)
            if self.days_back is not None
            else None
        )
        resp = requests.get(self.REGISTER_URL, timeout=self.timeout)
        resp.raise_for_status()

        df = pd.read_csv(io.StringIO(resp.content.decode("utf-8-sig")))
        if "Date" not in df.columns or "Company" not in df.columns:
            raise ValueError(f"Unexpected columns in layoffs register: {list(df.columns)}")

        df["parsed_date"] = pd.to_datetime(df["Date"], errors="coerce").dt.date
        df = df.dropna(subset=["parsed_date"])
        if cutoff is not None:
            df = df[df["parsed_date"] >= cutoff]

        signals: list[MarketSignal] = []
        for _, row in df.iterrows():
            kind = str(row.get("Kind", "")).strip().lower()
            headcount = self._extract_headcount(row)
            if headcount is None or headcount <= 0:
                continue
            if kind and "statement" in kind and headcount <= 0:
                continue

            company = str(row.get("Company", "Unknown")).strip()
            sector = str(row.get("Sector", "")).strip()
            country_raw = str(row.get("Country", "")).strip()
            functions = str(row.get("Functions", "")).strip()
            job_families = str(row.get("Job families", "")).strip()
            attribution = str(row.get("Attribution", "")).strip().lower()

            country = self._normalize_country(country_raw)
            it_area = self._classify_area(f"{job_families} {functions} {sector}")
            ai_related, exposure = self._classify_ai_attribution(attribution)

            detail = job_families if job_families and job_families.lower() != "nan" else sector
            summary = (
                f"{company} ({detail or 'Tech'}) layoff: {int(headcount)} roles "
                f"[{attribution or 'unspecified'}]"
            )[:300]

            signals.append(
                MarketSignal(
                    event_date=row["parsed_date"],
                    source="ailayoffs_register",
                    country=country,
                    it_area=it_area,
                    signal_type="layoff",
                    metric_value=float(headcount),
                    metric_unit="headcount",
                    ai_related=ai_related,
                    ai_exposure_score=exposure,
                    raw_summary=summary,
                )
            )

        return signals

    @staticmethod
    def _extract_headcount(row: pd.Series) -> float | None:
        for col in ("Roles counted", "Roles reported (not counted)"):
            val = row.get(col)
            if pd.isna(val):
                continue
            if isinstance(val, (int, float)):
                if val > 0:
                    return float(val)
                continue
            match = _NUM_RE.search(str(val))
            if match:
                num = float(match.group(0).replace(",", ""))
                if num > 0:
                    return num
        return None

    @staticmethod
    def _normalize_country(raw: str) -> str:
        lower = raw.lower().strip()
        if not lower or lower == "nan":
            return "GLOBAL"
        primary = lower.split("(")[0].split(",")[0].strip()
        if primary in _COUNTRY_MAP:
            return _COUNTRY_MAP[primary]
        for name, code in _COUNTRY_MAP.items():
            if name in lower:
                return code
        if len(primary) == 2 and primary.isalpha():
            return primary.upper()
        return "GLOBAL"

    @staticmethod
    def _classify_area(text: str) -> ITArea:
        lower = text.lower()
        for area, keywords in _AREA_RULES:
            if any(kw in lower for kw in keywords):
                return area
        return "General Tech"

    @staticmethod
    def _classify_ai_attribution(attribution: str) -> tuple[bool, int]:
        if attribution == "explicit":
            return True, 9
        if attribution == "mixed":
            return True, 7
        if attribution == "blamed":
            return False, 4
        return False, 3
