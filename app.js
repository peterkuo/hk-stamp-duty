'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'hk-stamp-duty.language';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');
const undoStepBtn = el('undoStepBtn');
const redoStepBtn = el('redoStepBtn');
const storageBanner = el('storageBanner');
const storageBannerText = el('storageBannerText');
const recoverStorageBtn = el('recoverStorageBtn');
const copyFallbackBox = el('copyFallbackBox');
const copyFallbackArea = el('copyFallbackArea');
const closeCopyFallbackBtn = el('closeCopyFallbackBtn');
const shareBtn = el('shareBtn');
const exportCsvBtn = el('exportCsvBtn');
const printBtn = el('printBtn');

const DEFAULT_V2_STATE = Object.freeze({
  schemaVersion: 2,
  mode: 'property',
  budget: '2025',
  propertyPrice: '4000000',
  monthlyRent: '18000',
  leaseTermType: 'fixed',
  leaseMonths: '24',
  rentFreeMonths: '0',
  duplicates: '1'
});

function isValidV2State(s) {
  if (!s || typeof s !== 'object' || s.schemaVersion !== 2) return false;
  if (s.mode !== 'property' && s.mode !== 'lease') return false;
  if (s.budget !== '2025' && s.budget !== '2026') return false;
  if (s.leaseTermType !== 'fixed' && s.leaseTermType !== 'uncertain') return false;
  if (!parsePropertyPriceStrict(s.propertyPrice).ok) return false;
  if (!parseMonthlyRentStrict(s.monthlyRent).ok) return false;
  const mCheck = parseLeaseMonthsStrict(s.leaseMonths);
  if (!mCheck.ok) return false;
  const rfCheck = parseRentFreeStrict(s.rentFreeMonths, s.leaseTermType, mCheck.value);
  if (!rfCheck.ok) return false;
  if (typeof s.duplicates !== 'string' || !/^[0-5]$/.test(s.duplicates)) return false;
  return true;
}

function v2ToConfig(v2) {
  return normalizeConfig({
    mode: v2?.mode,
    budget: v2?.budget,
    propertyPrice: parsePropertyPriceStrict(v2?.propertyPrice).value ?? 4000000,
    monthlyRent: parseMonthlyRentStrict(v2?.monthlyRent).value ?? 18000,
    leaseTermType: v2?.leaseTermType,
    leaseMonths: parseLeaseMonthsStrict(v2?.leaseMonths).value ?? 24,
    rentFreeMonths: parseRentFreeStrict(
      v2?.rentFreeMonths,
      v2?.leaseTermType === 'uncertain' ? 'uncertain' : 'fixed',
      parseLeaseMonthsStrict(v2?.leaseMonths).value ?? 24
    ).value ?? 0,
    duplicates: Number(v2?.duplicates ?? 1)
  });
}

function configToV2(cfg) {
  const tenths = Math.round(cfg.rentFreeMonths * 10);
  const rfStr = tenths % 10 === 0 ? String(tenths / 10) : `${Math.floor(tenths / 10)}.5`;
  return {
    schemaVersion: 2,
    mode: cfg.mode,
    budget: cfg.budget,
    propertyPrice: String(cfg.propertyPrice),
    monthlyRent: String(cfg.monthlyRent),
    leaseTermType: cfg.leaseTermType,
    leaseMonths: String(cfg.leaseMonths),
    rentFreeMonths: cfg.leaseTermType === 'uncertain' ? '0' : rfStr,
    duplicates: String(cfg.duplicates)
  };
}

const storageCtrl = CalculatorKit.createRevisionSafeStorage({
  appId: 'hk-stamp-duty',
  defaultState: DEFAULT_V2_STATE,
  validateV2: isValidV2State,
  transformV1ToV2(v1) {
    if (!v1 || typeof v1 !== 'object') return null;
    const cfg = normalizeConfig(v1);
    return configToV2(cfg);
  },
  projectV2ToV1(v2) {
    if (!isValidV2State(v2)) return { lossless: false, v1State: null };
    return {
      lossless: true,
      v1State: {
        schemaVersion: 1,
        ...v2ToConfig(v2)
      }
    };
  }
});

