(() => {
  'use strict';

  // ===================== CONSTANTES & ESTADO GLOBAL =====================
  const IT_AREAS = [
    { code: 'DevOps/Cloud', label: 'DevOps y Nube' },
    { code: 'AI/ML', label: 'IA y Machine Learning' },
    { code: 'Generative AI', label: 'IA Generativa' },
    { code: 'Backend', label: 'Desarrollo Backend' },
    { code: 'Data Engineering', label: 'Ingeniería de Datos' },
    { code: 'Cybersecurity', label: 'Ciberseguridad' },
    { code: 'Frontend', label: 'Desarrollo Frontend y Móvil' },
    { code: 'QA/Testing', label: 'QA y Pruebas' },
    { code: 'IT Support', label: 'Soporte TI' },
    { code: 'General Tech', label: 'Tecnología General' },
  ];

  const AREA_SKILLS_MAP = {
    'Backend': [
      'Python', 'Java', 'Node.js', 'Go', 'C# / .NET', 'FastAPI',
      'Spring Boot', 'PostgreSQL', 'Redis', 'Docker', 'AWS',
      'Microservicios', 'GraphQL', 'REST API',
    ],
    'Frontend': [
      'TypeScript', 'JavaScript', 'React', 'Next.js', 'Vue', 'Angular',
      'Tailwind CSS', 'HTML/CSS', 'Testing (Jest/Playwright)', 'Figma', 'GraphQL',
    ],
    'Data Engineering': [
      'SQL', 'Python', 'Spark', 'Airflow', 'dbt', 'Power BI',
      'Tableau', 'Snowflake', 'BigQuery', 'Databricks', 'AWS/GCP', 'ETL',
    ],
    'AI/ML': [
      'Python', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'LLM / IA',
      'LangChain', 'Hugging Face', 'MLOps', 'FastAPI', 'Vector DBs', 'AWS SageMaker',
    ],
    'Generative AI': [
      'Python', 'LLM / IA', 'LangChain', 'PyTorch', 'Hugging Face',
      'MLOps', 'FastAPI', 'Vector DBs', 'AWS SageMaker', 'Docker',
    ],
    'DevOps/Cloud': [
      'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform',
      'CI/CD (GitHub Actions)', 'Linux', 'Prometheus/Grafana', 'Ansible', 'Python',
    ],
    'Cybersecurity': [
      'SIEM', 'SOC', 'Pentesting', 'OWASP', 'Cloud Security (IAM)',
      'DevSecOps', 'ISO 27001', 'Zero Trust', 'Python', 'Linux', 'Redes/Firewalls',
    ],
    'QA/Testing': [
      'Selenium', 'Playwright', 'Cypress', 'Postman', 'JUnit/Pytest',
      'CI/CD (GitHub Actions)', 'Performance Testing (JMeter/k6)', 'SQL', 'API Testing',
    ],
    'IT Support': [
      'Linux', 'Windows Server', 'Active Directory', 'Redes TCP/IP',
      'Help Desk / ITIL', 'Cloud M365/Google Workspace', 'Bash/PowerShell', 'Virtualización',
    ],
    'General Tech': [
      'Python', 'SQL', 'AWS', 'Docker', 'JavaScript', 'TypeScript',
      'React', 'Linux', 'LLM / IA', 'REST API',
    ],
  };

  const ALL_SKILLS = [...new Set(Object.values(AREA_SKILLS_MAP).flat())];

  const AREA_ADJACENCY = {
    'Backend': ['DevOps/Cloud', 'Data Engineering'],
    'Frontend': ['QA/Testing'],
    'Data Engineering': ['AI/ML', 'Generative AI', 'Backend'],
    'AI/ML': ['Generative AI', 'Data Engineering'],
    'Generative AI': ['AI/ML', 'Data Engineering'],
    'DevOps/Cloud': ['Backend', 'Cybersecurity', 'IT Support'],
    'Cybersecurity': ['DevOps/Cloud', 'IT Support'],
    'QA/Testing': ['Backend', 'Frontend'],
    'IT Support': ['DevOps/Cloud', 'Cybersecurity'],
    'General Tech': ['Backend', 'Frontend', 'Data Engineering', 'DevOps/Cloud'],
  };

  const SKILL_EQUIV = {
    'LLMs / RAG': ['LLM / IA'],
    'LLM / IA': ['LLMs / RAG'],
    'AWS/GCP': ['AWS', 'GCP'],
    'AWS': ['AWS/GCP'],
    'GCP': ['AWS/GCP'],
    'Python/Bash': ['Python', 'Bash/PowerShell'],
    'Testing (Jest/Playwright)': ['Playwright', 'Cypress'],
    'Playwright': ['Testing (Jest/Playwright)'],
  };

  const DEGREE_BONUS = {
    'Técnico en Informática / Programación': -0.02,
    'Analista Programador': 0.0,
    'Analista de Datos / Business Intelligence': 0.0,
    'Ingeniero en Informática / Computación / Software': 0.04,
    'Ingeniero Civil Industrial / Matemático / Estadístico': 0.04,
    'Ciencias de la Computación (Licenciatura)': 0.04,
    'Magíster / Postgrado en Datos, IA o TI': 0.08,
    'Bootcamp / Autodidacta con Portafolio': -0.03,
    'Certificaciones Cloud / Seguridad (AWS, Azure, GCP, CompTIA)': 0.05,
  };

  const ENG_LABELS = {
    A1: 'Básico (A1–A2)',
    B1: 'Intermedio (B1)',
    B2: 'Avanzado Conversacional (B2)',
    C1: 'Fluido / Bilingüe (C1–C2)',
  };

  const REG_LABEL = {
    chile: 'Chile',
    latam: 'LATAM',
    global: 'Global',
  };

  let currency = 'USD';
  let currentView = 'panorama';
  let heroReg = 'chile';
  let histMetric = 'salary';
  let expReg = 'chile';
  let expLvl = 'all';
  let jobReg = 'all';
  let onlySaved = false;
  let techReg = 'chile';
  let statusData = null;
  let pipelinePollTimer = null;
  let toastTimer = null;
  let userSkills = new Set(['Python', 'AWS', 'PostgreSQL']);
  let lastProfileArea = 'Backend';
  let lastProfileSummary = null;
  let currentJobs = [];
  let cachedOffersForProfile = {};

  let savedJobs = {};
  try {
    savedJobs = JSON.parse(localStorage.getItem('mr_saved_jobs') || '{}');
  } catch {
    savedJobs = {};
  }

  const apiCache = new Map();

  // ===================== HELPERS =====================
  const $ = (id) => document.getElementById(id);

  function getFx() {
    const inp = $('liq-fx');
    const val = inp ? Number(inp.value) : 950;
    return Number.isFinite(val) && val > 100 ? val : 950;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    if (!url) return null;
    try {
      const u = new URL(url);
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.href;
    } catch {
      return null;
    }
    return null;
  }

  function fmtNum(n) {
    const v = Number(n);
    if (!Number.isFinite(v)) return '—';
    return Math.round(v).toLocaleString('es-CL');
  }

  function fmtMoney(usd, signed = false) {
    if (usd === null || usd === undefined || !Number.isFinite(Number(usd))) {
      return 'Muestra insuficiente';
    }
    const val = Number(usd);
    const sign = signed ? (val >= 0 ? '+' : '-') : (val < 0 ? '-' : '');
    const abs = Math.abs(val);
    if (currency === 'CLP') {
      const clp = Math.round((abs * getFx()) / 1000) * 1000;
      return `${sign}$${clp.toLocaleString('es-CL')}`;
    }
    return `${sign}US$ ${Math.round(abs).toLocaleString('es-CL')}`;
  }

  function fmtCLP(clp, signed = false) {
    const val = Number(clp) || 0;
    const sign = signed ? (val >= 0 ? '+' : '-') : (val < 0 ? '-' : '');
    return `${sign}$${Math.round(Math.abs(val)).toLocaleString('es-CL')}`;
  }

  const SHORT_AREA = {
    'DevOps/Cloud': 'DevOps',
    'AI/ML': 'IA/ML',
    'Generative AI': 'GenAI',
    'Backend': 'Backend',
    'Data Engineering': 'Datos',
    'Cybersecurity': 'Ciber',
    'Frontend': 'Frontend',
    'QA/Testing': 'QA',
    'IT Support': 'Soporte',
    'General Tech': 'General',
  };

  function areaLabel(code) {
    const f = IT_AREAS.find((a) => a.code === code);
    return f ? f.label : code;
  }

  function areaShort(code, fallback = '') {
    return SHORT_AREA[code] || (fallback || areaLabel(code)).split(' ')[0];
  }

  function saveStorage() {
    try {
      localStorage.setItem('mr_saved_jobs', JSON.stringify(savedJobs));
    } catch {}
  }

  async function apiGet(url, force = false) {
    if (!force && apiCache.has(url)) return apiCache.get(url);
    const resp = await fetch(url);
    if (!resp.ok) {
      let detail = `Error HTTP ${resp.status}`;
      try {
        const j = await resp.json();
        if (j?.detail) detail = j.detail;
      } catch {}
      throw new Error(detail);
    }
    const data = await resp.json();
    apiCache.set(url, data);
    return data;
  }

  function clearCache() {
    apiCache.clear();
    cachedOffersForProfile = {};
  }

  function populateAreaSelects() {
    const histSel = $('hist-area');
    histSel.innerHTML = [
      '<option value="all">Todas las áreas TI</option>',
      ...IT_AREAS.map((a) => `<option value="${esc(a.code)}">${esc(a.label)}</option>`),
    ].join('');

    const jobSel = $('job-area');
    jobSel.innerHTML = [
      '<option value="all">Todas las áreas TI</option>',
      ...IT_AREAS.map((a) => `<option value="${esc(a.code)}">${esc(a.label)}</option>`),
    ].join('');

    const vsOpts = IT_AREAS.map((a) => `<option value="${esc(a.code)}">${esc(a.label)}</option>`).join('');
    $('va-area').innerHTML = vsOpts;
    $('vb-area').innerHTML = vsOpts;
    $('va-area').value = 'Backend';
    $('vb-area').value = 'Backend';

    const pSel = $('p-area');
    pSel.innerHTML = vsOpts;
    pSel.value = 'Backend';
  }

  // ===================== TOAST & SISTEMA POPOVER =====================
  function hideToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    $('sys-toast').classList.remove('is-open');
  }

  function showToast(message, kind = 'ok', showLogsBtn = false, autoHide = true) {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    const dot = $('toast-dot');
    dot.className = 'h-2 w-2 rounded-full shrink-0 ' + (
      kind === 'error' ? 'bg-rose-500' : kind === 'warn' ? 'bg-amber-400' : 'bg-emerald-400'
    );
    $('toast-msg').textContent = message;
    $('toast-logs-btn').classList.toggle('hidden', !showLogsBtn);
    $('sys-toast').classList.add('is-open');
    if (autoHide) {
      toastTimer = setTimeout(hideToast, 5200);
    }
  }

  function setSystemPopover(open) {
    const pop = $('sys-popover');
    $('sys-btn').setAttribute('aria-expanded', String(open));
    pop.setAttribute('aria-hidden', String(!open));
    pop.classList.toggle('is-open', open);
  }

  function applyStatus(st) {
    statusData = st;
    const isRunning = Boolean(st?.pipeline?.running);
    const ok = Boolean(st?.db_connected);

    const dotCls = isRunning
      ? 'bg-amber-400'
      : ok
      ? 'bg-emerald-400'
      : 'bg-rose-500';
    $('sys-dot').className = `live-dot h-1.5 w-1.5 rounded-full ${dotCls}`;
    $('pop-dot').className = `h-2.5 w-2.5 rounded-full shrink-0 ${dotCls}`;

    $('sys-count').textContent = ok ? `${fmtNum(st.total_signals)}` : 'OFF';
    $('pop-title').textContent = isRunning
      ? 'Recolectando datos…'
      : ok
      ? 'PostgreSQL activo'
      : st?.docker_running
      ? 'PostgreSQL detenido'
      : 'Docker Desktop detenido';

    const upd = st?.last_updated
      ? new Date(st.last_updated).toLocaleString('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
      : 'sin registros';
    $('pop-sub').textContent = ok
      ? `Actualizado: ${upd}`
      : st?.docker_error || 'Usa Encender Docker para iniciar.';

    $('pop-total').textContent = ok ? fmtNum(st.total_signals) : '—';
    $('pop-cl').textContent = ok ? fmtNum(st.chile_signals) : '—';
    $('pop-src').textContent = ok ? String(st.source_count || 0) : '—';

    $('btn-docker-start').disabled = ok;
    $('btn-docker-stop').disabled = !ok;
    $('btn-pipeline-run').disabled = !ok || isRunning;
    $('btn-pipeline-run').textContent = isRunning ? 'Recolectando…' : 'Actualizar datos ahora';

    const logs = st?.pipeline?.logs || [];
    if (logs.length > 0) {
      $('sys-logs-wrap').classList.remove('hidden');
      $('sys-logs').textContent = logs.join('\n');
      $('sys-logs').scrollTop = $('sys-logs').scrollHeight;
      $('sys-log-state').textContent = isRunning ? 'ACTIVO' : st?.pipeline?.error ? 'ERROR' : 'LISTO';
    }

    if (ok) {
      $('hero-stat-sources').textContent = `${st.source_count} APIs`;
      $('angle-nav-sources-sub').textContent = `${st.source_count} fuentes reales`;
      $('angle4-title').textContent = `Convergencia de ${st.source_count} Fuentes Reales`;
      $('angle4-footer').textContent = `PostgreSQL · ${fmtNum(st.total_signals)} señales`;
      $('footer-meta').textContent = `${fmtNum(st.total_signals)} señales reales · ${st.source_count} fuentes · 1 USD = ${getFx()} CLP`;
      renderAngle4Sources(st);
    }

    if (isRunning) startPipelinePolling();
  }

  async function loadStatus() {
    try {
      const resp = await fetch('/api/status');
      const st = await resp.json();
      applyStatus(st);
      return st;
    } catch {
      $('sys-dot').className = 'h-1.5 w-1.5 rounded-full bg-rose-500';
      $('sys-count').textContent = 'ERR';
      $('pop-title').textContent = 'API no disponible';
      return null;
    }
  }

  function startPipelinePolling() {
    if (pipelinePollTimer) return;
    pipelinePollTimer = setInterval(async () => {
      try {
        const resp = await fetch('/api/pipeline/status');
        const p = await resp.json();
        const logs = p.logs || [];
        if (logs.length > 0) {
          $('sys-logs-wrap').classList.remove('hidden');
          $('sys-logs').textContent = logs.join('\n');
          $('sys-logs').scrollTop = $('sys-logs').scrollHeight;
        }
        if (!p.running) {
          clearInterval(pipelinePollTimer);
          pipelinePollTimer = null;
          $('sys-log-state').textContent = p.error ? 'ERROR' : 'LISTO';
          if (p.error) {
            showToast(`Error en recolección: ${p.error}`, 'error', true, false);
          } else {
            const ins = p.last_result?.inserted ?? 0;
            const ext = p.last_result?.extracted ?? 0;
            showToast(`Recolección lista: ${fmtNum(ext)} revisadas · ${fmtNum(ins)} nuevas.`, 'ok', true, true);
          }
          clearCache();
          await loadStatus();
          refreshActiveView();
        }
      } catch {
        clearInterval(pipelinePollTimer);
        pipelinePollTimer = null;
      }
    }, 1800);
  }

  // ===================== NAVEGACIÓN, TEMA & MONEDA =====================
  function switchView(v) {
    currentView = v;
    document.querySelectorAll('.view-panel').forEach((p) => p.classList.toggle('active', p.id === `view-${v}`));
    document.querySelectorAll('.nav-tab').forEach((b) => {
      const active = b.dataset.nav === v;
      b.className = active
        ? 'nav-tab shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#09090B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#09090B] transition-colors cursor-pointer'
        : 'nav-tab shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--ink-2)] hover:text-[var(--ink-1)] transition-colors cursor-pointer';
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    refreshActiveView();
  }

  function refreshActiveView() {
    if (currentView === 'panorama') {
      renderHero(heroReg);
      renderAngles();
      renderHistory();
      renderExplorer();
    } else if (currentView === 'ofertas') {
      renderJobs();
    } else if (currentView === 'tecnologias') {
      renderTechs();
    } else if (currentView === 'versus') {
      renderVersus();
      updateLiquido();
    } else if (currentView === 'perfil') {
      renderProfile();
    }
  }

  function syncCurrUI() {
    document.querySelectorAll('.curr-btn').forEach((b) => {
      const active = b.dataset.curr === currency;
      b.className = active
        ? 'curr-btn px-2 py-1 rounded-md font-semibold bg-[#09090B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#09090B] transition-all cursor-pointer'
        : 'curr-btn px-2 py-1 rounded-md text-[var(--ink-2)] transition-all cursor-pointer';
    });
  }

  // ===================== VISTA 1: HERO 3D =====================
  function buildSparkPath(values, width = 320, height = 72, padTop = 8, padBot = 10) {
    if (!values.length) return { line: '', area: '', dotY: 36 };
    const minV = Math.min(...values);
    const maxV = Math.max(...values);
    const span = Math.max(maxV - minV, 1);
    const step = values.length > 1 ? width / (values.length - 1) : width;
    const pts = values.map((v, i) => {
      const x = i * step;
      const y = (height - padBot) - ((v - minV) / span) * (height - padTop - padBot);
      return [x, y];
    });
    const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    const area = `${line} L${width} ${height} L0 ${height} Z`;
    return { line, area, dotY: pts[pts.length - 1][1] };
  }

  async function renderHero(reg) {
    heroReg = reg;
    document.querySelectorAll('.hero-reg-btn').forEach((b) => {
      const active = b.dataset.heroReg === reg;
      b.className = active
        ? 'hero-reg-btn px-2.5 py-1 rounded-md bg-[var(--bg-card)] text-[var(--ink-1)] font-semibold shadow-sm transition-all cursor-pointer'
        : 'hero-reg-btn px-2.5 py-1 rounded-md text-[var(--ink-2)] transition-all cursor-pointer';
    });

    try {
      const [tr, hist] = await Promise.all([
        apiGet(`/api/trends?region=${encodeURIComponent(reg)}&window_days=90`),
        apiGet(`/api/history?region=${encodeURIComponent(reg)}&area=all&months=12`),
      ]);
      if (heroReg !== reg) return;

      const summaries = tr.area_summary || [];
      const leader = summaries[0] || tr.kpis?.top_growth_area;
      const band = tr.region_salary_band || {};

      if (leader) {
        const scoreVal = Number(leader.opportunity_score ?? leader.score ?? 0);
        const demPct = Number(leader.demand_pct_change ?? 0);
        const shortName = areaShort(leader.it_area, leader.it_area_es);
        $('hero-kpi-area').textContent = leader.it_area_es || '—';
        $('hero-kpi-score').textContent = `Puntaje ${scoreVal >= 0 ? '+' : ''}${scoreVal.toFixed(1)}`;
        $('hero-float-growth').textContent = `${shortName} ${demPct >= 0 ? '+' : ''}${demPct.toFixed(0)}%`;
      } else {
        $('hero-kpi-area').textContent = 'Sin datos';
        $('hero-kpi-score').textContent = '—';
        $('hero-float-growth').textContent = 'Sin variación';
      }

      if (band && !band.insufficient_sample && band.p50 !== null) {
        const compactRange = currency === 'CLP'
          ? `${fmtMoney(band.p10)} – ${fmtMoney(band.p90).replace('$', '')}`
          : `US$ ${Math.round(band.p10).toLocaleString('es-CL')} – ${Math.round(band.p90).toLocaleString('es-CL')}`;
        $('hero-kpi-range').textContent = compactRange;
        $('hero-kpi-range').className = 'font-mono font-bold text-[13px] sm:text-sm block mt-1 tabular text-blue-500 dark:text-blue-400 whitespace-nowrap';
        $('hero-kpi-samples').textContent = `${fmtNum(band.samples)} muestras reales`;
        $('hero-float-med').textContent = `${fmtMoney(band.p50)}/mes`;
        $('hero-stat-p50').textContent = fmtMoney(band.p50);
      } else {
        $('hero-kpi-range').textContent = 'Muestra insuficiente';
        $('hero-kpi-samples').textContent = `n=${band.samples || 0} (<3 muestras)`;
        $('hero-float-med').textContent = 'Muestra insuf.';
        $('hero-stat-p50').textContent = 'P50';
      }

      const series = hist.series || [];
      const vols = series.map((s) => Number(s.offer_volume || 0));
      const { line, area, dotY } = buildSparkPath(vols);
      $('hero-line-path').setAttribute('d', line);
      $('hero-area-path').setAttribute('d', area);
      $('hero-line-dot').setAttribute('cy', dotY.toFixed(1));
      const pChg = hist.period_offer_pct_change;
      const firstVol = vols.find((v) => v > 0) || 0;
      const lastVol = vols[vols.length - 1] || 0;
      if (pChg !== null && pChg !== undefined && Math.abs(pChg) <= 400) {
        $('hero-trend-delta').textContent = `${pChg >= 0 ? '+' : ''}${pChg.toFixed(1)}% 12m`;
      } else {
        $('hero-trend-delta').textContent = `${fmtNum(firstVol)} → ${fmtNum(lastVol)} ofertas`;
      }
      $('hero-trend-delta').className = `font-semibold tabular ${(pChg ?? 0) >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}`;

      const withSal = summaries.filter((s) => !s.insufficient_sample && s.median_salary !== null).slice(0, 3);
      if (!withSal.length) {
        $('hero-bars').innerHTML = '<p class="text-xs font-mono text-[var(--ink-3)] text-center py-2">Muestra insuficiente (&lt;3) para bandas salariales.</p>';
      } else {
        const maxScale = Math.max(...withSal.map((x) => Number(x.p90_salary || x.median_salary || 1))) * 1.08;
        $('hero-bars').innerHTML = withSal.map((r) => {
          const l = (r.p10_salary / maxScale) * 100;
          const w = Math.max(4, ((r.p90_salary - r.p10_salary) / maxScale) * 100);
          const m = (r.median_salary / maxScale) * 100;
          return `
            <div>
              <div class="flex justify-between text-xs font-medium mb-1">
                <span class="truncate pr-2">${esc(r.it_area_es)}</span>
                <span class="font-mono font-semibold tabular shrink-0">${fmtMoney(r.median_salary)}</span>
              </div>
              <div class="relative h-2 rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div class="bar-smooth absolute top-0 h-full rounded-full bg-blue-500/35" style="left:${l.toFixed(1)}%;width:${w.toFixed(1)}%"></div>
                <div class="bar-smooth absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-1 rounded-full bg-blue-400" style="left:${m.toFixed(1)}%"></div>
              </div>
            </div>
          `;
        }).join('');
      }
    } catch (err) {
      $('hero-kpi-area').textContent = 'BD detenida';
      $('hero-bars').innerHTML = `<p class="text-xs font-mono text-rose-400">${esc(err.message)}</p>`;
    }
  }

  // ===================== VISTA 1: 4 ÁNGULOS 3D =====================
  const ANGLE_CAM = [{ rx: 3, ry: -7 }, { rx: 2, ry: 7 }, { rx: -4, ry: -5 }, { rx: 0, ry: 0 }];
  let tARx = 3, tARy = -7, cARx = 3, cARy = -7;

  function setAngle(idx) {
    tARx = ANGLE_CAM[idx].rx;
    tARy = ANGLE_CAM[idx].ry;
    document.querySelectorAll('.angle-view').forEach((v, i) => v.classList.toggle('is-active', i === idx));
    document.querySelectorAll('.angle-nav').forEach((n, i) => {
      n.classList.toggle('ring-2', i === idx);
      n.classList.toggle('ring-blue-500/60', i === idx);
      n.style.opacity = i === idx ? '1' : '0.62';
    });
  }

  function renderAngle4Sources(st) {
    const top6 = (st?.by_source || []).slice(0, 6);
    if (!top6.length) {
      $('angle4-sources').innerHTML = '<p class="col-span-full text-xs text-[var(--ink-3)]">Sin fuentes registradas.</p>';
      return;
    }
    const tones = ['text-emerald-500 dark:text-emerald-400', 'text-blue-500 dark:text-blue-400', '', '', '', 'text-rose-500 dark:text-rose-400'];
    $('angle4-sources').innerHTML = top6.map((s, idx) => `
      <div class="p-3 rounded-xl f-subtle">
        <span class="block text-[10px] text-[var(--ink-3)] truncate">${esc(s.source_es)}</span>
        <span class="text-sm font-bold tabular ${tones[idx] || ''}">${fmtNum(s.count)}</span>
      </div>
    `).join('');
  }

  async function renderAngles() {
    try {
      const [regTr, glob365] = await Promise.all([
        apiGet(`/api/trends?region=${encodeURIComponent(heroReg)}&window_days=90`),
        apiGet('/api/trends?region=global&window_days=365'),
      ]);

      // Ángulo 01: top 4 áreas por crecimiento de demanda 90d
      $('angle1-reg-badge').textContent = REG_LABEL[heroReg];
      const topDem = [...(regTr.area_summary || [])]
        .filter((x) => x.demand_signals > 0)
        .sort((a, b) => b.demand_pct_change - a.demand_pct_change || b.demand_signals - a.demand_signals)
        .slice(0, 4);
      const maxD = Math.max(10, ...topDem.map((x) => Math.abs(x.demand_pct_change)));
      $('angle1-bars').innerHTML = topDem.length
        ? topDem.map((x, idx) => {
          const pct = x.demand_pct_change;
          const w = Math.max(8, Math.min(100, (Math.abs(pct) / maxD) * 100));
          const col = pct < 0 ? 'bg-rose-500' : idx === 0 ? 'bg-blue-500' : idx === 1 ? 'bg-emerald-500' : 'bg-blue-500/75';
          const txtCol = pct < 0 ? 'text-rose-400' : idx === 1 ? 'text-emerald-400' : 'text-blue-400';
          return `
            <div>
              <div class="flex justify-between text-xs font-medium mb-1">
                <span>${esc(x.it_area_es)} <span class="text-[10px] font-mono text-[var(--ink-3)]">(${x.offer_count || x.demand_signals})</span></span>
                <span class="font-mono ${txtCol} font-semibold tabular">${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%</span>
              </div>
              <div class="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div class="bar-smooth h-full rounded-full ${col}" style="width:${w.toFixed(1)}%"></div>
              </div>
            </div>
          `;
        }).join('')
        : '<p class="text-xs text-[var(--ink-3)]">Sin datos suficientes en esta región.</p>';

      const highConf = (regTr.area_summary || []).filter((x) => x.sample_confidence === 'alta').length;
      $('angle1-conf').textContent = `Alta conf.: ${highConf} áreas`;

      // Ángulo 02: Bandas P10·P50·P90
      $('angle2-unit-badge').textContent = currency === 'CLP' ? 'CLP / mes' : 'USD / mes';
      const bandAreas = [...(regTr.area_summary || [])]
        .filter((x) => !x.insufficient_sample && x.median_salary !== null)
        .sort((a, b) => b.salary_samples - a.salary_samples)
        .slice(0, 2);
      if (bandAreas.length) {
        const maxScale = Math.max(...bandAreas.map((x) => x.p90_salary)) * 1.1;
        $('angle-bands-box').innerHTML = bandAreas.map((it, idx) => {
          const col = idx === 0 ? 'bg-emerald-500' : 'bg-blue-500';
          const colSoft = idx === 0 ? 'bg-emerald-500/30' : 'bg-blue-500/30';
          return `
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1.5">
                <span class="truncate pr-2">${esc(it.it_area_es)} <span class="font-mono text-[10px] ${it.small_sample ? 'text-amber-500 dark:text-amber-400' : 'text-[var(--ink-3)]'}">(${it.small_sample ? `Muestra pequeña · n=${it.salary_samples}` : `n=${it.salary_samples}`})</span></span>
                <span class="font-mono tabular shrink-0">${fmtMoney(it.median_salary)}</span>
              </div>
              <div class="relative h-2 rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div class="absolute top-0 h-full rounded-full ${colSoft}" style="left:${(it.p10_salary / maxScale * 100).toFixed(1)}%;width:${Math.max(4, (it.p90_salary - it.p10_salary) / maxScale * 100).toFixed(1)}%"></div>
                <div class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-1.5 rounded-full ${col}" style="left:${(it.median_salary / maxScale * 100).toFixed(1)}%"></div>
              </div>
              <div class="flex justify-between font-mono text-[10px] text-[var(--ink-3)] mt-1 tabular">
                <span>P10: ${fmtMoney(it.p10_salary)}</span>
                <span>P90: ${fmtMoney(it.p90_salary)}</span>
              </div>
            </div>
          `;
        }).join('');
      } else {
        $('angle-bands-box').innerHTML = '<p class="text-xs font-mono text-[var(--ink-3)] py-4">Muestra insuficiente (&lt;3) para calcular percentiles.</p>';
      }

      const rb = regTr.region_salary_band || {};
      if (!rb.insufficient_sample && rb.p50 !== null) {
        $('angle2-avg').textContent = `Prom ${fmtMoney(rb.avg)}`;
        $('angle2-med').textContent = `Mediana P50 ${fmtMoney(rb.p50)}`;
      } else {
        $('angle2-avg').textContent = 'Prom —';
        $('angle2-med').textContent = 'Muestra insuficiente';
      }

      // Ángulo 03: Expansión vs Contracción global 365d
      const gSum = glob365.area_summary || [];
      const topG = [...gSum].sort((a, b) => b.opportunity_score - a.opportunity_score)[0];
      const aiLayoffs = statusData?.ai_layoffs_365d ?? gSum.reduce((a, b) => a + b.ai_layoffs, 0);
      const topL = [...gSum].filter((x) => x.ai_layoffs > 0).sort((a, b) => b.ai_layoffs - a.ai_layoffs)[0];

      if (topG) {
        $('angle3-growth-val').textContent = `${topG.opportunity_score >= 0 ? '+' : ''}${topG.opportunity_score.toFixed(1)}`;
        $('angle3-growth-sub').textContent = `${topG.it_area_es} (${fmtNum(topG.demand_signals)} señales)`;
      }
      $('angle3-layoff-val').textContent = fmtNum(aiLayoffs);
      $('angle3-layoff-sub').textContent = topL ? `Mayor: ${topL.it_area_es}` : 'Sin recortes IA';

      const pos = [...gSum].filter((x) => x.opportunity_score > 0).sort((a, b) => b.opportunity_score - a.opportunity_score).slice(0, 2);
      const neg = [...gSum].filter((x) => x.opportunity_score < 0).sort((a, b) => a.opportunity_score - b.opportunity_score).slice(0, 2);
      const svgRows = ['<line x1="160" y1="0" x2="160" y2="62" stroke="currentColor" stroke-opacity="0.22"/>'];
      pos.forEach((p, i) => {
        const w = Math.max(12, (Math.min(100, p.opportunity_score) / 100) * 145);
        const y = 4 + i * 14;
        svgRows.push(`<rect x="164" y="${y}" width="${w.toFixed(1)}" height="9" rx="3" fill="${i === 0 ? '#10B981' : '#3B82F6'}"/>`);
        svgRows.push(`<text x="156" y="${y + 8}" text-anchor="end" fill="currentColor" fill-opacity="0.55" font-size="8.5" font-family="JetBrains Mono">${esc(p.it_area_es.split(' ')[0])}</text>`);
      });
      neg.forEach((n, i) => {
        const w = Math.max(12, (Math.min(100, Math.abs(n.opportunity_score)) / 100) * 145);
        const y = 34 + i * 14;
        svgRows.push(`<rect x="${(156 - w).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="9" rx="3" fill="#F43F5E" fill-opacity="${i === 0 ? '0.95' : '0.65'}"/>`);
        svgRows.push(`<text x="164" y="${y + 8}" fill="currentColor" fill-opacity="0.55" font-size="8.5" font-family="JetBrains Mono">${esc(n.it_area_es.split(' ')[0])}</text>`);
      });
      $('angle3-svg').innerHTML = svgRows.join('');
    } catch {}
  }

  // ===================== VISTA 1: EVOLUCIÓN HISTÓRICA 12M =====================
  async function renderHistory() {
    const reg = $('hist-region').value;
    const area = $('hist-area').value;

    document.querySelectorAll('.hmetric-btn').forEach((b) => {
      const active = b.dataset.hmetric === histMetric;
      b.className = active
        ? 'hmetric-btn px-3 py-1.5 rounded-md bg-[var(--bg-card)] text-[var(--ink-1)] font-semibold shadow-sm transition-all cursor-pointer'
        : 'hmetric-btn px-3 py-1.5 rounded-md text-[var(--ink-2)] transition-all cursor-pointer';
    });

    try {
      const data = await apiGet(`/api/history?region=${encodeURIComponent(reg)}&area=${encodeURIComponent(area)}&months=12`);
      const series = data.series || [];
      $('hist-heading').textContent = `Evolución Mensual (${data.range_label_es || '12 meses'})`;

      const xStart = 66, xEnd = 735, yTop = 22, yBot = 178;

      if (histMetric === 'salary') {
        const validPts = series
          .map((s, i) => ({ s, i, v: s.median_salary_usd }))
          .filter((p) => p.v !== null && !p.s.insufficient_salary_sample);

        const yoy = data.period_salary_pct_change;
        const badgeEl = $('hist-trend-badge');
        if (yoy === null || yoy === undefined) {
          badgeEl.textContent = 'Muestra salarial parcial';
          badgeEl.className = 'font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-zinc-500/15 text-[var(--ink-2)]';
        } else if (yoy >= 5) {
          badgeEl.textContent = 'Mediana en alza';
          badgeEl.className = 'font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 dark:text-emerald-400';
        } else if (yoy >= -5) {
          badgeEl.textContent = 'Rango salarial estable';
          badgeEl.className = 'font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-500/10 text-blue-500 dark:text-blue-400';
        } else {
          badgeEl.textContent = 'Ajuste salarial';
          badgeEl.className = 'font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-500/10 text-rose-500 dark:text-rose-400';
        }
        $('hist-yoy').textContent = yoy !== null && yoy !== undefined
          ? `${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}% período`
          : `${data.valid_salary_months} meses con n≥3`;
        $('hist-yoy').className = `font-semibold tabular ${(yoy ?? 0) >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}`;

        if (validPts.length < 2) {
          $('hist-svg').innerHTML = `
            <text x="380" y="102" text-anchor="middle" fill="currentColor" fill-opacity="0.6" font-size="13" font-family="Inter">
              Muestra salarial insuficiente (&lt;3 muestras por mes) para ${esc(data.area_es)} en ${esc(REG_LABEL[reg])}.
            </text>
            <text x="380" y="124" text-anchor="middle" fill="currentColor" fill-opacity="0.4" font-size="11" font-family="JetBrains Mono">
              Cambia a «Volumen Demanda» o selecciona «Todas las áreas TI».
            </text>
          `;
          $('hist-hover-readout').textContent = `Solo ${validPts.length} mes(es) alcanzan ≥3 muestras salariales.`;
          return;
        }

        const vals = validPts.map((p) => p.v);
        const minV = Math.min(...vals) * 0.9;
        const maxV = Math.max(...vals) * 1.08;
        const span = Math.max(1, maxV - minV);

        const coords = series.map((s, i) => {
          const x = xStart + (i / Math.max(1, series.length - 1)) * (xEnd - xStart);
          const v = s.median_salary_usd;
          const y = v !== null ? yBot - ((v - minV) / span) * (yBot - yTop) : null;
          return { x, y, v, s };
        });

        const solidCoords = coords.filter((c) => c.y !== null);
        const lineD = solidCoords.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        const areaD = `${lineD} L${solidCoords[solidCoords.length - 1].x.toFixed(1)} ${yBot} L${solidCoords[0].x.toFixed(1)} ${yBot} Z`;

        $('hist-svg').innerHTML = `
          <defs>
            <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.25"/>
              <stop offset="100%" stop-color="#3B82F6" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <line x1="${xStart}" y1="${yTop}" x2="${xEnd}" y2="${yTop}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3"/>
          <line x1="${xStart}" y1="${(yTop + yBot) / 2}" x2="${xEnd}" y2="${(yTop + yBot) / 2}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3"/>
          <line x1="${xStart}" y1="${yBot}" x2="${xEnd}" y2="${yBot}" stroke="currentColor" stroke-opacity="0.16"/>
          <text x="${xStart - 8}" y="${yTop + 4}" text-anchor="end" fill="currentColor" fill-opacity="0.45" font-size="9.5" font-family="JetBrains Mono">${esc(fmtMoney(maxV))}</text>
          <text x="${xStart - 8}" y="${yBot}" text-anchor="end" fill="currentColor" fill-opacity="0.45" font-size="9.5" font-family="JetBrains Mono">${esc(fmtMoney(minV))}</text>
          <path d="${areaD}" fill="url(#histGrad)"/>
          <path d="${lineD}" stroke="#3B82F6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          ${coords.map((p) => {
            const label = `<text x="${p.x.toFixed(1)}" y="202" text-anchor="middle" fill="currentColor" fill-opacity="0.55" font-size="10" font-family="JetBrains Mono">${esc(p.s.label_es)}</text>`;
            if (p.y === null) {
              return `<g class="hist-pt cursor-pointer" data-full="${esc(p.s.full_label_es)}" data-val="" data-n="${p.s.salary_samples}" data-offers="${p.s.offer_volume}" data-lay="${p.s.ai_layoff_signals}">
                <circle cx="${p.x.toFixed(1)}" cy="${yBot}" r="10" fill="transparent"/>
                <circle cx="${p.x.toFixed(1)}" cy="${yBot}" r="3" fill="none" stroke="#71717A" stroke-dasharray="2 1" stroke-width="1.2"/>
                ${label}
              </g>`;
            }
            return `<g class="hist-pt cursor-pointer" data-full="${esc(p.s.full_label_es)}" data-val="${p.v}" data-n="${p.s.salary_samples}" data-offers="${p.s.offer_volume}" data-lay="${p.s.ai_layoff_signals}">
              <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="10" fill="transparent"/>
              <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.8" fill="#60A5FA" stroke="var(--bg-card)" stroke-width="1.5"/>
              ${label}
            </g>`;
          }).join('')}
        `;
      } else {
        const badgeEl = $('hist-trend-badge');
        badgeEl.textContent = data.trend_badge_es || '—';
        badgeEl.className = 'font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 dark:text-emerald-400';
        const vals = series.map((s) => Number(s.offer_volume || 0));
        const maxV = Math.max(4, Math.max(...vals) * 1.12);
        const yoy = data.period_offer_pct_change;
        $('hist-yoy').textContent = yoy !== null && yoy !== undefined
          ? `${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}% período`
          : `${fmtNum(vals.reduce((a, b) => a + b, 0))} ofertas`;
        $('hist-yoy').className = `font-semibold tabular ${(yoy ?? 0) >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}`;

        const coords = series.map((s, i) => ({
          x: xStart + (i / Math.max(1, series.length - 1)) * (xEnd - xStart),
          y: yBot - (Number(s.offer_volume || 0) / maxV) * (yBot - yTop),
          v: Number(s.offer_volume || 0),
          s,
        }));
        const lineD = coords.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        const areaD = `${lineD} L${xEnd} ${yBot} L${xStart} ${yBot} Z`;

        $('hist-svg').innerHTML = `
          <defs>
            <linearGradient id="histGradDem" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#10B981" stop-opacity="0.24"/>
              <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <line x1="${xStart}" y1="${yTop}" x2="${xEnd}" y2="${yTop}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3"/>
          <line x1="${xStart}" y1="${(yTop + yBot) / 2}" x2="${xEnd}" y2="${(yTop + yBot) / 2}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3"/>
          <line x1="${xStart}" y1="${yBot}" x2="${xEnd}" y2="${yBot}" stroke="currentColor" stroke-opacity="0.16"/>
          <text x="${xStart - 8}" y="${yTop + 4}" text-anchor="end" fill="currentColor" fill-opacity="0.45" font-size="9.5" font-family="JetBrains Mono">${Math.round(maxV)}</text>
          <text x="${xStart - 8}" y="${yBot}" text-anchor="end" fill="currentColor" fill-opacity="0.45" font-size="9.5" font-family="JetBrains Mono">0</text>
          <path d="${areaD}" fill="url(#histGradDem)"/>
          <path d="${lineD}" stroke="#10B981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          ${coords.map((p) => `
            <g class="hist-pt cursor-pointer" data-full="${esc(p.s.full_label_es)}" data-val="${p.v}" data-n="${p.s.salary_samples}" data-offers="${p.s.offer_volume}" data-lay="${p.s.ai_layoff_signals}">
              <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="10" fill="transparent"/>
              <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.8" fill="#34D399" stroke="var(--bg-card)" stroke-width="1.5"/>
              <text x="${p.x.toFixed(1)}" y="202" text-anchor="middle" fill="currentColor" fill-opacity="0.55" font-size="10" font-family="JetBrains Mono">${esc(p.s.label_es)}</text>
            </g>
          `).join('')}
        `;
      }

      document.querySelectorAll('.hist-pt').forEach((g) => {
        const show = () => {
          const layStr = Number(g.dataset.lay) > 0 ? ` · ${g.dataset.lay} alerta(s) IA` : '';
          if (histMetric === 'salary') {
            if (!g.dataset.val) {
              $('hist-hover-readout').textContent = `${g.dataset.full} · Muestra insuficiente (n=${g.dataset.n} < 3)${layStr}`;
            } else {
              $('hist-hover-readout').textContent = `${g.dataset.full} · Mediana ${fmtMoney(Number(g.dataset.val))}/mes (n=${g.dataset.n})${layStr}`;
            }
          } else {
            $('hist-hover-readout').textContent = `${g.dataset.full} · ${fmtNum(g.dataset.offers)} ofertas reales${layStr}`;
          }
        };
        g.addEventListener('mouseenter', show);
        g.addEventListener('click', show);
      });
    } catch (err) {
      $('hist-hover-readout').textContent = err.message;
    }
  }

  // ===================== VISTA 1: EXPLORADOR + SENIORITY =====================
  async function renderExplorer() {
    document.querySelectorAll('.ereg-btn').forEach((b) => {
      const active = b.dataset.ereg === expReg;
      b.className = active
        ? 'ereg-btn px-3 py-1.5 rounded-lg bg-[#09090B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#09090B] font-semibold transition-all cursor-pointer'
        : 'ereg-btn px-3 py-1.5 rounded-lg text-[var(--ink-2)] transition-all cursor-pointer';
    });
    document.querySelectorAll('.elvl-btn').forEach((b) => {
      const active = b.dataset.elvl === expLvl;
      b.className = active
        ? 'elvl-btn px-2.5 py-1.5 rounded-lg bg-[#09090B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#09090B] font-semibold transition-all cursor-pointer'
        : 'elvl-btn px-2.5 py-1.5 rounded-lg text-[var(--ink-2)] transition-all cursor-pointer';
    });

    const grid = $('explorer-grid');
    grid.innerHTML = Array.from({ length: 6 }).map(() => '<div class="f-card rounded-2xl p-5 h-44 sk-line"></div>').join('');

    try {
      const [tr, sen] = await Promise.all([
        apiGet(`/api/trends?region=${encodeURIComponent(expReg)}&window_days=90`),
        apiGet(`/api/seniority?region=${encodeURIComponent(expReg)}&days=90`),
      ]);

      const senMap = new Map((sen.areas || []).map((a) => [a.it_area, a]));
      const summaries = tr.area_summary || [];
      if (!summaries.length) {
        grid.innerHTML = '<div class="col-span-full f-card rounded-2xl p-8 text-center text-sm text-[var(--ink-2)]">Sin áreas activas en esta región.</div>';
        return;
      }

      const validP90s = summaries.map((a) => senMap.get(a.it_area)?.bands?.[expLvl]?.p90_usd).filter((v) => v !== null && v !== undefined);
      const maxScale = Math.max(2500, ...(validP90s.length ? validP90s : [5000])) * 1.08;

      grid.innerHTML = summaries.map((a) => {
        const sInfo = senMap.get(a.it_area);
        const band = sInfo?.bands?.[expLvl] || { insufficient_sample: true, salary_samples: 0, offers: 0 };
        const dist = sInfo?.distribution_pct || { jr: 0, mid: 0, sr: 0 };
        const insuff = band.insufficient_sample || band.median_usd === null;
        const small = !insuff && (band.small_sample || (band.salary_samples >= 3 && band.salary_samples < 10));
        const scoreStr = `${a.opportunity_score >= 0 ? '+' : ''}${a.opportunity_score.toFixed(1)}`;
        const scoreCol = a.opportunity_score >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400';

        const barBlock = insuff
          ? `
            <div class="relative h-2 rounded-full bg-zinc-200 dark:bg-zinc-800/80 mb-1.5"></div>
            <div class="flex justify-between font-mono text-[10px] text-[var(--ink-3)] tabular">
              <span>Muestra insuficiente (n=${band.salary_samples || 0})</span>
              <span>mín. 3</span>
            </div>
          `
          : `
            <div class="relative h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 mb-1.5">
              <div class="bar-smooth absolute top-0 h-full rounded-full bg-blue-500/35" style="left:${(band.p10_usd / maxScale * 100).toFixed(1)}%;width:${Math.max(4, (band.p90_usd - band.p10_usd) / maxScale * 100).toFixed(1)}%"></div>
              <div class="bar-smooth absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-1.5 rounded-full bg-blue-400" style="left:${(band.median_usd / maxScale * 100).toFixed(1)}%"></div>
            </div>
            <div class="flex justify-between font-mono text-[10px] text-[var(--ink-3)] tabular">
              <span>P10 ${fmtMoney(band.p10_usd)}</span>
              ${small ? `<span class="text-amber-500 dark:text-amber-400">Muestra pequeña · n=${band.salary_samples}</span>` : ''}
              <span>P90 ${fmtMoney(band.p90_usd)}</span>
            </div>
          `;

        return `
          <button type="button" data-audit-area="${esc(a.it_area)}" class="audit-area-btn f-card text-left rounded-2xl p-5 hover:border-blue-500/40 transition-all cursor-pointer space-y-3.5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <h3 class="font-display font-bold text-base truncate">${esc(a.it_area_es)}</h3>
                <span class="font-mono text-[11px] ${scoreCol} font-semibold tabular">Puntaje ${scoreStr} · ${a.demand_pct_change >= 0 ? '+' : ''}${a.demand_pct_change.toFixed(0)}%</span>
              </div>
              <span class="font-mono text-xs font-bold tabular shrink-0 ${insuff ? 'text-[var(--ink-3)]' : ''}">${insuff ? `n=${band.salary_samples || 0}` : fmtMoney(band.median_usd)}</span>
            </div>

            <div>${barBlock}</div>

            <div class="pt-2.5 border-t border-[var(--border-1)]">
              <div class="flex justify-between font-mono text-[10px] text-[var(--ink-3)] mb-1 tabular">
                <span>BARRERA DE ENTRADA</span>
                <span>Jr ${dist.jr.toFixed(0)}% · Mid ${dist.mid.toFixed(0)}% · Sr ${dist.sr.toFixed(0)}%</span>
              </div>
              <div class="flex h-1.5 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-800">
                <div class="bg-emerald-500" style="width:${dist.jr}%"></div>
                <div class="bg-blue-500" style="width:${dist.mid}%"></div>
                <div class="bg-zinc-500" style="width:${dist.sr}%"></div>
              </div>
            </div>
          </button>
        `;
      }).join('');

      document.querySelectorAll('.audit-area-btn').forEach((btn) => {
        btn.addEventListener('click', () => openAreaDrawer(btn.dataset.auditArea, expReg, expLvl));
      });
    } catch (err) {
      grid.innerHTML = `<div class="col-span-full f-card rounded-2xl p-8 text-center text-sm text-rose-400">${esc(err.message)}</div>`;
    }
  }

  // ===================== VISTA 2: OFERTAS & PULSO DE EMPRESAS =====================
  async function renderJobs() {
    const areaVal = $('job-area').value;
    const senVal = $('job-sen').value;
    const modVal = $('job-mod').value;
    const freshDays = Number($('job-fresh')?.value || 30);
    const q = $('job-search').value.trim();

    document.querySelectorAll('.jreg-btn').forEach((b) => {
      const active = b.dataset.jreg === jobReg;
      b.className = active
        ? 'jreg-btn px-3 py-1.5 rounded-lg bg-[#09090B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#09090B] font-semibold transition-all cursor-pointer'
        : 'jreg-btn px-3 py-1.5 rounded-lg text-[var(--ink-2)] transition-all cursor-pointer';
    });

    const savedBtn = $('job-only-saved');
    savedBtn.className = onlySaved
      ? 'px-3 py-2 rounded-xl bg-blue-500/15 border border-blue-500/40 text-blue-500 dark:text-blue-400 text-xs font-semibold cursor-pointer'
      : 'px-3 py-2 rounded-xl f-subtle text-xs font-medium cursor-pointer';

    const savedCount = Object.keys(savedJobs).length;
    $('jobs-saved-badge').textContent = `★ ${savedCount} ${savedCount === 1 ? 'guardada' : 'guardadas'}`;

    const grid = $('jobs-grid');
    grid.innerHTML = Array.from({ length: 6 }).map(() => '<div class="f-card rounded-2xl p-5 h-52 sk-line"></div>').join('');

    const apiReg = jobReg === 'all' ? 'global' : jobReg;
    const params = new URLSearchParams({
      type: 'job,salary',
      region: apiReg,
      days_back: String(freshDays),
      limit: '200',
    });
    if (areaVal !== 'all') params.set('it_area', areaVal);
    if (q) params.set('q', q);

    try {
      const data = await apiGet(`/api/signals?${params.toString()}`);
      currentJobs = (data.signals || []).filter((j) => {
        if (senVal !== 'all' && j.seniority !== senVal) return false;
        if (modVal !== 'all' && j.modality !== modVal) return false;
        if (onlySaved && !savedJobs[String(j.id)]) return false;
        return true;
      });

      $('jobs-total-badge').textContent = `${currentJobs.length} ofertas`;
      if (!currentJobs.length) {
        grid.innerHTML = '<div class="col-span-full f-card rounded-2xl p-10 text-center text-sm text-[var(--ink-2)]">Sin ofertas reales en esta ventana con los filtros seleccionados.</div>';
        return;
      }

      grid.innerHTML = currentJobs.map((j) => {
        const key = String(j.id);
        const isSaved = Boolean(savedJobs[key]);
        const status = savedJobs[key] || 'Guardada';
        const locStr = j.location_es || j.country_es;
        const freshCls = j.possibly_expired
          ? 'bg-amber-500/15 text-amber-500 dark:text-amber-400'
          : 'text-[var(--ink-3)]';
        const freshBadge = j.possibly_expired
          ? `⚠ Puede estar expirada · ${j.freshness_label || ''}`
          : (j.freshness_label || j.event_date);

        const salHtml = j.salary_usd !== null
          ? `<div class="font-mono text-sm font-bold text-emerald-500 dark:text-emerald-400 tabular mt-3 mb-3">${fmtMoney(j.salary_usd)} /mes</div>`
          : j.area_p50 !== null
          ? `<div class="font-mono text-xs text-[var(--ink-3)] tabular mt-3 mb-3">No publicado · Ref. área P50 ${fmtMoney(j.area_p50)}</div>`
          : `<div class="font-mono text-xs text-[var(--ink-3)] mt-3 mb-3">Sueldo no publicado</div>`;

        const skillsHtml = (j.skills || []).length
          ? j.skills.slice(0, 4).map((s) => `<span class="px-2 py-0.5 rounded f-subtle font-mono text-[10px]">${esc(s)}</span>`).join('')
          : `<span class="px-2 py-0.5 rounded f-subtle font-mono text-[10px] text-[var(--ink-3)]">${esc(j.it_area_es)}</span>`;

        const engChip = j.english_required === 'B2+'
          ? '<span class="px-1.5 py-0.5 rounded font-mono text-[10px] bg-blue-500/10 text-blue-500 dark:text-blue-400">EN B2+</span>'
          : '';

        return `
          <article data-jid="${j.id}" class="job-card f-card rounded-2xl p-5 flex flex-col justify-between hover:border-blue-500/40 transition-all cursor-pointer ${j.possibly_expired ? 'opacity-80' : ''}">
            <div>
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="font-mono text-[10px] px-2 py-0.5 rounded f-subtle truncate">${esc(locStr)} · ${esc(j.modality)}</span>
                <button type="button" data-star="${j.id}" class="star-btn text-sm px-2 py-0.5 rounded-md f-subtle ${isSaved ? 'text-amber-400' : 'text-[var(--ink-3)]'} cursor-pointer" title="Guardar oferta">
                  ${isSaved ? '★' : '☆'}
                </button>
              </div>
              <div class="flex items-center gap-1.5 mb-2 flex-wrap">
                <span class="font-mono text-[10px] px-1.5 py-0.5 rounded ${freshCls}">${esc(freshBadge)}</span>
                ${engChip}
              </div>
              <h3 class="font-display font-bold text-base leading-snug line-clamp-2">${esc(j.title)}</h3>
              <p class="text-xs text-[var(--ink-2)] mt-1 truncate">${esc(j.company)} · ${esc(j.seniority)} · ${esc(j.source_es)}</p>
              ${salHtml}
              <div class="flex flex-wrap gap-1.5 mb-3">${skillsHtml}</div>
            </div>

            <div class="pt-3 border-t border-[var(--border-1)] space-y-2">
              <div class="flex items-center justify-between font-mono text-[10px] gap-2">
                <span title="${esc(j.pulse_detail)}">${esc(j.pulse_badge)}</span>
                <span class="text-blue-500 dark:text-blue-400 font-semibold shrink-0">Auditar →</span>
              </div>
              ${isSaved ? `
                <div class="flex items-center justify-between gap-2 pt-1" data-stop-card="1">
                  <span class="font-mono text-[10px] text-[var(--ink-3)]">Estado:</span>
                  <select data-status-id="${j.id}" class="job-status-sel rounded-md f-subtle px-2 py-0.5 font-mono text-[10px] cursor-pointer">
                    <option value="Guardada" ${status === 'Guardada' ? 'selected' : ''}>Guardada</option>
                    <option value="Postulada" ${status === 'Postulada' ? 'selected' : ''}>Postulada</option>
                    <option value="Entrevista" ${status === 'Entrevista' ? 'selected' : ''}>Entrevista</option>
                  </select>
                </div>
              ` : ''}
            </div>
          </article>
        `;
      }).join('');

      document.querySelectorAll('[data-stop-card]').forEach((el) => {
        el.addEventListener('click', (e) => e.stopPropagation());
      });

      document.querySelectorAll('.star-btn').forEach((b) => {
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = String(b.dataset.star);
          if (savedJobs[id]) delete savedJobs[id];
          else savedJobs[id] = 'Guardada';
          saveStorage();
          renderJobs();
        });
      });

      document.querySelectorAll('.job-status-sel').forEach((sel) => {
        sel.addEventListener('change', (e) => {
          savedJobs[String(sel.dataset.statusId)] = e.target.value;
          saveStorage();
        });
      });

      document.querySelectorAll('.job-card').forEach((c) => {
        c.addEventListener('click', () => {
          const found = currentJobs.find((x) => x.id === Number(c.dataset.jid));
          if (found) openJobDrawer(found);
        });
      });
    } catch (err) {
      grid.innerHTML = `<div class="col-span-full f-card rounded-2xl p-8 text-center text-sm text-rose-400">${esc(err.message)}</div>`;
    }
  }

  // ===================== VISTA 3: TECNOLOGÍAS =====================
  async function renderTechs() {
    document.querySelectorAll('.treg-btn').forEach((b) => {
      const active = b.dataset.treg === techReg;
      b.className = active
        ? 'treg-btn px-3 py-1.5 rounded-lg bg-[#09090B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#09090B] font-semibold transition-all cursor-pointer'
        : 'treg-btn px-3 py-1.5 rounded-lg text-[var(--ink-2)] transition-all cursor-pointer';
    });

    const sort = $('tech-sort').value;
    const grid = $('tech-grid');
    grid.innerHTML = Array.from({ length: 6 }).map(() => '<div class="f-card rounded-2xl p-5 h-40 sk-line"></div>').join('');

    try {
      const data = await apiGet(`/api/skills?region=${encodeURIComponent(techReg)}&days=90`);
      const list = [...(data.skills || [])];

      if (sort === 'median') {
        list.sort((a, b) => {
          if (a.insufficient_sample !== b.insufficient_sample) return a.insufficient_sample ? 1 : -1;
          return (b.median_salary_usd || 0) - (a.median_salary_usd || 0) || b.mentions - a.mentions;
        });
      } else if (sort === 'demand') {
        list.sort((a, b) => b.presence_pct - a.presence_pct || b.mentions - a.mentions);
      } else {
        list.sort((a, b) => b.growth_pct - a.growth_pct || b.mentions - a.mentions);
      }

      const consolidated = list.filter((t) => !t.insufficient_sample && t.median_salary_usd !== null);
      const insuffCount = list.length - consolidated.length;
      $('scatter-sub').textContent = consolidated.length
        ? `Mostrando ${consolidated.length} tecnologías con ≥3 muestras salariales (${insuffCount} con muestra insuficiente).`
        : 'Aún no hay suficientes muestras salariales (≥3) en esta región para trazar el cuadrante.';

      if (consolidated.length) {
        const minM = Math.min(...consolidated.map((x) => x.median_salary_usd)) * 0.86;
        const maxM = Math.max(...consolidated.map((x) => x.median_salary_usd)) * 1.1;
        const maxX = Math.max(5, ...consolidated.map((x) => x.presence_pct)) * 1.15;

        let svg = `
          <line x1="64" y1="210" x2="735" y2="210" stroke="currentColor" stroke-opacity="0.16"/>
          <line x1="64" y1="18" x2="64" y2="210" stroke="currentColor" stroke-opacity="0.16"/>
          <text x="400" y="240" text-anchor="middle" fill="currentColor" fill-opacity="0.55" font-size="10" font-family="JetBrains Mono">Presencia en ofertas activas (%)</text>
          <text x="56" y="28" text-anchor="end" fill="currentColor" fill-opacity="0.45" font-size="9.5" font-family="JetBrains Mono">${esc(fmtMoney(maxM))}</text>
          <text x="56" y="210" text-anchor="end" fill="currentColor" fill-opacity="0.45" font-size="9.5" font-family="JetBrains Mono">${esc(fmtMoney(minM))}</text>
        `;

        consolidated.forEach((t) => {
          const cx = 78 + (t.presence_pct / maxX) * 635;
          const cy = 198 - ((t.median_salary_usd - minM) / Math.max(1, maxM - minM)) * 165;
          const col = t.growth_pct >= 10 ? '#10B981' : '#3B82F6';
          svg += `
            <g class="sc-node cursor-pointer" data-tn="${esc(t.name)}" data-td="${t.presence_pct}" data-tm="${t.median_salary_usd}" data-tg="${t.growth_pct}" data-n="${t.salary_samples}">
              <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="8" fill="${col}" fill-opacity="0.24" stroke="${col}" stroke-width="2"/>
              <text x="${cx.toFixed(1)}" y="${(cy - 12).toFixed(1)}" text-anchor="middle" fill="currentColor" font-size="9.5" font-family="JetBrains Mono">${esc(t.name)}</text>
            </g>
          `;
        });
        $('tech-scatter').innerHTML = svg;

        document.querySelectorAll('.sc-node').forEach((g) => {
          const show = () => {
            const gVal = Number(g.dataset.tg);
            $('scatter-readout').textContent = `${g.dataset.tn} · ${g.dataset.td}% ofertas · Mediana ${fmtMoney(Number(g.dataset.tm))} (n=${g.dataset.n}) · ${gVal >= 0 ? '+' : ''}${gVal}%`;
          };
          g.addEventListener('mouseenter', show);
          g.addEventListener('click', () => {
            show();
            jobReg = techReg;
            $('job-search').value = g.dataset.tn;
            switchView('ofertas');
          });
        });
      } else {
        $('tech-scatter').innerHTML = '<text x="380" y="128" text-anchor="middle" fill="currentColor" fill-opacity="0.55" font-size="13" font-family="Inter">Muestra salarial insuficiente (&lt;3) por tecnología en esta región.</text>';
      }

      grid.innerHTML = list.map((t) => {
        const gCls = t.growth_pct >= 0 ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-500 dark:text-rose-400';
        const medTxt = t.insufficient_sample ? `Muestra insuficiente (n=${t.salary_samples})` : fmtMoney(t.median_salary_usd);
        const subRange = t.insufficient_sample
          ? `Se requieren ≥3 muestras salariales`
          : `${t.small_sample ? `Muestra pequeña · ` : ''}P10 ${fmtMoney(t.p10_salary_usd)} · P90 ${fmtMoney(t.p90_salary_usd)} (n=${t.salary_samples})`;

        return `
          <div class="f-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
            <div>
              <div class="flex items-center justify-between mb-2">
                <h3 class="font-display font-bold text-base">${esc(t.name)}</h3>
                <span class="font-mono text-[11px] px-2 py-0.5 rounded font-semibold tabular ${gCls}">${t.growth_pct >= 0 ? '+' : ''}${t.growth_pct}%</span>
              </div>
              <div class="grid grid-cols-2 gap-2 font-mono tabular">
                <div class="p-2.5 rounded-xl f-subtle">
                  <span class="block text-[9px] text-[var(--ink-3)]">MEDIANA P50</span>
                  <span class="${t.insufficient_sample ? 'text-[11px] text-[var(--ink-3)]' : 'text-sm font-bold'}">${esc(medTxt)}</span>
                </div>
                <div class="p-2.5 rounded-xl f-subtle">
                  <span class="block text-[9px] text-[var(--ink-3)]">PRESENCIA</span>
                  <span class="text-sm font-bold text-blue-500 dark:text-blue-400">${t.presence_pct}%</span>
                </div>
              </div>
              <p class="font-mono text-[10px] text-[var(--ink-3)] mt-2 tabular">${esc(subRange)} · ${t.mentions} menciones</p>
            </div>
            <button type="button" data-ftech="${esc(t.name)}" class="ftech-btn w-full py-2 rounded-xl f-subtle text-xs font-medium hover:border-blue-500/50 transition-colors cursor-pointer">
              Ver ofertas con ${esc(t.name)} →
            </button>
          </div>
        `;
      }).join('');

      document.querySelectorAll('.ftech-btn').forEach((b) => {
        b.addEventListener('click', () => {
          jobReg = techReg;
          $('job-search').value = b.dataset.ftech;
          switchView('ofertas');
        });
      });
    } catch (err) {
      grid.innerHTML = `<div class="col-span-full f-card rounded-2xl p-8 text-center text-sm text-rose-400">${esc(err.message)}</div>`;
    }
  }

  // ===================== VISTA 4: VERSUS & CALCULADORA LÍQUIDO =====================
  const VS_PRESETS = [
    ['Backend', 'chile', 'Backend', 'global'],
    ['DevOps/Cloud', 'chile', 'AI/ML', 'chile'],
    ['Data Engineering', 'chile', 'Data Engineering', 'latam'],
    ['Cybersecurity', 'chile', 'Frontend', 'chile'],
  ];

  async function renderVersus() {
    const aArea = $('va-area').value;
    const aReg = $('va-reg').value;
    const bArea = $('vb-area').value;
    const bReg = $('vb-reg').value;

    try {
      const [trA, trB, senA, senB] = await Promise.all([
        apiGet(`/api/trends?region=${encodeURIComponent(aReg)}&window_days=90`),
        apiGet(`/api/trends?region=${encodeURIComponent(bReg)}&window_days=90`),
        apiGet(`/api/seniority?region=${encodeURIComponent(aReg)}&days=90`),
        apiGet(`/api/seniority?region=${encodeURIComponent(bReg)}&days=90`),
      ]);

      const pick = (tr, sen, code) => {
        const s = (tr.area_summary || []).find((x) => x.it_area === code);
        const sn = (sen.areas || []).find((x) => x.it_area === code);
        return {
          med: s && !s.insufficient_sample ? s.median_salary : null,
          p90: s && !s.insufficient_sample ? s.p90_salary : null,
          samples: s ? s.salary_samples : 0,
          dem: s ? s.demand_pct_change : 0,
          jr: sn ? sn.distribution_pct.jr : 0,
          risk: s ? s.avg_ai_exposure_pct : 50,
        };
      };

      const A = pick(trA, senA, aArea);
      const B = pick(trB, senB, bArea);

      $('va-med').textContent = A.med !== null ? fmtMoney(A.med) : 'Muestra insuf.';
      $('va-p90').textContent = A.p90 !== null ? `P90: ${fmtMoney(A.p90)}` : `n=${A.samples} (<3)`;
      $('va-jr').textContent = `${A.jr.toFixed(0)}% vacantes Jr`;

      $('vb-med').textContent = B.med !== null ? fmtMoney(B.med) : 'Muestra insuf.';
      $('vb-p90').textContent = B.p90 !== null ? `P90: ${fmtMoney(B.p90)}` : `n=${B.samples} (<3)`;
      $('vb-jr').textContent = `${B.jr.toFixed(0)}% vacantes Jr`;

      if (A.med !== null && B.med !== null) {
        const diff = B.med - A.med;
        const mult = Math.max(A.med, B.med) / Math.max(1, Math.min(A.med, B.med));
        $('vs-gap-1m').textContent = `${fmtMoney(diff, true)}/m`;
        $('vs-mult').textContent = `${mult.toFixed(2)}x`;
        $('vs-gap-1y').textContent = fmtMoney(diff * 12, true);
        $('vs-gap-3y').textContent = fmtMoney(diff * 36, true);
      } else {
        $('vs-gap-1m').textContent = 'Muestra insuficiente';
        $('vs-mult').textContent = '—';
        $('vs-gap-1y').textContent = '—';
        $('vs-gap-3y').textContent = '—';
      }

      const maxMed = Math.max(1, A.med || 0, B.med || 0);
      const maxP90 = Math.max(1, A.p90 || 0, B.p90 || 0);
      const maxDem = Math.max(1, Math.abs(A.dem), Math.abs(B.dem));
      const maxJr = Math.max(1, A.jr, B.jr);

      const rows = [
        { l: 'Mediana Salarial (P50)', vA: A.med !== null ? fmtMoney(A.med) : 'n<3', vB: B.med !== null ? fmtMoney(B.med) : 'n<3', pA: A.med ? A.med / maxMed * 100 : 0, pB: B.med ? B.med / maxMed * 100 : 0 },
        { l: 'Techo Salarial (P90)', vA: A.p90 !== null ? fmtMoney(A.p90) : 'n<3', vB: B.p90 !== null ? fmtMoney(B.p90) : 'n<3', pA: A.p90 ? A.p90 / maxP90 * 100 : 0, pB: B.p90 ? B.p90 / maxP90 * 100 : 0 },
        { l: 'Variación Demanda 90d', vA: `${A.dem >= 0 ? '+' : ''}${A.dem.toFixed(1)}%`, vB: `${B.dem >= 0 ? '+' : ''}${B.dem.toFixed(1)}%`, pA: Math.abs(A.dem) / maxDem * 100, pB: Math.abs(B.dem) / maxDem * 100 },
        { l: '% Vacantes Junior', vA: `${A.jr.toFixed(1)}%`, vB: `${B.jr.toFixed(1)}%`, pA: A.jr / maxJr * 100, pB: B.jr / maxJr * 100 },
        { l: 'Exposición IA (menor es mejor)', vA: `${A.risk.toFixed(0)}%`, vB: `${B.risk.toFixed(0)}%`, pA: A.risk, pB: B.risk, isRisk: true },
      ];

      $('vs-butterfly').innerHTML = rows.map((r) => `
        <div class="space-y-1">
          <div class="text-[11px] font-mono text-center text-[var(--ink-2)]">${r.l}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
            <div class="flex items-center gap-2">
              <span class="font-mono text-xs font-semibold tabular w-24 sm:text-right shrink-0">${esc(r.vA)}</span>
              <div class="flex-1 h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex sm:justify-end">
                <div class="bar-smooth h-full rounded-full ${r.isRisk ? 'bg-rose-500' : 'bg-blue-500'}" style="width:${Math.max(r.pA > 0 ? 6 : 0, r.pA).toFixed(1)}%"></div>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <div class="flex-1 h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div class="bar-smooth h-full rounded-full ${r.isRisk ? 'bg-rose-500' : 'bg-emerald-500'}" style="width:${Math.max(r.pB > 0 ? 6 : 0, r.pB).toFixed(1)}%"></div>
              </div>
              <span class="font-mono text-xs font-semibold tabular w-24 shrink-0">${esc(r.vB)}</span>
            </div>
          </div>
        </div>
      `).join('');
    } catch {}
  }

  // Calculadora Sueldo Líquido Real (Impuesto Único progresivo SII Chile)
  const TAX_TRAMOS = [
    { max: 13.5, rate: 0, reb: 0 },
    { max: 30, rate: 0.04, reb: 0.54 },
    { max: 50, rate: 0.08, reb: 1.74 },
    { max: 70, rate: 0.135, reb: 4.49 },
    { max: 90, rate: 0.23, reb: 11.14 },
    { max: 120, rate: 0.304, reb: 17.80 },
    { max: Infinity, rate: 0.35, reb: 23.32 },
  ];

  function calcChileTax(taxable) {
    const utm = taxable / 67000;
    const t = TAX_TRAMOS.find((x) => utm <= x.max);
    return Math.max(0, Math.round((utm * t.rate - t.reb) * 67000));
  }

  function updateLiquido() {
    const grossCL = Number($('liq-cl-gross').value);
    const afp = Number($('liq-afp').value) || 11.44;
    const health = Number($('liq-health').value) || 7.0;
    const grossUS = Number($('liq-us-gross').value);
    const fx = getFx();
    const fee = Number($('liq-fee').value) || 1.5;
    const boleta = $('liq-boleta').checked;

    $('liq-cl-gross-lbl').textContent = fmtCLP(grossCL);
    $('liq-us-gross-lbl').textContent = `US$ ${grossUS.toLocaleString('es-CL')}`;

    const prevCL = Math.round(grossCL * ((afp + health + 0.6) / 100));
    const taxCL = calcChileTax(grossCL - prevCL);
    const netCL = Math.max(0, grossCL - prevCL - taxCL);

    const grossUSCLP = grossUS * fx;
    const feeCLP = Math.round(grossUSCLP * (fee / 100));
    const taxUSCLP = boleta ? Math.round(grossUSCLP * 0.145) : 0;
    const healthVol = 120000;
    const netUS = Math.max(0, grossUSCLP - feeCLP - taxUSCLP - healthVol);

    $('liq-net-cl').textContent = fmtCLP(netCL);
    $('liq-rate-cl').textContent = `${(((grossCL - netCL) / grossCL) * 100).toFixed(1)}% descuentos legales`;
    $('liq-net-us').textContent = fmtCLP(netUS);
    $('liq-rate-us').textContent = `${(((grossUSCLP - netUS) / grossUSCLP) * 100).toFixed(1)}% gastos y retención`;

    const diff = netUS - netCL;
    $('liq-diff').textContent = `${fmtCLP(diff, true)} /mes`;
    const factor = Math.max(0.2, 1 - (fee / 100) - (boleta ? 0.145 : 0));
    const breakUSD = Math.ceil(((netCL + healthVol) / factor) / fx / 10) * 10;
    $('liq-breakeven').textContent = `Necesitas cobrar US$ ${breakUSD.toLocaleString('es-CL')}/m remoto para empatar Chile.`;

    const W = 600;
    const c1 = (netCL / grossCL) * W, c2 = (prevCL / grossCL) * W, c3 = Math.max(0, W - c1 - c2);
    $('sb-cl-net').setAttribute('width', c1.toFixed(1));
    $('sb-cl-prev').setAttribute('x', c1.toFixed(1));
    $('sb-cl-prev').setAttribute('width', c2.toFixed(1));
    $('sb-cl-tax').setAttribute('x', (c1 + c2).toFixed(1));
    $('sb-cl-tax').setAttribute('width', c3.toFixed(1));
    $('svg-cl-pct').textContent = `${((netCL / grossCL) * 100).toFixed(1)}% líquido`;

    const u1 = (netUS / grossUSCLP) * W, u2 = (healthVol / grossUSCLP) * W, u3 = Math.max(0, W - u1 - u2);
    $('sb-us-net').setAttribute('width', u1.toFixed(1));
    $('sb-us-prev').setAttribute('x', u1.toFixed(1));
    $('sb-us-prev').setAttribute('width', u2.toFixed(1));
    $('sb-us-tax').setAttribute('x', (u1 + u2).toFixed(1));
    $('sb-us-tax').setAttribute('width', u3.toFixed(1));
    $('svg-us-pct').textContent = `${((netUS / grossUSCLP) * 100).toFixed(1)}% líquido`;
  }

  // ===================== VISTA 5: MI PERFIL & MATCH =====================
  function userHasSkill(skillName, skillSet) {
    if (skillSet.has(skillName)) return true;
    const eq = SKILL_EQUIV[skillName] || [];
    return eq.some((alt) => skillSet.has(alt));
  }

  function calcJobMatch(job, prof) {
    const jSkills = job.skills || [];
    const matched = jSkills.filter((s) => userHasSkill(s, prof.skills));
    const missingSkills = jSkills.filter((s) => !userHasSkill(s, prof.skills));
    const gaps = [];

    // 1. Área / Especialidad (40%)
    let areaMult = 0.15;
    if (job.it_area === prof.area) {
      areaMult = 1.0;
    } else if ((AREA_ADJACENCY[prof.area] || []).includes(job.it_area)) {
      areaMult = 0.5;
      gaps.push(`Área adyacente: ${job.it_area_es}`);
    } else {
      gaps.push(`Área: ${job.it_area_es}`);
    }
    const areaPts = 40 * areaMult;

    // 2. Stack Técnico (35%)
    let stackRatio = 0;
    let stackPts = 0;
    if (jSkills.length > 0) {
      stackRatio = matched.length / jSkills.length;
      stackPts = stackRatio * 35;
    } else {
      stackPts = areaMult === 1.0 ? 19 : areaMult === 0.5 ? 10 : 3;
    }

    // 3. Ajuste de Seniority (15%) + topes estrictos
    const senOrder = { jr: 1, mid: 2, sr: 3 };
    const uSen = senOrder[prof.sen] || 2;
    const jSen = senOrder[job.seniority_key || 'mid'] || 2;
    let senPts = 15;
    let cap = 98;
    if (uSen === jSen) {
      senPts = 15;
    } else if (uSen > jSen) {
      senPts = uSen - jSen === 1 ? 13.5 : 11.5;
    } else if (jSen - uSen === 1) {
      if (jSen === 3) {
        senPts = 4.5;
        const exceptional = areaMult === 1.0 && jSkills.length >= 2 && stackRatio >= 0.85;
        cap = exceptional ? 70 : 66;
        gaps.push('Exige Senior (5+ años)');
      } else {
        senPts = 5;
        cap = 68;
        gaps.push('Exige Semi-Senior');
      }
    } else {
      senPts = 0;
      cap = 44;
      gaps.push('Exige Senior (5+ años)');
    }

    // 4. Modalidad + Idioma Inglés (10%: 5 inglés + 5 modalidad)
    const engOrder = { A1: 1, B1: 2, B2: 3, C1: 4 };
    const uEng = engOrder[prof.eng] || 3;
    let engPts = 5;
    let extraPen = 0;
    const engMatchOk = job.english_required === 'B2+' && uEng >= 3;
    if (job.english_required === 'B2+') {
      if (uEng >= 3) {
        engPts = 5;
      } else if (uEng === 2) {
        engPts = 1.5;
        extraPen += 8;
        gaps.push('Inglés B2+');
      } else {
        engPts = 0;
        extraPen += 12;
        gaps.push('Inglés B2+');
      }
    }

    let modPts = 5;
    if (prof.mod !== 'all') {
      if (job.modality === prof.mod) {
        modPts = 5;
      } else if (job.modality === 'No especificado') {
        modPts = 3.5;
      } else {
        modPts = 1;
        if (prof.mod === 'Remoto' && job.modality === 'Presencial') extraPen += 6;
        gaps.push(`Modalidad: ${job.modality}`);
      }
    }

    const rawTotal = areaPts + stackPts + senPts + engPts + modPts - extraPen;
    const total = Math.max(8, Math.min(cap, Math.round(rawTotal)));

    return {
      total,
      areaPts: Math.round(areaPts),
      stackPts: Math.round(stackPts),
      senPts: Math.round(senPts),
      fitPts: Math.round(engPts + modPts),
      matched,
      missingSkills,
      gaps,
      engMatchOk,
      exactArea: areaMult === 1.0,
    };
  }

  function syncSkillsForArea(areaCode) {
    if (lastProfileArea === areaCode) return;
    lastProfileArea = areaCode;
    const areaList = AREA_SKILLS_MAP[areaCode] || AREA_SKILLS_MAP['Backend'];
    const kept = [...userSkills].filter((s) => areaList.includes(s));
    if (kept.length > 0) {
      userSkills = new Set(kept);
    } else {
      userSkills = new Set(areaList.slice(0, 3));
    }
  }

  async function renderProfile() {
    const selectedArea = $('p-area').value || 'Backend';
    syncSkillsForArea(selectedArea);

    const prof = {
      area: selectedArea,
      reg: $('p-reg').value,
      sen: $('p-sen').value,
      deg: $('p-deg').value,
      eng: $('p-eng')?.value || 'B2',
      mod: $('p-mod')?.value || 'all',
      years: Number($('p-years').value),
      skills: userSkills,
    };

    const suggested = AREA_SKILLS_MAP[prof.area] || AREA_SKILLS_MAP['Backend'];
    const displaySkills = [...new Set([...suggested, ...userSkills])];

    const dl = $('p-skill-datalist');
    if (dl) {
      dl.innerHTML = ALL_SKILLS.map((s) => `<option value="${esc(s)}"></option>`).join('');
    }

    $('p-years-lbl').textContent = `${prof.years} ${prof.years === 1 ? 'año' : 'años'}`;
    $('p-skills-count').textContent = `${userSkills.size} activas`;

    $('p-skills-box').innerHTML = displaySkills.map((s) => {
      const on = userSkills.has(s);
      return `<button type="button" data-ps="${esc(s)}" class="ps-btn px-2.5 py-1 rounded-lg font-mono text-[11px] border transition-all cursor-pointer ${
        on ? 'bg-[#09090B] dark:bg-[#FAFAFA] text-[#FAFAFA] dark:text-[#09090B] border-transparent font-semibold' : 'f-subtle text-[var(--ink-2)]'
      }">${on ? '✓ ' : '+ '}${esc(s)}</button>`;
    }).join('');
    document.querySelectorAll('.ps-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const s = b.dataset.ps;
        if (userSkills.has(s)) userSkills.delete(s);
        else userSkills.add(s);
        renderProfile();
      });
    });

    const langNote = $('p-lang-note');
    if (langNote) {
      if (prof.reg === 'global' && (prof.eng === 'A1' || prof.eng === 'B1')) {
        langNote.textContent = '⚠ Para vacantes remotas en USD se exige habitualmente Inglés B2/C1. Tu estimación y Match reflejan esa barrera.';
        langNote.classList.remove('hidden');
      } else {
        langNote.classList.add('hidden');
      }
    }

    try {
      const [tr, sen, skData, sigData] = await Promise.all([
        apiGet(`/api/trends?region=${encodeURIComponent(prof.reg)}&window_days=90`),
        apiGet(`/api/seniority?region=${encodeURIComponent(prof.reg)}&days=90`),
        apiGet(`/api/skills?region=${encodeURIComponent(prof.reg)}&days=90&area=${encodeURIComponent(prof.area)}&include_all=true`),
        apiGet(`/api/signals?type=job,salary&region=${encodeURIComponent(prof.reg)}&days_back=45&limit=180`),
      ]);

      const areaSum = (tr.area_summary || []).find((x) => x.it_area === prof.area);
      const senArea = (sen.areas || []).find((x) => x.it_area === prof.area);
      const lvlBand = senArea?.bands?.[prof.sen];
      const baseBand = (lvlBand && !lvlBand.insufficient_sample && lvlBand.median_usd !== null)
        ? lvlBand
        : (senArea?.bands?.all && !senArea.bands.all.insufficient_sample ? senArea.bands.all : null);

      const usedFallback = Boolean(baseBand && baseBand.level === 'all');

      if (baseBand && baseBand.median_usd !== null) {
        const p10 = baseBand.p10_usd;
        const p90 = baseBand.p90_usd;
        const degAdj = DEGREE_BONUS[prof.deg] || 0;
        const engAdj = prof.eng === 'C1' ? 0.10 : prof.eng === 'B2' ? 0.05 : prof.eng === 'A1' ? -0.05 : 0;
        const globalPenalty = (prof.reg === 'global' && (prof.eng === 'A1' || prof.eng === 'B1')) ? -0.10 : 0;
        const areaSkillHits = suggested.filter((s) => userSkills.has(s)).length;
        const factor = Math.min(0.95, Math.max(0.12, 0.36 + (prof.years * 0.032) + (areaSkillHits * 0.022) + degAdj + engAdj + globalPenalty));
        const estMed = Math.round((p10 + (p90 - p10) * factor) / 25) * 25;
        const pct = Math.min(95, Math.max(12, Math.round(factor * 100)));
        const small = baseBand.salary_samples >= 3 && baseBand.salary_samples < 10;

        lastProfileSummary = {
          ...prof,
          areaLabel: areaLabel(prof.area),
          regLabel: REG_LABEL[prof.reg],
          senLabel: prof.sen === 'jr' ? 'Junior' : prof.sen === 'mid' ? 'Mid / Semi-Senior' : 'Senior / Lead',
          engLabel: ENG_LABELS[prof.eng] || prof.eng,
          modLabel: prof.mod === 'all' ? 'Cualquiera' : prof.mod,
          p10,
          p50: estMed,
          p90,
          pct,
          samples: baseBand.salary_samples,
          smallSample: small,
          sources: areaSum?.sources_es || [],
          insufficient: false,
        };

        $('p-est-med').textContent = fmtMoney(estMed);
        $('p-est-band').textContent = `P10: ${fmtMoney(p10)} · P90: ${fmtMoney(p90)} · n=${baseBand.salary_samples}${small ? ' (Muestra pequeña)' : ''}${usedFallback ? ' · banda general área' : ''}`;
        $('p-est-pct').textContent = `P${pct}`;
        $('p-est-dot').style.left = `${pct}%`;
        $('p-est-bar').style.opacity = '1';
      } else {
        const nVal = baseBand?.salary_samples || areaSum?.salary_samples || 0;
        lastProfileSummary = {
          ...prof,
          areaLabel: areaLabel(prof.area),
          regLabel: REG_LABEL[prof.reg],
          senLabel: prof.sen === 'jr' ? 'Junior' : prof.sen === 'mid' ? 'Mid / Semi-Senior' : 'Senior / Lead',
          engLabel: ENG_LABELS[prof.eng] || prof.eng,
          modLabel: prof.mod === 'all' ? 'Cualquiera' : prof.mod,
          samples: nVal,
          sources: areaSum?.sources_es || [],
          insufficient: true,
        };
        $('p-est-med').textContent = `Muestra insuficiente (n=${nVal})`;
        $('p-est-band').textContent = `Se requieren ≥3 muestras salariales reales en ${areaLabel(prof.area)} (${REG_LABEL[prof.reg]}).`;
        $('p-est-pct').textContent = '—';
        $('p-est-bar').style.opacity = '0.25';
      }

      // Ranking estricto de ofertas vigentes (<= 45 días)
      const offers = (sigData.signals || []).filter((j) => !j.possibly_expired);
      cachedOffersForProfile[prof.reg] = offers;
      const ranked = offers.map((j) => ({ j, m: calcJobMatch(j, prof) })).sort((a, b) => b.m.total - a.m.total);
      const top5 = ranked.slice(0, 6);

      if (top5.length) {
        const avgM = Math.round(top5.reduce((a, x) => a + x.m.total, 0) / top5.length);
        $('p-match-avg').textContent = `Top ${top5.length} promedio: ${avgM}% (vigentes ≤45d)`;
        $('p-match-list').innerHTML = top5.map(({ j, m }) => {
          const col = m.total >= 75 ? '#10B981' : m.total >= 55 ? '#3B82F6' : '#F43F5E';
          const dash = 113.1, off = dash - (dash * m.total) / 100;
          const salStr = j.salary_usd !== null ? fmtMoney(j.salary_usd) : (j.area_p50 ? `Ref. ${fmtMoney(j.area_p50)}` : 'No publicado');
          const matchedChips = [
            ...(m.exactArea ? [`<span class="px-1.5 py-0.5 rounded font-mono text-[10px] bg-emerald-500/10 text-emerald-500 dark:text-emerald-400">✓ ${esc(j.it_area_es.split(' ').slice(0, 2).join(' '))}</span>`] : []),
            ...m.matched.map((s) => `<span class="px-1.5 py-0.5 rounded font-mono text-[10px] bg-emerald-500/10 text-emerald-500 dark:text-emerald-400">✓ ${esc(s)}</span>`),
            ...(m.engMatchOk ? ['<span class="px-1.5 py-0.5 rounded font-mono text-[10px] bg-emerald-500/10 text-emerald-500 dark:text-emerald-400">✓ Inglés B2+</span>'] : []),
          ];
          const gapChips = [
            ...m.gaps.map((g) => `<span class="px-1.5 py-0.5 rounded font-mono text-[10px] bg-rose-500/10 text-rose-500 dark:text-rose-400">✗ ${esc(g)}</span>`),
            ...m.missingSkills.map((s) => `<span class="px-1.5 py-0.5 rounded font-mono text-[10px] bg-amber-500/10 text-amber-500 dark:text-amber-400">✗ ${esc(s)}</span>`),
          ];

          return `
            <div data-mjid="${j.id}" class="mjob-card f-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-500/40 cursor-pointer"
              title="Desglose: Área ${m.areaPts}/40 · Stack ${m.stackPts}/35 · Seniority ${m.senPts}/15 · Idioma/Mod ${m.fitPts}/10">
              <div class="flex items-start gap-3.5 min-w-0">
                <div class="relative h-12 w-12 shrink-0 flex items-center justify-center">
                  <svg class="h-12 w-12 -rotate-90" viewBox="0 0 44 44">
                    <circle cx="22" cy="22" r="18" stroke="currentColor" stroke-opacity="0.12" stroke-width="4" fill="none"/>
                    <circle cx="22" cy="22" r="18" stroke="${col}" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="${dash}" stroke-dashoffset="${off.toFixed(1)}"/>
                  </svg>
                  <span class="absolute font-mono text-xs font-bold tabular">${m.total}%</span>
                </div>
                <div class="min-w-0">
                  <h4 class="font-display font-bold text-sm sm:text-base truncate">${esc(j.title)}</h4>
                  <p class="text-xs text-[var(--ink-2)] truncate">${esc(j.company)} · ${esc(j.location_es || j.country_es)} · ${esc(j.seniority)} · <span class="font-mono text-[10px] text-[var(--ink-3)]">${esc(j.freshness_label || '')}</span> · <span class="font-mono text-emerald-500 dark:text-emerald-400 font-semibold">${esc(salStr)}</span></p>
                  <div class="flex flex-wrap gap-1 mt-1.5">
                    ${matchedChips.join('')}
                    ${gapChips.join('')}
                  </div>
                </div>
              </div>
              <span class="font-mono text-xs text-blue-500 dark:text-blue-400 shrink-0 self-end sm:self-center">Ver →</span>
            </div>
          `;
        }).join('');
        document.querySelectorAll('.mjob-card').forEach((c) => {
          c.addEventListener('click', () => {
            const j = offers.find((x) => x.id === Number(c.dataset.mjid));
            if (j) openJobDrawer(j);
          });
        });
      } else {
        $('p-match-avg').textContent = '0 ofertas vigentes';
        $('p-match-list').innerHTML = '<div class="f-card rounded-2xl p-6 text-center text-xs text-[var(--ink-3)]">No hay ofertas vigentes (≤45d) en este mercado.</div>';
      }

      // ROI de Aprendizaje ESTRICTAMENTE restringido al área elegida por el usuario
      const areaOnlySet = new Set(AREA_SKILLS_MAP[prof.area] || []);
      const skStatsMap = new Map((skData.skills || []).map((s) => [s.name, s]));
      const allowedTargets = new Set([prof.area, ...(AREA_ADJACENCY[prof.area] || [])]);
      const areaOffers = offers.filter((j) => allowedTargets.has(j.it_area));

      const missingAreaSkills = [...areaOnlySet].filter((s) => !userSkills.has(s));
      const rois = missingAreaSkills.map((skName) => {
        const stat = skStatsMap.get(skName);
        const simSet = new Set(userSkills);
        simSet.add(skName);
        let unlocked = 0;
        let liftPtsSum = 0;
        let activeHits = 0;
        for (const j of areaOffers) {
          const requiresSkill = (j.skills || []).some((js) => js === skName || (SKILL_EQUIV[skName] || []).includes(js));
          if (!requiresSkill) continue;
          activeHits += 1;
          const before = calcJobMatch(j, prof).total;
          const after = calcJobMatch(j, { ...prof, skills: simSet }).total;
          liftPtsSum += Math.max(0, after - before);
          if (after >= 65 && before < 65) unlocked += 1;
        }
        const mentions = Math.max(activeHits, stat?.offer_mentions || 0);
        const med = stat && !stat.insufficient_sample ? stat.median_salary_usd : null;
        const n = stat?.salary_samples || 0;
        return { skill: skName, mentions, unlocked, avgLift: activeHits > 0 ? Math.round(liftPtsSum / activeHits) : 0, med, n };
      }).sort((a, b) => b.unlocked - a.unlocked || b.mentions - a.mentions || (b.med || 0) - (a.med || 0)).slice(0, 2);

      $('p-roi-box').innerHTML = rois.length
        ? rois.map((r) => `
          <div class="p-3.5 rounded-xl f-subtle flex flex-col justify-between gap-2.5">
            <div>
              <span class="font-display font-bold text-sm">+ ${esc(r.skill)}</span>
              <p class="font-mono text-[11px] text-emerald-500 dark:text-emerald-400 tabular mt-0.5">
                ${r.unlocked > 0 ? `Desbloquea +${r.unlocked} · ` : ''}${r.mentions} oferta(s) del área${r.avgLift > 0 ? ` · +${r.avgLift}% match` : ''}${r.med !== null ? ` · P50 ${fmtMoney(r.med)}${r.n < 10 ? ` (n=${r.n})` : ''}` : ''}
              </p>
            </div>
            <button type="button" data-sim-add="${esc(r.skill)}" class="sim-add-btn btn-primary w-full py-1.5 rounded-lg font-mono text-[10px] font-semibold cursor-pointer">
              + Simular agregándola
            </button>
          </div>
        `).join('')
        : '<p class="text-xs text-[var(--ink-3)] col-span-full">Ya marcaste todas las tecnologías sugeridas para esta área.</p>';

      document.querySelectorAll('.sim-add-btn').forEach((b) => {
        b.addEventListener('click', () => {
          userSkills.add(b.dataset.simAdd);
          renderProfile();
        });
      });
    } catch (err) {
      $('p-est-med').textContent = 'Sin conexión BD';
      $('p-est-band').textContent = err.message;
    }
  }

  // ===================== DRAWER UNIVERSAL DE AUDITORÍA =====================
  function openDrawer() {
    $('drawer-bg').classList.add('open');
  }
  function closeDrawer() {
    $('drawer-bg').classList.remove('open');
  }

  async function openAreaDrawer(areaCode, reg, lvl) {
    $('d-badge').textContent = `Área TI · ${REG_LABEL[reg] || reg.toUpperCase()}`;
    $('d-title').textContent = areaLabel(areaCode);
    $('d-sub').textContent = 'Cargando señales reales verificables…';
    $('d-content').innerHTML = '<div class="h-24 rounded-xl sk-line"></div><div class="h-16 rounded-xl sk-line"></div>';
    openDrawer();

    try {
      const [senData, sigData] = await Promise.all([
        apiGet(`/api/seniority?region=${encodeURIComponent(reg)}&days=90`),
        apiGet(`/api/signals?region=${encodeURIComponent(reg)}&it_area=${encodeURIComponent(areaCode)}&limit=25`),
      ]);
      const senArea = (senData.areas || []).find((a) => a.it_area === areaCode);
      const band = senArea?.bands?.[lvl] || senArea?.bands?.all;
      const lvlTxt = lvl === 'all' ? 'Todos los niveles' : lvl.toUpperCase();

      $('d-sub').textContent = `Nivel: ${lvlTxt} · ${senArea?.total_offers || 0} ofertas en 90d`;

      const kpiHtml = (!band || band.insufficient_sample || band.median_usd === null)
        ? `<div class="p-4 rounded-xl f-subtle font-mono text-xs text-[var(--ink-3)]">Muestra salarial insuficiente (&lt;3) para ${esc(lvlTxt)} (n=${band?.salary_samples || 0}).</div>`
        : `
          <div class="grid grid-cols-2 gap-2.5 font-mono tabular">
            <div class="p-3 rounded-xl f-subtle"><span class="block text-[10px] text-[var(--ink-3)]">P10 MÍNIMO</span><span class="text-sm font-bold">${fmtMoney(band.p10_usd)}</span></div>
            <div class="p-3 rounded-xl bg-blue-500/10 border border-blue-500/25"><span class="block text-[10px] text-blue-500 dark:text-blue-400">P50 MEDIANA</span><span class="text-sm font-bold text-blue-500 dark:text-blue-400">${fmtMoney(band.median_usd)}</span></div>
            <div class="p-3 rounded-xl f-subtle"><span class="block text-[10px] text-[var(--ink-3)]">PROMEDIO</span><span class="text-sm font-bold">${fmtMoney(band.avg_usd)}</span></div>
            <div class="p-3 rounded-xl f-subtle"><span class="block text-[10px] text-[var(--ink-3)]">P90 MÁXIMO</span><span class="text-sm font-bold">${fmtMoney(band.p90_usd)}</span></div>
          </div>
        `;

      const sigs = sigData.signals || [];
      const sigListHtml = sigs.length
        ? sigs.map((s) => {
          const href = safeUrl(s.url);
          const tag = s.signal_type === 'salary'
            ? fmtMoney(s.metric_value)
            : s.signal_type === 'layoff'
            ? `${fmtNum(s.metric_value)} roles`
            : s.signal_type === 'investment'
            ? 'Inversión'
            : 'Oferta';
          const inner = `
            <div class="min-w-0">
              <p class="text-xs leading-snug line-clamp-2">${esc(s.summary)}</p>
              <span class="font-mono text-[10px] text-[var(--ink-3)] block mt-1">${esc(s.event_date)} · ${esc(s.source_es)} · ${esc(tag)}</span>
            </div>
            ${href ? '<span class="font-mono text-blue-500 dark:text-blue-400 shrink-0 text-xs">↗</span>' : ''}
          `;
          return href
            ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="p-3 rounded-xl f-subtle flex justify-between gap-2 hover:border-blue-500/40 transition-colors">${inner}</a>`
            : `<div class="p-3 rounded-xl f-subtle flex justify-between gap-2">${inner}</div>`;
        }).join('')
        : '<p class="text-xs text-[var(--ink-3)]">Sin señales recientes para esta área.</p>';

      $('d-content').innerHTML = `
        ${kpiHtml}
        <div class="space-y-2">
          <span class="block font-mono text-[10px] uppercase text-[var(--ink-3)]">Señales reales de respaldo (${sigs.length})</span>
          ${sigListHtml}
        </div>
      `;
    } catch (err) {
      $('d-content').innerHTML = `<p class="text-xs text-rose-400">${esc(err.message)}</p>`;
    }
  }

  function openJobDrawer(j) {
    const href = safeUrl(j.url);
    const estNetUSD = j.salary_usd !== null
      ? Math.round(j.salary_usd * (j.country === 'CL' ? 0.79 : 0.84))
      : null;

    $('d-badge').textContent = j.source_es || 'Fuente';
    $('d-title').textContent = j.title || j.summary;
    $('d-sub').textContent = `${j.company || ''} · ${j.country_es || ''} · ${j.modality || ''}`;

    const salBlock = j.salary_usd !== null
      ? `
        <div class="p-4 rounded-xl f-subtle space-y-1.5">
          <span class="block font-mono text-[10px] uppercase text-[var(--ink-3)]">Salario Publicado</span>
          <div class="font-mono text-xl font-bold text-emerald-500 dark:text-emerald-400 tabular">${fmtMoney(j.salary_usd)} /mes</div>
          <div class="font-mono text-xs text-[var(--ink-2)] tabular">Estimación líquida aproximada: ~${fmtMoney(estNetUSD)}/mes</div>
        </div>
      `
      : `
        <div class="p-4 rounded-xl f-subtle space-y-1.5">
          <span class="block font-mono text-[10px] uppercase text-[var(--ink-3)]">Referencia de Mercado</span>
          <div class="font-mono text-sm font-semibold text-[var(--ink-2)]">${j.area_p50 !== null ? `No publicado · Mediana ${esc(j.it_area_es)}: ${fmtMoney(j.area_p50)}` : 'Sueldo no publicado'}</div>
        </div>
      `;

    const stackBlock = (j.skills || []).length
      ? `<div class="flex flex-wrap gap-1.5">${j.skills.map((s) => `<span class="px-2.5 py-1 rounded-lg f-subtle font-mono text-[11px]">${esc(s)}</span>`).join('')}</div>`
      : '<p class="text-xs text-[var(--ink-3)]">Sin tecnologías específicas detectadas en el titular.</p>';

    $('d-content').innerHTML = `
      ${salBlock}
      <div class="p-3.5 rounded-xl f-subtle text-xs space-y-1">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[var(--ink-2)]">Pulso corporativo</span>
          <span class="font-mono font-semibold">${esc(j.pulse_badge || '🟡 Estable')}</span>
        </div>
        <p class="text-[11px] text-[var(--ink-3)]">${esc(j.pulse_detail || '')}</p>
      </div>
      <div>
        <span class="block font-mono text-[10px] uppercase text-[var(--ink-3)] mb-2">Stack detectado</span>
        ${stackBlock}
      </div>
      <div class="text-xs text-[var(--ink-2)] leading-relaxed p-3 rounded-xl f-subtle">
        ${esc(j.summary)}
      </div>
      ${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="btn-primary w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"><span>Abrir fuente original</span><span>↗</span></a>` : ''}
    `;
    openDrawer();
  }

  // ===================== BUSCADOR UNIVERSAL (⌘K / CTRL+K) =====================
  let cmdkItems = [];
  let cmdkActive = 0;
  let cmdkTimer = null;

  function openCmdk() {
    setSystemPopover(false);
    $('cmdk-bg').classList.add('open');
    $('cmdk-input').value = '';
    cmdkActive = 0;
    runCmdkSearch('');
    setTimeout(() => $('cmdk-input').focus(), 40);
  }

  function closeCmdk() {
    $('cmdk-bg').classList.remove('open');
  }

  function renderCmdkList() {
    const box = $('cmdk-results');
    if (!cmdkItems.length) {
      box.innerHTML = '<div class="p-6 text-center text-xs text-[var(--ink-3)]">Sin resultados en PostgreSQL para esa búsqueda.</div>';
      return;
    }

    const kindColors = {
      area: 'text-blue-500 dark:text-blue-400 bg-blue-500/10',
      skill: 'text-emerald-500 dark:text-emerald-400 bg-emerald-500/10',
      job: 'text-[var(--ink-2)] bg-white/5',
      salary: 'text-emerald-500 dark:text-emerald-400 bg-emerald-500/10',
      investment: 'text-blue-500 dark:text-blue-400 bg-blue-500/10',
      layoff: 'text-rose-500 dark:text-rose-400 bg-rose-500/10',
    };

    box.innerHTML = cmdkItems.map((it, idx) => `
      <button type="button" role="option" data-cmdk-idx="${idx}" aria-selected="${idx === cmdkActive}"
        class="cmdk-item w-full text-left px-3 py-2.5 rounded-xl border border-transparent flex items-center justify-between gap-3 cursor-pointer transition-colors">
        <div class="min-w-0 flex items-center gap-2.5">
          <span class="font-mono text-[10px] px-1.5 py-0.5 rounded shrink-0 ${kindColors[it.kind] || 'f-subtle'}">${esc(it.kind_es)}</span>
          <div class="min-w-0">
            <span class="block text-xs font-semibold truncate">${esc(it.title)}</span>
            <span class="block text-[11px] text-[var(--ink-3)] truncate">${esc(it.subtitle)}</span>
          </div>
        </div>
        <span class="font-mono text-[10px] text-[var(--ink-3)] shrink-0 tabular">${esc(it.metric_label)}</span>
      </button>
    `).join('');

    box.querySelectorAll('.cmdk-item').forEach((btn) => {
      btn.addEventListener('click', () => executeCmdkItem(Number(btn.dataset.cmdkIdx)));
      btn.addEventListener('mouseenter', () => {
        cmdkActive = Number(btn.dataset.cmdkIdx);
        box.querySelectorAll('.cmdk-item').forEach((el, i) => el.setAttribute('aria-selected', String(i === cmdkActive)));
      });
    });

    const activeEl = box.querySelector(`[data-cmdk-idx="${cmdkActive}"]`);
    if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
  }

  async function runCmdkSearch(q) {
    $('cmdk-meta').textContent = 'Buscando…';
    try {
      const resp = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=20`);
      const data = await resp.json();
      cmdkItems = data.results || [];
      cmdkActive = 0;
      $('cmdk-meta').textContent = `${cmdkItems.length} resultado(s)`;
      renderCmdkList();
    } catch {
      $('cmdk-meta').textContent = 'Error de búsqueda';
    }
  }

  function executeCmdkItem(idx) {
    const it = cmdkItems[idx];
    if (!it) return;
    closeCmdk();
    if (it.kind === 'area') {
      switchView('panorama');
      openAreaDrawer(it.it_area, expReg, 'all');
    } else if (it.kind === 'skill') {
      jobReg = 'all';
      $('job-search').value = it.skill || it.title;
      switchView('ofertas');
    } else {
      openJobDrawer({
        title: it.title,
        company: it.source_es,
        country_es: it.country_es,
        country: it.country,
        modality: it.kind === 'investment' || it.kind === 'layoff' ? 'Noticia' : 'Oferta',
        it_area_es: it.it_area_es,
        source_es: it.source_es,
        summary: `${it.title} — ${it.subtitle} (${it.metric_label}, ${it.event_date || ''})`,
        url: it.url,
        salary_usd: null,
        area_p50: null,
        skills: [],
        pulse_badge: it.kind === 'layoff' ? '🔴 Recortes' : it.kind === 'investment' ? '🟢 Expansión' : '🟡 Estable',
        pulse_detail: `${it.source_es} · ${it.event_date || ''}`,
      });
    }
  }

  // ===================== EVENTOS =====================
  function bindEvents() {
    document.querySelectorAll('.nav-tab').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.nav)));
    document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.go)));

    document.querySelectorAll('.curr-btn').forEach((b) => {
      b.addEventListener('click', () => {
        currency = b.dataset.curr;
        syncCurrUI();
        refreshActiveView();
      });
    });

    $('theme-toggle').addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      $('theme-icon').textContent = isDark ? '☀' : '☾';
    });

    // Sistema Popover
    $('sys-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !$('sys-popover').classList.contains('is-open');
      setSystemPopover(open);
      if (open) loadStatus();
    });
    $('sys-close').addEventListener('click', () => setSystemPopover(false));
    document.addEventListener('click', (e) => {
      if ($('sys-popover').classList.contains('is-open') && !$('sys-popover').contains(e.target) && !$('sys-btn').contains(e.target)) {
        setSystemPopover(false);
      }
    });

    $('btn-docker-start').addEventListener('click', async () => {
      $('btn-docker-start').disabled = true;
      showToast('Iniciando PostgreSQL en Docker…', 'warn', false, false);
      try {
        const resp = await fetch('/api/docker/start', { method: 'POST' });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.detail || 'No se pudo iniciar Docker');
        applyStatus(data);
        clearCache();
        showToast(data.message || 'PostgreSQL iniciado.', 'ok', false, true);
        refreshActiveView();
      } catch (err) {
        showToast(err.message, 'error', false, false);
        $('btn-docker-start').disabled = false;
      }
    });

    $('btn-docker-stop').addEventListener('click', async () => {
      $('btn-docker-stop').disabled = true;
      showToast('Deteniendo PostgreSQL…', 'warn', false, false);
      try {
        const resp = await fetch('/api/docker/stop', { method: 'POST' });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.detail || 'No se pudo detener PostgreSQL');
        applyStatus(data);
        showToast(data.message || 'PostgreSQL detenido.', 'ok', false, true);
      } catch (err) {
        showToast(err.message, 'error', false, false);
        $('btn-docker-stop').disabled = false;
      }
    });

    $('btn-pipeline-run').addEventListener('click', async () => {
      const daysBack = Number($('pipe-days').value) || 90;
      const skipLlm = $('pipe-skip-llm').checked;
      $('btn-pipeline-run').disabled = true;
      $('btn-pipeline-run').textContent = 'Iniciando…';
      try {
        const resp = await fetch('/api/pipeline/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ days_back: daysBack, skip_llm: skipLlm, include_reddit: false }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.detail || 'No se pudo iniciar la recolección');
        showToast(`Recolección iniciada (${daysBack}d).`, 'warn', true, true);
        $('sys-logs-wrap').classList.remove('hidden');
        $('sys-log-state').textContent = 'ACTIVO';
        startPipelinePolling();
      } catch (err) {
        showToast(err.message, 'error', false, false);
        $('btn-pipeline-run').disabled = false;
        $('btn-pipeline-run').textContent = 'Actualizar datos ahora';
      }
    });

    $('toast-close').addEventListener('click', hideToast);
    $('toast-logs-btn').addEventListener('click', () => {
      setSystemPopover(true);
      $('sys-logs-wrap').classList.remove('hidden');
    });

    // Vista 1 controles
    document.querySelectorAll('.hero-reg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        renderHero(b.dataset.heroReg);
        renderAngles();
      });
    });
    document.querySelectorAll('.angle-nav').forEach((b) => b.addEventListener('click', () => setAngle(Number(b.dataset.angle))));
    document.querySelectorAll('.hmetric-btn').forEach((b) => b.addEventListener('click', () => { histMetric = b.dataset.hmetric; renderHistory(); }));
    $('hist-region').addEventListener('change', renderHistory);
    $('hist-area').addEventListener('change', renderHistory);
    document.querySelectorAll('.ereg-btn').forEach((b) => b.addEventListener('click', () => { expReg = b.dataset.ereg; renderExplorer(); }));
    document.querySelectorAll('.elvl-btn').forEach((b) => b.addEventListener('click', () => { expLvl = b.dataset.elvl; renderExplorer(); }));

    // Vista 2 controles
    document.querySelectorAll('.jreg-btn').forEach((b) => b.addEventListener('click', () => { jobReg = b.dataset.jreg; renderJobs(); }));
    $('job-only-saved').addEventListener('click', () => { onlySaved = !onlySaved; renderJobs(); });
    ['job-area', 'job-sen', 'job-mod', 'job-fresh'].forEach((id) => $(id).addEventListener('change', renderJobs));
    let jobSearchTimer = null;
    $('job-search').addEventListener('input', () => {
      clearTimeout(jobSearchTimer);
      jobSearchTimer = setTimeout(renderJobs, 180);
    });
    $('job-reset').addEventListener('click', () => {
      jobReg = 'all';
      onlySaved = false;
      $('job-area').value = 'all';
      $('job-sen').value = 'all';
      $('job-mod').value = 'all';
      $('job-fresh').value = '30';
      $('job-search').value = '';
      renderJobs();
    });

    // Vista 3 controles
    document.querySelectorAll('.treg-btn').forEach((b) => b.addEventListener('click', () => { techReg = b.dataset.treg; renderTechs(); }));
    $('tech-sort').addEventListener('change', renderTechs);

    // Vista 4 controles
    ['va-area', 'va-reg', 'vb-area', 'vb-reg'].forEach((id) => $(id).addEventListener('change', renderVersus));
    document.querySelectorAll('.vp-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const p = VS_PRESETS[Number(b.dataset.vp)];
        $('va-area').value = p[0];
        $('va-reg').value = p[1];
        $('vb-area').value = p[2];
        $('vb-reg').value = p[3];
        renderVersus();
      });
    });
    let swapDeg = 0;
    $('vs-swap').addEventListener('click', (e) => {
      swapDeg += 180;
      e.currentTarget.style.transform = `rotate(${swapDeg}deg)`;
      const a1 = $('va-area').value, a2 = $('va-reg').value;
      $('va-area').value = $('vb-area').value;
      $('va-reg').value = $('vb-reg').value;
      $('vb-area').value = a1;
      $('vb-reg').value = a2;
      renderVersus();
    });

    ['liq-cl-gross', 'liq-afp', 'liq-health', 'liq-us-gross', 'liq-fx', 'liq-fee', 'liq-boleta'].forEach((id) => {
      $(id).addEventListener('input', updateLiquido);
      $(id).addEventListener('change', updateLiquido);
    });

    // Vista 5 controles
    ['p-area', 'p-reg', 'p-sen', 'p-deg', 'p-eng', 'p-mod', 'p-years'].forEach((id) => {
      $(id).addEventListener('change', renderProfile);
      $(id).addEventListener('input', renderProfile);
    });
    $('p-skill-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = $('p-skill-add').value.trim();
      if (!raw) return;
      userSkills.add(raw);
      $('p-skill-add').value = '';
      renderProfile();
    });

    // Modal Metodología
    const openMethodology = () => {
      if (statusData) {
        $('meth-sources').textContent = String(statusData.source_count || 0);
        $('meth-total').textContent = fmtNum(statusData.total_signals || 0);
        $('meth-sources-list').innerHTML = (statusData.by_source || []).slice(0, 12).map(
          (s) => `<span class="px-2 py-1 rounded-lg f-subtle">${esc(s.source_es)} <span class="text-[var(--ink-3)]">(${fmtNum(s.count)})</span></span>`
        ).join('');
      }
      $('meth-fx').textContent = `${getFx()} CLP/USD`;
      $('methodology-bg').classList.add('open');
    };
    const closeMethodology = () => $('methodology-bg').classList.remove('open');
    $('meth-trigger').addEventListener('click', openMethodology);
    $('footer-meth-btn').addEventListener('click', openMethodology);
    $('meth-close').addEventListener('click', closeMethodology);
    $('methodology-bg').addEventListener('click', (e) => { if (e.target === $('methodology-bg')) closeMethodology(); });

    // Modal Negociación
    $('open-nego-btn').addEventListener('click', () => {
      const s = lastProfileSummary;
      if (!s) return;
      const bandBlock = s.insufficient
        ? `Banda salarial: Muestra insuficiente (<3 muestras reales, n=${s.samples}) en ${s.areaLabel} (${s.regLabel}).`
        : `BANDA SALARIAL REAL VERIFICADA (Mensual, n=${s.samples}${s.smallSample ? ' · muestra pequeña' : ''}):
• Piso de mercado (P10):  ${fmtMoney(s.p10)}
• Mediana estimada (P50): ${fmtMoney(s.p50)}  (Percentil P${s.pct})
• Techo de mercado (P90): ${fmtMoney(s.p90)}`;
      const srcs = (s.sources || []).length ? s.sources.join(', ') : 'Market Radar PostgreSQL';
      $('nego-text').textContent =
`FICHA DE RESPALDO SALARIAL · MARKET RADAR
--------------------------------------------------
Perfil: ${s.areaLabel} · Nivel ${s.senLabel} (${s.years} años)
Formación: ${s.deg}
Inglés: ${s.engLabel} · Modalidad buscada: ${s.modLabel}
Mercado de referencia: ${s.regLabel}
Stack validado: ${[...s.skills].join(', ') || 'Sin seleccionar'}

${bandBlock}

Metodología: Percentiles reales (PERCENTILE_CONT) filtrando outliers.
Fuentes verificables: ${srcs}.`;
      $('nego-bg').classList.add('open');
    });
    $('nego-close').addEventListener('click', () => $('nego-bg').classList.remove('open'));
    $('nego-bg').addEventListener('click', (e) => { if (e.target === $('nego-bg')) $('nego-bg').classList.remove('open'); });
    $('nego-copy-btn').addEventListener('click', async () => {
      const text = $('nego-text').textContent;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      const msg = $('nego-copied');
      msg.style.opacity = '1';
      setTimeout(() => { msg.style.opacity = '0'; }, 2200);
    });

    // Drawer cerrar
    $('drawer-close').addEventListener('click', closeDrawer);
    $('drawer-bg').addEventListener('click', (e) => { if (e.target === $('drawer-bg')) closeDrawer(); });

    // Cmd+K
    $('cmdk-trigger').addEventListener('click', openCmdk);
    $('cmdk-close').addEventListener('click', closeCmdk);
    $('cmdk-bg').addEventListener('click', (e) => { if (e.target === $('cmdk-bg')) closeCmdk(); });
    $('cmdk-input').addEventListener('input', (e) => {
      clearTimeout(cmdkTimer);
      cmdkTimer = setTimeout(() => runCmdkSearch(e.target.value), 160);
    });

    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if ($('cmdk-bg').classList.contains('open')) closeCmdk();
        else openCmdk();
        return;
      }
      if ($('cmdk-bg').classList.contains('open')) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (cmdkItems.length) {
            cmdkActive = (cmdkActive + 1) % cmdkItems.length;
            renderCmdkList();
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (cmdkItems.length) {
            cmdkActive = (cmdkActive - 1 + cmdkItems.length) % cmdkItems.length;
            renderCmdkList();
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          executeCmdkItem(cmdkActive);
        } else if (e.key === 'Escape') {
          closeCmdk();
        }
        return;
      }
      if (e.key === 'Escape') {
        closeDrawer();
        $('nego-bg').classList.remove('open');
        $('methodology-bg').classList.remove('open');
        setSystemPopover(false);
      }
    });
  }

  // ===================== MOTOR 3D + CANVAS VIVO 60FPS =====================
  function initCanvasAnd3D() {
    const canvas = $('fintech-bg');
    const ctx = canvas.getContext('2d');
    const heroRig = $('hero-rig');
    const anglesRig = $('angles-rig');
    let cw = 0, ch = 0;
    const mouse = { tx: 0, ty: 0, mx: 0, my: 0 };
    const ripples = [];
    const orbs = [
      { x: 0.22, y: 0.25, r: 0.38, vx: 0.00014, vy: 0.00010, dark: 'rgba(37,99,235,0.14)', light: 'rgba(37,99,235,0.08)' },
      { x: 0.78, y: 0.35, r: 0.34, vx: -0.00012, vy: 0.00013, dark: 'rgba(16,185,129,0.11)', light: 'rgba(16,185,129,0.07)' },
    ];

    const resize = () => {
      cw = canvas.width = window.innerWidth;
      ch = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    window.addEventListener('mousemove', (e) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });

    window.addEventListener('click', (e) => {
      ripples.push({ x: e.clientX, y: e.clientY, r: 4, alpha: 0.34 });
    });

    function animate() {
      mouse.mx += (mouse.tx - mouse.mx) * 0.08;
      mouse.my += (mouse.ty - mouse.my) * 0.08;
      const isDark = document.documentElement.classList.contains('dark');
      const isDesktop = window.innerWidth >= 1024;

      if (isDesktop && heroRig) {
        heroRig.style.transform = `rotateX(${(-mouse.my * 7).toFixed(2)}deg) rotateY(${(mouse.mx * 9).toFixed(2)}deg)`;
      } else if (heroRig) {
        heroRig.style.transform = 'none';
      }

      if (isDesktop && anglesRig) {
        cARx += (tARx - mouse.my * 4 - cARx) * 0.08;
        cARy += (tARy + mouse.mx * 5 - cARy) * 0.08;
        anglesRig.style.transform = `rotateX(${cARx.toFixed(2)}deg) rotateY(${cARy.toFixed(2)}deg)`;
      } else if (anglesRig) {
        anglesRig.style.transform = 'none';
      }

      ctx.clearRect(0, 0, cw, ch);

      orbs.forEach((o) => {
        o.x += o.vx;
        o.y += o.vy;
        if (o.x < 0.08 || o.x > 0.92) o.vx *= -1;
        if (o.y < 0.08 || o.y > 0.92) o.vy *= -1;
        const g = ctx.createRadialGradient(
          o.x * cw + mouse.mx * 24,
          o.y * ch + mouse.my * 18,
          0,
          o.x * cw,
          o.y * ch,
          o.r * Math.max(cw, ch)
        );
        g.addColorStop(0, isDark ? o.dark : o.light);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, cw, ch);
      });

      const gs = 56;
      const ox = (-mouse.mx * 14) % gs;
      const oy = (-mouse.my * 12) % gs;
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.032)' : 'rgba(9,9,11,0.04)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = ox; x < cw; x += gs) { ctx.moveTo(x, 0); ctx.lineTo(x, ch); }
      for (let y = oy; y < ch; y += gs) { ctx.moveTo(0, y); ctx.lineTo(cw, y); }
      ctx.stroke();

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 4;
        rp.alpha *= 0.93;
        if (rp.alpha < 0.01) { ripples.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = isDark ? `rgba(59,130,246,${rp.alpha})` : `rgba(37,99,235,${rp.alpha * 0.7})`;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  }

  // ===================== INICIALIZACIÓN =====================
  async function init() {
    populateAreaSelects();
    syncCurrUI();
    bindEvents();
    setAngle(0);
    updateLiquido();
    initCanvasAnd3D();
    switchView('panorama');
    await loadStatus();
    await renderAngles();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
