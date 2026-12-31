'use strict';

// Single-source-of-truth adapter delegating all Hong Kong AVD (Scale 2) and Tenancy Agreement
// (Lease) stamp duty calculations, rate tables, thresholds, effective dates, and review dates
// to calculator-kit + descriptor (zero duplicated statutory rate literals).
const CK = typeof CalculatorKit !== 'undefined'
  ? CalculatorKit
  : (typeof require === 'function' ? require('./calc-kit.js') : null);
const DESCRIPTOR = typeof CalculatorDescriptor !== 'undefined'
  ? CalculatorDescriptor
  : (typeof require === 'function' ? require('./calc-descriptor.js') : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const HK_PARAMS_2025 = DESCRIPTOR.params.hk2025;
const HK_PARAMS_2026 = DESCRIPTOR.params.hk2026;

const LAW_META = Object.freeze({
  region: DESCRIPTOR.LAW_META.region,
  taxYear: DESCRIPTOR.LAW_META.taxYear,
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

const PROPERTY_CHART_MIN = 1000000;
const PROPERTY_CHART_MAX = 15000000;
const MAX_PROPERTY_PRICE = Number(HK_PARAMS_2026.maxPropertyPrice);
const MAX_MONTHLY_RENT = Number(HK_PARAMS_2026.maxMonthlyRent);
const BUDGET_EVAL_DATES = Object.freeze({
  '2025': '2025-06-01',
  '2026': '2026-06-01'
});

function needsLawReview(now = new Date()) {
  if (!LAW_META.reviewDue) return false;
  return CK.checkLawReviewDue(DESCRIPTOR.LAW_META, now).due;
}

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function clampInt(val, min, max, fallback) {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function parseIntegerInputStrict(raw, min, max) {
  if (typeof raw === 'number' && !Number.isFinite(raw)) {
    return { ok: false, status: 'invalid', reason: 'non-finite-number', value: null };
  }
  const str = typeof raw === 'number'
    ? String(raw)
    : (typeof raw === 'bigint' ? raw.toString() : (raw === undefined || raw === null ? '' : String(raw)));
  const parsed = CK.parseStrictInputNumber(str, {
    digits: 0,
    decimal: DESCRIPTOR.format.decimal,
    group: DESCRIPTOR.format.group,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') {
    return { ok: false, status: parsed.status, reason: parsed.reason || parsed.status, value: null };
  }
  return { ok: true, status: 'ok', reason: null, value: CK.toSafeIntegerOrThrow(parsed.value) };
}

function parsePropertyPriceStrict(raw) {
  return parseIntegerInputStrict(raw, 0, MAX_PROPERTY_PRICE);
}

function parseMonthlyRentStrict(raw) {
  return parseIntegerInputStrict(raw, 0, MAX_MONTHLY_RENT);
}

function parseLeaseMonthsStrict(raw) {
  if (typeof raw === 'number' && !Number.isFinite(raw)) {
    return { ok: false, status: 'invalid', reason: 'non-finite-number', value: null };
  }
  const str = typeof raw === 'number' ? String(raw) : (raw === undefined || raw === null ? '' : String(raw));
  const parsed = CK.parseStrictInputNumber(str, {
    digits: 0,
    decimal: '.',
    allowGrouping: false,
    signed: false,
    min: 1n,
    max: 120n
  });
  if (parsed.status !== 'ok') {
    return { ok: false, status: parsed.status, reason: parsed.reason || parsed.status, value: null };
  }
  return { ok: true, status: 'ok', reason: null, value: CK.toSafeIntegerOrThrow(parsed.value) };
}

function parseRentFreeStrict(raw, leaseTermType = 'fixed', leaseMonths = 24) {
  if (leaseTermType === 'uncertain') {
    return { ok: true, status: 'ok', reason: null, value: 0, canonical: '0' };
  }
  if (typeof raw === 'number' && !Number.isFinite(raw)) {
    return { ok: false, status: 'invalid', reason: 'non-finite-number', value: null, canonical: '' };
  }
  const str = typeof raw === 'number' ? String(raw) : (raw === undefined || raw === null ? '' : String(raw));
  const parsed = CK.parseStrictInputNumber(str, {
    digits: 1,
    decimal: '.',
    allowGrouping: false,
    signed: false,
    min: 0n,
    max: 1195n
  });
  if (parsed.status !== 'ok') {
    return { ok: false, status: parsed.status, reason: parsed.reason || parsed.status, value: null, canonical: '' };
  }
  const tenths = CK.toSafeIntegerOrThrow(parsed.value);
  // Rent-free months step strictly by 0.5 month and must stay strictly below the fixed lease term.
  if (tenths % 5 !== 0) {
    return { ok: false, status: 'invalid', reason: 'half-month-step', value: null, canonical: '' };
  }
  if (Number.isInteger(leaseMonths) && leaseMonths >= 1 && tenths >= leaseMonths * 10) {
    return { ok: false, status: 'outOfRange', reason: 'rent-free-exceeds-term', value: null, canonical: '' };
  }
  const val = tenths / 10;
  const canonical = tenths % 10 === 0 ? String(tenths / 10) : `${Math.floor(tenths / 10)}.5`;
  return { ok: true, status: 'ok', reason: null, value: val, canonical };
}

function normalizeConfig(input = {}) {
  const mode = input.mode === 'lease' ? 'lease' : 'property';
  const budget = input.budget === '2026' ? '2026' : '2025';
  const propertyPrice = Math.round(clampNumber(input.propertyPrice, 0, MAX_PROPERTY_PRICE, 4000000));
  const monthlyRent = Math.round(clampNumber(input.monthlyRent, 0, MAX_MONTHLY_RENT, 18000));
  const leaseTermType = input.leaseTermType === 'uncertain' ? 'uncertain' : 'fixed';
  const leaseMonths = clampInt(input.leaseMonths, 1, 120, 24);
  const maxFree = leaseTermType === 'fixed' ? Math.max(0, leaseMonths - 0.5) : 0;
  const rentFreeMonths = Math.round(clampNumber(input.rentFreeMonths, 0, maxFree, 0) * 2) / 2;
  const duplicates = clampInt(input.duplicates, 0, 5, 1);
  return {
    mode,
    budget,
    propertyPrice,
    monthlyRent,
    leaseTermType,
    leaseMonths,
    rentFreeMonths,
    duplicates
  };
}

function evalDateForBudget(budget, explicitDate) {
  if (explicitDate !== undefined && explicitDate !== null && String(explicitDate).trim() !== '') {
    return String(explicitDate).trim();
  }
  return budget === '2026' ? BUDGET_EVAL_DATES['2026'] : BUDGET_EVAL_DATES['2025'];
}

function projectPropertyOutputs(price, out, ruleSetId) {
  const duty = CK.toSafeIntegerOrThrow(out.propertyDuty);
  const flatRateBps = CK.toSafeIntegerOrThrow(out.propertyFlatRateBps);
  const marginalRateBps = CK.toSafeIntegerOrThrow(out.propertyMarginalRateBps);
  const nextFlatRateBps = CK.toSafeIntegerOrThrow(out.propertyNextFlatRateBps);
  const nextThresholdRaw = CK.toSafeIntegerOrThrow(out.propertyNextThreshold);
  return {
    price,
    duty,
    effectiveRatePct: price > 0 ? (duty / price) * 100 : 0,
    bandKey: String(out.propertyBandKey),
    isMarginal: Boolean(out.propertyIsMarginal),
    flatRatePct: flatRateBps / 100,
    marginalRatePct: marginalRateBps / 100,
    baseFloor: CK.toSafeIntegerOrThrow(out.propertyBaseFloor),
    baseDuty: CK.toSafeIntegerOrThrow(out.propertyBaseDuty),
    nextThreshold: nextThresholdRaw > 0 ? nextThresholdRaw : null,
    nextFlatRatePct: nextFlatRateBps / 100,
    marginalSaving: CK.toSafeIntegerOrThrow(out.propertyMarginalSaving),
    headroomTo4M: CK.toSafeIntegerOrThrow(out.propertyHeadroomTo4M),
    over4MExtraDuty: CK.toSafeIntegerOrThrow(out.propertyOver4MExtraDuty),
    scheduleId: String(out.scheduleId),
    ruleSetId
  };
}

function projectLeaseOutputs(cfg, out, ruleSetId) {
  const totalDuty = CK.toSafeIntegerOrThrow(out.leaseTotalDuty);
  return {
    monthlyRent: cfg.monthlyRent,
    leaseTermType: cfg.leaseTermType,
    leaseMonths: cfg.leaseMonths,
    rentFreeMonths: cfg.leaseTermType === 'uncertain' ? 0 : cfg.rentFreeMonths,
    payingMonths: CK.toSafeIntegerOrThrow(out.leasePayingTenths) / 10,
    duplicates: cfg.duplicates,
    tierKey: String(out.leaseTierKey),
    ratePct: CK.toSafeIntegerOrThrow(out.leaseRateBps) / 100,
    totalRent: CK.toSafeIntegerOrThrow(out.leaseTotalRent),
    rawAnnualOrTermBase: CK.toSafeIntegerOrThrow(out.leaseRawAnnualOrTermBase),
    roundedBase: CK.toSafeIntegerOrThrow(out.leaseRoundedBase),
    baseDuty: CK.toSafeIntegerOrThrow(out.leaseBaseDuty),
    duplicateDuty: CK.toSafeIntegerOrThrow(out.leaseDuplicateDuty),
    totalDuty,
    halfSplit: totalDuty / 2,
    ruleSetId
  };
}

function formatRentFreeStr(val) {
  const tenths = Math.round(Number(val) * 10);
  if (!Number.isFinite(tenths) || tenths <= 0) return '0';
  return tenths % 10 === 0 ? String(tenths / 10) : `${Math.floor(tenths / 10)}.${tenths % 10}`;
}

// Compute Hong Kong Ad Valorem Stamp Duty (Scale 2) via calculator-kit L1 descriptor.
function computePropertyStampDuty(rawPrice, options = {}) {
  const price = Math.max(0, Math.min(MAX_PROPERTY_PRICE, Math.round(Number(rawPrice) || 0)));
  const budget = options.budget === '2026' ? '2026' : '2025';
  const evaluationDate = evalDateForBudget(budget, options.evaluationDate);
  const res = kitEngine.evaluate({
    mode: 'property',
    propertyPrice: String(price)
  }, { evaluationDate, now: options.now });
  if (!res.actionsAllowed || !res.snapshot) {
    return {
      price,
      duty: null,
      effectiveRatePct: null,
      bandKey: 'unavailable',
      isMarginal: false,
      flatRatePct: 0,
      marginalRatePct: 0,
      baseFloor: 0,
      baseDuty: 0,
      nextThreshold: null,
      nextFlatRatePct: 0,
      marginalSaving: 0,
      headroomTo4M: 0,
      over4MExtraDuty: 0,
      ruleSetId: null,
      status: res.status,
      reason: res.reason
    };
  }
  return projectPropertyOutputs(price, res.snapshot.outputs, res.ruleSetId);
}

// Generate exact stepped curve points for the SVG Scale 2 radar chart (HK$1M–HK$15M).
function computePropertyCurve(options = {}) {
  const budget = options.budget === '2026' ? '2026' : '2025';
  const anchors = [
    1000000, 1500000, 2000000, 2500000, 3000000, 3500000,
    4000000, 4323780, 4500000, 4935480, 5500000,
    6000000, 6642860, 7500000, 8250000,
    9000000, 10080000, 11000000, 12000000, 13000000, 14000000, 15000000
  ];
  return anchors.map(price => computePropertyStampDuty(price, { budget }));
}

// Compute Hong Kong Tenancy Agreement (Lease) Stamp Duty via calculator-kit L1 descriptor.
function computeLeaseStampDuty(input = {}) {
  const cfg = normalizeConfig({ ...input, mode: 'lease' });
  const evaluationDate = evalDateForBudget(cfg.budget, input.evaluationDate);
  const res = kitEngine.evaluate({
    mode: 'lease',
    monthlyRent: String(cfg.monthlyRent),
    leaseTermType: cfg.leaseTermType,
    leaseMonths: String(cfg.leaseMonths),
    rentFreeMonths: cfg.leaseTermType === 'uncertain' ? '0' : formatRentFreeStr(cfg.rentFreeMonths),
    duplicates: String(cfg.duplicates)
  }, { evaluationDate });
  if (!res.actionsAllowed || !res.snapshot) {
    return {
      ...cfg,
      payingMonths: 0,
      tierKey: 'unavailable',
      ratePct: 0,
      totalRent: null,
      rawAnnualOrTermBase: null,
      roundedBase: null,
      baseDuty: null,
      duplicateDuty: null,
      totalDuty: null,
      halfSplit: null,
      ruleSetId: null,
      status: res.status,
      reason: res.reason
    };
  }
  return projectLeaseOutputs(cfg, res.snapshot.outputs, res.ruleSetId);
}

// Strict UI evaluator feeding OutputSnapshot retraction, Copy, CSV, and guarded A4 Print.
function evaluateStrictRaw(rawInput = {}, now = new Date()) {
  const mode = rawInput.mode === 'lease' ? 'lease' : 'property';
  const budget = rawInput.budget === '2026' ? '2026' : '2025';
  const leaseTermType = rawInput.leaseTermType === 'uncertain' ? 'uncertain' : 'fixed';
  const duplicates = clampInt(rawInput.duplicates, 0, 5, 1);
  const evalDate = evalDateForBudget(budget, rawInput.evaluationDate);
  const dateCtx = CK.resolveUiEvaluationDate(DESCRIPTOR, evalDate, now);

  if (mode === 'property') {
    const priceCheck = parsePropertyPriceStrict(rawInput.propertyPrice);
    if (!priceCheck.ok) {
      return {
        mode,
        budget,
        status: priceCheck.status,
        errorField: 'propertyPrice',
        reason: priceCheck.reason,
        actionsAllowed: false,
        snapshot: null,
        dateCtx,
        property: null,
        lease: null
      };
    }
    const evalRes = kitEngine.evaluate({
      mode: 'property',
      propertyPrice: String(priceCheck.value)
    }, { evaluationDate: dateCtx.evaluationDate, now });
    if (!evalRes.actionsAllowed || !evalRes.snapshot) {
      return {
        mode, budget, status: evalRes.status, errorField: evalRes.errorField, reason: evalRes.reason,
        actionsAllowed: false, snapshot: null, dateCtx, property: null, lease: null
      };
    }
    return {
      mode, budget, status: 'ok', errorField: null, reason: null,
      actionsAllowed: true, snapshot: evalRes.snapshot, dateCtx,
      property: projectPropertyOutputs(priceCheck.value, evalRes.snapshot.outputs, evalRes.ruleSetId),
      lease: null
    };
  }

  // Lease mode strict checks across rent, months, and rent-free months
  const rentCheck = parseMonthlyRentStrict(rawInput.monthlyRent);
  if (!rentCheck.ok) {
    return {
      mode, budget, status: rentCheck.status, errorField: 'monthlyRent', reason: rentCheck.reason,
      actionsAllowed: false, snapshot: null, dateCtx, property: null, lease: null
    };
  }
  const monthsCheck = leaseTermType === 'uncertain'
    ? { ok: true, value: 12 }
    : parseLeaseMonthsStrict(rawInput.leaseMonths);
  if (!monthsCheck.ok) {
    return {
      mode, budget, status: monthsCheck.status, errorField: 'leaseMonths', reason: monthsCheck.reason,
      actionsAllowed: false, snapshot: null, dateCtx, property: null, lease: null
    };
  }
  const freeCheck = parseRentFreeStrict(rawInput.rentFreeMonths, leaseTermType, monthsCheck.value);
  if (!freeCheck.ok) {
    return {
      mode, budget, status: freeCheck.status, errorField: 'rentFreeMonths', reason: freeCheck.reason,
      actionsAllowed: false, snapshot: null, dateCtx, property: null, lease: null
    };
  }

  const evalRes = kitEngine.evaluate({
    mode: 'lease',
    monthlyRent: String(rentCheck.value),
    leaseTermType,
    leaseMonths: String(monthsCheck.value),
    rentFreeMonths: freeCheck.canonical,
    duplicates: String(duplicates)
  }, { evaluationDate: dateCtx.evaluationDate, now });
  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    return {
      mode, budget, status: evalRes.status, errorField: evalRes.errorField, reason: evalRes.reason,
      actionsAllowed: false, snapshot: null, dateCtx, property: null, lease: null
    };
  }
  const cfg = {
    mode: 'lease',
    budget,
    propertyPrice: 0,
    monthlyRent: rentCheck.value,
    leaseTermType,
    leaseMonths: monthsCheck.value,
    rentFreeMonths: freeCheck.value,
    duplicates
  };
  return {
    mode, budget, status: 'ok', errorField: null, reason: null,
    actionsAllowed: true, snapshot: evalRes.snapshot, dateCtx,
    property: null,
    lease: projectLeaseOutputs(cfg, evalRes.snapshot.outputs, evalRes.ruleSetId)
  };
}

function buildCalculationCsv(evalResult) {
  if (!evalResult || !evalResult.actionsAllowed || !evalResult.snapshot) {
    return null;
  }
  const rows = [['Field', 'Value', 'Unit']];
  rows.push([{ kind: 'text', value: 'Mode' }, { kind: 'text', value: evalResult.mode }, { kind: 'text', value: '' }]);
  rows.push([{ kind: 'text', value: 'RuleSet' }, { kind: 'text', value: evalResult.snapshot.ruleSetId }, { kind: 'text', value: '' }]);
  rows.push([{ kind: 'text', value: 'EvaluationDate' }, { kind: 'text', value: evalResult.snapshot.evaluationDate }, { kind: 'text', value: '' }]);
  if (evalResult.mode === 'property' && evalResult.property) {
    const p = evalResult.property;
    rows.push([{ kind: 'text', value: 'PropertyPrice' }, { kind: 'validated-number', minor: BigInt(p.price), digits: 0 }, { kind: 'text', value: 'HKD' }]);
    rows.push([{ kind: 'text', value: 'StampDuty' }, { kind: 'validated-number', minor: BigInt(p.duty), digits: 0 }, { kind: 'text', value: 'HKD' }]);
    rows.push([{ kind: 'text', value: 'Band' }, { kind: 'text', value: p.bandKey }, { kind: 'text', value: '' }]);
    rows.push([{ kind: 'text', value: 'EffectiveRatePct' }, { kind: 'validated-number', minor: evalResult.snapshot.outputs.propertyEffectiveRateBps, digits: 2 }, { kind: 'text', value: '%' }]);
  } else if (evalResult.lease) {
    const l = evalResult.lease;
    rows.push([{ kind: 'text', value: 'MonthlyRent' }, { kind: 'validated-number', minor: BigInt(l.monthlyRent), digits: 0 }, { kind: 'text', value: 'HKD' }]);
    rows.push([{ kind: 'text', value: 'LeaseTermType' }, { kind: 'text', value: l.leaseTermType }, { kind: 'text', value: '' }]);
    rows.push([{ kind: 'text', value: 'LeaseMonths' }, { kind: 'validated-number', minor: BigInt(l.leaseMonths), digits: 0 }, { kind: 'text', value: 'months' }]);
    rows.push([{ kind: 'text', value: 'RentFreeMonths' }, { kind: 'validated-number', minor: BigInt(Math.round(l.rentFreeMonths * 10)), digits: 1 }, { kind: 'text', value: 'months' }]);
    rows.push([{ kind: 'text', value: 'TotalRentPayable' }, { kind: 'validated-number', minor: BigInt(l.totalRent), digits: 0 }, { kind: 'text', value: 'HKD' }]);
    rows.push([{ kind: 'text', value: 'RoundedRentBase100' }, { kind: 'validated-number', minor: BigInt(l.roundedBase), digits: 0 }, { kind: 'text', value: 'HKD' }]);
    rows.push([{ kind: 'text', value: 'RatePct' }, { kind: 'validated-number', minor: BigInt(Math.round(l.ratePct * 100)), digits: 2 }, { kind: 'text', value: '%' }]);
    rows.push([{ kind: 'text', value: 'BaseDuty' }, { kind: 'validated-number', minor: BigInt(l.baseDuty), digits: 0 }, { kind: 'text', value: 'HKD' }]);
    rows.push([{ kind: 'text', value: 'Duplicates' }, { kind: 'validated-number', minor: BigInt(l.duplicates), digits: 0 }, { kind: 'text', value: 'copies' }]);
    rows.push([{ kind: 'text', value: 'DuplicateDuty' }, { kind: 'validated-number', minor: BigInt(l.duplicateDuty), digits: 0 }, { kind: 'text', value: 'HKD' }]);
    rows.push([{ kind: 'text', value: 'TotalStampDuty' }, { kind: 'validated-number', minor: BigInt(l.totalDuty), digits: 0 }, { kind: 'text', value: 'HKD' }]);
    rows.push([{ kind: 'text', value: 'Split5050Each' }, { kind: 'validated-number', minor: evalResult.snapshot.outputs.leaseHalfSplitCents, digits: 2 }, { kind: 'text', value: 'HKD' }]);
  }
  return CK.serializeCsvWithBom(rows);
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    PROPERTY_CHART_MIN,
    PROPERTY_CHART_MAX,
    MAX_PROPERTY_PRICE,
    MAX_MONTHLY_RENT,
    HK_PARAMS_2025,
    HK_PARAMS_2026,
    needsLawReview,
    parsePropertyPriceStrict,
    parseMonthlyRentStrict,
    parseLeaseMonthsStrict,
    parseRentFreeStrict,
    normalizeConfig,
    computePropertyStampDuty,
    computePropertyCurve,
    computeLeaseStampDuty,
    evaluateStrictRaw,
    buildCalculationCsv
  };
}