const initialLoad = storageCtrl.load();
let state = v2ToConfig(initialLoad.state);
let rawInputs = {
  propertyPrice: String(state.propertyPrice),
  monthlyRent: String(state.monthlyRent),
  leaseMonths: String(state.leaseMonths),
  rentFreeMonths: configToV2(state).rentFreeMonths
};
let lastEval = null;
let lastResetUndoSnapshot = null;
let storageBannerMode = initialLoad.needsRecovery ? initialLoad.status : null;
let inspectedOrphanLockRaw = null;
let toastTimer = 0;

const historyStack = CalculatorKit.createHistoryStack({
  limit: 50,
  initial: { ...state, rawInputs: { ...rawInputs } }
});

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

function saveStateNow(nextState) {
  const payload = configToV2(nextState);
  Promise.resolve(storageCtrl.saveAsync(payload)).then(res => {
    if (res && res.conflict) {
      storageBannerMode = res.reason || 'external-tab-conflict';
      syncStorageBannerUi();
    }
  }).catch(() => {});
}

function commitValidChange(nextState, label = 'edit', mergeKey = null) {
  state = normalizeConfig(nextState);
  rawInputs = {
    propertyPrice: String(state.propertyPrice),
    monthlyRent: String(state.monthlyRent),
    leaseMonths: String(state.leaseMonths),
    rentFreeMonths: configToV2(state).rentFreeMonths
  };
  historyStack.push({ ...state, rawInputs: { ...rawInputs } }, label, { mergeKey });
  saveStateNow(state);
  render();
}

function syncHistoryButtons() {
  if (undoStepBtn) undoStepBtn.disabled = !historyStack.canUndo();
  if (redoStepBtn) redoStepBtn.disabled = !historyStack.canRedo();
}

function applyHistoryEntry(entry) {
  if (!entry) return;
  state = normalizeConfig(entry);
  rawInputs = entry.rawInputs ? { ...entry.rawInputs } : {
    propertyPrice: String(state.propertyPrice),
    monthlyRent: String(state.monthlyRent),
    leaseMonths: String(state.leaseMonths),
    rentFreeMonths: configToV2(state).rentFreeMonths
  };
  el('priceInput').value = rawInputs.propertyPrice;
  el('rentInput').value = rawInputs.monthlyRent;
  el('monthsInput').value = rawInputs.leaseMonths;
  el('rentFreeInput').value = rawInputs.rentFreeMonths;
  saveStateNow(state);
  render();
}

function syncStorageBannerUi() {
  if (!storageBanner) return;
  const t = messages[currentLang()];
  if (!storageBannerMode) {
    storageBanner.hidden = true;
    return;
  }
  storageBanner.hidden = false;
  if (storageBannerMode === 'orphan-lock-confirm') {
    if (storageBannerText) storageBannerText.textContent = t.orphanLockConfirmMsg;
    if (recoverStorageBtn) {
      recoverStorageBtn.hidden = false;
      recoverStorageBtn.textContent = t.orphanLockConfirmBtn;
    }
    return;
  }
  const isConflict =
    storageBannerMode === 'external-tab-conflict' ||
    storageBannerMode === 'external-tab-cleared' ||
    storageBannerMode === 'concurrent-write-locked';
  if (isConflict) {
    if (storageBannerText) storageBannerText.textContent = t.storageConflictMsg;
    if (recoverStorageBtn) {
      recoverStorageBtn.hidden = false;
      recoverStorageBtn.textContent = t.storageReloadBtn;
    }
  } else if (storageBannerMode === 'unsupported-future-schema-preserved') {
    if (storageBannerText) storageBannerText.textContent = t.storageRecoveryMsg;
    if (recoverStorageBtn) recoverStorageBtn.hidden = true;
  } else {
    if (storageBannerText) storageBannerText.textContent = t.storageRecoveryMsg;
    if (recoverStorageBtn) {
      recoverStorageBtn.hidden = false;
      recoverStorageBtn.textContent = t.storageRecoverBtn;
    }
  }
}

