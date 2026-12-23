import json
import logging
import os
from datetime import date

import requests
from pydantic import ValidationError

from models.schemas import MarketSignal

logger = logging.getLogger(__name__)

_SYSTEM_PROMPT = (
    "Extract labor/tech market signal from news into strict JSON. "
    "If irrelevant or lacking a concrete signal, return {\"relevant\": false}. "
    "Otherwise return JSON with keys: "
    "country (ISO-2 uppercase or 'GLOBAL'), "
    "it_area ('AI/ML'|'Generative AI'|'Data Engineering'|'Backend'|'Frontend'|"
    "'DevOps/Cloud'|'Cybersecurity'|'QA/Testing'|'IT Support'|'General Tech'), "
    "signal_type ('layoff'|'hiring_demand'|'salary'|'investment'), "
    "metric_value (float, 0 if unspecified), "
    "metric_unit ('percentage'|'headcount'|'usd'), "
    "ai_related (bool), "
    "ai_exposure_score (int 0-10 or null), "
    "raw_summary (concise 1-sentence summary)."
)


class LLMClassifier:
    def __init__(
        self,
        url: str | None = None,
        model: str | None = None,
        timeout: int = 30,
    ) -> None:
        self.url = url or os.getenv("OLLAMA_URL", "http://localhost:11434/api/chat")
        self.model = model or os.getenv("OLLAMA_MODEL", "qwen2.5:14b")
        self.timeout = timeout
        self.available = True
        self._warned_unavailable = False

    def classify(
        self, title: str, summary: str, source: str, event_date: date
    ) -> MarketSignal | None:
        if not self.available:
            return None

        payload = {
            "model": self.model,
            "format": "json",
            "stream": False,
            "messages": [
                {"role": "system", "content": _SYSTEM_PROMPT},
                {"role": "user", "content": f"Title: {title}\nSummary: {summary}"},
            ],
        }
        try:
            resp = requests.post(self.url, json=payload, timeout=self.timeout)
            resp.raise_for_status()
            content = resp.json()["message"]["content"]
            data = json.loads(content)
            if not isinstance(data, dict) or data.get("relevant") is False:
                return None

            data["event_date"] = event_date
            data["source"] = source
            return MarketSignal.model_validate(data)
        except requests.RequestException as exc:
            self.available = False
            if not self._warned_unavailable:
                self._warned_unavailable = True
                logger.warning(
                    "Ollama no disponible (%s); activando respaldo por reglas.", exc
                )
            return None
        except (KeyError, json.JSONDecodeError, ValidationError) as exc:
            logger.warning("LLM classification discarded (%s): %s", source, exc)
            return None
