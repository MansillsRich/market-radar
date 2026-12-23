# Plan de Rediseño UX/UI y Visualización — Market Radar (`design/ui-experiments`)

> **Instrucción para `agy`:** Trabaja sobre la rama `design/ui-experiments` (sin romper los endpoints de `api/server.py` ni la lógica real de datos en PostgreSQL). El objetivo es transformar el frontend actual (`frontend/index.html`, `frontend/styles.css`, `frontend/app.js`) para resolver la sobrecarga visual, las letras pequeñas, la monotonía de tarjetas y los gráficos estáticos/superpuestos, aprovechando **`frontend/echarts.min.js`** (ya incluido en el proyecto) y potenciando el motor 3D reactivo al mouse y al scroll.

---

## 1. Diagnóstico Visual (Problemas a corregir sí o sí)

1. **Letras demasiado pequeñas y baja jerarquía:** etiquetas, rangos `P10–P90`, barreras de entrada (`JR / MID / SR`) y nombres en barras *Butterfly* son difíciles de leer sin forzar la vista.
2. **Monotonía de formas y colores:** todas las secciones usan el mismo rectángulo oscuro con borde gris y los mismos acentos azul/verde repetidos; cuesta distinguir de un vistazo qué es un KPI, qué es un filtro, qué es una alerta y qué es una acción.
3. **Sobrecarga por pantalla (scroll infinito):** *Panorama 3D* apila 4 bloques densos (Hero + 4 Ángulos + Evolución 12M + 10 tarjetas de Áreas) y *Versus & Líquido* mezcla dos herramientas complejas juntas.
4. **Gráficos limitados y etiquetas superpuestas:** casi todo son líneas o barras horizontales simples; en *Tecnologías*, el cuadrante SVG amontona y pisa los nombres (`Go`, `FastAPI`, `SQL`, `Docker`, `Python`, etc.).
5. **Falta de tooltips flotantes ricos:** al pasar el mouse por gráficos o estadísticas, los números no emergen junto al cursor con contexto completo.
6. **Contraste en modo claro:** algunos textos secundarios y verdes claros pierden legibilidad sobre fondo blanco.

---

## 2. Ingeniería de Color y Sistema Visual (Design Tokens)

Aplicar una **paleta semántica con propósito** (no decorativa ni arcoíris caótico) y **3 niveles de superficie** para que el ojo identifique jerarquías en < 1 segundo:

### 2.1 Superficies y elevación
- **Modo Oscuro (default):**
  - Canvas base: `#07090F` (azul noche profundo, más cálido y legible que negro puro).
  - Superficie Nivel 1 (secciones/contenedores): `#0F1420` con borde `rgba(148, 163, 184, 0.14)`.
  - Superficie Nivel 2 (tarjetas interactivas / Bento): `#151C2C` con brillo superior sutil (`inset 0 1px 0 rgba(255,255,255,0.06)`).
  - Superficie Nivel 3 (tooltips flotantes / popovers / modales): `#1B2438` con `backdrop-filter: blur(18px)` y sombra profunda.
- **Modo Claro:**
  - Canvas base: `#F4F6FA` · Tarjetas: `#FFFFFF` con borde `#E2E8F0` y sombra suave (`0 4px 20px rgba(15, 23, 42, 0.06)`).
  - Texto primario: `#0F172A` · Secundario: `#475569` (garantizar contraste WCAG AA ≥ 4.5:1 en todos los badges y etiquetas).

### 2.2 Colores semánticos estrictos (cada color significa UNA cosa en toda la app)
- **Dinero / Salario / Crecimiento positivo:** Esmeralda `#10B981` (modo claro `#059669`).
- **Demanda / Volumen / Selección activa:** Azul Eléctrico `#3B82F6` (modo claro `#2563EB`).
- **IA / Automatización / Innovación:** Violeta Índigo `#8B5CF6` (modo claro `#7C3AED`).
- **Alerta / Barrera / Muestra pequeña / Seniority alto:** Ámbar `#F59E0B` (modo claro `#D97706`).
- **Contracción / Despidos / Brecha faltante (`✗`):** Coral/Rojo `#F43F5E` (modo claro `#E11D48`).

