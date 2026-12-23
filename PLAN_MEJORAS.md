# Plan de Mejoras — Market Radar (Hoja de Ruta para `agy`)

> **Instrucción para el agente:** Ejecuta las Fases 1, 2, 3 y 4 en orden sobre este repositorio (`market-radar/`). Mantén intacta la estética visual **Fintech Corporativo 3D** (modo oscuro obsidiana/grafito por defecto + toggle claro, Canvas 60fps, motor 3D, tipografía `Plus Jakarta Sans` + `Inter` + `JetBrains Mono`) y conserva 100% operativos los endpoints actuales de `api/server.py` y el contrato `MarketSignal` de `models/schemas.py`. Marca cada tarea completada (`[x]`) solo después de verificarla.

---

## Fase 1: Coherencia del Motor de Perfil, Match y ROI (`frontend/index.html`, `frontend/app.js`, `api/server.py`)

Resolver las incoherencias detectadas en la vista **Mi Perfil & Match** (recomendaciones cruzadas entre áreas, sobrevaloración de ofertas Senior para perfiles Mid/Junior y falta de variables críticas del mercado chileno/LATAM).

- [x] **1.1 Fórmula ponderada y estricta de Margen de Aceptación (`Match %`)**
  - Reemplazar el cálculo basado solo en coincidencia de keywords por una fórmula ponderada y auditable (0–100%):
    - **40% Coincidencia de Área / Especialidad:** `1.0` si coincide exactamente, `0.5` si es área adyacente (ej. Backend ↔ DevOps/Cloud o Data Engineering ↔ AI/ML), `0.15` si es área distinta (ej. Backend ↔ Ciberseguridad o Frontend).
    - **35% Coincidencia de Stack Técnico:** proporción ponderada de tecnologías requeridas por la oferta que el usuario domina.
    - **15% Ajuste de Seniority:** `1.0` si cumple o supera el nivel requerido; penalización progresiva fuerte si la oferta exige más nivel (ej. perfil Mid postulando a Senior/Staff recibe tope máximo de 65–70% salvo match técnico sobresaliente; Junior a Senior tope 45%).
    - **10% Modalidad + Idioma Inglés:** penalizar si la oferta es remota en USD / internacional y exige inglés B2/C1 pero el usuario declara A1–B1, o si la modalidad presencial/híbrida no coincide con la preferencia del usuario.
- [x] **1.2 Coherencia en "ROI de Aprendizaje" (Siguiente Mejor Paso)**
  - Filtrar las tecnologías candidatas del ROI para que pertenezcan **exclusivamente al área elegida por el usuario** (o áreas complementarias directas definidas en un mapa de adyacencia).
  - Prohibido recomendar skills de otra especialidad (ej. nunca recomendar `React` a alguien de `Desarrollo Backend` o `Pentesting` a `Frontend`).
  - Calcular el impacto marginal real contra las ofertas activas en PostgreSQL: cuántas ofertas nuevas se desbloquean y cuánto sube el match/mediana salarial al incorporar esa tecnología.
- [x] **1.3 Brechas explícitas en cada tarjeta de oferta (`✓` vs `✗`)**
  - Mostrar al lado de las coincidencias en verde (`✓ Python`, `✓ AWS`) los requisitos faltantes en ámbar/rojo (ej. `✗ Docker`, `✗ Exige Senior (5+ años)`, `✗ Inglés B2+`, `✗ Área: Ciberseguridad`), para que el porcentaje de aceptación sea completamente transparente.

---

## Fase 2: Perfiles Completos, Títulos, Tecnologías Dinámicas e Inglés (`frontend/index.html`, `frontend/app.js`, `api/server.py`)

Ampliar la granularidad del perfil de usuario para que refleje la realidad del mercado TI chileno, LATAM y global.

- [x] **2.1 Catálogo ampliado de Títulos y Formación Académica**
  - Reemplazar el selector actual (limitado a Técnico / Ingeniero) por un catálogo completo:
    - `Técnico en Informática / Programación`
    - `Analista Programador`
    - `Analista de Datos / Business Intelligence`
    - `Ingeniero en Informática / Computación / Software`
    - `Ingeniero Civil Industrial / Matemático / Estadístico`
    - `Ciencias de la Computación (Licenciatura)`
    - `Magíster / Postgrado en Datos, IA o TI`
    - `Bootcamp / Autodidacta con Portafolio`
    - `Certificaciones Cloud / Seguridad (AWS, Azure, GCP, CompTIA)`
