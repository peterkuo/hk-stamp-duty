import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CK = require('../calc-kit.js');
const DESCRIPTOR = require('../calc-descriptor.js');
const calc = require('../calc.js');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const oracleDoc = JSON.parse(readFileSync(new URL('./oracles/index.json', import.meta.url), 'utf8'));

test('R254/LAW-SPEC metadata, reviewDue, and step=1 precision inputs', () => {
  assert.equal(calc.LAW_META.region, 'HK');
  assert.equal(calc.LAW_META.reviewDue, '2027-01-01');
  const endMs = Date.parse(calc.LAW_META.reviewDue + 'T23:59:59.999+08:00');
  assert.equal(calc.needsLawReview(new Date(endMs)), false);
  assert.equal(calc.needsLawReview(new Date(endMs + 1)), true);
  assert.match(html, /id="lawReview" role="status" hidden/);
  assert.match(html, /id="priceInput"[^>]*step="1"/);
  assert.match(html, /<dialog[^>]*>[\s\S]*id="language"/);
  assert.match(html, /<html data-region="HK"/);
});

test('HK-STAMP-DUTY-P2-001 and shadow-diff lease floating-point traps eliminated', () => {
  // Exact 4.25% integer arithmetic at HK$80M (v002 returned 3,400,001)
  assert.equal(calc.computePropertyStampDuty(80000000, { budget: '2025' }).duty, 3400000);
  assert.equal(calc.computePropertyStampDuty(80000000, { budget: '2026' }).duty, 3400000);
  // Exact annual rent division without float tail (v002 returned 120,100 base -> 1,226)
  const l55 = calc.computeLeaseStampDuty({
    monthlyRent: 10000, leaseTermType: 'fixed', leaseMonths: 55, rentFreeMonths: 0, duplicates: 5
  });
  assert.equal(l55.roundedBase, 120000);
  assert.equal(l55.baseDuty, 1200);
  assert.equal(l55.totalDuty, 1225);
  // 13 months @ $1,293,350 (v002 returned 15,520,300 base -> 77,617)
  const l13 = calc.computeLeaseStampDuty({
    monthlyRent: 1293350, leaseTermType: 'fixed', leaseMonths: 13, rentFreeMonths: 0, duplicates: 3
  });
  assert.equal(l13.roundedBase, 15520200);
  assert.equal(l13.baseDuty, 77601);
  assert.equal(l13.totalDuty, 77616);
});

test('RuleSet effective date switch (2026-02-25 -> 2026-02-26) and out-of-window retraction', () => {
  const pre = calc.computePropertyStampDuty(120000000, { evaluationDate: '2026-02-25' });
  assert.equal(pre.ruleSetId, 'hk-avd-2025');
  assert.equal(pre.duty, 5100000);

  const eff = calc.computePropertyStampDuty(120000000, { evaluationDate: '2026-02-26' });
  assert.equal(eff.ruleSetId, 'hk-avd-2026');
  assert.equal(eff.duty, 7800000);

  const beforeWindow = calc.computePropertyStampDuty(4000000, { evaluationDate: '2025-02-25' });
  assert.equal(beforeWindow.duty, null);
  assert.equal(beforeWindow.status, 'notApplicable');

  const afterWindow = calc.computePropertyStampDuty(4000000, { evaluationDate: '2027-04-01' });
  assert.equal(afterWindow.duty, null);
  assert.equal(afterWindow.status, 'notApplicable');
});

test('Strict retraction on invalid inputs & CSV UTF-8 BOM output', () => {
  for (const bad of ['', '-1', '4000000.5', '4,00', '500000001']) {
    const res = calc.evaluateStrictRaw({ mode: 'property', budget: '2026', propertyPrice: bad });
    assert.equal(res.actionsAllowed, false);
    assert.equal(res.snapshot, null);
    assert.equal(calc.buildCalculationCsv(res), null);
  }
  const badFree = calc.evaluateStrictRaw({
    mode: 'lease', budget: '2026', monthlyRent: '18000', leaseTermType: 'fixed', leaseMonths: '12', rentFreeMonths: '12', duplicates: 1
  });
  assert.equal(badFree.actionsAllowed, false);
  assert.equal(badFree.errorField, 'rentFreeMonths');

  const badStep = calc.evaluateStrictRaw({
    mode: 'lease', budget: '2026', monthlyRent: '18000', leaseTermType: 'fixed', leaseMonths: '12', rentFreeMonths: '0.3', duplicates: 1
  });
  assert.equal(badStep.actionsAllowed, false);
  assert.equal(badStep.errorField, 'rentFreeMonths');

  const okProp = calc.evaluateStrictRaw({ mode: 'property', budget: '2026', propertyPrice: '4100000' });
  assert.equal(okProp.actionsAllowed, true);
  const csv = calc.buildCalculationCsv(okProp);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('StampDuty,20100,HKD'));
});