if (recoverStorageBtn) {
  recoverStorageBtn.onclick = async () => {
    if (storageBannerMode === 'concurrent-write-locked') {
      if (storageCtrl.hasWebLocks()) {
        const unlocked = await storageCtrl.unlockOrphanLockAsync();
        storageBannerMode = unlocked.needsRecovery ? unlocked.status : null;
        state = v2ToConfig(unlocked.state);
      } else {
        const reloaded = storageCtrl.reloadFromExternal();
        state = v2ToConfig(reloaded.state);
        const rem = storageCtrl.inspectLockRaw();
        if (rem !== null) {
          inspectedOrphanLockRaw = rem;
          storageBannerMode = 'orphan-lock-confirm';
        } else {
          inspectedOrphanLockRaw = null;
          storageBannerMode = reloaded.needsRecovery ? reloaded.status : null;
        }
      }
    } else if (storageBannerMode === 'orphan-lock-confirm') {
      const unlocked = await storageCtrl.unlockOrphanLockAsync({
        inspectedLockRaw: inspectedOrphanLockRaw,
        confirmedOtherTabsClosed: true
      });
      inspectedOrphanLockRaw = null;
      state = v2ToConfig(unlocked.state);
      storageBannerMode = unlocked.unlocked
        ? (unlocked.needsRecovery ? unlocked.status : null)
        : 'concurrent-write-locked';
    } else if (storageBannerMode === 'external-tab-conflict' || storageBannerMode === 'external-tab-cleared') {
      const reloaded = storageCtrl.reloadFromExternal();
      state = v2ToConfig(reloaded.state);
      storageBannerMode = reloaded.needsRecovery ? reloaded.status : null;
    } else {
      const rec = await storageCtrl.recoverToDefaultsAsync();
      state = v2ToConfig(rec.state);
      storageBannerMode = rec.recovered ? null : (rec.reason || storageBannerMode);
    }
    rawInputs = {
      propertyPrice: String(state.propertyPrice),
      monthlyRent: String(state.monthlyRent),
      leaseMonths: String(state.leaseMonths),
      rentFreeMonths: configToV2(state).rentFreeMonths
    };
    el('priceInput').value = rawInputs.propertyPrice;
    el('rentInput').value = rawInputs.monthlyRent;
    el('monthsInput').value = rawInputs.leaseMonths;
    el('rentFreeInput').value = rawInputs.rentFreeMonths;
    lastResetUndoSnapshot = null;
    CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
    historyStack.clear({ ...state, rawInputs: { ...rawInputs } });
    syncStorageBannerUi();
    render();
  };
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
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
  const isZh = currentLang() === 'zh-TW';
  if (amount >= 1000000) {
    if (isZh) return 'HK$' + (amount / 10000).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1') + '萬';
    return 'HK$' + (amount / 1000000).toFixed(2).replace(/\.00$/, '') + 'M';
  }
  if (amount >= 1000) {
    if (isZh && amount >= 10000) return 'HK$' + (amount / 10000).toFixed(1).replace(/\.0$/, '') + '萬';
    return 'HK$' + Math.round(amount / 1000) + 'k';
  }
  return formatHKD(amount);
}

function formatBandText(res, t) {
  if (res.bandKey === 'zero') return t.bandLabelZero;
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

  for (let val = 2000000; val <= 14000000; val += 2000000) {
    const x = xOf(val);
    nodes.push(svgEl('text', {
      x, y: H - 8, 'text-anchor': 'middle', fill: '#56635c', 'font-size': 11
    }, (val / 1000000) + 'M'));
  }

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

  const curve = computePropertyCurve({ budget: state.budget });
  const pts = curve.map(pt => `${xOf(pt.price).toFixed(1)},${yOf(pt.duty).toFixed(1)}`).join(' ');
  nodes.push(svgEl('polyline', {
    fill: 'none', stroke: '#1d5c4f', 'stroke-width': 2.6,
    'stroke-linejoin': 'round', points: pts
  }));

  if (propRes) {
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
  }

  svg.replaceChildren(...nodes);
}

// Anchor native range step grid at the accepted value so keyboard steps never jump out of domain (HK-STAMP-DUTY-P1-001).
function syncAmountRange(range, input, value, valid) {
  const low = Number(input.min);
  const high = Number(input.max);
  const step = Number(range.step);
  const ok = Boolean(valid) && Number.isFinite(value) && value >= low && value <= high;
  range.disabled = !ok;
  if (!ok) return;
  const below = Math.floor((value - low) / step + 1e-8);
  const above = Math.floor((high - value) / step + 1e-8);
  range.min = String(Number((value - below * step).toFixed(8)));
  range.max = String(Number((value + above * step).toFixed(8)));
  range.value = String(value);
}

