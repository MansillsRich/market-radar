# Market Radar — Terminal de Inteligencia Laboral TI

`Python 3.11+` · `FastAPI` · `PostgreSQL 16` · `Docker Compose` · `GitHub Actions`

Plataforma modular de **inteligencia del mercado laboral TI** enfocada en **Chile, Latinoamérica y el mercado global**. Combina un pipeline ELT automatizado en Python, almacenamiento analítico deduplicado en PostgreSQL 16, API REST en FastAPI y una interfaz web interactiva estilo terminal fintech 3D para analizar demanda, sueldos, despidos ligados a IA y encaje de perfil profesional.

---

## Qué resuelve

- **Panorama 3D y Tendencias (30d / 12M):** evolución de demanda por área TI, bandas salariales (`P10 · Mediana · P90`), impacto de despidos ligados a IA y `opportunity_score` normalizado (`-100` a `+100`).
- **Ofertas Laborales y Pulso Corporativo:** exploración filtrable por región (`Chile`, `LATAM`, `Global`), área y modalidad, cruzada con señales de inversión y recortes recientes.
- **Radar de Tecnologías y Sueldos:** cuadrante demanda vs. mediana salarial por stack y país.
- **Comparador Versus + Sueldo Líquido Real:** comparación lado a lado entre mercados y calculadora de ingreso neto (**contrato local Chile** con AFP/salud/impuesto único vs. **contractor remoto en USD** con punto de equilibrio).
- **Simulador de Perfil & Match:** estimación salarial, margen de aceptación por oferta, ROI de aprendizaje y ficha de negociación copiable.

---

## Arquitectura

```mermaid
flowchart LR
    A["Extractores<br/>(Hiring Lab, Layoffs, LATAM/Global Jobs, RSS, Surveys)"] --> B["Contrato Pydantic<br/>MarketSignal + dedup_hash"]
    B --> C["PostgreSQL 16<br/>market_signals + area_trends_30d"]
    C --> D["FastAPI<br/>api/server.py"]
    C --> E["CLI Report<br/>main.py --report"]
    C --> F["Metabase<br/>localhost:3000"]
    D --> G["Frontend 3D<br/>localhost:8000"]
```

### Fuentes de datos integradas

| Módulo | Fuente / Cobertura | Tipo de señal |
| :--- | :--- | :--- |
| `extractors/hiring_lab.py` | Indeed Hiring Lab AI Tracker | `hiring_demand` |
| `extractors/layoffs.py` | Registro abierto de despidos IA (`ailayoffs.org`) | `layoff` |
| `extractors/latam_jobs.py` | Ofertas tecnológicas Chile & LATAM | `hiring_demand` / `salary` |
| `extractors/global_jobs.py` | Ofertas remotas globales | `hiring_demand` / `salary` |
| `extractors/salary_surveys.py` | Encuestas salariales abiertas | `salary` |
| `extractors/reddit_latam.py` | Discusiones de mercado y renta en comunidades LATAM | `salary` / `hiring_demand` |
| `extractors/news_rss.py` | TechCrunch, The Verge, Hacker News (+ clasificador Ollama opcional) | `investment` / `layoff` |

---

## Estructura del proyecto

```text
market-radar/
├── api/
│   └── server.py              # API REST FastAPI + servicio del frontend y control Docker/pipeline
├── extractors/                # Extractores modulares (heredan de BaseExtractor)
├── frontend/                  # Interfaz web Fintech 3D (HTML/CSS/JS + ECharts)
├── models/
│   └── schemas.py             # Contrato único MarketSignal + SHA-256 dedup_hash
├── processors/
│   ├── aggregator.py          # Vista SQL area_trends_30d, opportunity_score y tabla CLI
│   ├── analytics.py           # Analítica de tendencias, skills y seniority
│   └── llm_classifier.py      # Clasificador opcional con Ollama
├── storage/
│   ├── db.py                  # Persistencia idempotente (ON CONFLICT DO NOTHING)
│   └── init.sql               # Tablas, índices y vistas SQL
├── .github/workflows/
│   └── daily_radar.yml        # Automatización diaria (06:00 UTC) + workflow_dispatch
├── docker-compose.yml         # PostgreSQL 16 + Metabase
├── main.py                    # Punto de entrada CLI del pipeline ELT y --report
├── start_radar.sh             # Script de arranque rápido del servidor local
└── PLAN_MEJORAS.md            # Hoja de ruta activa de mejoras
```

---

## Inicio rápido

### 1. Entorno y dependencias

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

### 2. Base de datos (Docker)

```bash
docker compose up -d postgres
until docker compose exec -T postgres pg_isready -U market_radar -d market_radar; do sleep 1; done
```

### 3. Ejecutar el pipeline ELT y reporte en terminal

```bash
# Prueba sin escribir en base de datos
python main.py --dry-run --skip-llm --days-back 90

# Carga real en PostgreSQL (idempotente vía dedup_hash)
python main.py --skip-llm --days-back 90

# Reporte de áreas TI en crecimiento vs. contracción (últimos 30 días)
python main.py --report
```

> Si tienes un servidor **Ollama** local configurado en `.env` (`OLLAMA_URL`, `OLLAMA_MODEL`), omite `--skip-llm` para activar también la clasificación de noticias RSS.

### 4. Levantar la plataforma web

```bash
./start_radar.sh
```

- **Dashboard Web:** `http://localhost:8000`
- **Documentación API (Swagger):** `http://localhost:8000/docs`
- **Metabase (opcional):** `docker compose up -d metabase` → `http://localhost:3000`

---

## Estrategia de ramas (Git)

Para mantener `main` siempre estable y desplegable:

| Rama | Propósito |
| :--- | :--- |
| `main` | Versión estable y verificada del proyecto |
| `develop` | Integración previa antes de pasar cambios a `main` |
| `feat/plan-mejoras` | Implementación de las fases definidas en [`PLAN_MEJORAS.md`](./PLAN_MEJORAS.md) |
| `design/ui-experiments` | Pruebas de diseño, animaciones 3D y variaciones de interfaz sin afectar `main` |

---

## Automatización diaria

El flujo `.github/workflows/daily_radar.yml` se ejecuta automáticamente cada día a las `06:00 UTC` (y manualmente vía `workflow_dispatch`). Configura estos secretos en **Settings → Secrets and variables → Actions**:

- `DATABASE_URL` *(requerido)*: cadena de conexión PostgreSQL.
- `OLLAMA_URL` y `OLLAMA_MODEL` *(opcionales)*: si no se definen, el workflow ejecuta automáticamente con `--skip-llm`.

---

## Hoja de ruta

Consulta [`PLAN_MEJORAS.md`](./PLAN_MEJORAS.md) para ver el detalle de las próximas fases: motor ponderado de Match y ROI por especialidad, catálogo ampliado de títulos e inglés, nuevas fuentes de ofertas para Chile/LATAM y modal de metodología.
