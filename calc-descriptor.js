'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "hk-stamp-duty",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "HK",
    "jurisdiction": "HK-SAR",
    "taxYear": "2025–26 / 2026–27",
    "effectiveFrom": "2025-02-26",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Inland Revenue Department (IRD Hong Kong)",
    "officialUrl": "https://www.ird.gov.hk/eng/tax/sdu.htm",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Hong_Kong",
    "sources": [
      "Stamp Duty Ordinance (Cap. 117) — Ad Valorem Stamp Duty (AVD) Scale 2 (HK$100 flat tier up to HK$4,000,000 from 2025-02-26)",
      "Stamp Duty (Amendment) Bill 2026 (enacted 2026-05-20, retrospective to 2026-02-26: 6.5% residential tier above HK$100,000,000)",
      "Stamp Duty Ordinance (Cap. 117) — Tenancy Agreement / Lease Stamp Duty (0.25% / 0.50% / 1.00% + HK$5 per duplicate)"
    ],
    "exclusions": [
      "Excludes Scale 1 Part 1 commercial/non-residential rates where different, and abolished SSD/BSD/NRSD (Feb 2024)",
      "Excludes rental deposits and late-stamping penalties beyond the 30-day statutory deadline"
    ],
    "assumptions": [
      "Property duty uses the higher of consideration or market value; rounded up to nearest HK$1",
      "Lease rent base rounded up to nearest HK$100; base duty rounded up to nearest HK$1; duplicates charged HK$5 each when duty applies"
    ]
  },
  "ruleSets": [
    {
      "id": "hk-avd-2025",
      "from": "2025-02-26",
      "toExclusive": "2026-02-26",
      "paramsRef": "hk2025"
    },
    {
      "id": "hk-avd-2026",
      "from": "2026-02-26",
      "toExclusive": "2027-04-01",
      "paramsRef": "hk2026"
    }
  ],
  "format": {
    "currency": "HKD",
    "moneyDigits": 0,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "CEIL"
  },
  "inputs": [
    {
      "id": "mode",
      "type": "enum",
      "options": [
        "property",
        "lease"
      ],
      "default": "property",
      "privacy": "public",
      "required": true
    },
    {
      "id": "propertyPrice",
      "type": "money",
      "min": "0",
      "max": "500000000",
      "default": "4000000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "monthlyRent",
      "type": "money",
      "min": "0",
      "max": "2000000",
      "default": "18000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "leaseTermType",
      "type": "enum",
      "options": [
        "fixed",
        "uncertain"
      ],
      "default": "fixed",
      "privacy": "public",
      "required": true
    },
    {
      "id": "leaseMonths",
      "type": "integer",
      "min": "1",
      "max": "120",
      "default": "24",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "rentFreeMonths",
      "type": "decimal",
      "scale": 1,
      "min": "0",
      "max": "1195",
      "default": "0",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "duplicates",
      "type": "integer",
      "min": "0",
      "max": "5",
      "default": "1",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "prop-4m-flat100",
      "kind": "synthetic",
      "values": {
        "mode": "property",
        "propertyPrice": "4000000",
        "monthlyRent": "18000",
        "leaseTermType": "fixed",
        "leaseMonths": "24",
        "rentFreeMonths": "0",
        "duplicates": "1"
      }
    },
    {
      "id": "lease-24m-18k",
      "kind": "synthetic",
      "values": {
        "mode": "lease",
        "propertyPrice": "4000000",
        "monthlyRent": "18000",
        "leaseTermType": "fixed",
        "leaseMonths": "24",
        "rentFreeMonths": "0",
        "duplicates": "1"
      }
    }
  ],
  "params": {
    "hk2025": {
      "scheduleId": "2025",
      "maxPropertyPrice": "500000000",
      "maxMonthlyRent": "2000000",
      "duplicateFee": "5",
      "rentBaseStep": "100",
      "fourMillion": "4000000",
      "marginal4mCap": "4323780",
      "propertyTiers": [
        {
          "upTo": "4000000",
          "rateNum": "0",
          "fixedMinor": "100"
        },
        {
          "upTo": "4323780",
          "rateNum": "2000",
          "fixedMinor": "-799900"
        },
        {
          "upTo": "4500000",
          "rateNum": "150",
          "fixedMinor": "0"
        },
        {
          "upTo": "4935480",
          "rateNum": "1000",
          "fixedMinor": "-382500"
        },
        {
          "upTo": "6000000",
          "rateNum": "225",
          "fixedMinor": "0"
        },
        {
          "upTo": "6642860",
          "rateNum": "1000",
          "fixedMinor": "-465000"
        },
        {
          "upTo": "9000000",
          "rateNum": "300",
          "fixedMinor": "0"
        },
        {
          "upTo": "10080000",
          "rateNum": "1000",
          "fixedMinor": "-630000"
        },
        {
          "upTo": "20000000",
          "rateNum": "375",
          "fixedMinor": "0"
        },
        {
          "upTo": "21739120",
          "rateNum": "1000",
          "fixedMinor": "-1250000"
        },
        {
          "upTo": null,
          "rateNum": "425",
          "fixedMinor": "0"
        }
      ],
      "propertyBands": [
        {
          "min": "0",
          "max": "0",
          "bandKey": "zero",
          "isMarginal": false,
          "flatRateBps": "0",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "4000000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "1",
          "max": "4000000",
          "bandKey": "band100",
          "isMarginal": false,
          "flatRateBps": "0",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "4000000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "4000001",
          "max": "4323780",
          "bandKey": "marginal4m",
          "isMarginal": true,
          "flatRateBps": "0",
          "marginalRateBps": "2000",
          "baseFloor": "4000000",
          "baseDuty": "100",
          "nextThreshold": "4323780",
          "nextFlatRateBps": "150"
        },
        {
          "min": "4323781",
          "max": "4500000",
          "bandKey": "band150",
          "isMarginal": false,
          "flatRateBps": "150",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "4500000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "4500001",
          "max": "4935480",
          "bandKey": "marginal45m",
          "isMarginal": true,
          "flatRateBps": "0",
          "marginalRateBps": "1000",
          "baseFloor": "4500000",
          "baseDuty": "67500",
          "nextThreshold": "4935480",
          "nextFlatRateBps": "225"
        },
        {
          "min": "4935481",
          "max": "6000000",
          "bandKey": "band225",
          "isMarginal": false,
          "flatRateBps": "225",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "6000000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "6000001",
          "max": "6642860",
          "bandKey": "marginal6m",
          "isMarginal": true,
          "flatRateBps": "0",
          "marginalRateBps": "1000",
          "baseFloor": "6000000",
          "baseDuty": "135000",
          "nextThreshold": "6642860",
          "nextFlatRateBps": "300"
        },
        {
          "min": "6642861",
          "max": "9000000",
          "bandKey": "band300",
          "isMarginal": false,
          "flatRateBps": "300",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "9000000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "9000001",
          "max": "10080000",
          "bandKey": "marginal9m",
          "isMarginal": true,
          "flatRateBps": "0",
          "marginalRateBps": "1000",
          "baseFloor": "9000000",
          "baseDuty": "270000",
          "nextThreshold": "10080000",
          "nextFlatRateBps": "375"
        },
        {
          "min": "10080001",
          "max": "20000000",
          "bandKey": "band375",
          "isMarginal": false,
          "flatRateBps": "375",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "20000000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "20000001",
          "max": "21739120",
          "bandKey": "marginal20m",
          "isMarginal": true,
          "flatRateBps": "0",
          "marginalRateBps": "1000",
          "baseFloor": "20000000",
          "baseDuty": "750000",
          "nextThreshold": "21739120",
          "nextFlatRateBps": "425"
        },
        {
          "min": "21739121",
          "max": null,
          "bandKey": "band425",
          "isMarginal": false,
          "flatRateBps": "425",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "0",
          "nextFlatRateBps": "0"
        }
      ],
      "leaseTermBands": [
        {
          "min": "1",
          "max": "12",
          "tierKey": "le1yr",
          "rateBps": "25"
        },
        {
          "min": "13",
          "max": "36",
          "tierKey": "1to3yr",
          "rateBps": "50"
        },
        {
          "min": "37",
          "max": null,
          "tierKey": "gt3yr",
          "rateBps": "100"
        }
      ]
    },
    "hk2026": {
      "scheduleId": "2026",
      "maxPropertyPrice": "500000000",
      "maxMonthlyRent": "2000000",
      "duplicateFee": "5",
      "rentBaseStep": "100",
      "fourMillion": "4000000",
      "marginal4mCap": "4323780",
      "propertyTiers": [
        {
          "upTo": "4000000",
          "rateNum": "0",
          "fixedMinor": "100"
        },
        {
          "upTo": "4323780",
          "rateNum": "2000",
          "fixedMinor": "-799900"
        },
        {
          "upTo": "4500000",
          "rateNum": "150",
          "fixedMinor": "0"
        },
        {
          "upTo": "4935480",
          "rateNum": "1000",
          "fixedMinor": "-382500"
        },
        {
          "upTo": "6000000",
          "rateNum": "225",
          "fixedMinor": "0"
        },
        {
          "upTo": "6642860",
          "rateNum": "1000",
          "fixedMinor": "-465000"
        },
        {
          "upTo": "9000000",
          "rateNum": "300",
          "fixedMinor": "0"
        },
        {
          "upTo": "10080000",
          "rateNum": "1000",
          "fixedMinor": "-630000"
        },
        {
          "upTo": "20000000",
          "rateNum": "375",
          "fixedMinor": "0"
        },
        {
          "upTo": "21739120",
          "rateNum": "1000",
          "fixedMinor": "-1250000"
        },
        {
          "upTo": "100000000",
          "rateNum": "425",
          "fixedMinor": "0"
        },
        {
          "upTo": "109574470",
          "rateNum": "3000",
          "fixedMinor": "-25750000"
        },
        {
          "upTo": null,
          "rateNum": "650",
          "fixedMinor": "0"
        }
      ],
      "propertyBands": [
        {
          "min": "0",
          "max": "0",
          "bandKey": "zero",
          "isMarginal": false,
          "flatRateBps": "0",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "4000000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "1",
          "max": "4000000",
          "bandKey": "band100",
          "isMarginal": false,
          "flatRateBps": "0",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "4000000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "4000001",
          "max": "4323780",
          "bandKey": "marginal4m",
          "isMarginal": true,
          "flatRateBps": "0",
          "marginalRateBps": "2000",
          "baseFloor": "4000000",
          "baseDuty": "100",
          "nextThreshold": "4323780",
          "nextFlatRateBps": "150"
        },
        {
          "min": "4323781",
          "max": "4500000",
          "bandKey": "band150",
          "isMarginal": false,
          "flatRateBps": "150",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "4500000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "4500001",
          "max": "4935480",
          "bandKey": "marginal45m",
          "isMarginal": true,
          "flatRateBps": "0",
          "marginalRateBps": "1000",
          "baseFloor": "4500000",
          "baseDuty": "67500",
          "nextThreshold": "4935480",
          "nextFlatRateBps": "225"
        },
        {
          "min": "4935481",
          "max": "6000000",
          "bandKey": "band225",
          "isMarginal": false,
          "flatRateBps": "225",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "6000000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "6000001",
          "max": "6642860",
          "bandKey": "marginal6m",
          "isMarginal": true,
          "flatRateBps": "0",
          "marginalRateBps": "1000",
          "baseFloor": "6000000",
          "baseDuty": "135000",
          "nextThreshold": "6642860",
          "nextFlatRateBps": "300"
        },
        {
          "min": "6642861",
          "max": "9000000",
          "bandKey": "band300",
          "isMarginal": false,
          "flatRateBps": "300",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "9000000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "9000001",
          "max": "10080000",
          "bandKey": "marginal9m",
          "isMarginal": true,
          "flatRateBps": "0",
          "marginalRateBps": "1000",
          "baseFloor": "9000000",
          "baseDuty": "270000",
          "nextThreshold": "10080000",
          "nextFlatRateBps": "375"
        },
        {
          "min": "10080001",
          "max": "20000000",
          "bandKey": "band375",
          "isMarginal": false,
          "flatRateBps": "375",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "20000000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "20000001",
          "max": "21739120",
          "bandKey": "marginal20m",
          "isMarginal": true,
          "flatRateBps": "0",
          "marginalRateBps": "1000",
          "baseFloor": "20000000",
          "baseDuty": "750000",
          "nextThreshold": "21739120",
          "nextFlatRateBps": "425"
        },
        {
          "min": "21739121",
          "max": "100000000",
          "bandKey": "band425",
          "isMarginal": false,
          "flatRateBps": "425",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "100000000",
          "nextFlatRateBps": "0"
        },
        {
          "min": "100000001",
          "max": "109574470",
          "bandKey": "marginal100m",
          "isMarginal": true,
          "flatRateBps": "0",
          "marginalRateBps": "3000",
          "baseFloor": "100000000",
          "baseDuty": "4250000",
          "nextThreshold": "109574470",
          "nextFlatRateBps": "650"
        },
        {
          "min": "109574471",
          "max": null,
          "bandKey": "band650",
          "isMarginal": false,
          "flatRateBps": "650",
          "marginalRateBps": "0",
          "baseFloor": "0",
          "baseDuty": "0",
          "nextThreshold": "0",
          "nextFlatRateBps": "0"
        }
      ],
      "leaseTermBands": [
        {
          "min": "1",
          "max": "12",
          "tierKey": "le1yr",
          "rateBps": "25"
        },
        {
          "min": "13",
          "max": "36",
          "tierKey": "1to3yr",
          "rateBps": "50"
        },
        {
          "min": "37",
          "max": null,
          "tierKey": "gt3yr",
          "rateBps": "100"
        }
      ]
    }
  },
  "nodes": [
    {
      "id": "checkedPrice",
      "op": "round.clamp",
      "args": [
        "$in.propertyPrice"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxPropertyPrice"
    },
    {
      "id": "isPriceZero",
      "op": "logic.eq",
      "args": [
        "$n.checkedPrice",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "propTierResult",
      "op": "tier.whole",
      "args": [
        "$n.checkedPrice",
        "$p.propertyTiers"
      ],
      "rateDenominator": 10000,
      "rounding": "CEIL"
    },
    {
      "id": "propertyDuty",
      "op": "logic.if",
      "args": [
        "$n.isPriceZero",
        {
          "int": "0"
        },
        "$n.propTierResult"
      ]
    },
    {
      "id": "propBandRow",
      "op": "lookup.range",
      "args": [
        "$p.propertyBands",
        "$n.checkedPrice"
      ],
      "field": ""
    },
    {
      "id": "propEffectiveRateBps",
      "op": "math.mulDivRound",
      "args": [
        "$n.propertyDuty",
        {
          "int": "10000"
        },
        "$n.checkedPrice"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "propEffRateBpsSafe",
      "op": "logic.if",
      "args": [
        "$n.isPriceZero",
        {
          "int": "0"
        },
        "$n.propEffectiveRateBps"
      ]
    },
    {
      "id": "propNextFlatDuty",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedPrice",
        "$n.propBandRow.nextFlatRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "CEIL"
    },
    {
      "id": "propMarginalSavingRaw",
      "op": "math.sub",
      "args": [
        "$n.propNextFlatDuty",
        "$n.propertyDuty"
      ]
    },
    {
      "id": "propMarginalSavingClamped",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.propMarginalSavingRaw"
      ]
    },
    {
      "id": "propertyMarginalSaving",
      "op": "logic.if",
      "args": [
        "$n.propBandRow.isMarginal",
        "$n.propMarginalSavingClamped",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "headroomRaw",
      "op": "math.sub",
      "args": [
        "$p.fourMillion",
        "$n.checkedPrice"
      ]
    },
    {
      "id": "propertyHeadroomTo4M",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.headroomRaw"
      ]
    },
    {
      "id": "isOver4M",
      "op": "logic.gt",
      "args": [
        "$n.checkedPrice",
        "$p.fourMillion"
      ]
    },
    {
      "id": "isWithinMarginal4M",
      "op": "logic.lte",
      "args": [
        "$n.checkedPrice",
        "$p.marginal4mCap"
      ]
    },
    {
      "id": "inMarginal4M",
      "op": "logic.and",
      "args": [
        "$n.isOver4M",
        "$n.isWithinMarginal4M"
      ]
    },
    {
      "id": "over4MExtraRaw",
      "op": "math.sub",
      "args": [
        "$n.propertyDuty",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "propertyOver4MExtraDuty",
      "op": "logic.if",
      "args": [
        "$n.inMarginal4M",
        "$n.over4MExtraRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "checkedRent",
      "op": "round.clamp",
      "args": [
        "$in.monthlyRent"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxMonthlyRent"
    },
    {
      "id": "isUncertain",
      "op": "logic.eq",
      "args": [
        "$in.leaseTermType",
        {
          "literal": "uncertain"
        }
      ]
    },
    {
      "id": "leaseMonthsTenths",
      "op": "math.mul",
      "args": [
        "$in.leaseMonths",
        {
          "int": "10"
        }
      ]
    },
    {
      "id": "rawPayingTenths",
      "op": "math.sub",
      "args": [
        "$n.leaseMonthsTenths",
        "$in.rentFreeMonths"
      ]
    },
    {
      "id": "fixedPayingTenths",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawPayingTenths"
      ]
    },
    {
      "id": "payingTenths",
      "op": "logic.if",
      "args": [
        "$n.isUncertain",
        {
          "int": "120"
        },
        "$n.fixedPayingTenths"
      ]
    },
    {
      "id": "leaseTotalRent",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedRent",
        "$n.payingTenths",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "isLe1Yr",
      "op": "logic.lte",
      "args": [
        "$in.leaseMonths",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "annualRentUncertain",
      "op": "math.mul",
      "args": [
        "$n.checkedRent",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "annualNumFixed",
      "op": "math.mul",
      "args": [
        "$n.leaseTotalRent",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "fixedBaseNum",
      "op": "logic.if",
      "args": [
        "$n.isLe1Yr",
        "$n.leaseTotalRent",
        "$n.annualNumFixed"
      ]
    },
    {
      "id": "fixedBaseDen",
      "op": "logic.if",
      "args": [
        "$n.isLe1Yr",
        {
          "int": "1"
        },
        "$in.leaseMonths"
      ]
    },
    {
      "id": "leaseBaseNum",
      "op": "logic.if",
      "args": [
        "$n.isUncertain",
        "$n.annualRentUncertain",
        "$n.fixedBaseNum"
      ]
    },
    {
      "id": "leaseBaseDen",
      "op": "logic.if",
      "args": [
        "$n.isUncertain",
        {
          "int": "1"
        },
        "$n.fixedBaseDen"
      ]
    },
    {
      "id": "leaseBaseDen100",
      "op": "math.mul",
      "args": [
        "$n.leaseBaseDen",
        "$p.rentBaseStep"
      ]
    },
    {
      "id": "leaseBaseHundreds",
      "op": "math.mulDivRound",
      "args": [
        "$n.leaseBaseNum",
        {
          "int": "1"
        },
        "$n.leaseBaseDen100"
      ],
      "rounding": "CEIL"
    },
    {
      "id": "leaseRoundedBase",
      "op": "math.mul",
      "args": [
        "$n.leaseBaseHundreds",
        "$p.rentBaseStep"
      ]
    },
    {
      "id": "leaseRawAnnualRounded",
      "op": "math.mulDivRound",
      "args": [
        "$n.leaseBaseNum",
        {
          "int": "1"
        },
        "$n.leaseBaseDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "leaseTermBandRow",
      "op": "lookup.range",
      "args": [
        "$p.leaseTermBands",
        "$in.leaseMonths"
      ],
      "field": ""
    },
    {
      "id": "leaseRateBps",
      "op": "logic.if",
      "args": [
        "$n.isUncertain",
        {
          "int": "25"
        },
        "$n.leaseTermBandRow.rateBps"
      ]
    },
    {
      "id": "leaseTierKey",
      "op": "logic.if",
      "args": [
        "$n.isUncertain",
        {
          "literal": "uncertain"
        },
        "$n.leaseTermBandRow.tierKey"
      ]
    },
    {
      "id": "leaseBaseDuty",
      "op": "math.mulDivRound",
      "args": [
        "$n.leaseRoundedBase",
        "$n.leaseRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "CEIL"
    },
    {
      "id": "hasLeaseBase",
      "op": "logic.gt",
      "args": [
        "$n.leaseRoundedBase",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "dupFeeCandidate",
      "op": "math.mul",
      "args": [
        "$in.duplicates",
        "$p.duplicateFee"
      ]
    },
    {
      "id": "leaseDuplicateDuty",
      "op": "logic.if",
      "args": [
        "$n.hasLeaseBase",
        "$n.dupFeeCandidate",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "leaseTotalDuty",
      "op": "math.add",
      "args": [
        "$n.leaseBaseDuty",
        "$n.leaseDuplicateDuty"
      ]
    },
    {
      "id": "leaseHalfSplitCents",
      "op": "math.mul",
      "args": [
        "$n.leaseTotalDuty",
        {
          "int": "50"
        }
      ]
    },
    {
      "id": "isPropertyMode",
      "op": "logic.eq",
      "args": [
        "$in.mode",
        {
          "literal": "property"
        }
      ]
    },
    {
      "id": "activeDuty",
      "op": "logic.if",
      "args": [
        "$n.isPropertyMode",
        "$n.propertyDuty",
        "$n.leaseTotalDuty"
      ]
    }
  ],
  "outputs": [
    {
      "id": "scheduleId",
      "ref": "$p.scheduleId",
      "type": "text"
    },
    {
      "id": "activeDuty",
      "ref": "$n.activeDuty",
      "type": "money"
    },
    {
      "id": "propertyDuty",
      "ref": "$n.propertyDuty",
      "type": "money"
    },
    {
      "id": "propertyBandKey",
      "ref": "$n.propBandRow.bandKey",
      "type": "text"
    },
    {
      "id": "propertyIsMarginal",
      "ref": "$n.propBandRow.isMarginal",
      "type": "boolean"
    },
    {
      "id": "propertyFlatRateBps",
      "ref": "$n.propBandRow.flatRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "propertyMarginalRateBps",
      "ref": "$n.propBandRow.marginalRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "propertyBaseFloor",
      "ref": "$n.propBandRow.baseFloor",
      "type": "money"
    },
    {
      "id": "propertyBaseDuty",
      "ref": "$n.propBandRow.baseDuty",
      "type": "money"
    },
    {
      "id": "propertyNextThreshold",
      "ref": "$n.propBandRow.nextThreshold",
      "type": "money"
    },
    {
      "id": "propertyNextFlatRateBps",
      "ref": "$n.propBandRow.nextFlatRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "propertyEffectiveRateBps",
      "ref": "$n.propEffRateBpsSafe",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "propertyMarginalSaving",
      "ref": "$n.propertyMarginalSaving",
      "type": "money"
    },
    {
      "id": "propertyHeadroomTo4M",
      "ref": "$n.propertyHeadroomTo4M",
      "type": "money"
    },
    {
      "id": "propertyOver4MExtraDuty",
      "ref": "$n.propertyOver4MExtraDuty",
      "type": "money"
    },
    {
      "id": "leasePayingTenths",
      "ref": "$n.payingTenths",
      "type": "integer",
      "unit": "0.1mo"
    },
    {
      "id": "leaseTotalRent",
      "ref": "$n.leaseTotalRent",
      "type": "money"
    },
    {
      "id": "leaseRawAnnualOrTermBase",
      "ref": "$n.leaseRawAnnualRounded",
      "type": "money"
    },
    {
      "id": "leaseRoundedBase",
      "ref": "$n.leaseRoundedBase",
      "type": "money"
    },
    {
      "id": "leaseTierKey",
      "ref": "$n.leaseTierKey",
      "type": "text"
    },
    {
      "id": "leaseRateBps",
      "ref": "$n.leaseRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "leaseBaseDuty",
      "ref": "$n.leaseBaseDuty",
      "type": "money"
    },
    {
      "id": "leaseDuplicateDuty",
      "ref": "$n.leaseDuplicateDuty",
      "type": "money"
    },
    {
      "id": "leaseTotalDuty",
      "ref": "$n.leaseTotalDuty",
      "type": "money"
    },
    {
      "id": "leaseHalfSplitCents",
      "ref": "$n.leaseHalfSplitCents",
      "type": "decimal",
      "scale": 2,
      "unit": "HKD"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "propertyDuty",
          "leaseTotalDuty"
        ]
      },
      {
        "type": "chart"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "property",
      "lease"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "HK-AVD-4M-FLAT-100",
      "HK-AVD-4M1-MARGINAL-101",
      "HK-AVD-4100K-MARGINAL-20100",
      "HK-AVD-4323780-CLIFF-64856",
      "HK-AVD-4500K-FLAT-67500",
      "HK-AVD-8000K-FLAT-240000",
      "HK-AVD-25M-FLAT-1062500",
      "HK-AVD-80M-P2-001-EXACT-3400000",
      "HK-AVD-120M-2025-RULESET",
      "HK-AVD-120M-2026-RULESET",
      "HK-AVD-105M-2026-MARGINAL",
      "HK-LEASE-12M-15K-455",
      "HK-LEASE-24M-RENTFREE-1155",
      "HK-LEASE-12M-ROUND100-301",
      "HK-LEASE-48M-2DUP-3610",
      "HK-LEASE-UNCERTAIN-16K-485",
      "HK-LEASE-55M-10K-FLOAT-1225",
      "HK-LEASE-13M-1293350-FLOAT-77616"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