### 2.3 Identidad visual por Área TI (píldora con ícono + acento propio)
Asignar un micro-ícono SVG limpio y un tinte sutil a cada especialidad para diferenciarlas instantáneamente en tarjetas, ofertas y filtros:
- `Backend` (azul) · `Frontend` (cian) · `Data Engineering` (ámbar) · `AI/ML & GenAI` (violeta) · `DevOps/Cloud` (índigo) · `Cybersecurity` (coral) · `QA/Testing` (teal) · `IT Support` (slate).

---

## 3. Escala Tipográfica Legible (Adiós letras diminutas)

Actualizar `frontend/styles.css` con una escala generosa y respirable (`Plus Jakarta Sans` para títulos, `Inter` para lectura, `JetBrains Mono` con `tabular-nums` para cifras):

- **Hero H1:** `clamp(2.25rem, 4vw, 3.5rem)` (`line-height: 1.08`).
- **Títulos de sección (H2):** `1.75rem–2rem` (`28px–32px`, `font-weight: 700`).
- **Títulos de tarjeta (H3):** `1.125rem–1.25rem` (`18px–20px`, `font-weight: 600`).
- **Texto cuerpo / descripciones:** **`15px–16px`** (`line-height: 1.55`).
- **Etiquetas, filtros, badges y ejes de gráficos:** **mínimo `12.5px–13px`** (prohibido usar `9px`, `10px` o `11px` en texto informativo).
- **Cifras KPI protagonistas:** `1.85rem–2.75rem` (`30px–44px`, `font-weight: 700`).
- **Espaciado interno:** padding mínimo de `20px–24px` en tarjetas y `gap: 20px–24px` entre bloques para eliminar la sensación de amontonamiento.

---

## 4. División de Vistas y Layouts Variados (Bento Grid, no clones)

Reorganizar la navegación para que cada pantalla tenga **foco claro** y **menos scroll**, combinando distintas geometrías (tarjetas destacadas 2x1, paneles laterales, gráficos protagonistas y tablas limpias):

1. **Panorama 3D (con 2 sub-pestañas internas limpias):**
   - **Sub-tab A — Resumen Ejecutivo & 3D:** Hero 3D + **Bento Grid asimétrico** de los 4 Ángulos del Mercado (sin obligar a hacer clic en una lista lateral gris para ver los números clave) + gráfico de **Evolución 12M** grande y protagonista.
   - **Sub-tab B — Explorador de Áreas y Seniority:** Reemplazar las 10 cajas idénticas por un **selector interactivo (Vista Tarjetas Enriquecidas / Vista Tabla Comparativa ordenable)** donde cada área muestre un **mini donut de barrera (`JR/MID/SR`)** y una **barra de rango salarial `P10 — P50 — P90`** con marcadores visibles y hover interactivo.
2. **Ofertas & Pulso:**
   - Barra de filtros compacta y sticky con chips activos removibles en 1 clic.
   - Tarjetas de oferta en **grilla de 2 columnas** (en vez de 3 apretadas) con jerarquía inmediata:
     - **Arriba:** Área (con color/ícono) + Frescura (`Hace 2d`) + Modalidad (`Remoto`/`Híbrido`) + Botón Guardar.
     - **Centro:** Título en `18px` + Empresa + **Sueldo destacado en badge esmeralda grande** (o `Renta no publicada` discreto).
     - **Abajo:** Chips de stack + Pulso corporativo (`🟢 Expansión` / `🟡 Estable` / `🔴 Recortes`) + botón `Auditar →`.
3. **Tecnologías y Sueldos:**
   - Reemplazar el SVG estático por un **Bubble Chart interactivo en ECharts** con **resolución de colisiones (`labelLayout: { hideOverlap: true }`)**, tamaño de burbuja proporcional al volumen de ofertas, color por categoría y **zoom/pan suave**.
   - Debajo, **ranking compacto en tabla/tarjetas horizontales** con barra de demanda, mediana salarial y botón directo `"Ver ofertas con X"`.
