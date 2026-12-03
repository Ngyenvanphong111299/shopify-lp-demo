/* lp.js — message match, bundle selector, add-to-cart, sticky bar, tracking calls.
   Depends on window.LPTrack (snippets/tracking.liquid). No libraries. */
(function () {
  'use strict';
  var T = window.LPTrack || { track: function () {}, cartAttributes: function () { return {}; }, angle: 'default', currency: 'USD' };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var hero = $('[data-lp-hero]'), offer = $('[data-lp-offer]');

  /* ---------- 1. Message match: swap copy by ?angle= / utm_content= ---------- */
  var angles = {};
  var aEl = $('[data-lp-angles]');
  try { angles = aEl ? JSON.parse(aEl.textContent) : {}; } catch (e) {}
  var a = angles[T.angle];
  if (a && hero) {
    if (a.h) { var h = $('[data-lp-h1]'); if (h) h.textContent = a.h; document.title = a.h + ' – ' + (document.title.split(' – ').pop()); }
    if (a.s) { var s = $('[data-lp-sub]'); if (s) s.textContent = a.s; }
    if (a.c) { var c = $('[data-lp-chip]'); if (c) c.textContent = a.c; }
    if (a.b) { var r = offer && offer.querySelector('input[name="bundle"][value="' + a.b + '"]'); if (r) r.checked = true; }
  }

  /* ---------- 2. Product + current selection ---------- */
  var pEl = $('[data-lp-product]'), prod = null;
  try { prod = pEl ? JSON.parse(pEl.textContent) : null; } catch (e) {}
  var variantEl = $('[data-lp-variant]');
  function variantId() { return variantEl ? variantEl.value : (prod && prod.variant_id); }
  function unitPrice() {
    var o = variantEl && variantEl.options ? variantEl.options[variantEl.selectedIndex] : variantEl;
    var cents = o && o.getAttribute('data-price');
    return cents ? Number(cents) / 100 : (prod ? prod.price : 0);
  }
  function selected() {
    var r = offer && offer.querySelector('input[name="bundle"]:checked');
    var qty = r ? Number(r.getAttribute('data-qty')) : 1, pct = r ? Number(r.getAttribute('data-pct')) : 0;
    return { qty: qty, pct: pct, code: r ? r.getAttribute('data-code') : '', total: +(unitPrice() * qty * (1 - pct / 100)).toFixed(2) };
  }
  function fmt(n) {
    try { return new Intl.NumberFormat(document.documentElement.lang || undefined, { style: 'currency', currency: (offer && offer.dataset.currency) || T.currency, minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n); }
    catch (e) { return n.toFixed(2); }
  }
  function paint() {
    var sel = selected(), tot = $('[data-lp-total]');
    if (tot) tot.textContent = fmt(sel.total);
    var sn = $('[data-lp-sticky-name]'), sp = $('[data-lp-sticky-price]');
    if (sn && prod) sn.textContent = prod.item_name + ' · ' + sel.qty + (sel.qty > 1 ? ' bottles' : ' bottle');
    if (sp) sp.textContent = fmt(sel.total);
    /* refresh per-bundle prices when the variant changes */
    if (offer) offer.querySelectorAll('input[name="bundle"]').forEach(function (inp) {
      var q = Number(inp.getAttribute('data-qty')), pc = Number(inp.getAttribute('data-pct')), full = unitPrice() * q;
      var cell = inp.closest('label').querySelector('[data-lp-price]');
      var now = full * (1 - pc / 100);
      if (cell) cell.innerHTML = fmt(now) + (pc > 0 ? '<s>' + fmt(full) + '</s>' : '') + (q > 1 ? '<small>' + fmt(now / q) + ' each</small>' : '');
    });
  }
  if (offer) offer.addEventListener('change', paint);
  paint();

  /* ---------- 3. view_item once per page load ---------- */
  if (prod) T.track('view_item', { item_id: prod.item_id, item_name: prod.item_name, price: prod.price, quantity: 1, variant_id: prod.variant_id });

  /* ---------- 4. Add to cart ---------- */
  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { if (!r.ok) return r.json().then(function (j) { throw new Error(j.description || j.message || 'Request failed'); }); return r.json(); });
  }
  var busy = false;
  function msg(t) { var m = $('[data-lp-msg]'); if (m) { m.textContent = t; m.hidden = !t; } }
  function addToCart() {
    if (busy || !prod) return;
    busy = true; msg('');
    var sel = selected(), mode = offer ? offer.dataset.redirect : 'checkout';
    var pre = offer && offer.dataset.replaceCart === 'true' ? post('/cart/clear.js') : Promise.resolve();
    pre.then(function () {
      return post('/cart/add.js', { items: [{ id: Number(variantId()), quantity: sel.qty, properties: { _lp_bundle: sel.qty + 'x', _lp_angle: T.angle } }] });
    }).then(function () {
      T.track('add_to_cart', { item_id: prod.item_id, item_name: prod.item_name, price: sel.total / sel.qty, quantity: sel.qty, variant_id: variantId() });
      var beginId = null;
      if (mode === 'checkout') {
        beginId = T.track('begin_checkout', { item_id: prod.item_id, item_name: prod.item_name, price: sel.total / sel.qty, quantity: sel.qty, variant_id: variantId() });
      }
      /* UTM + angle + event_id -> cart attributes (they end up on the order for attribution and CAPI matching) */
      return post('/cart/update.js', { attributes: T.cartAttributes(beginId) }).then(function (cartJson) {
        var cc = $('[data-lp-cart-count]'); if (cc && cartJson) { cc.textContent = cartJson.item_count; cc.classList.add('on'); cc.classList.remove('bump'); void cc.offsetWidth; cc.classList.add('bump'); }
        if (T.debug) console.log('[LP] cart attributes saved', T.cartAttributes(beginId));
        if (mode === 'checkout') {
          location.href = sel.code ? '/discount/' + encodeURIComponent(sel.code) + '?redirect=' + encodeURIComponent('/checkout') : '/checkout';
        } else if (mode === 'cart') {
          location.href = '/cart';
        } else {
          var t = $('[data-lp-toast]'); if (t) { t.classList.add('on'); setTimeout(function () { t.classList.remove('on'); }, 5000); }
          busy = false;
        }
      });
    }).catch(function (e) { busy = false; msg(e.message || 'Could not add to cart'); });
  }
  var b1 = $('[data-lp-atc]'), b2 = $('[data-lp-atc-sticky]');
  if (b1) b1.addEventListener('click', addToCart);
  if (b2) b2.addEventListener('click', addToCart);

  /* ---------- 5. Sticky bar after hero leaves viewport ---------- */
  var st = $('[data-lp-sticky]');
  if (st && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      var gone = !e[0].isIntersecting && e[0].boundingClientRect.top < 0;
      st.classList.toggle('on', gone); st.setAttribute('aria-hidden', String(!gone));
      if (b2) b2.tabIndex = gone ? 0 : -1;
    }).observe(hero);
  }
})();
