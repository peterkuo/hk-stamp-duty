'use strict';

const el = id => document.getElementById(id);
const storageKey = 'hk-stamp-duty.language';
const stateKey = 'hk-stamp-duty.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  mode: 'property',
  budget: '2025',
  propertyPrice: 4000000,
  monthlyRent: 18000,
  leaseTermType: 'fixed',
  leaseMonths: 24,
  rentFreeMonths: 0,
  duplicates: 1
});

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore private mode or storage quota failures cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatHKD(amount, allowHalf = false) {
  const rounded = allowHalf ? Math.round(amount * 100) / 100 : Math.round(amount);
  const hasCents = allowHalf && Math.abs(rounded % 1) > 0.001;
  return 'HK$' + rounded.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0
  });
}

function formatShortHKD(amount) {
  if (amount >= 1000000) return 'HK$' + (amount / 1000000).toFixed(2).replace(/\.00$/, '') + 'M';
  if (amount >= 1000) return 'HK$' + Math.round(amount / 1000) + 'k';
  return formatHKD(amount);
}

function formatBandText(res, t) {
  if (res.bandKey === 'band100') return t.bandLabel100;
  if (res.isMarginal) {
    return t.bandLabelMarginal
      .replace('{base}', res.baseDuty.toLocaleString('en-US'))
      .replace('{rate}', String(res.marginalRatePct));
  }
  return t.bandLabelFlat.replace('{rate}', res.flatRatePct.toFixed(2).replace(/\.00$/, ''));
}

function svgEl(tag, attrs = {}, text = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}

