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

  const AREA_ICONS = {
    'Backend': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><circle cx="7" cy="7" r="1"/><circle cx="7" cy="17" r="1"/></svg>',
    'Frontend': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 14l-2 2 2 2M15 14l2 2-2 2"/></svg>',
    'Data Engineering': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6"/><path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6"/></svg>',
    'AI/ML': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z"/><path d="M19 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z"/></svg>',
    'Generative AI': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4"/><circle cx="12" cy="12" r="3"/></svg>',
    'DevOps/Cloud': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6.5 19h11a4.5 4.5 0 0 0 .9-8.9A6 6 0 0 0 6.8 8.3 4 4 0 0 0 6.5 19z"/></svg>',
    'Cybersecurity': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 3v5c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>',
    'QA/Testing': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.3 2.3 4.7-5"/></svg>',
    'IT Support': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/></svg>',
    'General Tech': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/><line x1="14" y1="5" x2="10" y2="19"/></svg>',
  };

  const AREA_SKILLS_MAP = {
    'Backend': ['Python', 'Java', 'Node.js', 'Go', 'C# / .NET', 'FastAPI', 'Spring Boot', 'PostgreSQL', 'Redis', 'Docker', 'AWS', 'Microservicios', 'GraphQL', 'REST API'],
    'Frontend': ['TypeScript', 'JavaScript', 'React', 'Next.js', 'Vue', 'Angular', 'Tailwind CSS', 'HTML/CSS', 'Testing (Jest/Playwright)', 'Figma', 'GraphQL'],
    'Data Engineering': ['SQL', 'Python', 'Spark', 'Airflow', 'dbt', 'Power BI', 'Tableau', 'Snowflake', 'BigQuery', 'Databricks', 'AWS/GCP', 'ETL'],
    'AI/ML': ['Python', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'LLM / IA', 'LangChain', 'Hugging Face', 'MLOps', 'FastAPI', 'Vector DBs', 'AWS SageMaker'],
    'Generative AI': ['Python', 'LLM / IA', 'LangChain', 'PyTorch', 'Hugging Face', 'MLOps', 'FastAPI', 'Vector DBs', 'AWS SageMaker', 'Docker'],
    'DevOps/Cloud': ['AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD (GitHub Actions)', 'Linux', 'Prometheus/Grafana', 'Ansible', 'Python'],
    'Cybersecurity': ['SIEM', 'SOC', 'Pentesting', 'OWASP', 'Cloud Security (IAM)', 'DevSecOps', 'ISO 27001', 'Zero Trust', 'Python', 'Linux', 'Redes/Firewalls'],
    'QA/Testing': ['Selenium', 'Playwright', 'Cypress', 'Postman', 'JUnit/Pytest', 'CI/CD (GitHub Actions)', 'Performance Testing (JMeter/k6)', 'SQL', 'API Testing'],
    'IT Support': ['Linux', 'Windows Server', 'Active Directory', 'Redes TCP/IP', 'Help Desk / ITIL', 'Cloud M365/Google Workspace', 'Bash/PowerShell', 'Virtualización'],
    'General Tech': ['Python', 'SQL', 'AWS', 'Docker', 'JavaScript', 'TypeScript', 'React', 'Linux', 'LLM / IA', 'REST API'],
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

  const ENG_LABELS = { A1: 'Básico (A1–A2)', B1: 'Intermedio (B1)', B2: 'Avanzado Conversacional (B2)', C1: 'Fluido / Bilingüe (C1–C2)' };
  const REG_LABEL = { chile: 'Chile', latam: 'LATAM', global: 'Global' };
  const SHORT_AREA = {
    'DevOps/Cloud': 'DevOps', 'AI/ML': 'IA/ML', 'Generative AI': 'GenAI', 'Backend': 'Backend',
    'Data Engineering': 'Datos', 'Cybersecurity': 'Ciber', 'Frontend': 'Frontend',
    'QA/Testing': 'QA', 'IT Support': 'Soporte', 'General Tech': 'General',
  };

  const TECH_CATEGORY = {
    'Python': 'lang', 'Java': 'lang', 'Node.js': 'lang', 'Go': 'lang', 'Spring Boot': 'lang', 'FastAPI': 'lang',
    'TypeScript': 'front', 'React': 'front',
    'SQL': 'data', 'PostgreSQL': 'data',
    'AWS': 'cloud', 'Docker': 'cloud', 'Kubernetes': 'cloud', 'Terraform': 'cloud',
    'LLM / IA': 'ai',
  };

  const TECH_CAT_META = {
    lang:  { label: 'Lenguajes / Backend', colorDark: '#3B82F6', colorLight: '#2563EB' },
    front: { label: 'Frontend',            colorDark: '#06B6D4', colorLight: '#0891B2' },
    data:  { label: 'Datos / BD',          colorDark: '#F59E0B', colorLight: '#D97706' },
    cloud: { label: 'Cloud / DevOps',      colorDark: '#6366F1', colorLight: '#4F46E5' },
    ai:    { label: 'IA / LLM',            colorDark: '#8B5CF6', colorLight: '#7C3AED' },
  };

  // Estado
  let currency = 'USD';
  let currentView = 'panorama';
  let p1Tab = 'resumen';
  let v4Tab = 'comparador';
  let heroReg = 'chile';
  let histMetric = 'salary';
  let expReg = 'chile';
  let expLvl = 'all';
  let expMode = 'cards';
  let expSort = { key: 'score', dir: 'desc' };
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
  let lastExplorerRows = [];
  let lastTechs = [];
  let savedJobs = {};
  try { savedJobs = JSON.parse(localStorage.getItem('mr_saved_jobs') || '{}'); } catch { savedJobs = {}; }

  const apiCache = new Map();

  // Instancias ECharts
  const charts = { history: null, techBubble: null, vsRadar: null, liquido: null, profileGauge: null };
  let donutInstances = [];
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ===================== HELPERS =====================
  const $ = (id) => document.getElementById(id);
  const isDarkTheme = () => document.documentElement.classList.contains('dark');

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
      return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : null;
    } catch { return null; }
  }

  function fmtNum(n) {
    const v = Number(n);
    return Number.isFinite(v) ? Math.round(v).toLocaleString('es-CL') : '—';
  }

  function fmtMoney(usd, signed = false) {
    if (usd === null || usd === undefined || !Number.isFinite(Number(usd))) return 'Muestra insuficiente';
    const val = Number(usd);
    const sign = signed ? (val >= 0 ? '+' : '-') : (val < 0 ? '-' : '');
    const abs = Math.abs(val);
    if (currency === 'CLP') {
      const clp = Math.round((abs * getFx()) / 1000) * 1000;
      return `${sign}$${clp.toLocaleString('es-CL')}`;
    }
    return `${sign}US$ ${Math.round(abs).toLocaleString('es-CL')}`;
  }

  function fmtUsdAndClp(usd) {
    if (usd === null || usd === undefined || !Number.isFinite(Number(usd))) return 'Muestra insuficiente';
    const u = Math.round(Number(usd)).toLocaleString('es-CL');
    const c = (Math.round((Number(usd) * getFx()) / 1000) * 1000).toLocaleString('es-CL');
    return `US$ ${u} · $${c} CLP`;
  }

  function fmtCLP(clp, signed = false) {
    const val = Number(clp) || 0;
    const sign = signed ? (val >= 0 ? '+' : '-') : (val < 0 ? '-' : '');
    return `${sign}$${Math.round(Math.abs(val)).toLocaleString('es-CL')}`;
  }

  function areaLabel(code) {
    const f = IT_AREAS.find((a) => a.code === code);
    return f ? f.label : code;
  }

  function areaShort(code, fallback = '') {
    return SHORT_AREA[code] || (fallback || areaLabel(code)).split(' ')[0];
  }

  function renderAreaPill(code, customLabel = null) {
    const icon = AREA_ICONS[code] || AREA_ICONS['General Tech'];
    const lbl = customLabel || areaLabel(code);
    return `<span class="area-pill" data-area="${esc(code)}">${icon}<span>${esc(lbl)}</span></span>`;
  }

  function chartPalette() {
    const dark = isDarkTheme();
    return {
      dark,
      ink1: dark ? '#F8FAFC' : '#0F172A',
      ink2: dark ? '#CBD5E1' : '#334155',
      ink3: dark ? '#94A3B8' : '#475569',
      grid: dark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)',
      axis: dark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.22)',
      ttBg: dark ? '#1B2438' : '#FFFFFF',
      ttBd: dark ? 'rgba(148, 163, 184, 0.30)' : '#CBD5E1',
      emerald: dark ? '#10B981' : '#059669',
      emeraldTxt: dark ? '#34D399' : '#047857',
      blue: dark ? '#3B82F6' : '#2563EB',
      violet: dark ? '#8B5CF6' : '#7C3AED',
      amber: dark ? '#F59E0B' : '#D97706',
      rose: dark ? '#F43F5E' : '#E11D48',
    };
  }

  function baseTooltipStyle(p) {
    return {
      confine: true,
      backgroundColor: p.ttBg,
      borderColor: p.ttBd,
      borderWidth: 1,
      padding: [12, 14],
      textStyle: { color: p.ink1, fontFamily: 'Inter, system-ui, sans-serif', fontSize: 13 },
      extraCssText: 'border-radius: 12px; box-shadow: 0 18px 42px -10px rgba(0,0,0,0.45); backdrop-filter: blur(16px); max-width: 320px;',
    };
  }

  function ensureChart(key, domId) {
    const el = $(domId);
    if (!el || typeof window.echarts === 'undefined') return null;
    if (el.clientWidth === 0 || el.clientHeight === 0) return null;
    if (!charts[key] || charts[key].isDisposed() || charts[key].getDom() !== el) {
      if (charts[key] && !charts[key].isDisposed()) charts[key].dispose();
      charts[key] = window.echarts.init(el, null, { renderer: 'canvas' });
    }
    return charts[key];
  }

  function resizeAllVisibleCharts() {
    requestAnimationFrame(() => {
      Object.values(charts).forEach((inst) => {
        if (inst && !inst.isDisposed() && inst.getDom().clientWidth > 0) {
          inst.resize();
        }
      });
      donutInstances.forEach((inst) => {
        if (inst && !inst.isDisposed() && inst.getDom().clientWidth > 0) {
          inst.resize();
        }
      });
    });
  }

  function disposeDonuts() {
    donutInstances.forEach((inst) => { if (inst && !inst.isDisposed()) inst.dispose(); });
    donutInstances = [];
  }

  function saveStorage() {
    try { localStorage.setItem('mr_saved_jobs', JSON.stringify(savedJobs)); } catch {}
  }

  async function apiGet(url, force = false) {
    if (!force && apiCache.has(url)) return apiCache.get(url);
    const resp = await fetch(url);
    if (!resp.ok) {
      let detail = `Error HTTP ${resp.status}`;
      try { const j = await resp.json(); if (j?.detail) detail = j.detail; } catch {}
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
    const allOpts = ['<option value="all">Todas las áreas TI</option>', ...IT_AREAS.map((a) => `<option value="${esc(a.code)}">${esc(a.label)}</option>`)].join('');
    $('hist-area').innerHTML = allOpts;
    $('job-area').innerHTML = allOpts;
    const vsOpts = IT_AREAS.map((a) => `<option value="${esc(a.code)}">${esc(a.label)}</option>`).join('');
    $('va-area').innerHTML = vsOpts;
    $('vb-area').innerHTML = vsOpts;
    $('va-area').value = 'Backend';
    $('vb-area').value = 'Backend';
    $('p-area').innerHTML = vsOpts;
    $('p-area').value = 'Backend';
  }

  // ===================== TOOLTIP FLOTANTE INTELIGENTE =====================
  function initSmartTooltip() {
    const tip = $('smart-tooltip');
    let activeTarget = null;

    const position = (x, y) => {
      const pad = 14;
      const r = tip.getBoundingClientRect();
      let left = x + pad;
      let top = y + pad;
      if (left + r.width > window.innerWidth - 10) left = Math.max(10, x - r.width - pad);
      if (top + r.height > window.innerHeight - 10) top = Math.max(10, y - r.height - pad);
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
    };

    document.addEventListener('mouseover', (e) => {
      const el = e.target.closest('[data-tip-title]');
      if (!el) return;
      activeTarget = el;
      const title = el.getAttribute('data-tip-title') || '';
      const body = el.getAttribute('data-tip-body') || '';
      const meta = el.getAttribute('data-tip-meta') || '';
      tip.innerHTML = `<div class="tt-title">${esc(title)}</div><div class="tt-body">${esc(body)}</div>${meta ? `<div class="tt-meta">${esc(meta)}</div>` : ''}`;
      tip.setAttribute('aria-hidden', 'false');
      tip.classList.add('is-visible');
      position(e.clientX, e.clientY);
    });

    document.addEventListener('mousemove', (e) => {
      if (!activeTarget) return;
      position(e.clientX, e.clientY);
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
      if (!activeTarget) return;
      const related = e.relatedTarget ? e.relatedTarget.closest('[data-tip-title]') : null;
      if (related !== activeTarget) {
        activeTarget = null;
        tip.classList.remove('is-visible');
        tip.setAttribute('aria-hidden', 'true');
      }
    });
  }

  // ===================== TOAST & SISTEMA POPOVER =====================
  function hideToast() {
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    $('sys-toast').classList.remove('is-open');
  }

  function showToast(message, kind = 'ok', showLogsBtn = false, autoHide = true) {
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    const dot = $('toast-dot');
    dot.className = 'h-2.5 w-2.5 rounded-full shrink-0 ' + (kind === 'error' ? 'bg-rose-500' : kind === 'warn' ? 'bg-amber-500' : 'bg-emerald-500');
    $('toast-msg').textContent = message;
    $('toast-logs-btn').classList.toggle('hidden', !showLogsBtn);
    $('sys-toast').classList.add('is-open');
    if (autoHide) toastTimer = setTimeout(hideToast, 5200);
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
    const dotCls = isRunning ? 'bg-amber-500' : ok ? 'bg-emerald-500' : 'bg-rose-500';
    $('sys-dot').className = `live-dot h-2 w-2 rounded-full ${dotCls}`;
    $('pop-dot').className = `h-2.5 w-2.5 rounded-full shrink-0 ${dotCls}`;
    $('sys-count').textContent = ok ? fmtNum(st.total_signals) : 'OFF';
    $('pop-title').textContent = isRunning ? 'Recolectando datos…' : ok ? 'PostgreSQL activo' : st?.docker_running ? 'PostgreSQL detenido' : 'Docker Desktop detenido';

    const upd = st?.last_updated ? new Date(st.last_updated).toLocaleString('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'sin registros';
    $('pop-sub').textContent = ok ? `Actualizado: ${upd}` : st?.docker_error || 'Usa Encender Docker para iniciar.';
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
      $('angle4-title').textContent = `Convergencia de ${st.source_count} Fuentes Reales`;
      $('angle4-footer').textContent = `PostgreSQL · ${fmtNum(st.total_signals)} señales ✓`;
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
      $('sys-dot').className = 'h-2 w-2 rounded-full bg-rose-500';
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
          if (p.error) showToast(`Error en recolección: ${p.error}`, 'error', true, false);
          else {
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

  // ===================== NAVEGACIÓN, SUB-TABS, TEMA & MONEDA =====================
  function setSegButtons(selector, attr, activeVal, extraBase = 'px-3.5 py-1.5 rounded-lg transition-all cursor-pointer') {
    document.querySelectorAll(selector).forEach((b) => {
      const on = b.dataset[attr] === activeVal;
      const base = b.className.split(' ').filter((c) => !['seg-active', 'seg-inactive', 'bg-blue-600', 'text-white', 'font-semibold'].includes(c))[0];
      b.className = `${base} ${extraBase} ${on ? 'seg-active' : 'seg-inactive'}`;
    });
  }

  function switchView(v) {
    currentView = v;
    document.querySelectorAll('.view-panel').forEach((p) => p.classList.toggle('active', p.id === `view-${v}`));
    document.querySelectorAll('.nav-tab').forEach((b) => {
      const active = b.dataset.nav === v;
      b.className = `nav-tab shrink-0 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer ${active ? 'seg-active' : 'seg-inactive font-medium'}`;
    });
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    refreshActiveView();
    setTimeout(resizeAllVisibleCharts, 40);
  }

  function switchP1Tab(tab) {
    p1Tab = tab;
    document.querySelectorAll('.p1-tab-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.p1Tab === tab));
    $('p1-panel-resumen').classList.toggle('active', tab === 'resumen');
    $('p1-panel-explorador').classList.toggle('active', tab === 'explorador');
    if (tab === 'resumen') {
      renderHero(heroReg);
      renderAngles();
      renderHistory();
    } else {
      renderExplorer();
    }
    setTimeout(resizeAllVisibleCharts, 40);
  }

  function switchV4Tab(tab) {
    v4Tab = tab;
    document.querySelectorAll('.v4-tab-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.v4Tab === tab));
    $('v4-panel-comparador').classList.toggle('active', tab === 'comparador');
    $('v4-panel-liquido').classList.toggle('active', tab === 'liquido');
    if (tab === 'comparador') renderVersus();
    else updateLiquido();
    setTimeout(resizeAllVisibleCharts, 40);
  }

  function refreshActiveView() {
    if (currentView === 'panorama') {
      if (p1Tab === 'resumen') {
        renderHero(heroReg);
        renderAngles();
        renderHistory();
      } else {
        renderExplorer();
      }
    } else if (currentView === 'ofertas') {
      renderJobs();
    } else if (currentView === 'tecnologias') {
      renderTechs();
    } else if (currentView === 'versus') {
      if (v4Tab === 'comparador') renderVersus();
      else updateLiquido();
    } else if (currentView === 'perfil') {
      renderProfile();
    }
  }

  function syncCurrUI() {
    setSegButtons('.curr-btn', 'curr', currency, 'px-2.5 py-1 rounded-lg transition-all cursor-pointer');
  }

  // ===================== VISTA 1A: HERO 3D & 4 ÁNGULOS BENTO =====================
  function buildSparkPath(values, width = 320, height = 68, padTop = 8, padBot = 10) {
    if (!values.length) return { line: '', area: '', dotY: 34 };
    const minV = Math.min(...values);
    const maxV = Math.max(...values);
    const span = Math.max(maxV - minV, 1);
    const step = values.length > 1 ? width / (values.length - 1) : width;
    const pts = values.map((v, i) => [i * step, (height - padBot) - ((v - minV) / span) * (height - padTop - padBot)]);
    const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    return { line, area: `${line} L${width} ${height} L0 ${height} Z`, dotY: pts[pts.length - 1][1] };
  }

  async function renderHero(reg) {
    heroReg = reg;
    setSegButtons('.hero-reg-btn', 'heroReg', reg);
    $('hero-card-reg-badge').textContent = REG_LABEL[reg];
    $('hist-region').value = reg;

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
        $('hero-kpi-samples').textContent = `${fmtNum(band.samples)} muestras reales`;
        $('hero-float-med').textContent = `${fmtMoney(band.p50)}/mes`;
        $('hero-stat-p50').textContent = fmtMoney(band.p50);
      } else {
        $('hero-kpi-range').textContent = 'Muestra insuficiente';
        $('hero-kpi-samples').textContent = `n=${band.samples || 0} (<3)`;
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
      $('hero-trend-delta').textContent = (pChg !== null && pChg !== undefined && Math.abs(pChg) <= 400)
        ? `${pChg >= 0 ? '+' : ''}${pChg.toFixed(1)}% 12m`
        : `${fmtNum(firstVol)} → ${fmtNum(lastVol)}`;
      $('hero-trend-delta').className = `font-semibold tabular ${(pChg ?? 0) >= 0 ? 'sem-emerald' : 'sem-rose'}`;

      const withSal = summaries.filter((s) => !s.insufficient_sample && s.median_salary !== null).slice(0, 3);
      if (!withSal.length) {
        $('hero-bars').innerHTML = '<p class="text-xs font-mono text-[var(--ink-3)] text-center py-2">Muestra insuficiente (&lt;3) para bandas salariales.</p>';
      } else {
        const maxScale = Math.max(...withSal.map((x) => Number(x.p90_salary || x.median_salary || 1))) * 1.08;
        $('hero-bars').innerHTML = withSal.map((r) => {
          const l = (r.p10_salary / maxScale) * 100;
          const w = Math.max(5, ((r.p90_salary - r.p10_salary) / maxScale) * 100);
          const m = (r.median_salary / maxScale) * 100;
          return `
            <div class="cursor-help" data-tip-title="${esc(r.it_area_es)}" data-tip-body="Rango P10 ${fmtMoney(r.p10_salary)} – P90 ${fmtMoney(r.p90_salary)} (${fmtUsdAndClp(r.median_salary)})" data-tip-meta="n=${r.salary_samples} muestras reales">
              <div class="flex justify-between items-center text-xs font-medium mb-1.5 gap-2">
                <span class="truncate">${esc(r.it_area_es)}</span>
                <span class="font-mono font-bold sem-emerald tabular shrink-0">${fmtMoney(r.median_salary)}</span>
              </div>
              <div class="range-track" style="height:8px;">
                <div class="bar-smooth absolute top-0 h-full rounded-full bg-blue-500/35" style="left:${l.toFixed(1)}%;width:${w.toFixed(1)}%"></div>
                <div class="bar-smooth absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-2 rounded-full bg-emerald-500 shadow" style="left:${m.toFixed(1)}%"></div>
              </div>
            </div>
          `;
        }).join('');
      }
    } catch (err) {
      $('hero-kpi-area').textContent = 'BD detenida';
      $('hero-bars').innerHTML = `<p class="text-xs font-mono sem-rose">${esc(err.message)}</p>`;
    }
  }

  function renderAngle4Sources(st) {
    const top6 = (st?.by_source || []).slice(0, 6);
    if (!top6.length) {
      $('angle4-sources').innerHTML = '<p class="col-span-full text-xs text-[var(--ink-3)]">Sin fuentes registradas.</p>';
      return;
    }
    const tones = ['sem-emerald', 'sem-blue', 'sem-violet', '', 'sem-amber', 'sem-rose'];
    $('angle4-sources').innerHTML = top6.map((s, idx) => `
      <div class="p-3.5 rounded-xl f-subtle cursor-help" data-tip-title="Fuente: ${esc(s.source_es)}" data-tip-body="Total de registros normalizados e insertados con hash SHA-256 único en PostgreSQL." data-tip-meta="${fmtNum(s.count)} señales verificables">
        <span class="block text-xs text-[var(--ink-3)] truncate">${esc(s.source_es)}</span>
        <span class="text-lg font-bold tabular ${tones[idx] || ''}">${fmtNum(s.count)}</span>
      </div>
    `).join('');
  }

  async function renderAngles() {
    try {
      const [regTr, glob365] = await Promise.all([
        apiGet(`/api/trends?region=${encodeURIComponent(heroReg)}&window_days=90`),
        apiGet('/api/trends?region=global&window_days=365'),
      ]);

      // Ángulo 01: Demanda 90d
      $('angle1-reg-badge').textContent = REG_LABEL[heroReg];
      const topDem = [...(regTr.area_summary || [])]
        .filter((x) => x.demand_signals > 0)
        .sort((a, b) => b.demand_pct_change - a.demand_pct_change || b.demand_signals - a.demand_signals)
        .slice(0, 4);
      const maxD = Math.max(10, ...topDem.map((x) => Math.abs(x.demand_pct_change)));
      $('angle1-bars').innerHTML = topDem.length
        ? topDem.map((x) => {
          const pct = x.demand_pct_change;
          const w = Math.max(8, Math.min(100, (Math.abs(pct) / maxD) * 100));
          const col = pct < 0 ? 'bg-rose-500' : 'bg-blue-500';
          const txtCol = pct < 0 ? 'sem-rose' : 'sem-emerald';
          return `
            <div class="cursor-help" data-tip-title="${esc(x.it_area_es)} · Demanda 90d" data-tip-body="Variación suavizada comparando la ventana actual vs. período previo equivalente (${x.offer_count || x.demand_signals} ofertas)." data-tip-meta="Confianza: ${x.sample_confidence || 'media'} · Puntaje ${x.opportunity_score >= 0 ? '+' : ''}${x.opportunity_score.toFixed(1)}">
              <div class="flex justify-between items-center text-sm mb-1.5 gap-2">
                <div class="flex items-center gap-2 min-w-0">${renderAreaPill(x.it_area, areaShort(x.it_area, x.it_area_es))}<span class="font-mono text-xs text-[var(--ink-3)] tabular">${x.offer_count || x.demand_signals} ofertas</span></div>
                <span class="font-mono ${txtCol} font-bold tabular shrink-0">${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%</span>
              </div>
              <div class="range-track" style="height:10px;">
                <div class="bar-smooth h-full rounded-full ${col}" style="width:${w.toFixed(1)}%"></div>
              </div>
            </div>
          `;
        }).join('')
        : '<p class="text-sm text-[var(--ink-3)]">Sin datos suficientes en esta región.</p>';
      const highConf = (regTr.area_summary || []).filter((x) => x.sample_confidence === 'alta').length;
      $('angle1-conf').textContent = `Alta confianza: ${highConf} áreas`;

      // Ángulo 02: Bandas P10·P50·P90
      $('angle2-unit-badge').textContent = currency === 'CLP' ? 'CLP / mes' : 'USD / mes';
      const bandAreas = [...(regTr.area_summary || [])]
        .filter((x) => !x.insufficient_sample && x.median_salary !== null)
        .sort((a, b) => b.salary_samples - a.salary_samples)
        .slice(0, 2);
      if (bandAreas.length) {
        const maxScale = Math.max(...bandAreas.map((x) => x.p90_salary)) * 1.1;
        $('angle-bands-box').innerHTML = bandAreas.map((it) => `
          <div class="cursor-help" data-tip-title="${esc(it.it_area_es)} · Banda Real" data-tip-body="Mediana P50: ${fmtUsdAndClp(it.median_salary)}. Rango central del 80% del mercado entre P10 y P90." data-tip-meta="n=${it.salary_samples} muestras salariales">
            <div class="flex justify-between items-center text-sm font-semibold mb-2 gap-2">
              <span class="truncate">${esc(areaShort(it.it_area, it.it_area_es))} <span class="font-mono text-xs ${it.small_sample ? 'sem-amber' : 'text-[var(--ink-3)]'}">(n=${it.salary_samples})</span></span>
              <span class="font-mono sem-emerald tabular shrink-0">${fmtMoney(it.median_salary)}</span>
            </div>
            <div class="range-track">
              <div class="absolute top-0 h-full rounded-full bg-emerald-500/30" style="left:${(it.p10_salary / maxScale * 100).toFixed(1)}%;width:${Math.max(5, (it.p90_salary - it.p10_salary) / maxScale * 100).toFixed(1)}%"></div>
              <div class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-2 rounded-full bg-emerald-500 shadow" style="left:${(it.median_salary / maxScale * 100).toFixed(1)}%"></div>
            </div>
            <div class="flex justify-between font-mono text-xs text-[var(--ink-3)] mt-1.5 tabular">
              <span>P10 ${fmtMoney(it.p10_salary)}</span>
              <span>P90 ${fmtMoney(it.p90_salary)}</span>
            </div>
          </div>
        `).join('');
      } else {
        $('angle-bands-box').innerHTML = '<p class="text-xs font-mono text-[var(--ink-3)] py-4">Muestra insuficiente (&lt;3) para calcular percentiles.</p>';
      }
      const rb = regTr.region_salary_band || {};
      if (!rb.insufficient_sample && rb.p50 !== null) {
        $('angle2-avg').textContent = `Prom ${fmtMoney(rb.avg)}`;
        $('angle2-med').textContent = `P50 ${fmtMoney(rb.p50)}`;
      } else {
        $('angle2-avg').textContent = 'Prom —';
        $('angle2-med').textContent = 'Muestra insuf.';
      }

      // Ángulo 03: Expansión vs Contracción global 365d
      const gSum = glob365.area_summary || [];
      const topG = [...gSum].sort((a, b) => b.opportunity_score - a.opportunity_score)[0];
      const aiLayoffs = statusData?.ai_layoffs_365d ?? gSum.reduce((a, b) => a + b.ai_layoffs, 0);
      const topL = [...gSum].filter((x) => x.ai_layoffs > 0).sort((a, b) => b.ai_layoffs - a.ai_layoffs)[0];
      if (topG) {
        $('angle3-growth-val').textContent = `${topG.opportunity_score >= 0 ? '+' : ''}${topG.opportunity_score.toFixed(1)}`;
        $('angle3-growth-sub').textContent = `${topG.it_area_es}`;
      }
      $('angle3-layoff-val').textContent = fmtNum(aiLayoffs);
      $('angle3-layoff-sub').textContent = topL ? `Mayor: ${topL.it_area_es}` : 'Sin recortes IA';

      const bars = [
        ...[...gSum].filter((x) => x.opportunity_score > 0).sort((a, b) => b.opportunity_score - a.opportunity_score).slice(0, 2),
        ...[...gSum].filter((x) => x.opportunity_score < 0).sort((a, b) => a.opportunity_score - b.opportunity_score).slice(0, 2),
      ];
      $('angle3-bars').innerHTML = bars.map((b) => {
        const pos = b.opportunity_score >= 0;
        const w = Math.max(8, Math.min(100, Math.abs(b.opportunity_score)));
        return `
          <div>
            <div class="flex justify-between font-mono text-xs mb-1">
              <span class="truncate pr-2">${esc(areaShort(b.it_area, b.it_area_es))}</span>
              <span class="font-bold tabular ${pos ? 'sem-emerald' : 'sem-rose'}">${pos ? '+' : ''}${b.opportunity_score.toFixed(1)}</span>
            </div>
            <div class="range-track" style="height:8px;">
              <div class="bar-smooth h-full rounded-full ${pos ? 'bg-emerald-500' : 'bg-rose-500'}" style="width:${w.toFixed(1)}%"></div>
            </div>
          </div>
        `;
      }).join('');
    } catch {}
  }

  // ===================== ECHARTS 1: EVOLUCIÓN HISTÓRICA 12M =====================
  async function renderHistory() {
    const reg = $('hist-region').value;
    const area = $('hist-area').value;
    setSegButtons('.hmetric-btn', 'hmetric', histMetric);

    try {
      const data = await apiGet(`/api/history?region=${encodeURIComponent(reg)}&area=${encodeURIComponent(area)}&months=12`);
      const series = data.series || [];
      $('hist-heading').textContent = `Evolución Mensual (${data.range_label_es || '12 meses'})`;
      const emptyEl = $('echart-history-empty');
      const p = chartPalette();

      if (histMetric === 'salary') {
        const validPts = series.filter((s) => s.median_salary_usd !== null && !s.insufficient_salary_sample);
        const yoy = data.period_salary_pct_change;
        const badgeEl = $('hist-trend-badge');
        if (yoy === null || yoy === undefined) {
          badgeEl.textContent = 'Muestra salarial parcial';
          badgeEl.className = 'badge-amber font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full';
        } else if (yoy >= 5) {
          badgeEl.textContent = 'Mediana en alza';
          badgeEl.className = 'badge-emerald font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full';
        } else if (yoy >= -5) {
          badgeEl.textContent = 'Rango salarial estable';
          badgeEl.className = 'badge-blue font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full';
        } else {
          badgeEl.textContent = 'Ajuste salarial';
          badgeEl.className = 'badge-rose font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full';
        }
        $('hist-yoy').textContent = yoy !== null && yoy !== undefined ? `${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}% período` : `${data.valid_salary_months} meses con n≥3`;
        $('hist-yoy').className = `font-bold tabular ${(yoy ?? 0) >= 0 ? 'sem-emerald' : 'sem-rose'}`;

        if (validPts.length < 2) {
          emptyEl.classList.remove('hidden');
          $('hist-empty-title').textContent = `Muestra salarial insuficiente (<3 muestras/mes) para ${data.area_es} en ${REG_LABEL[reg]}.`;
          if (charts.history && !charts.history.isDisposed()) charts.history.clear();
          return;
        }
        emptyEl.classList.add('hidden');
      } else {
        emptyEl.classList.add('hidden');
        $('hist-trend-badge').textContent = data.trend_badge_es || '—';
        $('hist-trend-badge').className = 'badge-blue font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full';
        const yoy = data.period_offer_pct_change;
        const tot = series.reduce((a, b) => a + Number(b.offer_volume || 0), 0);
        $('hist-yoy').textContent = yoy !== null && yoy !== undefined ? `${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}% período` : `${fmtNum(tot)} ofertas`;
        $('hist-yoy').className = `font-bold tabular ${(yoy ?? 0) >= 0 ? 'sem-emerald' : 'sem-rose'}`;
      }

      const inst = ensureChart('history', 'echart-history');
      if (!inst) return;

      const xLabels = series.map((s) => s.label_es);
      const vols = series.map((s) => Number(s.offer_volume || 0));
      const sals = series.map((s) => (s.median_salary_usd !== null && !s.insufficient_salary_sample) ? (currency === 'CLP' ? Math.round(s.median_salary_usd * getFx()) : Math.round(s.median_salary_usd)) : null);

      const option = {
        animationDuration: reducedMotion ? 0 : 650,
        grid: { left: 78, right: 60, top: 58, bottom: 42 },
        tooltip: {
          ...baseTooltipStyle(p),
          trigger: 'axis',
          axisPointer: { type: 'cross', lineStyle: { color: p.axis, type: 'dashed' } },
          formatter: (params) => {
            const idx = params[0]?.dataIndex ?? 0;
            const s = series[idx];
            if (!s) return '';
            const salLine = (s.median_salary_usd !== null && !s.insufficient_salary_sample)
              ? `<div style="margin-top:4px;"><strong style="color:${p.emeraldTxt}">Mediana P50:</strong> ${esc(fmtUsdAndClp(s.median_salary_usd))} <span style="color:${p.ink3}">(n=${s.salary_samples})</span></div>`
              : `<div style="margin-top:4px;color:${p.amber}">Mediana: Muestra insuf. (n=${s.salary_samples})</div>`;
            const pctLine = s.offer_pct_change !== null && s.offer_pct_change !== undefined
              ? ` <span style="color:${s.offer_pct_change >= 0 ? p.emeraldTxt : p.rose}">(${s.offer_pct_change >= 0 ? '+' : ''}${Number(s.offer_pct_change).toFixed(1)}%)</span>` : '';
            const layLine = s.ai_layoff_signals > 0
              ? `<div style="margin-top:4px;color:${p.rose}">⚠ ${s.ai_layoff_signals} alerta(s) de recortes IA</div>` : '';
            return `<div style="font-weight:700;margin-bottom:4px;">${esc(s.full_label_es || s.label_es)}</div>
              <div><strong style="color:${p.blue}">Ofertas:</strong> ${fmtNum(s.offer_volume)}${pctLine}</div>${salLine}${layLine}`;
          },
        },
        legend: {
          top: 0, left: 'center', itemGap: 24,
          textStyle: { color: p.ink2, fontSize: 13, fontFamily: 'Inter, system-ui, sans-serif' },
          itemWidth: 14, itemHeight: 8,
        },
        xAxis: {
          type: 'category',
          data: xLabels,
          axisLine: { lineStyle: { color: p.axis } },
          axisLabel: { color: p.ink2, fontSize: 12.5, fontFamily: 'JetBrains Mono, monospace', margin: 12 },
          axisTick: { show: false },
        },
        yAxis: histMetric === 'salary'
          ? [
              {
                type: 'value',
                name: currency === 'CLP' ? 'CLP/mes' : 'USD/mes',
                nameTextStyle: { color: p.ink3, fontSize: 12.5, fontFamily: 'JetBrains Mono, monospace', padding: [0, 0, 4, 0] },
                scale: true,
                splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
                axisLabel: { color: p.ink2, fontSize: 12.5, fontFamily: 'JetBrains Mono, monospace', formatter: (v) => currency === 'CLP' ? `$${Math.round(v / 1000)}k` : `$${Math.round(v).toLocaleString('es-CL')}` },
              },
              {
                type: 'value',
                name: 'Ofertas',
                nameTextStyle: { color: p.ink3, fontSize: 12.5, fontFamily: 'JetBrains Mono, monospace' },
                splitLine: { show: false },
                axisLabel: { color: p.ink3, fontSize: 12.5, fontFamily: 'JetBrains Mono, monospace' },
              },
            ]
          : [
              {
                type: 'value',
                name: 'Ofertas',
                nameTextStyle: { color: p.ink3, fontSize: 12.5, fontFamily: 'JetBrains Mono, monospace' },
                splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
                axisLabel: { color: p.ink2, fontSize: 12.5, fontFamily: 'JetBrains Mono, monospace' },
              },
            ],
        series: histMetric === 'salary'
          ? [
              {
                name: 'Volumen ofertas',
                type: 'bar',
                yAxisIndex: 1,
                data: vols,
                barMaxWidth: 26,
                itemStyle: { color: p.dark ? 'rgba(59,130,246,0.22)' : 'rgba(37,99,235,0.18)', borderRadius: [6, 6, 0, 0] },
              },
              {
                name: `Mediana P50 (${currency})`,
                type: 'line',
                yAxisIndex: 0,
                data: sals,
                smooth: true,
                connectNulls: true,
                symbol: 'circle',
                symbolSize: 9,
                lineStyle: { color: p.emerald, width: 3 },
                itemStyle: { color: p.emerald, borderColor: p.ttBg, borderWidth: 2 },
                areaStyle: {
                  color: new window.echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: p.dark ? 'rgba(16,185,129,0.26)' : 'rgba(5,150,105,0.20)' },
                    { offset: 1, color: 'rgba(16,185,129,0)' },
                  ]),
                },
              },
            ]
          : [
              {
                name: 'Volumen ofertas',
                type: 'line',
                data: vols,
                smooth: true,
                symbol: 'circle',
                symbolSize: 9,
                lineStyle: { color: p.blue, width: 3 },
                itemStyle: { color: p.blue, borderColor: p.ttBg, borderWidth: 2 },
                areaStyle: {
                  color: new window.echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: p.dark ? 'rgba(59,130,246,0.28)' : 'rgba(37,99,235,0.20)' },
                    { offset: 1, color: 'rgba(59,130,246,0)' },
                  ]),
                },
              },
            ],
      };

      inst.setOption(option, true);
      requestAnimationFrame(() => inst.resize());
    } catch (err) {
      $('hist-empty-title').textContent = err.message;
      $('echart-history-empty').classList.remove('hidden');
    }
  }

  // ===================== ECHARTS 2: EXPLORADOR + MINI DONUTS + TABLA =====================
  function renderExplorerTable(rows) {
    const tbody = $('explorer-tbody');
    const sorted = [...rows].sort((a, b) => {
      const m = expSort.dir === 'asc' ? 1 : -1;
      const va = expSort.key === 'score' ? a.score : expSort.key === 'demand' ? a.demand : expSort.key === 'median' ? (a.median ?? -1) : expSort.key === 'offers' ? a.offers : a.jr;
      const vb = expSort.key === 'score' ? b.score : expSort.key === 'demand' ? b.demand : expSort.key === 'median' ? (b.median ?? -1) : expSort.key === 'offers' ? b.offers : b.jr;
      return (va - vb) * m;
    });

    document.querySelectorAll('.sort-th').forEach((th) => {
      const active = th.dataset.esort === expSort.key;
      th.classList.toggle('is-sorted', active);
      th.querySelector('.sort-ind').textContent = active ? (expSort.dir === 'asc' ? '↑' : '↓') : '';
    });

    const maxScale = Math.max(2500, ...sorted.map((r) => r.p90 || 0)) * 1.06;
    tbody.innerHTML = sorted.map((r) => {
      const rangeHtml = r.insuff
        ? `<span class="font-mono text-xs text-[var(--ink-3)]">Muestra insuf. (n=${r.samples})</span>`
        : `
          <div class="w-40 mx-auto">
            <div class="range-track" style="height:8px;">
              <div class="absolute top-0 h-full rounded-full bg-blue-500/35" style="left:${(r.p10 / maxScale * 100).toFixed(1)}%;width:${Math.max(5, (r.p90 - r.p10) / maxScale * 100).toFixed(1)}%"></div>
              <div class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-2 rounded-full bg-emerald-500" style="left:${(r.median / maxScale * 100).toFixed(1)}%"></div>
            </div>
            <div class="flex justify-between font-mono text-label text-[var(--ink-3)] mt-1 tabular"><span>${fmtMoney(r.p10)}</span><span>${fmtMoney(r.p90)}</span></div>
          </div>
        `;
      return `
        <tr data-audit-area="${esc(r.area)}" class="audit-area-row hover:bg-[var(--bg-lvl1)] transition-colors cursor-pointer">
          <td class="py-3.5 px-5">${renderAreaPill(r.area, r.label)}</td>
          <td class="py-3.5 px-4 text-right font-mono font-bold tabular ${r.score >= 0 ? 'sem-emerald' : 'sem-rose'}">${r.score >= 0 ? '+' : ''}${r.score.toFixed(1)}</td>
          <td class="py-3.5 px-4 text-right font-mono tabular ${r.demand >= 0 ? 'sem-emerald' : 'sem-rose'}">${r.demand >= 0 ? '+' : ''}${r.demand.toFixed(1)}%</td>
          <td class="py-3.5 px-4 text-right font-mono font-bold tabular ${r.insuff ? 'text-[var(--ink-3)]' : 'sem-emerald'}">${r.insuff ? `n=${r.samples}` : fmtMoney(r.median)}</td>
          <td class="py-3.5 px-4">${rangeHtml}</td>
          <td class="py-3.5 px-4 text-right font-mono tabular">${fmtNum(r.offers)}</td>
          <td class="py-3.5 px-5 text-right font-mono font-semibold tabular ${r.jr >= 20 ? 'sem-emerald' : r.jr >= 10 ? 'sem-blue' : 'sem-amber'}">${r.jr.toFixed(0)}%</td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.audit-area-row').forEach((tr) => {
      tr.addEventListener('click', () => openAreaDrawer(tr.dataset.auditArea, expReg, expLvl));
    });
  }

  async function renderExplorer() {
    setSegButtons('.hero-reg-btn', 'heroReg', expReg);
    setSegButtons('.elvl-btn', 'elvl', expLvl, 'px-3 py-1.5 rounded-lg transition-all cursor-pointer');
    setSegButtons('.emode-btn', 'emode', expMode);

    const grid = $('explorer-grid');
    const tblWrap = $('explorer-table-wrap');
    grid.classList.toggle('hidden', expMode !== 'cards');
    tblWrap.classList.toggle('hidden', expMode !== 'table');
    disposeDonuts();

    if (expMode === 'cards') {
      grid.innerHTML = Array.from({ length: 4 }).map(() => '<div class="f-card rounded-2xl p-6 h-48 sk-line"></div>').join('');
    }

    try {
      const [tr, sen] = await Promise.all([
        apiGet(`/api/trends?region=${encodeURIComponent(expReg)}&window_days=90`),
        apiGet(`/api/seniority?region=${encodeURIComponent(expReg)}&days=90`),
      ]);
      const senMap = new Map((sen.areas || []).map((a) => [a.it_area, a]));
      const summaries = tr.area_summary || [];
      if (!summaries.length) {
        grid.innerHTML = '<div class="col-span-full f-card rounded-2xl p-8 text-center text-sm text-[var(--ink-2)]">Sin áreas activas en esta región.</div>';
        $('explorer-tbody').innerHTML = '';
        return;
      }

      const rows = summaries.map((a) => {
        const sInfo = senMap.get(a.it_area);
        const band = sInfo?.bands?.[expLvl] || { insufficient_sample: true, salary_samples: 0, offers: 0 };
        const dist = sInfo?.distribution_pct || { jr: 0, mid: 0, sr: 0 };
        const insuff = band.insufficient_sample || band.median_usd === null;
        return {
          area: a.it_area, label: a.it_area_es,
          score: Number(a.opportunity_score || 0),
          demand: Number(a.demand_pct_change || 0),
          offers: Number(a.offer_count || a.demand_signals || 0),
          samples: Number(band.salary_samples || 0),
          insuff,
          small: !insuff && (band.small_sample || (band.salary_samples >= 3 && band.salary_samples < 10)),
          p10: band.p10_usd, median: band.median_usd, p90: band.p90_usd,
          jr: Number(dist.jr || 0), mid: Number(dist.mid || 0), sr: Number(dist.sr || 0),
        };
      });
      lastExplorerRows = rows;

      if (expMode === 'table') {
        renderExplorerTable(rows);
        return;
      }

      const maxScale = Math.max(2500, ...rows.map((r) => r.p90 || 0)) * 1.08;
      grid.innerHTML = rows.map((r, idx) => {
        const scoreCls = r.score >= 0 ? 'badge-emerald' : 'badge-rose';
        const barBlock = r.insuff
          ? `<div class="range-track opacity-50"></div><div class="flex justify-between font-mono text-xs text-[var(--ink-3)] mt-2 tabular"><span>Muestra insuficiente (n=${r.samples})</span><span>mín. 3</span></div>`
          : `
            <div class="range-track">
              <div class="bar-smooth absolute top-0 h-full rounded-full bg-blue-500/35" style="left:${(r.p10 / maxScale * 100).toFixed(1)}%;width:${Math.max(5, (r.p90 - r.p10) / maxScale * 100).toFixed(1)}%"></div>
              <div class="bar-smooth absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-2 rounded-full bg-emerald-500 shadow" style="left:${(r.median / maxScale * 100).toFixed(1)}%"></div>
            </div>
            <div class="flex justify-between items-center font-mono text-xs text-[var(--ink-2)] mt-2 tabular gap-2">
              <span>P10 ${fmtMoney(r.p10)}</span>
              ${r.small ? `<span class="sem-amber font-semibold">n=${r.samples} · pqña.</span>` : `<span class="text-[var(--ink-3)]">n=${r.samples}</span>`}
              <span>P90 ${fmtMoney(r.p90)}</span>
            </div>
          `;

        return `
          <button type="button" data-audit-area="${esc(r.area)}"
            class="audit-area-btn f-card f-card-interactive text-left rounded-2xl p-6 cursor-pointer flex items-center gap-5">
            <div class="shrink-0 flex flex-col items-center gap-1" data-tip-title="Barrera de entrada · ${esc(r.label)}" data-tip-body="Junior: ${r.jr.toFixed(0)}% · Mid: ${r.mid.toFixed(0)}% · Senior: ${r.sr.toFixed(0)}%" data-tip-meta="${fmtNum(r.offers)} ofertas analizadas">
              <div id="echart-donut-${idx}" style="width:96px;height:96px;"></div>
              <span class="font-mono text-label text-[var(--ink-3)] tabular">JR ${r.jr.toFixed(0)}%</span>
            </div>

            <div class="flex-1 min-w-0 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                ${renderAreaPill(r.area, areaShort(r.area, r.label))}
                <span class="${scoreCls} px-2.5 py-0.5 rounded-full font-mono text-xs font-bold tabular cursor-help"
                  data-tip-title="Opportunity Score" data-tip-body="Balance compuesto (-100 a +100) entre demanda 90d (${r.demand >= 0 ? '+' : ''}${r.demand.toFixed(1)}%), volumen (${r.offers}), inversión y despidos IA.">
                  ${r.score >= 0 ? '+' : ''}${r.score.toFixed(1)}
                </span>
              </div>

              <div class="flex items-baseline justify-between gap-2">
                <h3 class="h3-card truncate">${esc(r.label)}</h3>
                <span class="font-mono text-base font-bold tabular shrink-0 ${r.insuff ? 'text-[var(--ink-3)]' : 'sem-emerald'}">${r.insuff ? `n=${r.samples}` : fmtMoney(r.median)}</span>
              </div>

              <div>${barBlock}</div>
            </div>
          </button>
        `;
      }).join('');

      // Render mini Donuts ECharts
      const p = chartPalette();
      if (typeof window.echarts !== 'undefined') {
        rows.forEach((r, idx) => {
          const dom = $(`echart-donut-${idx}`);
          if (!dom || dom.clientWidth === 0) return;
          const dInst = window.echarts.init(dom, null, { renderer: 'canvas' });
          donutInstances.push(dInst);
          const hasData = (r.jr + r.mid + r.sr) > 0;
          dInst.setOption({
            animationDuration: reducedMotion ? 0 : 500,
            tooltip: {
              ...baseTooltipStyle(p),
              trigger: 'item',
              formatter: (pr) => `<strong>${esc(pr.name)}</strong><br/>${Number(pr.value).toFixed(1)}% de las ofertas`,
            },
            series: [{
              type: 'pie',
              radius: ['58%', '86%'],
              avoidLabelOverlap: false,
              label: {
                show: true, position: 'center',
                formatter: hasData ? `${r.offers}` : '0',
                fontSize: 14, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: p.ink1,
              },
              labelLine: { show: false },
              itemStyle: { borderColor: p.dark ? '#151C2C' : '#FFFFFF', borderWidth: 2, borderRadius: 4 },
              data: hasData
                ? [
                    { value: r.jr, name: 'Junior', itemStyle: { color: p.emerald } },
                    { value: r.mid, name: 'Mid', itemStyle: { color: p.blue } },
                    { value: r.sr, name: 'Senior', itemStyle: { color: p.amber } },
                  ]
                : [{ value: 1, name: 'Sin datos', itemStyle: { color: p.grid } }],
            }],
          });
        });
      }

      document.querySelectorAll('.audit-area-btn').forEach((btn) => {
        btn.addEventListener('click', () => openAreaDrawer(btn.dataset.auditArea, expReg, expLvl));
      });
    } catch (err) {
      grid.innerHTML = `<div class="col-span-full f-card rounded-2xl p-8 text-center text-sm sem-rose">${esc(err.message)}</div>`;
    }
  }

  // ===================== VISTA 2: OFERTAS & PULSO (2 COLUMNAS + CHIPS) =====================
  function renderActiveFilterChips(areaVal, senVal, modVal, freshDays, q) {
    const wrap = $('active-filter-chips');
    const chips = [];
    if (jobReg !== 'all') chips.push({ k: 'reg', label: `Región: ${REG_LABEL[jobReg]}` });
    if (areaVal !== 'all') chips.push({ k: 'area', label: `Área: ${areaLabel(areaVal)}` });
    if (senVal !== 'all') chips.push({ k: 'sen', label: `Nivel: ${senVal}` });
    if (modVal !== 'all') chips.push({ k: 'mod', label: `Modalidad: ${modVal}` });
    if (freshDays !== 30) chips.push({ k: 'fresh', label: `Últimos ${freshDays} días` });
    if (onlySaved) chips.push({ k: 'saved', label: '★ Solo guardadas' });
    if (q) chips.push({ k: 'q', label: `“${q}”` });

    if (!chips.length) { wrap.classList.add('hidden'); wrap.classList.remove('flex'); wrap.innerHTML = ''; return; }
    wrap.classList.remove('hidden');
    wrap.classList.add('flex');
    wrap.innerHTML = `<span class="font-mono text-label text-[var(--ink-3)] mr-1">Activos:</span>` + chips.map((c) => `
      <button type="button" data-rm-chip="${c.k}" class="rm-chip-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full badge-blue text-xs font-medium cursor-pointer hover:opacity-80">
        <span>${esc(c.label)}</span><span class="font-mono">✕</span>
      </button>
    `).join('');

    wrap.querySelectorAll('.rm-chip-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.rmChip;
        if (k === 'reg') jobReg = 'all';
        else if (k === 'area') $('job-area').value = 'all';
        else if (k === 'sen') $('job-sen').value = 'all';
        else if (k === 'mod') $('job-mod').value = 'all';
        else if (k === 'fresh') $('job-fresh').value = '30';
        else if (k === 'saved') onlySaved = false;
        else if (k === 'q') $('job-search').value = '';
        renderJobs();
      });
    });
  }

  async function renderJobs() {
    const areaVal = $('job-area').value;
    const senVal = $('job-sen').value;
    const modVal = $('job-mod').value;
    const freshDays = Number($('job-fresh')?.value || 30);
    const q = $('job-search').value.trim();

    setSegButtons('.jreg-btn', 'jreg', jobReg);
    $('job-only-saved').className = `px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${onlySaved ? 'badge-blue' : 'f-subtle text-[var(--ink-2)]'}`;
    renderActiveFilterChips(areaVal, senVal, modVal, freshDays, q);

    const savedCount = Object.keys(savedJobs).length;
    $('jobs-saved-badge').textContent = `★ ${savedCount} ${savedCount === 1 ? 'guardada' : 'guardadas'}`;

    const grid = $('jobs-grid');
    grid.innerHTML = Array.from({ length: 4 }).map(() => '<div class="f-card rounded-2xl p-6 h-56 sk-line"></div>').join('');

    const apiReg = jobReg === 'all' ? 'global' : jobReg;
    const params = new URLSearchParams({ type: 'job,salary', region: apiReg, days_back: String(freshDays), limit: '200' });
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
        const freshCls = j.possibly_expired ? 'badge-amber' : 'badge-slate';
        const freshBadge = j.possibly_expired ? `⚠ Puede estar expirada · ${j.freshness_label || ''}` : (j.freshness_label || j.event_date);

        const salHtml = j.salary_usd !== null
          ? `<div class="inline-flex items-baseline gap-1.5 px-3.5 py-2 rounded-xl badge-emerald font-mono font-bold text-base tabular">${fmtMoney(j.salary_usd)} <span class="text-xs font-normal">/mes</span></div>`
          : j.area_p50 !== null
          ? `<div class="inline-flex items-center px-3 py-1.5 rounded-xl badge-slate font-mono text-xs text-[var(--ink-2)] tabular">Renta no publicada · Ref. área P50 ${fmtMoney(j.area_p50)}</div>`
          : `<div class="inline-flex items-center px-3 py-1.5 rounded-xl badge-slate font-mono text-xs text-[var(--ink-3)]">Renta no publicada</div>`;

        const skillsHtml = (j.skills || []).length
          ? j.skills.slice(0, 5).map((s) => `<span class="px-2.5 py-1 rounded-lg f-subtle font-mono text-xs">${esc(s)}</span>`).join('')
          : `<span class="px-2.5 py-1 rounded-lg f-subtle font-mono text-xs text-[var(--ink-3)]">${esc(j.it_area_es)}</span>`;
        const engChip = j.english_required === 'B2+' ? '<span class="badge-violet px-2.5 py-1 rounded-lg font-mono text-xs font-semibold">EN B2+</span>' : '';

        return `
          <article data-jid="${j.id}" class="job-card f-card f-card-interactive rounded-2xl p-6 flex flex-col justify-between gap-4 cursor-pointer ${j.possibly_expired ? 'opacity-85' : ''}">
            <!-- Arriba: Área + Frescura + Modalidad + Guardar -->
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2 min-w-0">
                ${renderAreaPill(j.it_area, areaShort(j.it_area, j.it_area_es))}
                <span class="px-2.5 py-1 rounded-full font-mono text-xs ${freshCls}">${esc(freshBadge)}</span>
                <span class="px-2.5 py-1 rounded-full badge-slate font-mono text-xs">${esc(j.modality)}</span>
              </div>
              <button type="button" data-star="${j.id}" class="star-btn text-base h-9 w-9 rounded-xl f-subtle flex items-center justify-center ${isSaved ? 'sem-amber' : 'text-[var(--ink-3)]'} cursor-pointer" title="Guardar oferta">
                ${isSaved ? '★' : '☆'}
              </button>
            </div>

            <!-- Centro: Título 18px+ + Empresa + Badge Sueldo Esmeralda -->
            <div class="space-y-2.5">
              <h3 class="font-display font-bold leading-snug line-clamp-2" style="font-size:1.15rem;">${esc(j.title)}</h3>
              <p class="text-sm text-[var(--ink-2)] truncate">${esc(j.company)} · ${esc(locStr)} · ${esc(j.seniority)} · <span class="font-mono text-xs text-[var(--ink-3)]">${esc(j.source_es)}</span></p>
              <div class="pt-1">${salHtml}</div>
            </div>

            <!-- Abajo: Stack + Pulso Corporativo + Auditar -->
            <div class="pt-4 border-t border-[var(--border-1)] space-y-3">
              <div class="flex flex-wrap gap-2">${skillsHtml}${engChip}</div>
              <div class="flex items-center justify-between font-mono text-xs gap-2">
                <span class="cursor-help truncate" data-tip-title="Pulso Corporativo" data-tip-body="${esc(j.pulse_detail || 'Sin eventos adversos recientes asociados.')}">${esc(j.pulse_badge)}</span>
                <span class="sem-blue font-semibold shrink-0">Auditar →</span>
              </div>
              ${isSaved ? `
                <div class="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-1)]" data-stop-card="1">
                  <span class="font-mono text-xs text-[var(--ink-3)]">Estado postulación:</span>
                  <select data-status-id="${j.id}" class="job-status-sel rounded-lg field-ctrl px-2.5 py-1 font-mono text-xs cursor-pointer">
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

      document.querySelectorAll('[data-stop-card]').forEach((el) => el.addEventListener('click', (e) => e.stopPropagation()));
      document.querySelectorAll('.star-btn').forEach((b) => {
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = String(b.dataset.star);
          if (savedJobs[id]) delete savedJobs[id]; else savedJobs[id] = 'Guardada';
          saveStorage();
          renderJobs();
        });
      });
      document.querySelectorAll('.job-status-sel').forEach((sel) => {
        sel.addEventListener('change', (e) => { savedJobs[String(sel.dataset.statusId)] = e.target.value; saveStorage(); });
      });
      document.querySelectorAll('.job-card').forEach((c) => {
        c.addEventListener('click', () => {
          const found = currentJobs.find((x) => x.id === Number(c.dataset.jid));
          if (found) openJobDrawer(found);
        });
      });
    } catch (err) {
      grid.innerHTML = `<div class="col-span-full f-card rounded-2xl p-8 text-center text-sm sem-rose">${esc(err.message)}</div>`;
    }
  }

  // ===================== ECHARTS 3: TECNOLOGÍAS BUBBLE CHART =====================
  async function renderTechs() {
    setSegButtons('.treg-btn', 'treg', techReg);
    const sort = $('tech-sort').value;
    const grid = $('tech-grid');
    grid.innerHTML = Array.from({ length: 4 }).map(() => '<div class="f-card rounded-2xl p-5 h-20 sk-line"></div>').join('');

    try {
      const data = await apiGet(`/api/skills?region=${encodeURIComponent(techReg)}&days=90`);
      const list = [...(data.skills || [])];
      if (sort === 'median') {
        list.sort((a, b) => (a.insufficient_sample !== b.insufficient_sample) ? (a.insufficient_sample ? 1 : -1) : ((b.median_salary_usd || 0) - (a.median_salary_usd || 0) || b.mentions - a.mentions));
      } else if (sort === 'demand') {
        list.sort((a, b) => b.presence_pct - a.presence_pct || b.mentions - a.mentions);
      } else {
        list.sort((a, b) => b.growth_pct - a.growth_pct || b.mentions - a.mentions);
      }
      lastTechs = list;
      $('tech-count-badge').textContent = `${list.length} tecnologías reales`;

      const consolidated = list.filter((t) => !t.insufficient_sample && t.median_salary_usd !== null);
      const insuffList = list.filter((t) => t.insufficient_sample || t.median_salary_usd === null);

      $('scatter-sub').textContent = consolidated.length
        ? `${consolidated.length} tecnologías con ≥3 muestras salariales · Zoom con rueda · Clic en una burbuja para ver sus ofertas.`
        : 'Aún no hay suficientes muestras salariales (≥3) en esta región para trazar el cuadrante.';

      const banner = $('tech-insuff-banner');
      if (insuffList.length) {
        banner.classList.remove('hidden');
        banner.innerHTML = `<strong>Muestra insuficiente (&lt;3) excluidas del cuadrante:</strong> ` + insuffList.map((t) => `<span class="px-2 py-0.5 rounded-full f-card text-[var(--ink-1)]">${esc(t.name)} (n=${t.salary_samples})</span>`).join('');
      } else {
        banner.classList.add('hidden');
      }

      const emptyEl = $('echart-tech-empty');
      if (!consolidated.length) {
        emptyEl.classList.remove('hidden');
        if (charts.techBubble && !charts.techBubble.isDisposed()) charts.techBubble.clear();
      } else {
        emptyEl.classList.add('hidden');
        const inst = ensureChart('techBubble', 'echart-tech-bubble');
        if (inst) {
          const p = chartPalette();
          const ys = consolidated.map((t) => currency === 'CLP' ? t.median_salary_usd * getFx() : t.median_salary_usd);
          const minY = Math.floor((Math.min(...ys) * 0.88) / 100) * 100;
          const maxY = Math.ceil((Math.max(...ys) * 1.12) / 100) * 100;
          const maxX = Math.ceil(Math.max(10, ...consolidated.map((t) => t.presence_pct)) * 1.16);
          const maxM = Math.max(1, ...consolidated.map((t) => t.mentions));

          const LABEL_POS_OVERRIDES = {
            chile:  { 'PostgreSQL': 'bottom', 'Spring Boot': 'right', 'Docker': 'top', 'Node.js': 'bottom', 'TypeScript': 'top', 'SQL': 'top' },
            latam:  { 'PostgreSQL': 'bottom', 'Spring Boot': 'right', 'Docker': 'top', 'Node.js': 'bottom', 'TypeScript': 'top', 'SQL': 'top' },
            global: { 'PostgreSQL': 'right', 'Spring Boot': 'bottom', 'Docker': 'left', 'Node.js': 'bottom', 'TypeScript': 'right', 'Kubernetes': 'top', 'Terraform': 'top', 'SQL': 'right', 'Python': 'top' },
          };
          const posMap = LABEL_POS_OVERRIDES[techReg] || {};
          const seriesData = consolidated.map((t) => {
            const cat = TECH_CATEGORY[t.name] || 'lang';
            const meta = TECH_CAT_META[cat];
            const color = p.dark ? meta.colorDark : meta.colorLight;
            const yVal = currency === 'CLP' ? Math.round(t.median_salary_usd * getFx()) : Math.round(t.median_salary_usd);
            const size = 18 + Math.sqrt(t.mentions / maxM) * 34;
            return {
              name: t.name,
              value: [t.presence_pct, yVal, t.mentions],
              symbolSize: size,
              raw: t,
              catLabel: meta.label,
              label: {
                show: true,
                position: posMap[t.name] || 'top',
                distance: 7,
                formatter: t.name,
                color: p.ink1,
                textBorderColor: p.dark ? '#151C2C' : '#FFFFFF',
                textBorderWidth: 3.5,
                fontSize: 13,
                fontWeight: 600,
                fontFamily: 'Inter, system-ui, sans-serif',
              },
              itemStyle: { color, opacity: 0.85, borderColor: p.dark ? '#F8FAFC' : '#FFFFFF', borderWidth: 1.5, shadowBlur: 12, shadowColor: color + '55' },
            };
          });

          inst.setOption({
            animationDuration: reducedMotion ? 0 : 700,
            grid: { left: 86, right: 56, top: 44, bottom: 56 },
            tooltip: {
              ...baseTooltipStyle(p),
              trigger: 'item',
              formatter: (pr) => {
                const t = pr.data.raw;
                return `<div style="font-weight:700;font-size:14px;margin-bottom:4px;">${esc(t.name)} <span style="font-weight:500;color:${p.ink3};font-size:12px;">· ${esc(pr.data.catLabel)}</span></div>
                  <div><strong style="color:${p.emeraldTxt}">Mediana P50:</strong> ${esc(fmtUsdAndClp(t.median_salary_usd))}</div>
                  <div><strong>Rango P10–P90:</strong> ${esc(fmtMoney(t.p10_salary_usd))} – ${esc(fmtMoney(t.p90_salary_usd))}</div>
                  <div><strong style="color:${p.blue}">Presencia:</strong> ${t.presence_pct}% (${t.mentions} menciones · n=${t.salary_samples})</div>
                  <div style="margin-top:4px;color:${t.growth_pct >= 0 ? p.emeraldTxt : p.rose};font-weight:600;">Variación: ${t.growth_pct >= 0 ? '+' : ''}${t.growth_pct}%</div>`;
              },
            },
            dataZoom: [
              { type: 'inside', xAxisIndex: 0, filterMode: 'none' },
              { type: 'inside', yAxisIndex: 0, filterMode: 'none' },
            ],
            xAxis: {
              type: 'value',
              name: 'Presencia en ofertas (%)',
              nameLocation: 'middle',
              nameGap: 34,
              nameTextStyle: { color: p.ink2, fontSize: 13, fontWeight: 600, fontFamily: 'Inter, system-ui, sans-serif' },
              min: 0,
              max: maxX,
              splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
              axisLabel: { color: p.ink2, fontSize: 12.5, fontFamily: 'JetBrains Mono, monospace', formatter: '{value}%' },
            },
            yAxis: {
              type: 'value',
              name: currency === 'CLP' ? 'Mediana (CLP/mes)' : 'Mediana (USD/mes)',
              nameTextStyle: { color: p.ink2, fontSize: 12.5, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace', padding: [0, 0, 8, 22] },
              min: minY,
              max: maxY,
              splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
              axisLabel: { color: p.ink2, fontSize: 12.5, fontFamily: 'JetBrains Mono, monospace', formatter: (v) => currency === 'CLP' ? `$${Math.round(v / 1000)}k` : `$${Math.round(v).toLocaleString('es-CL')}` },
            },
            series: [{
              type: 'scatter',
              data: seriesData,
              emphasis: { scale: 1.15, focus: 'self' },
              labelLayout: { hideOverlap: true },
            }],
          }, true);

          inst.off('click');
          inst.on('click', (pr) => {
            if (pr?.data?.raw?.name) {
              jobReg = techReg;
              $('job-search').value = pr.data.raw.name;
              switchView('ofertas');
            }
          });
          requestAnimationFrame(() => inst.resize());
        }
      }

      // Ranking compacto horizontal
      const maxPres = Math.max(5, ...list.map((t) => t.presence_pct));
      grid.innerHTML = list.map((t, i) => {
        const gCls = t.growth_pct >= 0 ? 'badge-emerald' : 'badge-rose';
        const cat = TECH_CATEGORY[t.name] || 'lang';
        const meta = TECH_CAT_META[cat];
        const barW = Math.max(4, (t.presence_pct / maxPres) * 100);
        const salTxt = t.insufficient_sample ? `Muestra insuf. (n=${t.salary_samples})` : fmtMoney(t.median_salary_usd);
        const rangeSub = t.insufficient_sample ? 'Requiere ≥3 muestras' : `P10 ${fmtMoney(t.p10_salary_usd)} – P90 ${fmtMoney(t.p90_salary_usd)} (n=${t.salary_samples})`;
        return `
          <div class="f-card f-card-interactive rounded-2xl px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div class="flex items-center gap-4 min-w-0 md:w-1/4">
              <span class="font-mono text-xs text-[var(--ink-3)] w-6 shrink-0 tabular">#${i + 1}</span>
              <div class="min-w-0">
                <h4 class="font-display font-bold text-base truncate">${esc(t.name)}</h4>
                <span class="text-xs text-[var(--ink-3)]">${esc(meta.label)}</span>
              </div>
            </div>

            <div class="flex-1 min-w-[160px] cursor-help" data-tip-title="${esc(t.name)} · Presencia" data-tip-body="${t.mentions} menciones detectadas en ofertas activas (${t.presence_pct}% del total regional).">
              <div class="flex justify-between font-mono text-xs mb-1.5">
                <span class="text-[var(--ink-3)]">${t.mentions} menciones</span>
                <span class="sem-blue font-bold tabular">${t.presence_pct}%</span>
              </div>
              <div class="range-track" style="height:8px;">
                <div class="bar-smooth h-full rounded-full bg-blue-500" style="width:${barW.toFixed(1)}%"></div>
              </div>
            </div>

            <div class="md:w-72 shrink-0 text-left md:text-right cursor-help" data-tip-title="${esc(t.name)} · Compensación" data-tip-body="${t.insufficient_sample ? 'Se necesitan al menos 3 muestras salariales reales.' : fmtUsdAndClp(t.median_salary_usd)}" data-tip-meta="${esc(rangeSub)}">
              <span class="font-mono text-base font-bold tabular ${t.insufficient_sample ? 'text-[var(--ink-3)] text-xs' : 'sem-emerald'}">${esc(salTxt)}</span>
              <span class="block font-mono text-label text-[var(--ink-3)] tabular whitespace-nowrap">${esc(rangeSub)}</span>
            </div>

            <div class="flex items-center gap-2.5 shrink-0">
              <span class="${gCls} font-mono text-xs font-semibold px-2.5 py-1 rounded-full tabular">${t.growth_pct >= 0 ? '+' : ''}${t.growth_pct}%</span>
              <button type="button" data-ftech="${esc(t.name)}" class="ftech-btn px-3.5 py-2 rounded-xl f-subtle text-xs font-semibold hover:border-blue-500/50 cursor-pointer whitespace-nowrap">
                Ver ofertas →
              </button>
            </div>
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
      grid.innerHTML = `<div class="f-card rounded-2xl p-8 text-center text-sm sem-rose">${esc(err.message)}</div>`;
    }
  }

  // ===================== ECHARTS 4: VERSUS RADAR + BUTTERFLY =====================
  const VS_PRESETS = [
    ['Backend', 'chile', 'Backend', 'global'],
    ['DevOps/Cloud', 'chile', 'AI/ML', 'chile'],
    ['Data Engineering', 'chile', 'Data Engineering', 'latam'],
    ['Cybersecurity', 'chile', 'Frontend', 'chile'],
  ];

  async function renderVersus() {
    const aArea = $('va-area').value, aReg = $('va-reg').value;
    const bArea = $('vb-area').value, bReg = $('vb-reg').value;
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
          label: `${areaShort(code)} (${REG_LABEL[tr.filters?.region || 'chile'] || ''})`,
          med: s && !s.insufficient_sample ? s.median_salary : null,
          p90: s && !s.insufficient_sample ? s.p90_salary : null,
          samples: s ? s.salary_samples : 0,
          dem: s ? s.demand_pct_change : 0,
          offers: s ? (s.offer_count || s.demand_signals || 0) : 0,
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
        $('vs-gap-1m').textContent = 'Muestra insuf.';
        $('vs-mult').textContent = '—';
        $('vs-gap-1y').textContent = '—';
        $('vs-gap-3y').textContent = '—';
      }

      // ECharts Radar 5 ejes
      const inst = ensureChart('vsRadar', 'echart-vs-radar');
      if (inst) {
        const p = chartPalette();
        const norm = (val, max) => Math.max(0, Math.min(100, Math.round(((val || 0) / Math.max(1, max)) * 100)));
        const maxM = Math.max(1, A.med || 0, B.med || 0);
        const maxP = Math.max(1, A.p90 || 0, B.p90 || 0);
        const maxD = Math.max(10, Math.abs(A.dem), Math.abs(B.dem));
        const maxO = Math.max(10, A.offers, B.offers);
        const nameA = `${areaShort(aArea)} · ${REG_LABEL[aReg]}`;
        const nameB = `${areaShort(bArea)} · ${REG_LABEL[bReg]}`;

        inst.setOption({
          animationDuration: reducedMotion ? 0 : 650,
          tooltip: { ...baseTooltipStyle(p), trigger: 'item' },
          legend: {
            bottom: 0,
            textStyle: { color: p.ink2, fontSize: 13, fontFamily: 'Inter, system-ui, sans-serif' },
          },
          radar: {
            radius: '62%',
            center: ['50%', '46%'],
            indicator: [
              { name: 'Mediana P50', max: 100 },
              { name: 'Techo P90', max: 100 },
              { name: 'Demanda 90d', max: 100 },
              { name: 'Estabilidad IA', max: 100 },
              { name: 'Volumen', max: 100 },
            ],
            axisName: { color: p.ink2, fontSize: 12.5, fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 600 },
            splitArea: { areaStyle: { color: p.dark ? ['rgba(255,255,255,0.02)', 'rgba(255,255,255,0.04)'] : ['rgba(15,23,42,0.02)', 'rgba(15,23,42,0.04)'] } },
            splitLine: { lineStyle: { color: p.grid } },
            axisLine: { lineStyle: { color: p.grid } },
          },
          series: [{
            type: 'radar',
            data: [
              {
                name: nameA,
                value: [norm(A.med, maxM), norm(A.p90, maxP), norm(Math.max(0, A.dem), maxD), Math.max(0, Math.round(100 - A.risk)), norm(A.offers, maxO)],
                lineStyle: { color: p.blue, width: 2.5 },
                itemStyle: { color: p.blue },
                areaStyle: { color: p.dark ? 'rgba(59,130,246,0.22)' : 'rgba(37,99,235,0.16)' },
              },
              {
                name: nameB,
                value: [norm(B.med, maxM), norm(B.p90, maxP), norm(Math.max(0, B.dem), maxD), Math.max(0, Math.round(100 - B.risk)), norm(B.offers, maxO)],
                lineStyle: { color: p.emerald, width: 2.5 },
                itemStyle: { color: p.emerald },
                areaStyle: { color: p.dark ? 'rgba(16,185,129,0.22)' : 'rgba(5,150,105,0.16)' },
              },
            ],
          }],
        }, true);
        requestAnimationFrame(() => inst.resize());
      }

      // Butterfly bars legibles (14px)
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
        <div class="space-y-2">
          <div class="font-medium text-center text-[var(--ink-2)]" style="font-size:14px;">${r.l}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div class="flex items-center gap-3">
              <span class="font-mono font-bold tabular w-28 sm:text-right shrink-0 ${r.isRisk ? 'sem-rose' : 'sem-blue'}" style="font-size:14px;">${esc(r.vA)}</span>
              <div class="flex-1 range-track overflow-hidden flex sm:justify-end" style="height:12px;">
                <div class="bar-smooth h-full rounded-full ${r.isRisk ? 'bg-rose-500' : 'bg-blue-500'}" style="width:${Math.max(r.pA > 0 ? 6 : 0, r.pA).toFixed(1)}%"></div>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <div class="flex-1 range-track overflow-hidden" style="height:12px;">
                <div class="bar-smooth h-full rounded-full ${r.isRisk ? 'bg-rose-500' : 'bg-emerald-500'}" style="width:${Math.max(r.pB > 0 ? 6 : 0, r.pB).toFixed(1)}%"></div>
              </div>
              <span class="font-mono font-bold tabular w-28 shrink-0 ${r.isRisk ? 'sem-rose' : 'sem-emerald'}" style="font-size:14px;">${esc(r.vB)}</span>
            </div>
          </div>
        </div>
      `).join('');
    } catch {}
  }

  // ===================== ECHARTS 5: CALCULADORA SUELDO LÍQUIDO REAL =====================
  const TAX_TRAMOS = [
    { max: 13.5, rate: 0, reb: 0 }, { max: 30, rate: 0.04, reb: 0.54 }, { max: 50, rate: 0.08, reb: 1.74 },
    { max: 70, rate: 0.135, reb: 4.49 }, { max: 90, rate: 0.23, reb: 11.14 }, { max: 120, rate: 0.304, reb: 17.80 },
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

    const afpAmt = Math.round(grossCL * (afp / 100));
    const healthAmt = Math.round(grossCL * (health / 100));
    const cesAmt = Math.round(grossCL * 0.006);
    const prevCL = afpAmt + healthAmt + cesAmt;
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
    $('liq-breakeven').textContent = `Equilibrio: US$ ${breakUSD.toLocaleString('es-CL')}/mes remoto.`;
    const winBadge = $('liq-winner-badge');
    if (winBadge) {
      winBadge.textContent = diff >= 0 ? `Gana Contractor (+${fmtCLP(diff)})` : `Gana Contrato CL (+${fmtCLP(Math.abs(diff))})`;
      winBadge.className = `px-3 py-1 rounded-full font-mono text-xs font-semibold ${diff >= 0 ? 'badge-emerald' : 'badge-blue'}`;
    }

    // ECharts Barras Apiladas Comparativas (Bolsillo vs Previsión/Salud vs Impuesto/Comisiones)
    const inst = ensureChart('liquido', 'echart-liquido');
    if (inst) {
      const p = chartPalette();
      inst.setOption({
        animationDuration: reducedMotion ? 0 : 600,
        grid: { left: 82, right: 28, top: 44, bottom: 44 },
        tooltip: {
          ...baseTooltipStyle(p),
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params) => {
            const name = params[0]?.axisValue || '';
            const lines = params.map((pr) => `<div style="display:flex;justify-content:space-between;gap:14px;"><span>${pr.marker}${esc(pr.seriesName)}</span><strong style="font-family:JetBrains Mono,monospace;">${fmtCLP(pr.value)}</strong></div>`);
            const total = params.reduce((a, b) => a + Number(b.value || 0), 0);
            return `<div style="font-weight:700;margin-bottom:6px;">${esc(name)}</div>${lines.join('')}<div style="margin-top:6px;padding-top:5px;border-top:1px solid ${p.ttBd};display:flex;justify-content:space-between;"><span>Bruto</span><strong>${fmtCLP(total)}</strong></div>`;
          },
        },
        legend: {
          top: 0,
          textStyle: { color: p.ink2, fontSize: 13, fontFamily: 'Inter, system-ui, sans-serif' },
        },
        xAxis: {
          type: 'category',
          data: ['Contrato Local Chile', 'Contractor Remoto USD'],
          axisLine: { lineStyle: { color: p.axis } },
          axisLabel: { color: p.ink1, fontSize: 13, fontWeight: 600, fontFamily: 'Inter, system-ui, sans-serif' },
          axisTick: { show: false },
        },
        yAxis: {
          type: 'value',
          splitLine: { lineStyle: { color: p.grid, type: 'dashed' } },
          axisLabel: { color: p.ink2, fontSize: 12.5, fontFamily: 'JetBrains Mono, monospace', formatter: (v) => `$${(v / 1000000).toFixed(1)}M` },
        },
        series: [
          {
            name: 'Líquido al Bolsillo',
            type: 'bar',
            stack: 'total',
            barMaxWidth: 74,
            data: [netCL, netUS],
            itemStyle: { color: p.emerald, borderRadius: [0, 0, 6, 6] },
            label: { show: true, position: 'inside', color: '#FFFFFF', fontSize: 13, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', formatter: (pr) => `$${(pr.value / 1000000).toFixed(2)}M` },
          },
          {
            name: 'AFP / Salud / Cesantía',
            type: 'bar',
            stack: 'total',
            data: [prevCL, healthVol],
            itemStyle: { color: p.blue },
          },
          {
            name: 'Impuestos / Comisiones',
            type: 'bar',
            stack: 'total',
            data: [taxCL, feeCLP + taxUSCLP],
            itemStyle: { color: p.rose, borderRadius: [6, 6, 0, 0] },
          },
        ],
      }, true);
      requestAnimationFrame(() => inst.resize());
    }
  }

  // ===================== ECHARTS 6: MI PERFIL & MATCH + GAUGE =====================
  function userHasSkill(skillName, skillSet) {
    if (skillSet.has(skillName)) return true;
    return (SKILL_EQUIV[skillName] || []).some((alt) => skillSet.has(alt));
  }

  function calcJobMatch(job, prof) {
    const jSkills = job.skills || [];
    const matched = jSkills.filter((s) => userHasSkill(s, prof.skills));
    const missingSkills = jSkills.filter((s) => !userHasSkill(s, prof.skills));
    const gaps = [];

    let areaMult = 0.15;
    if (job.it_area === prof.area) areaMult = 1.0;
    else if ((AREA_ADJACENCY[prof.area] || []).includes(job.it_area)) { areaMult = 0.5; gaps.push(`Área adyacente: ${job.it_area_es}`); }
    else gaps.push(`Área: ${job.it_area_es}`);
    const areaPts = 40 * areaMult;

    let stackRatio = 0, stackPts = 0;
    if (jSkills.length > 0) { stackRatio = matched.length / jSkills.length; stackPts = stackRatio * 35; }
    else stackPts = areaMult === 1.0 ? 19 : areaMult === 0.5 ? 10 : 3;

    const senOrder = { jr: 1, mid: 2, sr: 3 };
    const uSen = senOrder[prof.sen] || 2;
    const jSen = senOrder[job.seniority_key || 'mid'] || 2;
    let senPts = 15, cap = 98;
    if (uSen === jSen) senPts = 15;
    else if (uSen > jSen) senPts = uSen - jSen === 1 ? 13.5 : 11.5;
    else if (jSen - uSen === 1) {
      if (jSen === 3) {
        senPts = 4.5;
        cap = (areaMult === 1.0 && jSkills.length >= 2 && stackRatio >= 0.85) ? 70 : 66;
        gaps.push('Exige Senior (5+ años)');
      } else {
        senPts = 5; cap = 68; gaps.push('Exige Semi-Senior');
      }
    } else { senPts = 0; cap = 44; gaps.push('Exige Senior (5+ años)'); }

    const engOrder = { A1: 1, B1: 2, B2: 3, C1: 4 };
    const uEng = engOrder[prof.eng] || 3;
    let engPts = 5, extraPen = 0;
    const engMatchOk = job.english_required === 'B2+' && uEng >= 3;
    if (job.english_required === 'B2+') {
      if (uEng >= 3) engPts = 5;
      else if (uEng === 2) { engPts = 1.5; extraPen += 8; gaps.push('Inglés B2+'); }
      else { engPts = 0; extraPen += 12; gaps.push('Inglés B2+'); }
    }

    let modPts = 5;
    if (prof.mod !== 'all') {
      if (job.modality === prof.mod) modPts = 5;
      else if (job.modality === 'No especificado') modPts = 3.5;
      else { modPts = 1; if (prof.mod === 'Remoto' && job.modality === 'Presencial') extraPen += 6; gaps.push(`Modalidad: ${job.modality}`); }
    }

    const total = Math.max(8, Math.min(cap, Math.round(areaPts + stackPts + senPts + engPts + modPts - extraPen)));
    return {
      total, areaPts: Math.round(areaPts), stackPts: Math.round(stackPts), senPts: Math.round(senPts),
      fitPts: Math.round(engPts + modPts), matched, missingSkills, gaps, engMatchOk, exactArea: areaMult === 1.0,
    };
  }

  function syncSkillsForArea(areaCode) {
    if (lastProfileArea === areaCode) return;
    lastProfileArea = areaCode;
    const areaList = AREA_SKILLS_MAP[areaCode] || AREA_SKILLS_MAP['Backend'];
    const kept = [...userSkills].filter((s) => areaList.includes(s));
    userSkills = kept.length > 0 ? new Set(kept) : new Set(areaList.slice(0, 3));
  }

  function renderProfileGauge(pctVal) {
    const inst = ensureChart('profileGauge', 'echart-profile-gauge');
    if (!inst) return;
    const p = chartPalette();
    const val = pctVal === null ? 0 : Math.max(0, Math.min(100, pctVal));
    inst.setOption({
      animationDuration: reducedMotion ? 0 : 750,
      series: [{
        type: 'gauge',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 100,
        radius: '92%',
        center: ['50%', '64%'],
        progress: { show: true, width: 16, roundCap: true, itemStyle: { color: val >= 65 ? p.emerald : val >= 40 ? p.blue : p.amber } },
        axisLine: { roundCap: true, lineStyle: { width: 16, color: [[1, p.grid]] } },
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        title: { offsetCenter: [0, '26%'], fontSize: 12.5, color: p.ink3, fontFamily: 'Inter, system-ui, sans-serif' },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, '-6%'],
          fontSize: 30,
          fontWeight: 700,
          fontFamily: 'JetBrains Mono, monospace',
          color: p.ink1,
          formatter: () => pctVal === null ? '—' : `P${Math.round(val)}`,
        },
        data: [{ value: val, name: 'Percentil Mercado' }],
      }],
    }, true);
    requestAnimationFrame(() => inst.resize());
  }

  async function renderProfile() {
    const selectedArea = $('p-area').value || 'Backend';
    syncSkillsForArea(selectedArea);

    const prof = {
      area: selectedArea, reg: $('p-reg').value, sen: $('p-sen').value, deg: $('p-deg').value,
      eng: $('p-eng')?.value || 'B2', mod: $('p-mod')?.value || 'all',
      years: Number($('p-years').value), skills: userSkills,
    };

    const suggested = AREA_SKILLS_MAP[prof.area] || AREA_SKILLS_MAP['Backend'];
    const displaySkills = [...new Set([...suggested, ...userSkills])];
    const dl = $('p-skill-datalist');
    if (dl) dl.innerHTML = ALL_SKILLS.map((s) => `<option value="${esc(s)}"></option>`).join('');

    $('p-years-lbl').textContent = `${prof.years} ${prof.years === 1 ? 'año' : 'años'}`;
    $('p-skills-count').textContent = `${userSkills.size} activas`;
    $('p-skills-box').innerHTML = displaySkills.map((s) => {
      const on = userSkills.has(s);
      return `<button type="button" data-ps="${esc(s)}" class="ps-btn px-3 py-1.5 rounded-xl font-mono text-xs border transition-all cursor-pointer ${on ? 'seg-active border-transparent' : 'f-subtle text-[var(--ink-2)]'}">${on ? '✓ ' : '+ '}${esc(s)}</button>`;
    }).join('');
    document.querySelectorAll('.ps-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const s = b.dataset.ps;
        if (userSkills.has(s)) userSkills.delete(s); else userSkills.add(s);
        renderProfile();
      });
    });

    const langNote = $('p-lang-note');
    if (prof.reg === 'global' && (prof.eng === 'A1' || prof.eng === 'B1')) {
      langNote.textContent = '⚠ Para vacantes remotas en USD se exige habitualmente Inglés B2/C1. Tu estimación y Match reflejan esa barrera.';
      langNote.classList.remove('hidden');
    } else {
      langNote.classList.add('hidden');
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
        const p10 = baseBand.p10_usd, p90 = baseBand.p90_usd;
        const degAdj = DEGREE_BONUS[prof.deg] || 0;
        const engAdj = prof.eng === 'C1' ? 0.10 : prof.eng === 'B2' ? 0.05 : prof.eng === 'A1' ? -0.05 : 0;
        const globalPenalty = (prof.reg === 'global' && (prof.eng === 'A1' || prof.eng === 'B1')) ? -0.10 : 0;
        const areaSkillHits = suggested.filter((s) => userSkills.has(s)).length;
        const factor = Math.min(0.95, Math.max(0.12, 0.36 + (prof.years * 0.032) + (areaSkillHits * 0.022) + degAdj + engAdj + globalPenalty));
        const estMed = Math.round((p10 + (p90 - p10) * factor) / 25) * 25;
        const pct = Math.min(95, Math.max(12, Math.round(factor * 100)));
        const small = baseBand.salary_samples >= 3 && baseBand.salary_samples < 10;

        lastProfileSummary = {
          ...prof, areaLabel: areaLabel(prof.area), regLabel: REG_LABEL[prof.reg],
          senLabel: prof.sen === 'jr' ? 'Junior' : prof.sen === 'mid' ? 'Mid / Semi-Senior' : 'Senior / Lead',
          engLabel: ENG_LABELS[prof.eng] || prof.eng, modLabel: prof.mod === 'all' ? 'Cualquiera' : prof.mod,
          p10, p50: estMed, p90, pct, samples: baseBand.salary_samples, smallSample: small,
          sources: areaSum?.sources_es || [], insufficient: false,
        };

        $('p-est-med').textContent = fmtMoney(estMed);
        $('p-est-band').textContent = `P10: ${fmtMoney(p10)} · P90: ${fmtMoney(p90)} · n=${baseBand.salary_samples}${small ? ' (Muestra pequeña)' : ''}${usedFallback ? ' · banda general área' : ''}`;
        $('p-est-pct').textContent = `P${pct}`;
        $('p-est-dot').style.left = `${pct}%`;
        $('p-est-bar').style.opacity = '1';
        renderProfileGauge(pct);
      } else {
        const nVal = baseBand?.salary_samples || areaSum?.salary_samples || 0;
        lastProfileSummary = {
          ...prof, areaLabel: areaLabel(prof.area), regLabel: REG_LABEL[prof.reg],
          senLabel: prof.sen === 'jr' ? 'Junior' : prof.sen === 'mid' ? 'Mid / Semi-Senior' : 'Senior / Lead',
          engLabel: ENG_LABELS[prof.eng] || prof.eng, modLabel: prof.mod === 'all' ? 'Cualquiera' : prof.mod,
          samples: nVal, sources: areaSum?.sources_es || [], insufficient: true,
        };
        $('p-est-med').textContent = `Muestra insuf. (n=${nVal})`;
        $('p-est-band').textContent = `Se requieren ≥3 muestras salariales reales en ${areaLabel(prof.area)} (${REG_LABEL[prof.reg]}).`;
        $('p-est-pct').textContent = '—';
        $('p-est-bar').style.opacity = '0.25';
        renderProfileGauge(null);
      }

      const offers = (sigData.signals || []).filter((j) => !j.possibly_expired);
      cachedOffersForProfile[prof.reg] = offers;
      const ranked = offers.map((j) => ({ j, m: calcJobMatch(j, prof) })).sort((a, b) => b.m.total - a.m.total);
      const top6 = ranked.slice(0, 6);

      if (top6.length) {
        const avgM = Math.round(top6.reduce((a, x) => a + x.m.total, 0) / top6.length);
        $('p-match-avg').textContent = `Top ${top6.length} promedio: ${avgM}% (vigentes ≤45d)`;
        $('p-match-list').innerHTML = top6.map(({ j, m }) => {
          const col = m.total >= 75 ? '#10B981' : m.total >= 55 ? '#3B82F6' : '#F43F5E';
          const dash = 138.2, off = dash - (dash * m.total) / 100;
          const salStr = j.salary_usd !== null ? fmtMoney(j.salary_usd) : (j.area_p50 ? `Ref. ${fmtMoney(j.area_p50)}` : 'No publicado');
          const matchedChips = [
            ...(m.exactArea ? [`<span class="badge-emerald px-2.5 py-0.5 rounded-lg font-mono text-xs">✓ ${esc(areaShort(j.it_area, j.it_area_es))}</span>`] : []),
            ...m.matched.map((s) => `<span class="badge-emerald px-2.5 py-0.5 rounded-lg font-mono text-xs">✓ ${esc(s)}</span>`),
            ...(m.engMatchOk ? ['<span class="badge-emerald px-2.5 py-0.5 rounded-lg font-mono text-xs">✓ Inglés B2+</span>'] : []),
          ];
          const gapChips = [
            ...m.gaps.map((g) => `<span class="badge-rose px-2.5 py-0.5 rounded-lg font-mono text-xs">✗ ${esc(g)}</span>`),
            ...m.missingSkills.map((s) => `<span class="badge-amber px-2.5 py-0.5 rounded-lg font-mono text-xs">✗ ${esc(s)}</span>`),
          ];
          return `
            <div data-mjid="${j.id}" class="mjob-card f-card f-card-interactive rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
              data-tip-title="Desglose de Match: ${m.total}%"
              data-tip-body="Área: ${m.areaPts}/40 · Stack: ${m.stackPts}/35 · Seniority: ${m.senPts}/15 · Idioma y Modalidad: ${m.fitPts}/10">
              <div class="flex items-start gap-4 min-w-0">
                <div class="relative h-14 w-14 shrink-0 flex items-center justify-center">
                  <svg class="h-14 w-14 -rotate-90" viewBox="0 0 52 52">
                    <circle cx="26" cy="26" r="22" stroke="currentColor" stroke-opacity="0.14" stroke-width="4.5" fill="none"/>
                    <circle cx="26" cy="26" r="22" stroke="${col}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-dasharray="${dash}" stroke-dashoffset="${off.toFixed(1)}"/>
                  </svg>
                  <span class="absolute font-mono text-xs font-bold tabular">${m.total}%</span>
                </div>
                <div class="min-w-0 space-y-1.5">
                  <h4 class="font-display font-bold text-base truncate">${esc(j.title)}</h4>
                  <p class="text-xs text-[var(--ink-2)] truncate">${esc(j.company)} · ${esc(j.location_es || j.country_es)} · ${esc(j.seniority)} · <span class="font-mono sem-emerald font-semibold">${esc(salStr)}</span></p>
                  <div class="flex flex-wrap gap-1.5">${matchedChips.join('')}${gapChips.join('')}</div>
                </div>
              </div>
              <span class="font-mono text-xs sem-blue font-semibold shrink-0 self-end sm:self-center">Ver →</span>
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
        $('p-match-list').innerHTML = '<div class="f-card rounded-2xl p-6 text-center text-sm text-[var(--ink-3)]">No hay ofertas vigentes (≤45d) en este mercado.</div>';
      }

      // ROI de Aprendizaje coherente con el área elegida
      const areaOnlySet = new Set(AREA_SKILLS_MAP[prof.area] || []);
      const skStatsMap = new Map((skData.skills || []).map((s) => [s.name, s]));
      const allowedTargets = new Set([prof.area, ...(AREA_ADJACENCY[prof.area] || [])]);
      const areaOffers = offers.filter((j) => allowedTargets.has(j.it_area));
      const missingAreaSkills = [...areaOnlySet].filter((s) => !userSkills.has(s));

      const rois = missingAreaSkills.map((skName) => {
        const stat = skStatsMap.get(skName);
        const simSet = new Set(userSkills); simSet.add(skName);
        let unlocked = 0, liftPtsSum = 0, activeHits = 0;
        for (const j of areaOffers) {
          if (!(j.skills || []).some((js) => js === skName || (SKILL_EQUIV[skName] || []).includes(js))) continue;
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
          <div class="p-4 rounded-xl f-subtle flex flex-col justify-between gap-3">
            <div class="space-y-1.5">
              <span class="font-display font-bold text-base">+ ${esc(r.skill)}</span>
              <div class="flex flex-wrap items-baseline gap-2.5">
                <span class="font-mono text-lg font-bold sem-blue tabular">+${r.unlocked > 0 ? r.unlocked : r.mentions} ${(r.unlocked > 0 ? r.unlocked : r.mentions) === 1 ? 'oferta' : 'ofertas'}</span>
                ${r.med !== null ? `<span class="font-mono text-sm font-bold sem-emerald tabular">P50 ${fmtMoney(r.med)}</span>` : ''}
              </div>
              <p class="font-mono text-xs text-[var(--ink-3)] tabular">
                ${r.avgLift > 0 ? `+${r.avgLift}% match en ofertas del área` : `${r.mentions} oferta(s) del área`}${r.med !== null && r.n < 10 ? ` · n=${r.n}` : ''}
              </p>
            </div>
            <button type="button" data-sim-add="${esc(r.skill)}" class="sim-add-btn btn-primary w-full py-2 rounded-xl font-mono text-xs font-semibold cursor-pointer">
              + Simular agregándola
            </button>
          </div>
        `).join('')
        : '<p class="text-sm text-[var(--ink-3)] col-span-full">Ya marcaste todas las tecnologías sugeridas para esta área.</p>';

      document.querySelectorAll('.sim-add-btn').forEach((b) => {
        b.addEventListener('click', () => { userSkills.add(b.dataset.simAdd); renderProfile(); });
      });
    } catch (err) {
      $('p-est-med').textContent = 'Sin conexión BD';
      $('p-est-band').textContent = err.message;
    }
  }

  // ===================== DRAWER UNIVERSAL DE AUDITORÍA =====================
  function openDrawer() { $('drawer-bg').classList.add('open'); }
  function closeDrawer() { $('drawer-bg').classList.remove('open'); }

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
          <div class="grid grid-cols-2 gap-3 font-mono tabular">
            <div class="p-3.5 rounded-xl f-subtle"><span class="block text-label text-[var(--ink-3)]">P10 MÍNIMO</span><span class="text-sm font-bold">${fmtMoney(band.p10_usd)}</span></div>
            <div class="p-3.5 rounded-xl badge-emerald"><span class="block text-label">P50 MEDIANA</span><span class="text-sm font-bold">${fmtMoney(band.median_usd)}</span></div>
            <div class="p-3.5 rounded-xl f-subtle"><span class="block text-label text-[var(--ink-3)]">PROMEDIO</span><span class="text-sm font-bold">${fmtMoney(band.avg_usd)}</span></div>
            <div class="p-3.5 rounded-xl f-subtle"><span class="block text-label text-[var(--ink-3)]">P90 MÁXIMO</span><span class="text-sm font-bold">${fmtMoney(band.p90_usd)}</span></div>
          </div>
        `;

      const sigs = sigData.signals || [];
      const sigListHtml = sigs.length
        ? sigs.map((s) => {
          const href = safeUrl(s.url);
          const tag = s.signal_type === 'salary' ? fmtMoney(s.metric_value) : s.signal_type === 'layoff' ? `${fmtNum(s.metric_value)} roles` : s.signal_type === 'investment' ? 'Inversión' : 'Oferta';
          const inner = `<div class="min-w-0"><p class="text-xs leading-snug line-clamp-2 text-[var(--ink-1)]">${esc(s.summary)}</p><span class="font-mono text-label text-[var(--ink-3)] block mt-1">${esc(s.event_date)} · ${esc(s.source_es)} · ${esc(tag)}</span></div>${href ? '<span class="font-mono sem-blue shrink-0 text-sm">↗</span>' : ''}`;
          return href
            ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="p-3.5 rounded-xl f-subtle flex justify-between gap-2 hover:border-blue-500/40 transition-colors">${inner}</a>`
            : `<div class="p-3.5 rounded-xl f-subtle flex justify-between gap-2">${inner}</div>`;
        }).join('')
        : '<p class="text-xs text-[var(--ink-3)]">Sin señales recientes para esta área.</p>';

      $('d-content').innerHTML = `${kpiHtml}<div class="space-y-2.5"><span class="block font-mono text-xs uppercase text-[var(--ink-3)] font-semibold">Señales reales de respaldo (${sigs.length})</span>${sigListHtml}</div>`;
    } catch (err) {
      $('d-content').innerHTML = `<p class="text-xs sem-rose">${esc(err.message)}</p>`;
    }
  }

  function openJobDrawer(j) {
    const href = safeUrl(j.url);
    const estNetUSD = j.salary_usd !== null ? Math.round(j.salary_usd * (j.country === 'CL' ? 0.79 : 0.84)) : null;
    $('d-badge').textContent = j.source_es || 'Fuente';
    $('d-title').textContent = j.title || j.summary;
    $('d-sub').textContent = `${j.company || ''} · ${j.country_es || ''} · ${j.modality || ''}`;

    const salBlock = j.salary_usd !== null
      ? `<div class="p-4 rounded-xl badge-emerald space-y-1"><span class="block font-mono text-label uppercase font-semibold">Salario Publicado</span><div class="font-mono text-2xl font-bold tabular">${fmtMoney(j.salary_usd)} /mes</div><div class="font-mono text-xs text-[var(--ink-2)] tabular">Estimación líquida: ~${fmtMoney(estNetUSD)}/mes</div></div>`
      : `<div class="p-4 rounded-xl f-subtle space-y-1"><span class="block font-mono text-label uppercase text-[var(--ink-3)]">Referencia de Mercado</span><div class="font-mono text-sm font-semibold text-[var(--ink-2)]">${j.area_p50 !== null ? `No publicado · Mediana ${esc(j.it_area_es)}: ${fmtMoney(j.area_p50)}` : 'Sueldo no publicado'}</div></div>`;

    const stackBlock = (j.skills || []).length
      ? `<div class="flex flex-wrap gap-2">${j.skills.map((s) => `<span class="px-2.5 py-1 rounded-lg f-subtle font-mono text-xs">${esc(s)}</span>`).join('')}</div>`
      : '<p class="text-xs text-[var(--ink-3)]">Sin tecnologías específicas detectadas en el titular.</p>';

    $('d-content').innerHTML = `
      ${salBlock}
      <div class="p-4 rounded-xl f-subtle text-xs space-y-1">
        <div class="flex items-center justify-between gap-2"><span class="text-[var(--ink-2)] font-medium">Pulso corporativo</span><span class="font-mono font-semibold">${esc(j.pulse_badge || '🟡 Estable')}</span></div>
        <p class="text-xs text-[var(--ink-3)]">${esc(j.pulse_detail || '')}</p>
      </div>
      <div><span class="block font-mono text-xs uppercase text-[var(--ink-3)] font-semibold mb-2">Stack detectado</span>${stackBlock}</div>
      <div class="text-xs text-[var(--ink-2)] leading-relaxed p-4 rounded-xl f-subtle">${esc(j.summary)}</div>
      ${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="btn-primary w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"><span>Abrir fuente original</span><span>↗</span></a>` : ''}
    `;
    openDrawer();
  }

  // ===================== BUSCADOR UNIVERSAL (⌘K / CTRL+K) =====================
  let cmdkItems = [], cmdkActive = 0, cmdkTimer = null;
  function openCmdk() {
    setSystemPopover(false);
    $('cmdk-bg').classList.add('open');
    $('cmdk-input').value = '';
    cmdkActive = 0;
    runCmdkSearch('');
    setTimeout(() => $('cmdk-input').focus(), 40);
  }
  function closeCmdk() { $('cmdk-bg').classList.remove('open'); }

  function renderCmdkList() {
    const box = $('cmdk-results');
    if (!cmdkItems.length) {
      box.innerHTML = '<div class="p-6 text-center text-xs text-[var(--ink-3)]">Sin resultados en PostgreSQL para esa búsqueda.</div>';
      return;
    }
    const kindColors = { area: 'badge-blue', skill: 'badge-emerald', job: 'badge-slate', salary: 'badge-emerald', investment: 'badge-violet', layoff: 'badge-rose' };
    box.innerHTML = cmdkItems.map((it, idx) => `
      <button type="button" role="option" data-cmdk-idx="${idx}" aria-selected="${idx === cmdkActive}"
        class="cmdk-item w-full text-left px-3.5 py-2.5 rounded-xl border border-transparent flex items-center justify-between gap-3 cursor-pointer transition-colors">
        <div class="min-w-0 flex items-center gap-2.5">
          <span class="font-mono text-label px-2 py-0.5 rounded-lg shrink-0 font-semibold ${kindColors[it.kind] || 'badge-slate'}">${esc(it.kind_es)}</span>
          <div class="min-w-0">
            <span class="block text-sm font-semibold truncate">${esc(it.title)}</span>
            <span class="block text-xs text-[var(--ink-3)] truncate">${esc(it.subtitle)}</span>
          </div>
        </div>
        <span class="font-mono text-xs text-[var(--ink-3)] shrink-0 tabular">${esc(it.metric_label)}</span>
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
    } catch { $('cmdk-meta').textContent = 'Error de búsqueda'; }
  }

  function executeCmdkItem(idx) {
    const it = cmdkItems[idx];
    if (!it) return;
    closeCmdk();
    if (it.kind === 'area') { switchView('panorama'); openAreaDrawer(it.it_area, expReg, 'all'); }
    else if (it.kind === 'skill') { jobReg = 'all'; $('job-search').value = it.skill || it.title; switchView('ofertas'); }
    else {
      openJobDrawer({
        title: it.title, company: it.source_es, country_es: it.country_es, country: it.country,
        modality: it.kind === 'investment' || it.kind === 'layoff' ? 'Noticia' : 'Oferta',
        it_area_es: it.it_area_es, source_es: it.source_es,
        summary: `${it.title} — ${it.subtitle} (${it.metric_label}, ${it.event_date || ''})`,
        url: it.url, salary_usd: null, area_p50: null, skills: [],
        pulse_badge: it.kind === 'layoff' ? '🔴 Recortes' : it.kind === 'investment' ? '🟢 Expansión' : '🟡 Estable',
        pulse_detail: `${it.source_es} · ${it.event_date || ''}`,
      });
    }
  }

  // ===================== EVENTOS =====================
  function bindEvents() {
    document.querySelectorAll('.nav-tab').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.nav)));
    document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.go)));
    document.querySelectorAll('.p1-tab-btn').forEach((b) => b.addEventListener('click', () => switchP1Tab(b.dataset.p1Tab)));
    document.querySelectorAll('.v4-tab-btn').forEach((b) => b.addEventListener('click', () => switchV4Tab(b.dataset.v4Tab)));
    $('hero-go-explorer')?.addEventListener('click', () => switchP1Tab('explorador'));

    document.querySelectorAll('.curr-btn').forEach((b) => {
      b.addEventListener('click', () => { currency = b.dataset.curr; syncCurrUI(); refreshActiveView(); });
    });

    $('theme-toggle').addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      $('theme-icon').textContent = isDark ? '☀' : '☾';
      // Re-renderiza los gráficos ECharts activos con los tokens del nuevo tema
      refreshActiveView();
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
        applyStatus(data); clearCache();
        showToast(data.message || 'PostgreSQL iniciado.', 'ok', false, true);
        refreshActiveView();
      } catch (err) { showToast(err.message, 'error', false, false); $('btn-docker-start').disabled = false; }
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
      } catch (err) { showToast(err.message, 'error', false, false); $('btn-docker-stop').disabled = false; }
    });

    $('btn-pipeline-run').addEventListener('click', async () => {
      const daysBack = Number($('pipe-days').value) || 90;
      const skipLlm = $('pipe-skip-llm').checked;
      $('btn-pipeline-run').disabled = true;
      $('btn-pipeline-run').textContent = 'Iniciando…';
      try {
        const resp = await fetch('/api/pipeline/run', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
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
    $('toast-logs-btn').addEventListener('click', () => { setSystemPopover(true); $('sys-logs-wrap').classList.remove('hidden'); });

    // Vista 1 controles
    document.querySelectorAll('.hero-reg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        heroReg = b.dataset.heroReg;
        expReg = heroReg;
        if (p1Tab === 'resumen') { renderHero(heroReg); renderAngles(); renderHistory(); }
        else { renderExplorer(); }
      });
    });
    document.querySelectorAll('.hmetric-btn').forEach((b) => b.addEventListener('click', () => { histMetric = b.dataset.hmetric; renderHistory(); }));
    $('hist-region').addEventListener('change', renderHistory);
    $('hist-area').addEventListener('change', renderHistory);
    document.querySelectorAll('.ereg-btn').forEach((b) => b.addEventListener('click', () => { expReg = b.dataset.ereg; renderExplorer(); }));
    document.querySelectorAll('.elvl-btn').forEach((b) => b.addEventListener('click', () => { expLvl = b.dataset.elvl; renderExplorer(); }));
    document.querySelectorAll('.emode-btn').forEach((b) => b.addEventListener('click', () => { expMode = b.dataset.emode; renderExplorer(); }));
    document.querySelectorAll('.sort-th').forEach((th) => {
      th.addEventListener('click', () => {
        const key = th.dataset.esort;
        expSort = expSort.key === key ? { key, dir: expSort.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' };
        renderExplorerTable(lastExplorerRows);
      });
    });

    // Vista 2 controles
    document.querySelectorAll('.jreg-btn').forEach((b) => b.addEventListener('click', () => { jobReg = b.dataset.jreg; renderJobs(); }));
    $('job-only-saved').addEventListener('click', () => { onlySaved = !onlySaved; renderJobs(); });
    ['job-area', 'job-sen', 'job-mod', 'job-fresh'].forEach((id) => $(id).addEventListener('change', renderJobs));
    let jobSearchTimer = null;
    $('job-search').addEventListener('input', () => { clearTimeout(jobSearchTimer); jobSearchTimer = setTimeout(renderJobs, 180); });
    $('job-reset').addEventListener('click', () => {
      jobReg = 'all'; onlySaved = false;
      $('job-area').value = 'all'; $('job-sen').value = 'all'; $('job-mod').value = 'all'; $('job-fresh').value = '30'; $('job-search').value = '';
      renderJobs();
    });

    // Vista 3 controles
    document.querySelectorAll('.treg-btn').forEach((b) => b.addEventListener('click', () => { techReg = b.dataset.treg; renderTechs(); }));
    $('tech-sort').addEventListener('change', renderTechs);
    $('tech-reset-zoom')?.addEventListener('click', () => {
      if (charts.techBubble && !charts.techBubble.isDisposed()) {
        charts.techBubble.dispatchAction({ type: 'dataZoom', start: 0, end: 100 });
        charts.techBubble.dispatchAction({ type: 'dataZoom', dataZoomIndex: 1, start: 0, end: 100 });
      }
    });

    // Vista 4 controles
    ['va-area', 'va-reg', 'vb-area', 'vb-reg'].forEach((id) => $(id).addEventListener('change', renderVersus));
    document.querySelectorAll('.vp-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const p = VS_PRESETS[Number(b.dataset.vp)];
        $('va-area').value = p[0]; $('va-reg').value = p[1]; $('vb-area').value = p[2]; $('vb-reg').value = p[3];
        renderVersus();
      });
    });
    let swapDeg = 0;
    $('vs-swap').addEventListener('click', (e) => {
      swapDeg += 180;
      e.currentTarget.style.transform = `rotate(${swapDeg}deg)`;
      const a1 = $('va-area').value, a2 = $('va-reg').value;
      $('va-area').value = $('vb-area').value; $('va-reg').value = $('vb-reg').value;
      $('vb-area').value = a1; $('vb-reg').value = a2;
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
      userSkills.add(raw); $('p-skill-add').value = ''; renderProfile();
    });

    // Modal Metodología
    const openMethodology = () => {
      if (statusData) {
        $('meth-sources').textContent = String(statusData.source_count || 0);
        $('meth-total').textContent = fmtNum(statusData.total_signals || 0);
        $('meth-sources-list').innerHTML = (statusData.by_source || []).slice(0, 12).map(
          (s) => `<span class="px-2.5 py-1 rounded-lg f-subtle">${esc(s.source_es)} <span class="text-[var(--ink-3)]">(${fmtNum(s.count)})</span></span>`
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
        : `BANDA SALARIAL REAL VERIFICADA (Mensual, n=${s.samples}${s.smallSample ? ' · muestra pequeña' : ''}):\n• Piso de mercado (P10):  ${fmtMoney(s.p10)}\n• Mediana estimada (P50): ${fmtMoney(s.p50)}  (Percentil P${s.pct})\n• Techo de mercado (P90): ${fmtMoney(s.p90)}`;
      const srcs = (s.sources || []).length ? s.sources.join(', ') : 'Market Radar PostgreSQL';
      $('nego-text').textContent = `FICHA DE RESPALDO SALARIAL · MARKET RADAR\n--------------------------------------------------\nPerfil: ${s.areaLabel} · Nivel ${s.senLabel} (${s.years} años)\nFormación: ${s.deg}\nInglés: ${s.engLabel} · Modalidad buscada: ${s.modLabel}\nMercado de referencia: ${s.regLabel}\nStack validado: ${[...s.skills].join(', ') || 'Sin seleccionar'}\n\n${bandBlock}\n\nMetodología: Percentiles reales (PERCENTILE_CONT) filtrando outliers.\nFuentes verificables: ${srcs}.`;
      $('nego-bg').classList.add('open');
    });
    $('nego-close').addEventListener('click', () => $('nego-bg').classList.remove('open'));
    $('nego-bg').addEventListener('click', (e) => { if (e.target === $('nego-bg')) $('nego-bg').classList.remove('open'); });
    $('nego-copy-btn').addEventListener('click', async () => {
      const text = $('nego-text').textContent;
      try { await navigator.clipboard.writeText(text); } catch {
        const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
      }
      const msg = $('nego-copied'); msg.style.opacity = '1'; setTimeout(() => { msg.style.opacity = '0'; }, 2200);
    });

    $('drawer-close').addEventListener('click', closeDrawer);
    $('drawer-bg').addEventListener('click', (e) => { if (e.target === $('drawer-bg')) closeDrawer(); });

    // Cmd+K
    $('cmdk-trigger').addEventListener('click', openCmdk);
    $('cmdk-close').addEventListener('click', closeCmdk);
    $('cmdk-bg').addEventListener('click', (e) => { if (e.target === $('cmdk-bg')) closeCmdk(); });
    $('cmdk-input').addEventListener('input', (e) => { clearTimeout(cmdkTimer); cmdkTimer = setTimeout(() => runCmdkSearch(e.target.value), 160); });

    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if ($('cmdk-bg').classList.contains('open')) closeCmdk(); else openCmdk();
        return;
      }
      if ($('cmdk-bg').classList.contains('open')) {
        if (e.key === 'ArrowDown' && cmdkItems.length) { e.preventDefault(); cmdkActive = (cmdkActive + 1) % cmdkItems.length; renderCmdkList(); }
        else if (e.key === 'ArrowUp' && cmdkItems.length) { e.preventDefault(); cmdkActive = (cmdkActive - 1 + cmdkItems.length) % cmdkItems.length; renderCmdkList(); }
        else if (e.key === 'Enter') { e.preventDefault(); executeCmdkItem(cmdkActive); }
        else if (e.key === 'Escape') closeCmdk();
        return;
      }
      if (e.key === 'Escape') { closeDrawer(); $('nego-bg').classList.remove('open'); $('methodology-bg').classList.remove('open'); setSystemPopover(false); }
    });

    window.addEventListener('resize', resizeAllVisibleCharts);
  }

  // ===================== MOTOR 3D (MOUSE + SCROLL) + CANVAS 60FPS =====================
  function initCanvasAnd3D() {
    // Scroll-reactive depth reveal
    const scrollEls = document.querySelectorAll('.scroll-3d');
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      scrollEls.forEach((el) => el.classList.add('in-view'));
    } else {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((ent) => { if (ent.isIntersecting) ent.target.classList.add('in-view'); });
      }, { threshold: 0.08 });
      scrollEls.forEach((el) => io.observe(el));
    }

    // Specular glare + subtle 3D tilt on Bento cards
    if (!reducedMotion) {
      document.addEventListener('mousemove', (e) => {
        document.querySelectorAll('.glare-3d').forEach((card) => {
          const r = card.getBoundingClientRect();
          const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
          if (inside) {
            card.style.setProperty('--gx', `${e.clientX - r.left}px`);
            card.style.setProperty('--gy', `${e.clientY - r.top}px`);
            card.style.setProperty('--glare-op', '1');
            if (card.classList.contains('bento-3d') && window.innerWidth >= 1024) {
              const rx = -((e.clientY - r.top) / r.height - 0.5) * 3.5;
              const ry = ((e.clientX - r.left) / r.width - 0.5) * 3.5;
              card.style.transform = `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
            }
          } else {
            card.style.setProperty('--glare-op', '0');
            if (card.classList.contains('bento-3d')) card.style.transform = '';
          }
        });
      }, { passive: true });
    }

    const canvas = $('fintech-bg');
    const ctx = canvas.getContext('2d');
    const heroRig = $('hero-rig');
    let cw = 0, ch = 0;
    const mouse = { tx: 0, ty: 0, mx: 0, my: 0 };
    const ripples = [];
    const orbs = [
      { x: 0.22, y: 0.24, r: 0.36, vx: 0.00010, vy: 0.00008, dark: 'rgba(59,130,246,0.12)', light: 'rgba(37,99,235,0.06)' },
      { x: 0.78, y: 0.36, r: 0.32, vx: -0.00009, vy: 0.00010, dark: 'rgba(139,92,246,0.09)', light: 'rgba(124,58,237,0.05)' },
      { x: 0.55, y: 0.80, r: 0.28, vx: 0.00007, vy: -0.00007, dark: 'rgba(16,185,129,0.08)', light: 'rgba(5,150,105,0.05)' },
    ];

    const resize = () => { cw = canvas.width = window.innerWidth; ch = canvas.height = window.innerHeight; };
    window.addEventListener('resize', resize);
    resize();

    if (reducedMotion) return;

    window.addEventListener('mousemove', (e) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
    window.addEventListener('click', (e) => { ripples.push({ x: e.clientX, y: e.clientY, r: 4, alpha: 0.26 }); });

    function animate() {
      mouse.mx += (mouse.tx - mouse.mx) * 0.08;
      mouse.my += (mouse.ty - mouse.my) * 0.08;
      const dark = isDarkTheme();
      const scrollBoost = Math.min(4, window.scrollY / 180);

      if (window.innerWidth >= 1024 && heroRig) {
        heroRig.style.transform = `rotateX(${(-mouse.my * 6 + scrollBoost * 0.8).toFixed(2)}deg) rotateY(${(mouse.mx * 8).toFixed(2)}deg)`;
      } else if (heroRig) {
        heroRig.style.transform = 'none';
      }

      ctx.clearRect(0, 0, cw, ch);
      orbs.forEach((o) => {
        o.x += o.vx; o.y += o.vy;
        if (o.x < 0.08 || o.x > 0.92) o.vx *= -1;
        if (o.y < 0.08 || o.y > 0.92) o.vy *= -1;
        const g = ctx.createRadialGradient(o.x * cw + mouse.mx * 20, o.y * ch + mouse.my * 16, 0, o.x * cw, o.y * ch, o.r * Math.max(cw, ch));
        g.addColorStop(0, dark ? o.dark : o.light);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, cw, ch);
      });

      const gs = 64;
      const ox = (-mouse.mx * 10) % gs;
      const oy = (-mouse.my * 8) % gs;
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.032)' : 'rgba(15,23,42,0.035)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = ox; x < cw; x += gs) { ctx.moveTo(x, 0); ctx.lineTo(x, ch); }
      for (let y = oy; y < ch; y += gs) { ctx.moveTo(0, y); ctx.lineTo(cw, y); }
      ctx.stroke();

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 3.8; rp.alpha *= 0.93;
        if (rp.alpha < 0.01) { ripples.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = dark ? `rgba(59,130,246,${rp.alpha})` : `rgba(37,99,235,${rp.alpha * 0.7})`;
        ctx.lineWidth = 1.2;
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
    initSmartTooltip();
    bindEvents();
    updateLiquido();
    initCanvasAnd3D();
    switchView('panorama');
    await loadStatus();
    await renderAngles();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
