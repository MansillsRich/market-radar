# market-radar

Modular Python 3.11+ ELT pipeline tracking AI's impact on tech jobs, layoffs, investment, and salaries.

## Setup
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
docker compose up -d
```

## Usage
```bash
python main.py --dry-run --skip-llm --days-back 90
python main.py --days-back 30
```

Flags: `--days-back` (default `90`), `--dry-run` (no DB writes), `--skip-llm` (skip RSS/Ollama).
Metabase runs at `http://localhost:3000` backed by PostgreSQL 16 (`market_signals`, `daily_area_scores`).
