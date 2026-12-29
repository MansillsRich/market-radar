#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

if [[ ! -x ".venv/bin/uvicorn" ]]; then
  echo "Error: no se encontró .venv/bin/uvicorn. Instala dependencias con:"
  echo "  .venv/bin/pip install -r requirements.txt"
  exit 1
fi

export PATH="/usr/local/bin:/opt/homebrew/bin:/Applications/Docker.app/Contents/Resources/bin:$PATH"

pg_ready() {
  .venv/bin/python -c "import socket; s = socket.socket(); s.settimeout(0.5); raise SystemExit(0 if s.connect_ex(('127.0.0.1', 5432)) == 0 else 1)"
}

if ! pg_ready; then
  echo "PostgreSQL no está escuchando en 127.0.0.1:5432."
  if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
    echo "Iniciando servicio 'postgres' con Docker Compose..."
    docker compose up -d postgres
    for _ in $(seq 1 20); do
      if docker compose exec -T postgres pg_isready -U market_radar -d market_radar >/dev/null 2>&1; then
        echo "PostgreSQL listo."
        break
      fi
      sleep 1
    done
  else
    echo "Aviso: Docker Desktop no está activo. Abre Docker Desktop y ejecuta 'docker compose up -d postgres'"
    echo "       (o usa el botón 'Sistema' en la interfaz web) para habilitar los datos reales."
  fi
fi

HOST="${MARKET_RADAR_HOST:-127.0.0.1}"
PORT="${MARKET_RADAR_PORT:-8000}"

echo "=================================================="
echo "  Market Radar · Dashboard Chile y Latinoamérica"
echo "  Abre en tu navegador: http://localhost:${PORT}"
echo "  Detener servidor: Ctrl + C"
echo "=================================================="

exec .venv/bin/uvicorn api.server:app --host "$HOST" --port "$PORT"
