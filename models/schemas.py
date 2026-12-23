import hashlib
import re
from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, Field, computed_field, field_validator

ITArea = Literal[
    "AI/ML",
    "Generative AI",
    "Data Engineering",
    "Backend",
    "Frontend",
    "DevOps/Cloud",
    "Cybersecurity",
    "QA/Testing",
    "IT Support",
    "General Tech",
]

SignalType = Literal["layoff", "hiring_demand", "salary", "investment"]
MetricUnit = Literal["percentage", "headcount", "usd"]

_ISO2_RE = re.compile(r"^[A-Z]{2}$")


class MarketSignal(BaseModel):
    event_date: date
    source: str
    country: str
    it_area: ITArea
    signal_type: SignalType
    metric_value: float
    metric_unit: MetricUnit
    ai_related: bool
    ai_exposure_score: Optional[int] = Field(default=None, ge=0, le=10)
    raw_summary: str

    @field_validator("country")
    @classmethod
    def validate_country(cls, v: str) -> str:
        code = v.strip().upper()
        if code != "GLOBAL" and not _ISO2_RE.match(code):
            raise ValueError(f"Invalid country code: {v!r}")
        return code

    @computed_field
    @property
    def dedup_hash(self) -> str:
        payload = (
            f"{self.source}|{self.event_date.isoformat()}|{self.country}"
            f"|{self.it_area}|{self.signal_type}|{self.raw_summary[:80]}"
        )
        return hashlib.sha256(payload.encode("utf-8")).hexdigest()