function renderPropertyChart(propRes) {
  const svg = el('dutySvg');
  if (!svg) return;
  const W = 640;
  const H = 216;
  const pad = { top: 24, right: 20, bottom: 28, left: 58 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const minP = PROPERTY_CHART_MIN;
  const maxP = PROPERTY_CHART_MAX;
  const maxD = 600000;

  const xOf = p => pad.left + ((Math.min(maxP, Math.max(minP, p)) - minP) / (maxP - minP)) * plotW;
  const yOf = d => pad.top + (1 - Math.min(maxD, Math.max(0, d)) / maxD) * plotH;

  const nodes = [];

  // Horizontal gridlines: 0, 150k, 300k, 450k, 600k
  for (let val = 0; val <= maxD; val += 150000) {
    const y = yOf(val);
    nodes.push(svgEl('line', {
      x1: pad.left, y1: y, x2: W - pad.right, y2: y,
      stroke: '#e2e0d5', 'stroke-width': 1
    }));
    nodes.push(svgEl('text', {
      x: pad.left - 8, y: y + 4,
      'text-anchor': 'end', fill: '#56635c', 'font-size': 11
    }, val === 0 ? '$0' : '$' + (val / 1000) + 'k'));
  }

  // X-axis markers: 2M, 4M, 6M, 8M, 10M, 12M, 14M
  for (let val = 2000000; val <= 14000000; val += 2000000) {
    const x = xOf(val);
    nodes.push(svgEl('text', {
      x, y: H - 8, 'text-anchor': 'middle', fill: '#56635c', 'font-size': 11
    }, (val / 1000000) + 'M'));
  }

  // HK$4M HK$100 cap highlight zone
  const x4M = xOf(4000000);
  nodes.push(svgEl('rect', {
    x: pad.left, y: pad.top, width: Math.max(2, x4M - pad.left), height: plotH,
    fill: '#1d5c4f', 'fill-opacity': 0.06
  }));
  nodes.push(svgEl('line', {
    x1: x4M, y1: pad.top, x2: x4M, y2: H - pad.bottom,
    stroke: '#9a5b13', 'stroke-width': 1.5, 'stroke-dasharray': '4 3'
  }));
  nodes.push(svgEl('text', {
    x: x4M - 4, y: 15, 'text-anchor': 'end',
    fill: '#9a5b13', 'font-size': 11, 'font-weight': 700
  }, '$4M · $100'));

  // Scale 2 stepped curve
  const curve = computePropertyCurve({ budget: state.budget });
  const pts = curve.map(pt => `${xOf(pt.price).toFixed(1)},${yOf(pt.duty).toFixed(1)}`).join(' ');
  nodes.push(svgEl('polyline', {
    fill: 'none', stroke: '#1d5c4f', 'stroke-width': 2.6,
    'stroke-linejoin': 'round', points: pts
  }));

  // Active price marker (clamped to chart range when above $15M)
  const clampedP = Math.min(maxP, Math.max(minP, propRes.price));
  const clampedD = Math.min(maxD, propRes.duty);
  const mx = xOf(clampedP);
  const my = yOf(clampedD);
  nodes.push(svgEl('line', {
    x1: mx, y1: pad.top, x2: mx, y2: H - pad.bottom,
    stroke: '#1f2924', 'stroke-width': 1, 'stroke-opacity': 0.35
  }));
  nodes.push(svgEl('circle', {
    cx: mx, cy: my, r: 5.5,
    fill: '#fffef9', stroke: '#1d5c4f', 'stroke-width': 2.5
  }));

  svg.replaceChildren(...nodes);
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'hk-stamp-duty', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

function render() {
  const code = currentLang();
  const t = messages[code];
  state = normalizeConfig(state);

  // Mode tabs & panels visibility
  const isProp = state.mode === 'property';
  for (const btn of document.querySelectorAll('[data-mode]')) {
    btn.setAttribute('aria-selected', String(btn.dataset.mode === state.mode));
  }
  el('propertyPanel').hidden = !isProp;
  el('propertyChartBlock').hidden = !isProp;
  el('leasePanel').hidden = isProp;
  el('leaseTierBlock').hidden = isProp;

  for (const btn of document.querySelectorAll('[data-budget]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.budget === state.budget));
  }

  const pill = el('statusPill');

  if (isProp) {
    const res = computePropertyStampDuty(state.propertyPrice, { budget: state.budget });
    el('heroLabel').textContent = t.propHeroLabel;
    el('dutyTotal').textContent = formatHKD(res.duty);
    el('subMeta').textContent = t.propSubMeta
      .replace('{rate}', res.effectiveRatePct.toFixed(2))
      .replace('{price}', formatHKD(res.price));

    if (res.bandKey === 'band100') {
      pill.dataset.tone = 'ok';
      pill.textContent = t.pillBand100;
      el('insightText').textContent = t.propHeadroom4M.replace('{rem}', formatHKD(res.headroomTo4M));
    } else if (res.bandKey === 'marginal4m') {
      pill.dataset.tone = 'warn';
      pill.textContent = t.pillMarginal;
      el('insightText').textContent = t.propOver4MAlert.replace('{extra}', formatHKD(res.over4MExtraDuty));
    } else if (res.isMarginal) {
      pill.dataset.tone = 'warn';
      pill.textContent = t.pillMarginal;
      el('insightText').textContent = t.propMarginalNote
        .replace('{save}', formatHKD(res.marginalSaving))
        .replace('{flat}', res.nextFlatRatePct.toFixed(2).replace(/\.00$/, ''));
    } else {
      pill.dataset.tone = 'ok';
      pill.textContent = t.pillStandard;
      el('insightText').textContent = t.propBandNote
        .replace('{flat}', res.flatRatePct.toFixed(2).replace(/\.00$/, ''));
    }

    const priceInput = el('priceInput');
    if (document.activeElement !== priceInput) priceInput.value = String(state.propertyPrice);
    el('priceRange').value = String(Math.min(15000000, Math.max(1000000, state.propertyPrice)));

    for (const btn of document.querySelectorAll('[data-price]')) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.price) === state.propertyPrice));
    }

    el('bdPropPrice').textContent = formatShortHKD(res.price);
    el('bdPropBand').textContent = formatBandText(res, t);
    el('bdPropEff').textContent = res.effectiveRatePct.toFixed(2) + '%';
    if (res.bandKey === 'band100') {
      el('bdPropNote').textContent = t.insightUnder4M.replace('{rem}', formatShortHKD(res.headroomTo4M));
    } else if (res.bandKey === 'marginal4m') {
      el('bdPropNote').textContent = t.insightCliff4M.replace('{extra}', formatHKD(res.over4MExtraDuty));
    } else if (res.isMarginal) {
      el('bdPropNote').textContent = t.insightSaving.replace('{save}', formatHKD(res.marginalSaving));
    } else {
      el('bdPropNote').textContent = res.bandKey === 'band425' || res.bandKey === 'band650'
        ? t.insightTop
        : formatBandText(res, t);
    }

    renderPropertyChart(res);
  } else {
    const res = computeLeaseStampDuty(state);
    el('heroLabel').textContent = t.leaseHeroLabel;
    el('dutyTotal').textContent = formatHKD(res.totalDuty);
    el('subMeta').textContent = t.leaseSubMeta
      .replace('{half}', formatHKD(res.halfSplit, true))
      .replace('{base}', formatHKD(res.roundedBase));

    pill.dataset.tone = 'ok';
    pill.textContent = res.ratePct === 0.25 ? t.pillLease025
      : res.ratePct === 0.5 ? t.pillLease050
      : t.pillLease100;
    el('insightText').textContent = t.leaseTierBarTitle;

    const rentInput = el('rentInput');
    if (document.activeElement !== rentInput) rentInput.value = String(state.monthlyRent);
    const monthsInput = el('monthsInput');
    monthsInput.disabled = state.leaseTermType === 'uncertain';
    if (document.activeElement !== monthsInput) monthsInput.value = String(state.leaseMonths);
    const rentFreeInput = el('rentFreeInput');
    rentFreeInput.disabled = state.leaseTermType === 'uncertain';
    if (document.activeElement !== rentFreeInput) rentFreeInput.value = String(state.rentFreeMonths);

    for (const btn of document.querySelectorAll('[data-rent]')) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.rent) === state.monthlyRent));
    }
    for (const btn of document.querySelectorAll('[data-term]')) {
      const val = btn.dataset.term;
      const active = val === 'uncertain'
        ? state.leaseTermType === 'uncertain'
        : state.leaseTermType === 'fixed' && Number(val) === state.leaseMonths;
      btn.setAttribute('aria-pressed', String(active));
    }
    for (const btn of document.querySelectorAll('[data-dup]')) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.dup) === state.duplicates));
    }
    for (const chip of document.querySelectorAll('[data-tier]')) {
      const tier = chip.dataset.tier;
      const isMatch = tier === res.tierKey || (tier === 'le1yr' && res.tierKey === 'uncertain');
      chip.dataset.active = String(isMatch);
    }

    el('bdLeaseTotalRent').textContent = formatHKD(res.totalRent);
    el('bdLeaseBase').textContent = formatHKD(res.roundedBase);
    el('bdLeaseDutyLabel').textContent = t.bdLeaseDuty.replace('{rate}', res.ratePct.toFixed(2).replace(/\.00$/, ''));
    el('bdLeaseDuty').textContent = formatHKD(res.baseDuty);
    el('bdLeaseSplit').textContent = formatHKD(res.halfSplit, true);
  }
}