- [x] **2.2 Tecnologías dinámicas según Área TI seleccionada**
  - Al cambiar el área en **Mi Perfil**, actualizar automáticamente el set de píldoras de tecnologías sugeridas (manteniendo opción de búsqueda/agregar skill adicional):
    - **Backend:** `Python`, `Java`, `Node.js`, `Go`, `C# / .NET`, `FastAPI`, `Spring Boot`, `PostgreSQL`, `Redis`, `Docker`, `AWS`, `Microservicios`, `GraphQL`, `REST API`.
    - **Frontend:** `TypeScript`, `JavaScript`, `React`, `Next.js`, `Vue`, `Angular`, `Tailwind CSS`, `HTML/CSS`, `Testing (Jest/Playwright)`, `Figma`, `GraphQL`.
    - **Data Engineering / Analytics:** `SQL`, `Python`, `Spark`, `Airflow`, `dbt`, `Power BI`, `Tableau`, `Snowflake`, `BigQuery`, `Databricks`, `AWS/GCP`, `ETL`.
    - **AI / ML / GenAI:** `Python`, `PyTorch`, `TensorFlow`, `Scikit-learn`, `LLMs / RAG`, `LangChain`, `Hugging Face`, `MLOps`, `FastAPI`, `Vector DBs`, `AWS SageMaker`.
    - **DevOps / Cloud:** `AWS`, `Azure`, `GCP`, `Docker`, `Kubernetes`, `Terraform`, `CI/CD (GitHub Actions)`, `Linux`, `Prometheus/Grafana`, `Ansible`, `Python/Bash`.
    - **Cybersecurity:** `SIEM`, `SOC`, `Pentesting`, `OWASP`, `Cloud Security (IAM)`, `DevSecOps`, `ISO 27001`, `Zero Trust`, `Python`, `Linux`, `Redes/Firewalls`.
    - **QA / Testing:** `Selenium`, `Playwright`, `Cypress`, `Postman`, `JUnit/Pytest`, `CI/CD`, `Performance Testing (JMeter/k6)`, `SQL`, `API Testing`.
    - **IT Support / SysAdmin:** `Linux`, `Windows Server`, `Active Directory`, `Redes TCP/IP`, `Help Desk / ITIL`, `Cloud M365/Google Workspace`, `Bash/PowerShell`, `Virtualización`.
- [x] **2.3 Selector de Nivel de Inglés y Preferencia de Modalidad**
  - Agregar al formulario de perfil:
    - **Nivel de Inglés:** `Básico (A1–A2)`, `Intermedio (B1)`, `Avanzado Conversacional (B2)`, `Fluido / Bilingüe (C1–C2)`.
    - **Modalidad buscada:** `Cualquiera`, `100% Remoto`, `Híbrido`, `Presencial`.
  - Reflejar el impacto del inglés B2/C1 en el sueldo estimado (desbloqueando acceso al tramo remoto USD en LATAM/Global) y en el filtrado/ranking de ofertas.

---

## Fase 3: Ampliación del Volumen y Cobertura de Ofertas Chile / LATAM (`extractors/`, `main.py`, `api/server.py`)

Aumentar la representatividad estadística de Chile y LATAM (actualmente `n` bajo en algunas áreas de Chile) y mejorar el filtrado de vigencia.

- [x] **3.1 Nuevas fuentes de ofertas con volumen real en Chile y LATAM**
  - Extender `extractors/latam_jobs.py` (o crear extractores modulares heredando de `BaseExtractor`) para incorporar al menos **2 nuevas fuentes abiertas o de API gratuita** enfocadas en Chile/LATAM sin romper GetOnBoard ni `global_jobs.py`:
    - Feeds/APIs abiertas de empleo TI (por ejemplo, **Adzuna API** si hay credenciales opcionales en `.env`, **Jooble API**, feeds públicos de **Remotive / Arbeitnow / Himalayas / WeWorkRemotely** filtrados por `LATAM` / `Worldwide` / `Americas`, y scrapers/feeds públicos ligeros de portales chilenos como **ChileTrabajos** o **Trabajando / Laborum** si son accesibles sin CAPTCHA).
  - Normalizar cada oferta al esquema `MarketSignal` (`signal_type="hiring_demand"` o `"salary"` cuando publique renta explícita), extrayendo en `raw_summary` o metadatos: título, empresa, país ISO-2, modalidad (`Remoto`/`Híbrido`/`Presencial`), nivel de inglés requerido si aparece y URL original.
  - Integrar los nuevos extractores en `main.py` dentro del bloque `try/except` por extractor y verificar deduplicación (`ON CONFLICT (dedup_hash) DO NOTHING`).
