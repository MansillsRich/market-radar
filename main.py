import argparse
import logging
from typing import Any

from dotenv import load_dotenv

from extractors.base import BaseExtractor
from extractors.global_jobs import GlobalJobsExtractor
from extractors.hiring_lab import IndeedHiringLabExtractor
from extractors.latam_extra import LatamExtraJobsExtractor
from extractors.latam_jobs import LatamJobsExtractor
from extractors.layoffs import LayoffsExtractor
from extractors.news_rss import NewsRSSExtractor
from extractors.reddit_latam import RedditLatamExtractor
from extractors.salary_surveys import SalarySurveysExtractor
from models.schemas import MarketSignal
from processors.aggregator import format_report, get_area_trends
from storage.db import save_signals

logger = logging.getLogger(__name__)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Pipeline ELT de Market Radar")
    parser.add_argument("--days-back", type=int, default=90)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--skip-llm", action="store_true")
    parser.add_argument("--include-reddit", action="store_true")
    parser.add_argument("--report", action="store_true")
    return parser.parse_args()


def run_pipeline(
    days_back: int = 90,
    dry_run: bool = False,
    skip_llm: bool = False,
    include_reddit: bool = False,
) -> dict[str, Any]:
    extractors: list[BaseExtractor] = [
        IndeedHiringLabExtractor(days_back=days_back),
        LayoffsExtractor(days_back=days_back),
        LatamJobsExtractor(days_back=days_back),
        LatamExtraJobsExtractor(days_back=days_back),
        GlobalJobsExtractor(days_back=days_back),
        SalarySurveysExtractor(days_back=days_back),
    ]
    if include_reddit:
        extractors.append(RedditLatamExtractor(days_back=days_back))
    if not skip_llm:
        extractors.append(NewsRSSExtractor(days_back=days_back))

    signals: list[MarketSignal] = []
    by_extractor: dict[str, int] = {}
    errors: list[str] = []

    for extractor in extractors:
        name = extractor.__class__.__name__
        try:
            batch = extractor.extract()
            by_extractor[name] = len(batch)
            logger.info("%s extrajo %d señales", name, len(batch))
            signals.extend(batch)
        except Exception as exc:
            msg = f"{name} falló: {exc}"
            errors.append(msg)
            by_extractor[name] = 0
            logger.error(msg)

    inserted = 0
    if not dry_run and signals:
        inserted = save_signals(signals)
        logger.info(
            "Guardadas %d señales nuevas (de %d extraídas)",
            inserted,
            len(signals),
        )

    return {
        "extracted": len(signals),
        "inserted": inserted,
        "by_extractor": by_extractor,
        "errors": errors,
        "signals": signals,
    }


def run() -> None:
    load_dotenv()
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )
    args = parse_args()

    if args.report:
        win = args.days_back if args.days_back in (30, 90, 180, 365) else 90
        trends = get_area_trends(window_days=win)
        print(format_report(trends, window_days=win))
        return

    result = run_pipeline(
        days_back=args.days_back,
        dry_run=args.dry_run,
        skip_llm=args.skip_llm,
        include_reddit=args.include_reddit,
    )
    if args.dry_run:
        signals: list[MarketSignal] = result["signals"]
        print(f"Total señales: {len(signals)}")
        if signals:
            print(signals[0].model_dump_json(indent=2))


if __name__ == "__main__":
    run()