// Event bindings
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

for (const btn of document.querySelectorAll('[data-mode]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, mode: btn.dataset.mode });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-budget]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, budget: btn.dataset.budget });
    saveState();
    render();
  };
}

function setPropertyPrice(val) {
  state = normalizeConfig({ ...state, propertyPrice: val });
  saveState();
  render();
}

el('priceDown').onclick = () => setPropertyPrice(state.propertyPrice - 100000);
el('priceUp').onclick = () => setPropertyPrice(state.propertyPrice + 100000);
el('priceInput').oninput = () => {
  const v = Number(el('priceInput').value);
  if (Number.isFinite(v) && v >= 100000) setPropertyPrice(v);
};
el('priceInput').onblur = () => { el('priceInput').value = String(state.propertyPrice); };
el('priceRange').oninput = () => setPropertyPrice(Number(el('priceRange').value));

for (const btn of document.querySelectorAll('[data-price]')) {
  btn.onclick = () => setPropertyPrice(Number(btn.dataset.price));
}

// Scrub SVG Scale 2 curve directly
function scrubChart(clientX) {
  const svg = el('dutySvg');
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return;
  const svgX = ((clientX - rect.left) / rect.width) * 640;
  const t = Math.max(0, Math.min(1, (svgX - 58) / (640 - 58 - 20)));
  const price = Math.round((PROPERTY_CHART_MIN + t * (PROPERTY_CHART_MAX - PROPERTY_CHART_MIN)) / 50000) * 50000;
  setPropertyPrice(price);
}
el('dutySvg').addEventListener('pointerdown', e => scrubChart(e.clientX));

