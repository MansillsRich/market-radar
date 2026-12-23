import os

import psycopg

from models.schemas import MarketSignal

_DEFAULT_DSN = "postgresql://market_radar:market_radar@localhost:5432/market_radar"

_INSERT_SQL = """
INSERT INTO market_signals (
    dedup_hash,
    event_date,
    source,
    country,
    it_area,
    signal_type,
    metric_value,
    metric_unit,
    ai_related,
    ai_exposure_score,
    raw_summary
) VALUES (
    %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s
)
ON CONFLICT (dedup_hash) DO NOTHING
"""


def save_signals(
    signals: list[MarketSignal], database_url: str | None = None
) -> int:
    if not signals:
        return 0

    dsn = database_url or os.getenv("DATABASE_URL", _DEFAULT_DSN)
    rows = [
        (
            s.dedup_hash,
            s.event_date,
            s.source,
            s.country,
            s.it_area,
            s.signal_type,
            s.metric_value,
            s.metric_unit,
            s.ai_related,
            s.ai_exposure_score,
            s.raw_summary,
        )
        for s in signals
    ]

    with psycopg.connect(dsn) as conn:
        with conn.cursor() as cur:
            cur.executemany(_INSERT_SQL, rows)
            inserted = cur.rowcount if cur.rowcount >= 0 else len(rows)
        conn.commit()

    return inserted
