# HK Property & Lease Stamp (`hk-stamp-duty`)

**Live App**: https://peterkuo.github.io/hk-stamp-duty/ · **Public Directory**: https://peterkuo.github.io/webApps/

A 100% client-side, offline-capable Hong Kong stamp duty calculator (`HK` region only). Covers both **Property Ad Valorem Stamp Duty (Scale 2)** — including the **HK$100 flat tier up to HK$4,000,000** (effective 26 Feb 2025) and marginal relief bands — and **Tenancy Agreement (Lease) Stamp Duty** (`0.25%` / `0.5%` / `1.0%` by lease term plus `HK$5` per duplicate/counterpart).

> **Disclaimer**: For local estimation reference only — not formal legal, tax, or financial advice. Calculations use Hong Kong Stamp Duty Ordinance (Cap. 117) and Inland Revenue Department (IRD) 2025–2026 official rates (with optional 2026–27 >HK$100M 6.5% residential tier toggle in Help).

## Features

- **Property Stamp Duty (Scale 2)**: Enter any consideration or tap quick HK presets (`HK$4M`, `HK$6M`, `HK$8M`, `HK$12M`) to inspect exact Scale 2 duty, effective rate, marginal relief savings, and the HK$4M cliff on an interactive SVG curve (`HK$1M–HK$15M`).
- **Tenancy / Lease Stamp Duty**: Enter monthly rent, lease term (`≤ 1 yr`, `2 yrs`, `3 yrs`, `> 3 yrs`, or `Uncertain`), rent-free months, and duplicate copies (`HK$5` each) to compute rounded rent base (nearest HK$100), rounded stamp duty (nearest HK$1), and 50/50 landlord–tenant split.
- **100% Local & Offline**: Preferences and inputs remain in `localStorage` on your device. Zero tracking of user inputs, zero external runtime CDN dependencies.
- **Languages**: Supports Traditional Chinese (`zh-TW`, matching `zh-HK` / `zh-MO` / `zh-Hant`) and English (`en`), with unsupported primary browser languages falling back to English.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/hk-stamp-duty/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that works offline without a server.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