function updateReviewNotice() {
  const notice = el('lawReview');
  if (!notice) return;
  const t = messages[currentLang()];
  const due = needsLawReview(new Date());
  notice.hidden = !due;
  notice.textContent = t.lawReviewDue;
}

function setFieldInvalid(inputId, errorId, isInvalid) {
  const inp = el(inputId);
  const err = el(errorId);
  if (inp) inp.setAttribute('aria-invalid', String(Boolean(isInvalid)));
  if (err) err.hidden = !isInvalid;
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
  if (undoStepBtn) undoStepBtn.setAttribute('aria-label', t.undoStepAria);
  if (redoStepBtn) redoStepBtn.setAttribute('aria-label', t.redoStepAria);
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
  syncStorageBannerUi();
  updateReviewNotice();
  render();
}

function render() {
  const code = currentLang();
  const t = messages[code];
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

  // Evaluate strictly against CalculatorKit engine & descriptor
  const evalResult = evaluateStrictRaw({
    mode: state.mode,
    budget: state.budget,
    propertyPrice: rawInputs.propertyPrice,
    monthlyRent: rawInputs.monthlyRent,
    leaseTermType: state.leaseTermType,
    leaseMonths: rawInputs.leaseMonths,
    rentFreeMonths: rawInputs.rentFreeMonths,
    duplicates: state.duplicates
  });
  lastEval = evalResult;

  const pill = el('statusPill');
  const actionsEnabled = Boolean(evalResult.actionsAllowed && evalResult.snapshot);
  shareBtn.disabled = !actionsEnabled;
  exportCsvBtn.disabled = !actionsEnabled;
  printBtn.disabled = !actionsEnabled;
  if (!actionsEnabled) {
    CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
  }

  // Sync raw input DOM only when not actively editing the field
  const priceInput = el('priceInput');
  const rentInput = el('rentInput');
  const monthsInput = el('monthsInput');
  const rentFreeInput = el('rentFreeInput');
  if (document.activeElement !== priceInput) priceInput.value = rawInputs.propertyPrice;
  if (document.activeElement !== rentInput) rentInput.value = rawInputs.monthlyRent;
  if (document.activeElement !== monthsInput) monthsInput.value = rawInputs.leaseMonths;
  if (document.activeElement !== rentFreeInput) rentFreeInput.value = rawInputs.rentFreeMonths;

  monthsInput.disabled = state.leaseTermType === 'uncertain';
  rentFreeInput.disabled = state.leaseTermType === 'uncertain';

  setFieldInvalid('priceInput', 'priceError', isProp && evalResult.errorField === 'propertyPrice');
  setFieldInvalid('rentInput', 'rentError', !isProp && evalResult.errorField === 'monthlyRent');
  setFieldInvalid('monthsInput', 'monthsError', !isProp && evalResult.errorField === 'leaseMonths');
  setFieldInvalid('rentFreeInput', 'rentFreeError', !isProp && evalResult.errorField === 'rentFreeMonths');

  const basisLabel = state.budget === '2026' ? '2026–27' : '2025–26';
  el('traceBasisVal').textContent = basisLabel;
  el('traceRuleVal').textContent = evalResult.snapshot?.ruleSetId || (state.budget === '2026' ? 'hk-avd-2026' : 'hk-avd-2025');
  const printMeta = el('printMeta');
  if (printMeta) {
    printMeta.textContent = `${basisLabel} · ${el('traceRuleVal').textContent} · ${evalResult.snapshot?.evaluationDate || ''}`;
  }

  if (isProp) {
    el('heroLabel').textContent = t.propHeroLabel;
    const priceCheck = parsePropertyPriceStrict(rawInputs.propertyPrice);
    syncAmountRange(el('priceRange'), priceInput, priceCheck.ok ? priceCheck.value : NaN, priceCheck.ok);

    for (const btn of document.querySelectorAll('[data-price]')) {
      btn.setAttribute('aria-pressed', String(priceCheck.ok && Number(btn.dataset.price) === priceCheck.value));
    }

    if (!actionsEnabled || !evalResult.property) {
      CalculatorKit.retractDerivedOutputs([
        'dutyTotal', 'subMeta', 'bdPropPrice', 'bdPropBand', 'bdPropEff', 'bdPropNote'
      ]);
      pill.dataset.tone = 'danger';
      pill.textContent = t.pillInvalid;
      el('insightText').textContent = t.invalidInsight;
      el('traceFormulaVal').textContent = '—';
      renderPropertyChart(null);
      syncHistoryButtons();
      return;
    }

    const res = evalResult.property;
    el('dutyTotal').textContent = formatHKD(res.duty);
    el('subMeta').textContent = t.propSubMeta
      .replace('{rate}', res.effectiveRatePct.toFixed(2))
      .replace('{price}', formatHKD(res.price));

    if (res.bandKey === 'zero') {
      pill.dataset.tone = 'ok';
      pill.textContent = t.bandLabelZero;
      el('insightText').textContent = t.propZeroNote;
    } else if (res.bandKey === 'band100') {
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

    el('bdPropPrice').textContent = formatShortHKD(res.price);
    el('bdPropBand').textContent = formatBandText(res, t);
    el('bdPropEff').textContent = res.effectiveRatePct.toFixed(2) + '%';
    if (res.bandKey === 'zero') {
      el('bdPropNote').textContent = t.bandLabelZero;
    } else if (res.bandKey === 'band100') {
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

    el('traceFormulaVal').textContent = res.isMarginal
      ? `ceil(${res.baseDuty.toLocaleString('en-US')} + ${res.marginalRatePct}% × (${res.price.toLocaleString('en-US')} − ${res.baseFloor.toLocaleString('en-US')}))`
      : (res.bandKey === 'band100'
        ? 'Flat HK$100 (≤ HK$4,000,000)'
        : (res.bandKey === 'zero' ? 'HK$0' : `ceil(${res.price.toLocaleString('en-US')} × ${res.flatRatePct}%)`));

    renderPropertyChart(res);
  } else {
    el('heroLabel').textContent = t.leaseHeroLabel;
    const rentCheck = parseMonthlyRentStrict(rawInputs.monthlyRent);
    const monthsCheck = parseLeaseMonthsStrict(rawInputs.leaseMonths);

    for (const btn of document.querySelectorAll('[data-rent]')) {
      btn.setAttribute('aria-pressed', String(rentCheck.ok && Number(btn.dataset.rent) === rentCheck.value));
    }
    for (const btn of document.querySelectorAll('[data-term]')) {
      const val = btn.dataset.term;
      const active = val === 'uncertain'
        ? state.leaseTermType === 'uncertain'
        : state.leaseTermType === 'fixed' && monthsCheck.ok && Number(val) === monthsCheck.value;
      btn.setAttribute('aria-pressed', String(active));
    }
    for (const btn of document.querySelectorAll('[data-dup]')) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.dup) === state.duplicates));
    }

    if (!actionsEnabled || !evalResult.lease) {
      CalculatorKit.retractDerivedOutputs([
        'dutyTotal', 'subMeta', 'bdLeaseTotalRent', 'bdLeaseBase', 'bdLeaseDuty', 'bdLeaseSplit'
      ]);
      el('bdLeaseDutyLabel').textContent = t.bdLeaseDuty.replace('{rate}', '—').replace('{dupFee}', '—');
      pill.dataset.tone = 'danger';
      pill.textContent = t.pillInvalid;
      el('insightText').textContent = t.invalidInsight;
      el('traceFormulaVal').textContent = '—';
      for (const chip of document.querySelectorAll('[data-tier]')) chip.dataset.active = 'false';
      syncHistoryButtons();
      return;
    }

    const res = evalResult.lease;
    el('dutyTotal').textContent = formatHKD(res.totalDuty);
    el('subMeta').textContent = t.leaseSubMeta
      .replace('{half}', formatHKD(res.halfSplit, true))
      .replace('{base}', formatHKD(res.roundedBase))
      .replace('{dupFee}', formatHKD(res.duplicateDuty));

    pill.dataset.tone = 'ok';
    pill.textContent = res.ratePct === 0.25 ? t.pillLease025
      : res.ratePct === 0.5 ? t.pillLease050
      : t.pillLease100;
    el('insightText').textContent = t.leaseInsightFormula;

    for (const chip of document.querySelectorAll('[data-tier]')) {
      const tier = chip.dataset.tier;
      const isMatch = tier === res.tierKey || (tier === 'le1yr' && res.tierKey === 'uncertain');
      chip.dataset.active = String(isMatch);
    }

    el('bdLeaseTotalRent').textContent = formatHKD(res.totalRent);
    el('bdLeaseBase').textContent = formatHKD(res.roundedBase);
    el('bdLeaseDutyLabel').textContent = t.bdLeaseDuty
      .replace('{rate}', res.ratePct.toFixed(2).replace(/\.00$/, ''))
      .replace('{dupFee}', formatHKD(res.duplicateDuty));
    el('bdLeaseDuty').textContent = formatHKD(res.baseDuty + res.duplicateDuty);
    el('bdLeaseSplit').textContent = formatHKD(res.halfSplit, true);
    el('traceFormulaVal').textContent = `ceil(${res.roundedBase.toLocaleString('en-US')} × ${res.ratePct}%) + ${res.duplicates} × HK$5`;
  }

  syncHistoryButtons();
}