- [x] **3.2 Frescura y vigencia de ofertas**
  - Mostrar en cada tarjeta de oferta una etiqueta clara de antigüedad (`Hoy`, `Hace 2 días`, `Hace 1 semana`, `Hace 3 semanas`) calculada desde `event_date`.
  - Agregar filtro de frescura en la vista **Ofertas & Pulso** (`Últimos 7 días`, `Últimos 30 días` por defecto, `Últimos 90 días`).
  - Marcar visualmente como **"Puede estar expirada"** (o excluir del ranking principal de Match) las ofertas con más de 45 días de antigüedad.
- [x] **3.3 Extracción mejorada de modalidad y ubicación en `api/server.py`**
  - Clasificar en el backend (`Remoto`, `Híbrido`, `Presencial`, `No especificado`) y ciudad/país real para que los filtros de modalidad y ubicación en el frontend funcionen con datos reales de PostgreSQL.

---

## Fase 4: Confianza Externa, Metodología y Limpieza del Proyecto (`frontend/`, `api/server.py`)

Pulir los detalles clave para que cualquier usuario externo o reclutador confíe en los datos y la plataforma se sienta terminada.

- [x] **4.1 Modal discreto "¿Cómo se calculan estos datos?" (Metodología)**
  - Agregar un botón discreto `Metodología` en la barra superior o pie de sección que abra un modal limpio (estilo vidrio/grafito) explicando en formato conciso:
    1. Fuentes activas y frecuencia de actualización (con conteo real desde `/api/status`).
    2. Cómo se calculan las bandas `P10 · Mediana (P50) · P90` y el umbral mínimo (`n >= 3` muestras para evitar sesgos).
    3. Cómo se calcula el `opportunity_score` (`-100` a `+100`) y la fórmula ponderada del **Margen de Aceptación**.
    4. Regla de limpieza de outliers y conversión USD/CLP.
- [x] **4.2 Estados vacíos y advertencias de muestra pequeña**
  - Si una combinación `(región, área)` tiene `n < 3` muestras salariales, mostrar explícitamente `"Muestra insuficiente (n=X)"` en lugar de `0`, `NaN` o medianas distorsionadas.
  - Cuando `3 <= n < 10`, mostrar un indicador discreto de confianza baja (`Muestra pequeña · n=X`).
- [x] **4.3 Limpieza menor de archivos**
  - Eliminar el archivo duplicado `frontend/design_reference.html.html` (conservar solo `frontend/design_reference.html` si se requiere como referencia).

---

## Criterios de Aceptación y Verificación Final

Antes de dar el plan por terminado, ejecutar y confirmar:

1. **Pipeline ELT:** correr `.venv/bin/python main.py --skip-llm --days-back 90` dos veces seguidas verificando aumento de cobertura en Chile/LATAM y `0` duplicados en la segunda corrida.
2. **Backend FastAPI:** levantar `uvicorn api.server:app --reload` y validar `200 OK` en `/api/status`, `/api/trends`, `/api/signals`, `/api/history`, `/api/skills`, `/api/seniority` y `/api/search`.
3. **Prueba funcional de coherencia (Mi Perfil & Match):**
   - Configurar perfil: `Chile` · `Desarrollo Backend` · `Mid (3 años)` · `Analista Programador` · `Inglés B2` · `Python, AWS, PostgreSQL`.
   - Confirmar que el **ROI de Aprendizaje** recomienda solo tecnologías Backend/Cloud (ej. `Docker`, `Kubernetes`, `FastAPI`, `Go`) y **nunca** `React` ni skills de otras áreas.
   - Confirmar que ofertas `Senior` o de otra área (`Ciberseguridad`) muestran un Match coherentemente menor y listan las brechas en rojo/ámbar (`✗`).
4. **Consola y UI:** cero errores en DevTools, etiquetas de frescura visibles en todas las ofertas, modal de Metodología operativo y sin solapamientos en modo claro ni oscuro.
