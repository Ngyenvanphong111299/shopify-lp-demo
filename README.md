# Veyra Dewlight — Shopify OS 2.0 paid-traffic landing page

**Message-matched Shopify landing kit for paid social:** Online Store 2.0 sections, `?angle=` hero variants, GA4 + Meta Pixel with shared `event_id`, and a static preview you can ship without a store.

**Author:** Phong Nguyen · Next.js / Shopify / e-commerce freelancer  
**Live demo:** [shopify-lp-demo-phong-nguyens-projects.vercel.app](https://shopify-lp-demo-phong-nguyens-projects.vercel.app)  
**Angle variants:** [`?angle=tired`](https://shopify-lp-demo-phong-nguyens-projects.vercel.app/?angle=tired) · [`?angle=sensitive`](https://shopify-lp-demo-phong-nguyens-projects.vercel.app/?angle=sensitive) · [`?angle=value`](https://shopify-lp-demo-phong-nguyens-projects.vercel.app/?angle=value)

> **Fictional brand.** Veyra, Dewlight Daily Serum, prices, reviews, and copy are invented for portfolio use. Photos are AI-generated. **This kit has not been tested on a real Shopify store** — cart AJAX and Liquid rendering still need a development store for end-to-end verification.

| Desktop (above the fold) | Mobile (above the fold) |
| --- | --- |
| ![Desktop fold](screenshots-v2/desktop-fold.png) | ![Mobile fold](screenshots-v2/mobile-fold.png) |

Full-page captures: [desktop](screenshots-v2/desktop-full.png) · [mobile](screenshots-v2/mobile-full.png)

---

## The problem

Paid Meta / Google traffic often lands on a generic product page. The ad promised one benefit; the page showed another. That mismatch burns click spend: bounce before the offer, weak add-to-cart, and attribution that cannot tell which creative actually drove revenue.

Stores need a **dedicated landing template** that:

1. Matches the ad’s message in the first viewport (`?angle=` / `utm_content`).
2. Guides one path to a bundle offer and checkout.
3. Fires clean GA4 + Meta events with a shared `event_id` for Conversions API de-duplication.
4. Stays editable in the Shopify theme editor (OS 2.0 sections + schema).

---

## What was built

A self-contained Shopify Online Store 2.0 theme kit plus a static HTML preview of the same design system.

### Sections

| Section | Role |
| --- | --- |
| `lp-header` (+ `header-group.json`) | Announcement bar, nav, serif wordmark, live cart count |
| `lp-hero` | Hero image, default headline, CTA; **Ad angle** blocks for message match |
| `lp-trust-bar` | Four trust items with line icons |
| `lp-press` | “As featured in” text marks |
| `lp-benefits` | Split photo + numbered points (benefits / ingredients) |
| `lp-comparison` | Us-vs-typical table (rows as blocks) |
| `lp-reviews` | Review cards, partial-star rating, optional average summary |
| `lp-offer-selector` | Bundle radios, variant select, add-to-cart, redirect mode |
| `lp-faq` | Accordion + FAQPage JSON-LD |
| `lp-sticky-atc` | Mobile sticky add-to-cart after the hero exits view |
| `lp-footer` (+ `footer-group.json`) | Footer |

**Templates:** `product.landing.json` (primary), `page.landing-serum.json` (page + product picker), plus standalone `product.json` / `page.json` / `index.json` so the theme boots alone.

### Ad-angle variants (message match)

Hero **Ad angle** blocks map a key → headline / subheadline / offer chip / optional bundle preselect.

| Key | Intent |
| --- | --- |
| `tired` | Morning glow / busy routine |
| `sensitive` | Gentle, fragrance-free |
| `value` | Stock-up; preselects the 3-pack |

URL: `…/products/dewlight?angle=tired&utm_source=meta&utm_medium=paid&utm_campaign=…&utm_content=tired`  
`?angle=` wins; if absent, `utm_content` is used. Unknown / missing → default copy. `lp.js` swaps copy from inline JSON at parse time (no layout shift) and stores the angle on cart attributes for revenue-by-angle reporting.

### Tracking hooks

`snippets/tracking.liquid` exposes `window.LPTrack`:

| Event | When | GA4 | Meta |
| --- | --- | --- | --- |
| `view_item` | page load | `view_item` | `ViewContent` |
| `add_to_cart` | after `/cart/add.js` succeeds | `add_to_cart` | `AddToCart` |
| `begin_checkout` | before checkout redirect | `begin_checkout` | `InitiateCheckout` |

- Fresh `event_id` per event → `dataLayer`, GA4 param, Meta `{eventID}` (same ID required on CAPI for de-dupe).
- Last-touch UTMs + click IDs (`utm_*`, `fbclid`, `gclid`, `ttclid`) in `localStorage`, written to **cart attributes** with `/cart/update.js` along with `landing_angle`, `begin_checkout_event_id`, `_fbp`, `_fbc`.
- Debug mode (theme setting, default on): console `[LP track]` only unless Pixel / GA4 IDs are set.
- **Server-side CAPI is not included** (needs a Pixel access token on a server). Prefer Shopify’s Facebook & Instagram channel “Maximum” sharing, server-side GTM / Stape, or an `orders/create` webhook — and avoid double-firing browser pixels.

---

## Architecture

```
preview/          Static build deployed to Vercel (inline critical CSS, WebP, self-hosted fonts)
theme/            Shopify OS 2.0 theme (layout, config, sections, snippets, templates, assets)
shared/           Single CSS source (lp.css), index.template.html, build_preview.py
src-img/          Source photos (AI-generated); optimized WebP lives in preview/img/
screenshots-v2/   Desktop + mobile fold / full captures of the live preview
reports/          Lighthouse mobile JSON + HTML
scripts/          theme-check runner used by CI
```

**Design system:** warm cream / clay palette; Fraunces (display) + Figtree (body), self-hosted variable woff2, `font-display: swap`, preload. One button, one card style, one radius scale. Hover micro-interactions and a once-on-load hero entrance. Edit `shared/lp.css` or `shared/index.template.html`, then rebuild the preview and copy CSS into the theme:

```bash
python3 shared/build_preview.py
cp shared/lp.css theme/assets/lp.css
```

---

## How to run the preview build

```bash
# from repo root
python3 shared/build_preview.py
# → writes preview/index.html (CSS inlined, <picture> blocks expanded)

# optional local static server
npx --yes serve preview
```

The live Vercel deployment serves `preview/` (see `preview/vercel.json`).

---

## How to install into a Shopify theme

You need a free [Shopify development store](https://partners.shopify.com).

### Option A — stand-alone theme (fastest)

```bash
npm i -g @shopify/cli
cd theme
shopify theme dev --store YOUR-STORE.myshopify.com
# or: shopify theme push --unpublished --store YOUR-STORE.myshopify.com
```

Or zip `theme/` and upload via Online Store → Themes → Add theme → Upload zip.

### Option B — drop the landing kit into an existing theme (e.g. Dawn)

Copy into the target theme:

- `sections/lp-*.liquid`
- `sections/header-group.json` / `footer-group.json` (skip if you keep your header/footer)
- `snippets/tracking.liquid`, `snippets/icon.liquid`
- `assets/lp.css`, `assets/lp.js`, font woff2 files
- `templates/product.landing.json`, `templates/page.landing-serum.json`
- “Tracking” + “Landing page style” groups from `config/settings_schema.json`

In `layout/theme.liquid` `<head>`: `{% render 'tracking' %}` and `{{ 'lp.css' | asset_url | stylesheet_tag }}`. Before `</body>`: `<script src="{{ 'lp.js' | asset_url }}" defer></script>`.

### Wire-up steps

1. Create a product (e.g. handle `dewlight-daily-serum`) with image + price.
2. Product → Theme template → **product.landing** → Save.
3. Customize theme → edit every block (headline, offers, FAQ…).
4. Theme settings → **Tracking**: Meta Pixel ID + GA4 ID (leave empty while testing). Keep **Debug mode** on until launch.
5. Optional: Pages → template `page.landing-serum` if you prefer a page URL.

**Checkout discounts:** the offer selector’s % off is **display only**. Match it with an automatic discount or a discount code on the bundle block (`/discount/CODE?redirect=/checkout`).

---

## Performance

**Method (this run):** Lighthouse CLI **12.4.0**, mobile form factor, simulated Slow 4G + CPU throttling (`--throttling-method=simulate`), headless Chrome, against the live preview URL on **2026-12-03**. Report: [`reports/lighthouse-mobile-this-run.report.json`](reports/lighthouse-mobile-this-run.report.json) (+ HTML sibling).

| Category | Score |
| --- | --- |
| Performance | **100** |
| Accessibility | **100** |
| Best Practices | **100** |
| SEO | **63** |

| Metric | Value |
| --- | --- |
| First Contentful Paint | 0.9 s |
| Largest Contentful Paint | 1.4 s |
| Total Blocking Time | 0 ms |
| Cumulative Layout Shift | 0 |
| Speed Index | 0.9 s |
| Time to Interactive | 1.4 s |

SEO 63 on `*.vercel.app` is expected: Vercel sends `X-Robots-Tag: noindex` on this demo host (intentional for a fictional brand).

**Earlier same-day mobile runs** (also live URL, simulated mobile; [`reports/lighthouse-v2-mobile-run*.report.json`](reports/), fetchTime ~2026-12-03T03:56–03:57Z): Performance **100 / 100 / 99**, Accessibility 100, Best Practices 100, SEO 63; LCP 1.4–1.5 s; TBT 0 ms; CLS 0.

**Preview build tactics:** ~14 KB inline critical CSS, ~3 KB inline script, no libraries / no third-party requests by default; WebP `srcset`/`sizes` with explicit width/height; hero `fetchpriority="high"`; other images lazy; two preloaded self-hosted woff2 (~57 KB). Theme: one CSS + one deferred JS; Shopify `image_tag` srcset; fonts via `preload_tag`; third-party scripts only when IDs are set.

---

## Limitations

- **Not tested on a real Shopify store.** Preview proves design and front-end behavior; Liquid, `/cart/add.js`, `/cart/update.js`, and checkout need a development store.
- Bundle discount UI is display-only until you configure Shopify discounts.
- Meta Conversions API is not implemented server-side.
- Press logos / review counts are fictional — replace before any real campaign.
- Stand-alone theme is a landing kit, not a full catalog theme (collections, search, account, etc. are minimal).

---

## Next steps

1. Push `theme/` to a development store and walk the full add-to-cart → checkout path.
2. Wire real product media, prices, and legal copy; turn debug tracking off for launch.
3. Add CAPI (or Maximum data sharing) using the cart-attribute `event_id`s.
4. Run a controlled angle test: two ad sets, different `?angle=` keys, compare `landing_angle` on orders.
5. Optional A/B: duplicate `product.landing` as `product.landing-b` and split traffic (Intelligems / native template tests).

---

## Local checks & CI

```bash
npm ci
npm run theme-check      # @shopify/theme-check-node + .theme-check.yml → 0 offenses
npm run build:preview    # regenerates preview/index.html
```

GitHub Actions (`.github/workflows/ci.yml`) runs the same theme check and preview build on push / pull request.

---

## License

MIT — see [LICENSE](LICENSE).