// Event bindings
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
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
if (undoStepBtn) undoStepBtn.onclick = () => applyHistoryEntry(historyStack.undo());
if (redoStepBtn) redoStepBtn.onclick = () => applyHistoryEntry(historyStack.redo());

for (const btn of document.querySelectorAll('[data-mode]')) {
  btn.onclick = () => {
    state = { ...state, mode: btn.dataset.mode === 'lease' ? 'lease' : 'property' };
    saveStateNow(state);
    render();
  };
}

for (const btn of document.querySelectorAll('[data-budget]')) {
  btn.onclick = () => {
    const budget = btn.dataset.budget === '2026' ? '2026' : '2025';
    state = { ...state, budget };
    saveStateNow(state);
    render();
  };
}

function setPropertyPrice(val, mergeKey = null) {
  commitValidChange({ ...state, propertyPrice: val }, 'price', mergeKey);
}

el('priceDown').onclick = () => {
  const cur = parsePropertyPriceStrict(rawInputs.propertyPrice).value ?? state.propertyPrice;
  setPropertyPrice(Math.max(0, cur - 100000));
};
el('priceUp').onclick = () => {
  const cur = parsePropertyPriceStrict(rawInputs.propertyPrice).value ?? state.propertyPrice;
  setPropertyPrice(Math.min(MAX_PROPERTY_PRICE, cur + 100000));
};
el('priceInput').oninput = () => {
  const raw = el('priceInput').value;
  rawInputs.propertyPrice = raw;
  const check = parsePropertyPriceStrict(raw);
  if (check.ok) {
    state = { ...state, propertyPrice: check.value };
    historyStack.push({ ...state, rawInputs: { ...rawInputs } }, 'price-input', { mergeKey: 'price-input' });
    saveStateNow(state);
  }
  render();
};
el('priceRange').oninput = () => {
  const v = Number(el('priceRange').value);
  if (Number.isFinite(v)) {
    setPropertyPrice(Math.round(v), 'price-range');
  }
};

