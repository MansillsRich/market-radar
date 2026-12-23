#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

if [[ ! -x ".venv/bin/uvicorn" ]]; then
  echo "Error: no se encontró .venv/bin/uvicorn. Instala dependencias con:"
  echo "  .venv/bin/pip install -r requirements.txt"
  exit 1
fi

HOST="${MARKET_RADAR_HOST:-127.0.0.1}"
PORT="${MARKET_RADAR_PORT:-8000}"

echo "=================================================="
echo "  Market Radar · Dashboard Chile y Latinoamérica"
echo "  Abre en tu navegador: http://localhost:${PORT}"
echo "  Detener servidor: Ctrl + C"
echo "=================================================="

exec .venv/bin/uvicorn api.server:app --host "$HOST" --port "$PORT"