function setMonthlyRent(val) {
  state = normalizeConfig({ ...state, monthlyRent: val });
  saveState();
  render();
}

el('rentDown').onclick = () => setMonthlyRent(state.monthlyRent - 500);
el('rentUp').onclick = () => setMonthlyRent(state.monthlyRent + 500);
el('rentInput').oninput = () => {
  const v = Number(el('rentInput').value);
  if (Number.isFinite(v) && v >= 500) setMonthlyRent(v);
};
el('rentInput').onblur = () => { el('rentInput').value = String(state.monthlyRent); };

for (const btn of document.querySelectorAll('[data-rent]')) {
  btn.onclick = () => setMonthlyRent(Number(btn.dataset.rent));
}

for (const btn of document.querySelectorAll('[data-term]')) {
  btn.onclick = () => {
    const val = btn.dataset.term;
    if (val === 'uncertain') {
      state = normalizeConfig({ ...state, leaseTermType: 'uncertain' });
    } else {
      state = normalizeConfig({ ...state, leaseTermType: 'fixed', leaseMonths: Number(val) });
    }
    saveState();
    render();
  };
}

el('monthsInput').oninput = () => {
  const v = Number(el('monthsInput').value);
  if (Number.isFinite(v) && v >= 1) {
    state = normalizeConfig({ ...state, leaseTermType: 'fixed', leaseMonths: v });
    saveState();
    render();
  }
};
el('monthsInput').onblur = () => { el('monthsInput').value = String(state.leaseMonths); };

el('rentFreeInput').oninput = () => {
  const v = Number(el('rentFreeInput').value);
  if (Number.isFinite(v) && v >= 0) {
    state = normalizeConfig({ ...state, rentFreeMonths: v });
    saveState();
    render();
  }
};
el('rentFreeInput').onblur = () => { el('rentFreeInput').value = String(state.rentFreeMonths); };

for (const btn of document.querySelectorAll('[data-dup]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, duplicates: Number(btn.dataset.dup) });
    saveState();
    render();
  };
}

function buildShareSummary() {
  const t = messages[currentLang()];
  if (state.mode === 'property') {
    const res = computePropertyStampDuty(state.propertyPrice, { budget: state.budget });
    return t.propShareTemplate
      .replace('{price}', formatHKD(res.price))
      .replace('{duty}', formatHKD(res.duty))
      .replace('{rate}', res.effectiveRatePct.toFixed(2))
      .replace('{band}', formatBandText(res, t));
  }
  const res = computeLeaseStampDuty(state);
  const termText = res.leaseTermType === 'uncertain'
    ? t.termUncertainText
    : t.termMonthsText.replace('{m}', String(res.leaseMonths));
  return t.leaseShareTemplate
    .replace('{rent}', formatHKD(res.monthlyRent))
    .replace('{term}', termText)
    .replace('{free}', String(res.rentFreeMonths))
    .replace('{baseDuty}', formatHKD(res.baseDuty))
    .replace('{rate}', res.ratePct.toFixed(2).replace(/\.00$/, ''))
    .replace('{dup}', String(res.duplicates))
    .replace('{duty}', formatHKD(res.totalDuty))
    .replace('{half}', formatHKD(res.halfSplit, true));
}

el('shareBtn').onclick = async () => {
  const t = messages[currentLang()];
  const text = buildShareSummary();
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: t.appTitle, text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(t.shareCopied);
      return;
    }
  } catch {}
  showToast(t.shareFailed);
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig({ ...DEFAULT_STATE, mode: state.mode });
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

// Global '?' shortcut opens Help when focus is outside form inputs
document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();