for (const btn of document.querySelectorAll('[data-price]')) {
  btn.onclick = () => setPropertyPrice(Number(btn.dataset.price));
}

function scrubChart(clientX) {
  const svg = el('dutySvg');
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return;
  const svgX = ((clientX - rect.left) / rect.width) * 640;
  const t = Math.max(0, Math.min(1, (svgX - 58) / (640 - 58 - 20)));
  const price = Math.round((PROPERTY_CHART_MIN + t * (PROPERTY_CHART_MAX - PROPERTY_CHART_MIN)) / 50000) * 50000;
  setPropertyPrice(price, 'chart-scrub');
}
el('dutySvg').addEventListener('pointerdown', e => scrubChart(e.clientX));

function setMonthlyRent(val, mergeKey = null) {
  commitValidChange({ ...state, monthlyRent: val }, 'rent', mergeKey);
}

el('rentDown').onclick = () => {
  const cur = parseMonthlyRentStrict(rawInputs.monthlyRent).value ?? state.monthlyRent;
  setMonthlyRent(Math.max(0, cur - 500));
};
el('rentUp').onclick = () => {
  const cur = parseMonthlyRentStrict(rawInputs.monthlyRent).value ?? state.monthlyRent;
  setMonthlyRent(Math.min(MAX_MONTHLY_RENT, cur + 500));
};
el('rentInput').oninput = () => {
  const raw = el('rentInput').value;
  rawInputs.monthlyRent = raw;
  const check = parseMonthlyRentStrict(raw);
  if (check.ok) {
    state = { ...state, monthlyRent: check.value };
    historyStack.push({ ...state, rawInputs: { ...rawInputs } }, 'rent-input', { mergeKey: 'rent-input' });
    saveStateNow(state);
  }
  render();
};