test('v1 <-> v2 lossless storage migration, upgrade, edit, rollback & re-upgrade drill', () => {
  const store = new Map();
  const adapter = {
    get: k => (store.has(k) ? store.get(k) : null),
    set: (k, v) => { store.set(k, String(v)); return true; },
    remove: k => { store.delete(k); return true; }
  };
  const makeCtrl = () => CK.createRevisionSafeStorage({
    appId: 'hk-stamp-duty',
    defaultState: {
      schemaVersion: 2, mode: 'property', budget: '2025',
      propertyPrice: '4000000', monthlyRent: '18000', leaseTermType: 'fixed',
      leaseMonths: '24', rentFreeMonths: '0', duplicates: '1'
    },
    validateV2: s => s && s.schemaVersion === 2 && calc.parsePropertyPriceStrict(s.propertyPrice).ok,
    transformV1ToV2: v1 => {
      const cfg = calc.normalizeConfig(v1);
      return {
        schemaVersion: 2, mode: cfg.mode, budget: cfg.budget,
        propertyPrice: String(cfg.propertyPrice), monthlyRent: String(cfg.monthlyRent),
        leaseTermType: cfg.leaseTermType, leaseMonths: String(cfg.leaseMonths),
        rentFreeMonths: String(cfg.rentFreeMonths), duplicates: String(cfg.duplicates)
      };
    },
    projectV2ToV1: v2 => ({
      lossless: true,
      v1State: {
        schemaVersion: 1, mode: v2.mode, budget: v2.budget,
        propertyPrice: Number(v2.propertyPrice), monthlyRent: Number(v2.monthlyRent),
        leaseTermType: v2.leaseTermType, leaseMonths: Number(v2.leaseMonths),
        rentFreeMonths: Number(v2.rentFreeMonths), duplicates: Number(v2.duplicates)
      }
    }),
    adapter
  });

  // 1. Seed legacy v1 data
  store.set('hk-stamp-duty.state.v1', JSON.stringify({
    schemaVersion: 1, mode: 'lease', budget: '2026',
    propertyPrice: 6500000, monthlyRent: 25000, leaseTermType: 'fixed',
    leaseMonths: 36, rentFreeMonths: 1.5, duplicates: 2
  }));

  // 2. Upgrade to v2 and verify zero data loss
  const ctrl1 = makeCtrl();
  const upgraded = ctrl1.load();
  assert.equal(upgraded.status, 'migrated-v1-to-v2');
  assert.equal(upgraded.state.mode, 'lease');
  assert.equal(upgraded.state.propertyPrice, '6500000');
  assert.equal(upgraded.state.rentFreeMonths, '1.5');

  // 3. Edit in v2 -> verify synchronized v1 mirror for safe rollback
  const saved = ctrl1.save({ ...upgraded.state, propertyPrice: '8000000', duplicates: '3' });
  assert.equal(saved.saved, true);
  assert.equal(saved.mirrorState, 'synchronized');
  const v1Rollback = JSON.parse(store.get('hk-stamp-duty.state.v1'));
  assert.equal(v1Rollback.propertyPrice, 8000000);
  assert.equal(v1Rollback.duplicates, 3);
  assert.equal(v1Rollback.rentFreeMonths, 1.5);

  // 4. Simulate edit made while rolled back on v1, then re-upgrade
  v1Rollback.monthlyRent = 30000;
  store.set('hk-stamp-duty.state.v1', JSON.stringify(v1Rollback));
  const ctrl2 = makeCtrl();
  const reupgraded = ctrl2.load();
  assert.equal(reupgraded.status, 'reupgraded-modified-v1');
  assert.equal(reupgraded.state.monthlyRent, '30000');
  assert.equal(reupgraded.state.propertyPrice, '8000000');
});

test('Mutation test: altered tier boundary/rounding must be caught by independent oracles', () => {
  const engineOk = CK.createCalculatorEngine(DESCRIPTOR);
  for (const oc of oracleDoc.cases) {
    const r = engineOk.evaluate(oc.input, { evaluationDate: oc.evaluationDate });
    assert.equal(r.actionsAllowed, true);
    for (const [k, v] of Object.entries(oc.expected)) {
      const got = typeof r.snapshot.outputs[k] === 'bigint' ? r.snapshot.outputs[k].toString() : r.snapshot.outputs[k];
      assert.deepEqual(got, v, `Oracle ${oc.id}.${k}`);
    }
  }

  // Mutant 1: shift HK$4M flat threshold up by 1 -> 4,000,001 breaks (100 vs 101)!
  const mutant1Desc = structuredClone(DESCRIPTOR);
  mutant1Desc.params.hk2026.propertyTiers[0].upTo = '4000001';
  const mutant1 = CK.createCalculatorEngine(mutant1Desc);
  const m1Out = mutant1.evaluate({ mode: 'property', propertyPrice: '4000001' }, { evaluationDate: '2026-06-01' });
  assert.notEqual(m1Out.snapshot.outputs.propertyDuty, 101n, 'Mutant 1 must fail oracle');

  // Mutant 2: switch property rounding from CEIL to HALF_UP -> 4,000,001 breaks (100 vs 101)!
  const mutant2Desc = structuredClone(DESCRIPTOR);
  mutant2Desc.nodes.find(n => n.id === 'propTierResult').rounding = 'HALF_UP';
  const mutant2 = CK.createCalculatorEngine(mutant2Desc);
  const m2Out = mutant2.evaluate({ mode: 'property', propertyPrice: '4000001' }, { evaluationDate: '2026-06-01' });
  assert.notEqual(m2Out.snapshot.outputs.propertyDuty, 101n, 'Mutant 2 must fail oracle');

  // Mutant 3: swap 2026 >100M rate back to 4.25% -> 120M breaks!
  const mutant3Desc = structuredClone(DESCRIPTOR);
  mutant3Desc.params.hk2026.propertyTiers[12].rateNum = '425';
  const mutant3 = CK.createCalculatorEngine(mutant3Desc);
  const m3Out = mutant3.evaluate({ mode: 'property', propertyPrice: '120000000' }, { evaluationDate: '2026-02-26' });
  assert.notEqual(m3Out.snapshot.outputs.propertyDuty, 7800000n, 'Mutant 3 must fail oracle');
});
