# LAW-SPEC: Hong Kong Property Ad Valorem Stamp Duty Scale 2 (`hk-stamp-duty`)

## 1. Metadata & Effective Window
- **App Slug**: `hk-stamp-duty`
- **Jurisdiction**: Hong Kong SAR (HK)
- **Statute / Scheme**: Stamp Duty Ordinance (Cap. 117) — Ad Valorem Stamp Duty (AVD) Scale 2 (HK$100 flat duty threshold raised to HK$4,000,000; SSD/BSD/NRSD abolished since Feb 2024)
- **Active Law Window**: `2025-02-26` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-01`
- **Currency & Rounding**: HKD (HK$); stamp duty rounded to integer HKD.
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Inland Revenue Department (IRD Hong Kong) | Stamp Duty Rates — Ad Valorem Stamp Duty (AVD) Scale 2 (HK$4M Threshold for HK$100 Duty) | https://www.ird.gov.hk/eng/tax/sdu.htm |
| S2 | GovHK | Stamp Duty Calculation & Scale 2 Marginal Relief Table | https://www.gov.hk/en/residents/taxes/stamp/stamp_duty_rates.htm |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `price` | number | `> 0` | `4000000` | Property consideration or market value (whichever is higher) in HKD. |

### 3.2 Core Statutory Constants (2026 Scale 2 AVD)
1. **AVD Scale 2 Bands & Marginal Relief** (S1, S2):
   - `<= HK$4,000,000`: **`HK$100`** flat.
   - `HK$4,000,001 – HK$4,323,780`: `HK$100 + 20%` of excess over `HK$4,000,000`.
   - `HK$4,323,781 – HK$4,500,000`: **`1.50%`**.
   - `HK$4,500,001 – HK$4,935,480`: `HK$67,500 + 10%` of excess over `HK$4,500,000`.
   - `HK$4,935,481 – HK$6,000,000`: **`2.25%`**.
   - `HK$6,000,001 – HK$6,642,860`: `HK$135,000 + 10%` of excess over `HK$6,000,000`.
   - `HK$6,642,861 – HK$9,000,000`: **`3.00%`**.
   - `HK$9,000,001 – HK$10,080,000`: `HK$270,000 + 10%` of excess over `HK$9,000,000`.
   - `HK$10,080,001 – HK$20,000,000`: **`3.75%`**.
   - `HK$20,000,001 – HK$21,739,120`: `HK$750,000 + 10%` of excess over `HK$20,000,000`.
   - `> HK$21,739,120`: **`4.25%`**.

### 3.3 Exact Calculation Algorithm
```text
if price <= 4000000: duty = 100
elif price <= 4323780: duty = round0(100 + (price - 4000000) * 0.20)
elif price <= 4500000: duty = round0(price * 0.015)
elif price <= 4935480: duty = round0(67500 + (price - 4500000) * 0.10)
elif price <= 6000000: duty = round0(price * 0.0225)
elif price <= 6642860: duty = round0(135000 + (price - 6000000) * 0.10)
elif price <= 9000000: duty = round0(price * 0.03)
elif price <= 10080000: duty = round0(270000 + (price - 9000000) * 0.10)
elif price <= 20000000: duty = round0(price * 0.0375)
elif price <= 21739120: duty = round0(750000 + (price - 20000000) * 0.10)
else: duty = round0(price * 0.0425)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (HK$4,000,000 exact threshold -> HK$100 flat)**: `price=4000000, duty=100` (S1).
2. **Case 2 (HK$4,100,000 marginal relief -> HK$100 + 20% × 100k = HK$20,100)**: `price=4100000, duty=20100` (S1).
3. **Case 3 (HK$4,500,000 -> 1.5% = HK$67,500)**: `price=4500000, duty=67500` (S2).
4. **Case 4 (HK$8,000,000 -> 3.0% = HK$240,000)**: `price=8000000, duty=240000` (S2).
5. **Case 5 (HK$25,000,000 -> 4.25% = HK$1,062,500)**: `price=25000000, duty=1062500` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified 2026 HK IRD Scale 2 AVD rates (HK$4M threshold for HK$100 duty + marginal relief bands up to 4.25%) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | r0-auditor-p2t1b2 | `verified-enacted-in-force` | Independent read-only audit vs `calc.js`: all Scale 2 AVD tiers (`<= HK$4M` HK$100 + marginal relief up to 4.25%) and 5 spot checks match (runtime uses statutory `$1` `Math.ceil` round-up). | S1, S2 |
