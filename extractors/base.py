from abc import ABC, abstractmethod

from models.schemas import MarketSignal


class BaseExtractor(ABC):
    @abstractmethod
    def extract(self) -> list[MarketSignal]:
        pass