4. **Versus & Líquido (separar en 2 sub-pestañas claras):**
   - **Sub-tab A — Comparador de Mercados (VS):** Escenarios A vs B con un **Radar Chart (ECharts)** comparando 5 ejes (Mediana, Techo P90, Demanda, Estabilidad IA, Volumen) + gráfico de barras divergentes con tipografía legible (`14px`) y brecha proyectada a 1 y 3 años.
   - **Sub-tab B — Calculadora de Sueldo Líquido Real:** Pantalla dedicada y respirable con inputs limpios a la izquierda y a la derecha un **gráfico Waterfall / Barras apiladas en ECharts** mostrando exactamente cuánto se va en AFP, Salud, Impuesto Único / Comisiones USD y cuánto llega líquido al bolsillo + indicador visual de **Breakeven**.
5. **Mi Perfil & Match:**
   - Layout 35% / 65% con mayor respiro: formulario lateral ordenado en pasos visuales (1. Rol y Experiencia, 2. Idioma y Modalidad, 3. Stack dinámico).
   - Panel derecho encabezado por un **Gauge semicircular (ECharts)** de competitividad/percentil salarial + tarjetas destacadas de **ROI de Aprendizaje** (mostrando `+X ofertas` y `+US$ Y` en grande) + lista de ofertas elegibles con anillos de Match y brechas `✓` / `✗` bien legibles.

---

## 5. Motor 3D Reactivo (Mouse + Scroll) y Tooltips Flotantes

### 5.1 3D vivo con mouse y desplazamiento
- Mantener el fondo Canvas a 60fps (degradados orgánicos más sutiles y elegantes, sin ruido visual).
- **Reacción al mouse:** tarjetas Hero y bloques Bento principales con inclinación 3D física suave (`requestAnimationFrame` + `lerp`), capas con `translateZ` real y reflejo especular que sigue al cursor (`radial-gradient` sobre el puntero).
- **Reacción al scroll:** efecto de profundidad y aparición escalonada ligada al desplazamiento (`IntersectionObserver` + `scroll` throttled con `requestAnimationFrame`) que inclina suavemente y eleva las tarjetas protagonistas al entrar en el viewport (respetando `prefers-reduced-motion`).

### 5.2 Tooltips flotantes interactivos en TODAS las estadísticas
- **Gráficos ECharts:** configurar `tooltip: { trigger: 'axis' | 'item', confine: true }` con diseño vidrio oscuro/claro personalizado mostrando fecha/categoría, valor exacto en USD y CLP, variación %, rango `P10–P90` y tamaño de muestra `n`.
- **KPIs, barras de seniority y tarjetas:** agregar un componente global de **Tooltip Flotante Inteligente** (que sigue al cursor o se ancla con flecha sin salirse de la pantalla) al hacer hover sobre cualquier número, barra de barrera `JR/MID/SR`, badge de pulso corporativo o puntaje `Opportunity Score`, explicando el número exacto y cómo se compone.

---

## 6. Criterios de Verificación antes de terminar

- [x] **Cero etiquetas superpuestas** en el gráfico de Tecnologías (verificado en Chile, LATAM y Global).
- [x] **Ningún texto informativo menor a `12.5px`** en toda la aplicación; body en `15px–16px`.
- [x] **Al menos 5 tipos de visualizaciones distintas en ECharts** funcionando con datos reales de PostgreSQL (Área/Línea 12M, Bubble Chart Tecnologías, Donut Barrera de Entrada, Radar/Barras Versus, Waterfall/Apilado Líquido Real y Gauge en Mi Perfil).
- [x] **Hover interactivo con tooltip flotante** verificado en todos los gráficos y KPIs clave.
- [x] **Modo Claro y Modo Oscuro** auditados sin textos borrosos ni falta de contraste.
- [x] **3D reactivo al mouse y al scroll** fluido a 60fps sin congelar ni solapar controles.
- [x] **Cero errores en consola** y todos los endpoints de `api/server.py` respondiendo `200 OK`.
