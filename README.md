# Shopify OS 2.0 landing page demo

**Demo by Phong N.** — a portfolio sample for a Shopify landing-page role.

[Live preview](https://shopify-lp-demo-phong-nguyens-projects.vercel.app) · Online Store 2.0 sections · message-match by ad angle · GA4 + Meta Pixel with a shared `event_id` · UTM capture into cart attributes

> **This is a fictional demo.** Everything here is fictional: the brand (Veyra), the product (Dewlight Daily Serum), prices, reviews, and copy are invented. No client work or real results are shown.

```
preview/        static page (inline critical CSS, self-hosted fonts, WebP photos) deployed to Vercel
theme/          Shopify theme files (layout, config, sections, snippets, templates, assets)
shared/         lp.css (single source for preview + theme), index.template.html, build_preview.py
src-img/        original photos (AI-generated, fictional product); preview/img has the optimized WebP
reports/        Lighthouse mobile reports (JSON + HTML)
screenshots-v2/ desktop + mobile screenshots of the live preview
```

**Design (v2).** Warm cream/clay palette, Fraunces (serif display) + Figtree (text), both self-hosted variable fonts (SIL OFL) with `font-display: swap` and preload. Layout, one-system rules (one button, one card style, one radius scale), real photography instead of drawn art, hover micro-interactions (button step/press, 2px card lift, 1.03 photo zoom, drawn underlines) and a once-on-load hero entrance follow the open-source *taste-skill* guidance. Run `python3 shared/build_preview.py` after editing `shared/lp.css` or `shared/index.template.html`, and copy `shared/lp.css` to `theme/assets/lp.css`.

**Photos.** The 8 photos in `preview/img` were generated for this fictional brand (no real product, person, or client). Replace them with real photography on a live store.

## 1. Install in a dev store

You need a free dev store: <https://partners.shopify.com> → Stores → Add store → Development store.

**Option A — as its own theme (quickest)**
```bash
npm i -g @shopify/cli
cd theme
shopify theme dev --store YOUR-STORE.myshopify.com     # live preview with hot reload
# or: shopify theme push --unpublished --store YOUR-STORE.myshopify.com
```
Or zip the `theme/` folder and upload it in Online Store → Themes → Add theme → Upload zip.

**Option B — add the landing kit to an existing theme (e.g. Dawn)**
Copy these into the theme (Dawn already has `layout/theme.liquid`; add the lines shown in step 4 to it):
`sections/lp-*.liquid`, `sections/header-group.json` (skip if you keep your header), `snippets/tracking.liquid`, `assets/lp.css`, `assets/lp.js`, `templates/product.landing.json`, `templates/page.landing-serum.json`, and the "Tracking" + "Landing page style" groups from `config/settings_schema.json`.

**Steps**
1. Create a product (e.g. handle `dewlight-daily-serum`) with an image and price.
2. Products → your product → Theme template → **product.landing** → Save.
3. Customize theme → open that template: every block is editable (headline, offer chip, bundles, FAQ…).
4. For Option B add to `<head>`: `{% render 'tracking' %}`, `{{ 'lp.css' | asset_url | stylesheet_tag }}`, and before `</body>`: `<script src="{{ 'lp.js' | asset_url }}" defer></script>`.
5. Theme settings → **Tracking**: paste your Meta Pixel ID and GA4 ID (leave empty while testing: debug mode only logs to the console). Keep **Debug mode** on until launch.
6. Online Store → Pages → create a page with template `page.landing-serum` if you prefer a page over a product URL (it uses a product picked in the sections).

## 2. Sections (all have `{% schema %}` settings, blocks, and presets)

| File | What it does |
|---|---|
| `lp-hero` | Hero image, default headline (ad angle), subheadline, offer chip, CTA. **"Ad angle" blocks** = message-match variants |
| `lp-trust-bar` | Four trust items with line icons (blocks) |
| `lp-press` | "As featured in" text marks (only list real press) |
| `lp-benefits` | Split section: photo + numbered points (used for benefits and ingredients; photo side and tinted band are settings) |
| `lp-comparison` | Us-vs-typical table (rows are blocks) |
| `lp-reviews` | Review cards with customer photo, partial-star rating, tag line, optional average-score summary |
| `lp-offer-selector` | Bundle photo + radio cards (qty, display discount, per-bottle price, "Most popular" badge, optional discount code), variant select, add-to-cart, then checkout/cart/stay |
| `lp-faq` | Photo + `<details>` accordion + FAQPage JSON-LD |
| `lp-sticky-atc` | Sticky add-to-cart on mobile after the hero scrolls away |
| `lp-header` / `header-group.json` | Announcement bar, nav links, serif wordmark, live cart count |
| `lp-footer` / `footer-group.json` | Footer |

Templates: `product.landing.json` (primary) and `page.landing-serum.json` (page version, product chosen in section settings). `product.json` is a copy so the theme works standalone.

## 3. Message match (ad angle → landing page)

1. In the **Hero** section add one **Ad angle** block per ad concept: give it a key (`tired`, `sensitive`, `value`…), a headline, subheadline, offer chip, and optionally the bundle to preselect.
2. Point the ad's URL at the page with the same key:
   `https://yourstore.com/products/dewlight?angle=tired&utm_source=meta&utm_medium=paid&utm_campaign=spring&utm_content=tired`
   (`?angle=` wins; if absent, `utm_content` is used. Unknown/missing key → default copy.)
3. `lp.js` swaps headline, subheadline, and chip **before first paint** (inline JSON read at parse time, no layout shift) and stores the angle in the cart attributes so you can report revenue per angle.

Live example: `…/?angle=tired`, `?angle=sensitive`, `?angle=value` (value preselects the 3-pack).

## 4. Tracking

`snippets/tracking.liquid` exposes `window.LPTrack`:

| Event | When | GA4 | Meta |
|---|---|---|---|
| `view_item` | page load | `view_item` | `ViewContent` |
| `add_to_cart` | after `/cart/add.js` succeeds | `add_to_cart` | `AddToCart` |
| `begin_checkout` | right before redirecting to checkout | `begin_checkout` | `InitiateCheckout` |

* Every event gets a fresh `event_id` which is pushed to `dataLayer`, sent to GA4 as a parameter and to Meta as `{eventID}`. A server-side (CAPI) call for the same action must send the **same** `event_id` + `event_name` so Meta de-duplicates.
* UTM params and click IDs (`utm_*`, `fbclid`, `gclid`, `ttclid`) are kept in `localStorage` (last paid touch) and written to **cart attributes** with `/cart/update.js`, together with `landing_angle`, `begin_checkout_event_id`, `_fbp`, `_fbc`. They show up on the order as "Additional details" / `note_attributes` and are available to Flow, webhooks, and server-side tooling.
* **Debug mode** (theme setting, default on): each event is logged as `[LP track] …` in the browser console and nothing is sent unless a Pixel/GA4 ID is set.
* **Server-side CAPI is not included** (it needs your Pixel ID + access token on a server). Options: Shopify's Facebook & Instagram channel with "Maximum" data sharing; Stape / server-side GTM; or a small webhook on `orders/create` that reads the cart attributes above and posts to Meta's Conversions API. **Avoid double counting:** if the Shopify channel already installs the pixel, leave the Pixel ID field empty and only use this snippet for UTM capture and the GA4 side, or turn the channel's browser events off.
* `item_id` is the variant ID. If your Meta catalog uses a different ID format, adjust it in `sections/lp-hero.liquid` (`data-lp-product` JSON).

## 5. A/B testing

* **Shopify-native / Intelligems:** duplicate `product.landing` as `product.landing-b`, change the hero angle or bundle order, and split traffic between the templates (Intelligems template tests work on alternate templates; Shopify's native tests work on theme/template).
* **No tool:** run two ad sets with different `?angle=` keys; compare revenue by `landing_angle` from the order attributes.
* Keep each test to one variable (headline, offer, or default bundle) and let it reach a meaningful sample before calling a winner.

## 6. Bundle prices at checkout

The selector's discount is **display only**. Make checkout match by creating an automatic discount (Buy X, get Y% off) in Shopify admin, or add a discount code on the bundle block (the button sends buyers to `/discount/CODE?redirect=/checkout`).

## 7. Performance notes

* Preview: inline critical CSS (~14 KB), ~3 KB inline script, no libraries, no third-party requests; WebP photos with `srcset`/`sizes`, explicit width/height (CLS ~0), hero preloaded with `fetchpriority="high"`, other photos lazy; two preloaded self-hosted woff2 fonts (about 57 KB).
* Theme: one CSS file and one deferred JS file; hero image uses Shopify's `image_tag` with `srcset` and `fetchpriority="high"`, other images lazy; fonts preloaded with `preload_tag`; third-party scripts load only if an ID is set.

## 8. Lighthouse (mobile, simulated Slow 4G + 4x CPU)

Live preview, 3 runs: Performance 100 / 100 / 99, Accessibility 100, Best Practices 100, CLS 0, TBT 0 ms, LCP 1.4 to 1.5 s. SEO shows 63 on `*.vercel.app` only because Vercel sends `X-Robots-Tag: noindex` there (wanted for a fictional demo); it is 100 locally. Reports are in `reports/`.

## 9. Checks run

* `@shopify/theme-check-node` (recommended config): 0 offenses. All section schemas and JSON templates parse.
* taste-skill `copy-lint`: 0 FAIL on the preview.
* Not yet run on a real Shopify store: the cart AJAX calls (`/cart/add.js`, `/cart/update.js`, `/cart/clear.js`) and the Liquid rendering need a dev store to test end-to-end.