for (const btn of document.querySelectorAll('[data-rent]')) {
  btn.onclick = () => setMonthlyRent(Number(btn.dataset.rent));
}

for (const btn of document.querySelectorAll('[data-term]')) {
  btn.onclick = () => {
    const val = btn.dataset.term;
    if (val === 'uncertain') {
      commitValidChange({ ...state, leaseTermType: 'uncertain', rentFreeMonths: 0 }, 'term');
    } else {
      const m = Number(val);
      const rf = Math.min(state.rentFreeMonths, Math.max(0, m - 0.5));
      commitValidChange({ ...state, leaseTermType: 'fixed', leaseMonths: m, rentFreeMonths: rf }, 'term');
    }
  };
}

el('monthsInput').oninput = () => {
  const raw = el('monthsInput').value;
  rawInputs.leaseMonths = raw;
  const check = parseLeaseMonthsStrict(raw);
  if (check.ok) {
    state = { ...state, leaseTermType: 'fixed', leaseMonths: check.value };
    const rfCheck = parseRentFreeStrict(rawInputs.rentFreeMonths, 'fixed', check.value);
    if (rfCheck.ok) {
      historyStack.push({ ...state, rawInputs: { ...rawInputs } }, 'months-input', { mergeKey: 'months-input' });
      saveStateNow(state);
    }
  }
  render();
};

el('rentFreeInput').oninput = () => {
  const raw = el('rentFreeInput').value;
  rawInputs.rentFreeMonths = raw;
  const mCheck = parseLeaseMonthsStrict(rawInputs.leaseMonths);
  const rfCheck = parseRentFreeStrict(raw, state.leaseTermType, mCheck.ok ? mCheck.value : state.leaseMonths);
  if (rfCheck.ok) {
    state = { ...state, rentFreeMonths: rfCheck.value };
    historyStack.push({ ...state, rawInputs: { ...rawInputs } }, 'rentfree-input', { mergeKey: 'rentfree-input' });
    saveStateNow(state);
  }
  render();
};

for (const btn of document.querySelectorAll('[data-dup]')) {
  btn.onclick = () => {
    state = { ...state, duplicates: Number(btn.dataset.dup) };
    historyStack.push({ ...state, rawInputs: { ...rawInputs } }, 'duplicates');
    saveStateNow(state);
    render();
  };
}

function buildShareSummary() {
  const t = messages[currentLang()];
  if (!lastEval || !lastEval.actionsAllowed) return '';
  if (lastEval.mode === 'property' && lastEval.property) {
    const res = lastEval.property;
    const schedule = state.budget === '2026' ? '2026–27' : '2025–26';
    return t.propShareTemplate
      .replace('{schedule}', schedule)
      .replace('{price}', formatHKD(res.price))
      .replace('{duty}', formatHKD(res.duty))
      .replace('{rate}', res.effectiveRatePct.toFixed(2))
      .replace('{band}', formatBandText(res, t));
  }
  if (lastEval.lease) {
    const res = lastEval.lease;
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
      .replace('{dupFee}', formatHKD(res.duplicateDuty))
      .replace('{duty}', formatHKD(res.totalDuty))
      .replace('{half}', formatHKD(res.halfSplit, true));
  }
  return '';
}

