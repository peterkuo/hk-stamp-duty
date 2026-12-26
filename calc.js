'use strict';

// Hong Kong Stamp Duty Ordinance (Cap. 117) calculation engine.
// Covers Ad Valorem Stamp Duty (Scale 2, 2025-2026 Budget HK$100 <= HK$4M & optional 2026-27 >HK$100M 6.5%)
// and Lease / Tenancy Agreement Stamp Duty (0.25% / 0.5% / 1% + HK$5 per duplicate/counterpart).

const PROPERTY_CHART_MIN = 1000000;
const PROPERTY_CHART_MAX = 15000000;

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

function normalizeConfig(input = {}) {
  const mode = input.mode === 'lease' ? 'lease' : 'property';
  const budget = input.budget === '2026' ? '2026' : '2025';
  const propertyPrice = Math.round(clampNumber(input.propertyPrice, 100000, 500000000, 4000000));
  const monthlyRent = Math.round(clampNumber(input.monthlyRent, 500, 2000000, 18000));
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

// Compute Hong Kong Ad Valorem Stamp Duty (Scale 2).
function computePropertyStampDuty(rawPrice, options = {}) {
  const price = Math.max(0, Math.round(Number(rawPrice) || 0));
  const budget = options.budget === '2026' ? '2026' : '2025';

  if (price === 0) {
    return {
      price: 0,
      duty: 0,
      effectiveRatePct: 0,
      bandKey: 'zero',
      isMarginal: false,
      flatRatePct: 0,
      marginalRatePct: 0,
      baseFloor: 0,
      baseDuty: 0,
      nextThreshold: 4000000,
      nextFlatRatePct: 0,
      marginalSaving: 0,
      headroomTo4M: 4000000,
      over4MExtraDuty: 0
    };
  }

  let duty = 0;
  let bandKey = 'band100';
  let isMarginal = false;
  let flatRate = 0;
  let marginalRate = 0;
  let baseFloor = 0;
  let baseDuty = 0;
  let nextThreshold = null;
  let nextFlatRate = null;

  if (price <= 4000000) {
    duty = 100;
    bandKey = 'band100';
    nextThreshold = 4000000;
  } else if (price <= 4323780) {
    duty = Math.ceil(100 + 0.20 * (price - 4000000));
    bandKey = 'marginal4m';
    isMarginal = true;
    marginalRate = 0.20;
    baseFloor = 4000000;
    baseDuty = 100;
    nextThreshold = 4323780;
    nextFlatRate = 0.015;
  } else if (price <= 4500000) {
    duty = Math.ceil(price * 0.015);
    bandKey = 'band150';
    flatRate = 0.015;
    nextThreshold = 4500000;
  } else if (price <= 4935480) {
    duty = Math.ceil(67500 + 0.10 * (price - 4500000));
    bandKey = 'marginal45m';
    isMarginal = true;
    marginalRate = 0.10;
    baseFloor = 4500000;
    baseDuty = 67500;
    nextThreshold = 4935480;
    nextFlatRate = 0.0225;
  } else if (price <= 6000000) {
    duty = Math.ceil(price * 0.0225);
    bandKey = 'band225';
    flatRate = 0.0225;
    nextThreshold = 6000000;
  } else if (price <= 6642860) {
    duty = Math.ceil(135000 + 0.10 * (price - 6000000));
    bandKey = 'marginal6m';
    isMarginal = true;
    marginalRate = 0.10;
    baseFloor = 6000000;
    baseDuty = 135000;
    nextThreshold = 6642860;
    nextFlatRate = 0.03;
  } else if (price <= 9000000) {
    duty = Math.ceil(price * 0.03);
    bandKey = 'band300';
    flatRate = 0.03;
    nextThreshold = 9000000;
  } else if (price <= 10080000) {
    duty = Math.ceil(270000 + 0.10 * (price - 9000000));
    bandKey = 'marginal9m';
    isMarginal = true;
    marginalRate = 0.10;
    baseFloor = 9000000;
    baseDuty = 270000;
    nextThreshold = 10080000;
    nextFlatRate = 0.0375;
  } else if (price <= 20000000) {
    duty = Math.ceil(price * 0.0375);
    bandKey = 'band375';
    flatRate = 0.0375;
    nextThreshold = 20000000;
  } else if (price <= 21739120) {
    duty = Math.ceil(750000 + 0.10 * (price - 20000000));
    bandKey = 'marginal20m';
    isMarginal = true;
    marginalRate = 0.10;
    baseFloor = 20000000;
    baseDuty = 750000;
    nextThreshold = 21739120;
    nextFlatRate = 0.0425;
  } else if (budget === '2025' || price <= 100000000) {
    duty = Math.ceil(price * 0.0425);
    bandKey = 'band425';
    flatRate = 0.0425;
    nextThreshold = budget === '2026' ? 100000000 : null;
  } else if (price <= 109574470) {
    duty = Math.ceil(4250000 + 0.30 * (price - 100000000));
    bandKey = 'marginal100m';
    isMarginal = true;
    marginalRate = 0.30;
    baseFloor = 100000000;
    baseDuty = 4250000;
    nextThreshold = 109574470;
    nextFlatRate = 0.065;
  } else {
    duty = Math.ceil(price * 0.065);
    bandKey = 'band650';
    flatRate = 0.065;
  }

  const marginalSaving = isMarginal && nextFlatRate
    ? Math.max(0, Math.ceil(price * nextFlatRate) - duty)
    : 0;

  return {
    price,
    duty,
    effectiveRatePct: (duty / price) * 100,
    bandKey,
    isMarginal,
    flatRatePct: flatRate * 100,
    marginalRatePct: marginalRate * 100,
    baseFloor,
    baseDuty,
    nextThreshold,
    nextFlatRatePct: nextFlatRate ? nextFlatRate * 100 : 0,
    marginalSaving,
    headroomTo4M: Math.max(0, 4000000 - price),
    over4MExtraDuty: price > 4000000 && price <= 4323780 ? duty - 100 : 0
  };
}

// Generate exact stepped curve points for the SVG Scale 2 radar chart (HK$1M–HK$15M).
function computePropertyCurve(options = {}) {
  const budget = options.budget === '2026' ? '2026' : '2025';
  const anchors = new Set([
    1000000, 1500000, 2000000, 2500000, 3000000, 3500000,
    4000000, 4323780, 4500000, 4935480, 5500000,
    6000000, 6642860, 7500000, 8250000,
    9000000, 10080000, 11000000, 12000000, 13000000, 14000000, 15000000
  ]);
  const sorted = [...anchors].sort((a, b) => a - b);
  return sorted.map(price => computePropertyStampDuty(price, { budget }));
}

// Compute Hong Kong Tenancy Agreement (Lease) Stamp Duty.
function computeLeaseStampDuty(input = {}) {
  const cfg = normalizeConfig({ ...input, mode: 'lease' });
  const payingMonths = cfg.leaseTermType === 'uncertain'
    ? 12
    : Math.max(0, cfg.leaseMonths - cfg.rentFreeMonths);
  const totalRent = Math.round(cfg.monthlyRent * payingMonths);

  let rate = 0.0025;
  let tierKey = 'le1yr';
  let rawBase = totalRent;

  if (cfg.leaseTermType === 'uncertain') {
    rate = 0.0025;
    tierKey = 'uncertain';
    rawBase = cfg.monthlyRent * 12;
  } else if (cfg.leaseMonths <= 12) {
    rate = 0.0025;
    tierKey = 'le1yr';
    rawBase = totalRent;
  } else if (cfg.leaseMonths <= 36) {
    rate = 0.005;
    tierKey = '1to3yr';
    rawBase = totalRent / (cfg.leaseMonths / 12);
  } else {
    rate = 0.01;
    tierKey = 'gt3yr';
    rawBase = totalRent / (cfg.leaseMonths / 12);
  }

  const roundedBase = rawBase > 0 ? Math.ceil(rawBase / 100) * 100 : 0;
  const baseDuty = roundedBase > 0 ? Math.ceil(roundedBase * rate) : 0;
  const duplicateDuty = roundedBase > 0 ? cfg.duplicates * 5 : 0;
  const totalDuty = baseDuty + duplicateDuty;

  return {
    monthlyRent: cfg.monthlyRent,
    leaseTermType: cfg.leaseTermType,
    leaseMonths: cfg.leaseMonths,
    rentFreeMonths: cfg.rentFreeMonths,
    payingMonths,
    duplicates: cfg.duplicates,
    tierKey,
    ratePct: rate * 100,
    totalRent,
    rawAnnualOrTermBase: Math.round(rawBase),
    roundedBase,
    baseDuty,
    duplicateDuty,
    totalDuty,
    halfSplit: totalDuty / 2
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    PROPERTY_CHART_MIN,
    PROPERTY_CHART_MAX,
    normalizeConfig,
    computePropertyStampDuty,
    computePropertyCurve,
    computeLeaseStampDuty
  };
}