shareBtn.onclick = async () => {
  if (!lastEval || !lastEval.actionsAllowed) return;
  const t = messages[currentLang()];
  const text = buildShareSummary();
  if (!text) return;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: t.appTitle, text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  const snapRev = lastEval.snapshot.revision;
  const copyRes = await CalculatorKit.copyTextWithFallback(text, {
    fallbackContainer: copyFallbackBox,
    fallbackTextarea: copyFallbackArea,
    isCurrentRevision: () => Boolean(lastEval && lastEval.actionsAllowed && lastEval.snapshot && lastEval.snapshot.revision === snapRev)
  });
  if (copyRes.ok) {
    showToast(t.shareCopied);
  } else if (copyRes.method === 'manual-textarea') {
    showToast(t.shareManual);
  } else {
    showToast(t.shareFailed);
  }
};

if (closeCopyFallbackBtn) {
  closeCopyFallbackBtn.onclick = () => CalculatorKit.clearCopyFallback(copyFallbackBox, copyFallbackArea);
}

exportCsvBtn.onclick = () => {
  if (!lastEval || !lastEval.actionsAllowed || !lastEval.snapshot) return;
  const csv = buildCalculationCsv(lastEval);
  if (!csv) return;
  CalculatorKit.downloadCsvSnapshot(
    { validity: 'valid', csv },
    `hk-stamp-duty-${lastEval.mode}-${lastEval.snapshot.ruleSetId}.csv`
  );
  showToast(messages[currentLang()].csvExported);
};

printBtn.onclick = () => {
  if (!lastEval || !lastEval.actionsAllowed || !lastEval.snapshot) return;
  const trace = el('formulaTrace');
  const prevOpen = trace ? trace.open : false;
  CalculatorKit.triggerGuardedPrint(
    lastEval,
    () => { if (trace) trace.open = true; },
    () => { if (trace) trace.open = prevOpen; }
  );
};

el('resetBtn').onclick = () => {
  lastResetUndoSnapshot = { state: { ...state }, rawInputs: { ...rawInputs } };
  const defaults = v2ToConfig(DEFAULT_V2_STATE);
  commitValidChange({ ...defaults, mode: state.mode }, 'reset');
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastResetUndoSnapshot) return;
  const snap = lastResetUndoSnapshot;
  lastResetUndoSnapshot = null;
  applyHistoryEntry({ ...snap.state, rawInputs: snap.rawInputs });
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

window.addEventListener('storage', evt => {
  if (evt.key && !evt.key.startsWith('hk-stamp-duty.state')) return;
  const reloaded = storageCtrl.reloadFromExternal();
  state = v2ToConfig(reloaded.state);
  rawInputs = {
    propertyPrice: String(state.propertyPrice),
    monthlyRent: String(state.monthlyRent),
    leaseMonths: String(state.leaseMonths),
    rentFreeMonths: configToV2(state).rentFreeMonths
  };
  storageBannerMode = reloaded.needsRecovery ? reloaded.status : null;
  syncStorageBannerUi();
  render();
});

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

window.addEventListener('pageshow', updateReviewNotice);
document.addEventListener('visibilitychange', updateReviewNotice);
new MutationObserver(updateReviewNotice).observe(document.documentElement, { attributeFilter: ['lang'] });

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof document.getElementById !== 'function') return;
  function getFields() {
    var form = (document.querySelector && (document.querySelector('main form') || document.querySelector('form') || document.querySelector('main'))) || document.body;
    if (!form || typeof form.querySelectorAll !== 'function') return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    if (typeof location === 'undefined') return;
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = typeof v.closest === 'function' ? v.closest('.kpi, .kpi-card, .metric, div') : null;
      var lblEl = card && typeof card.querySelector === 'function' ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1 && typeof document.querySelectorAll === 'function') {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol || '');
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn || typeof btn.addEventListener !== 'function') return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      try {
        btn.disabled = !!copyBtn.disabled;
        new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
          .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
      } catch (_) {}
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      if (typeof area.focus === 'function') area.focus();
      if (typeof area.select === 'function') area.select();
    }
  }
  try {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', initShareResult);
    } else {
      initShareResult();
    }
  } catch (_) {}
})();
