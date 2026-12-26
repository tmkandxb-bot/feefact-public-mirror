/* PhotoAnim standalone async funnel tracker (outside checkout & payment flows).
   Never modifies checkout requests, payment state, or pricing. All errors are silently swallowed. */
(function () {
  'use strict';
  var SOURCE_KEY = 'photoanim.firstTouchSource';

  function sliceCodePoints(val, maxLen) {
    if (typeof val !== 'string') return null;
    var trimmed = val.trim();
    if (!trimmed) return null;
    return Array.from(trimmed).slice(0, maxLen).join('');
  }

  function parseQueryParam(search, key) {
    if (!search || typeof search !== 'string') return null;
    var q = search.charAt(0) === '?' ? search.slice(1) : search;
    var parts = q.split('&');
    for (var i = 0; i < parts.length; i++) {
      var eq = parts[i].indexOf('=');
      var k = eq >= 0 ? parts[i].slice(0, eq) : parts[i];
      if (k === key) {
        try {
          var raw = decodeURIComponent((eq >= 0 ? parts[i].slice(eq + 1) : '').replace(/\+/g, ' '));
          return sliceCodePoints(raw, 128);
        } catch (e) {
          return null;
        }
      }
    }
    return null;
  }

  function referrerOrigin(raw) {
    if (!raw || typeof raw !== 'string') return null;
    try {
      var u = new URL(raw);
      if (u.protocol === 'http:' || u.protocol === 'https:') return sliceCodePoints(u.origin, 256);
    } catch (e) {}
    return null;
  }

  function cleanLandingPage(pathname, search) {
    var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
    var kept = [];
    for (var i = 0; i < keys.length; i++) {
      var val = parseQueryParam(search, keys[i]);
      if (val) {
        try { kept.push(keys[i] + '=' + encodeURIComponent(val)); } catch (e) {}
      }
    }
    var p = (pathname || '/').split('?')[0].split('#')[0];
    return sliceCodePoints(kept.length ? (p + '?' + kept.join('&')) : p, 512) || '/';
  }

  function getFirstTouchSource() {
    var existing = null;
    try { existing = JSON.parse(localStorage.getItem(SOURCE_KEY) || 'null'); } catch (e) {}
    var loc = (typeof location !== 'undefined' && location) ? location : {};
    var search = typeof loc.search === 'string' ? loc.search : '';
    var pathname = typeof loc.pathname === 'string' ? loc.pathname : '/';
    var current = {
      referrer: referrerOrigin(typeof document !== 'undefined' ? document.referrer : ''),
      utm_source: parseQueryParam(search, 'utm_source'),
      utm_medium: parseQueryParam(search, 'utm_medium'),
      utm_campaign: parseQueryParam(search, 'utm_campaign'),
      utm_content: parseQueryParam(search, 'utm_content'),
      utm_term: parseQueryParam(search, 'utm_term'),
      landing_page: cleanLandingPage(pathname, search)
    };
    if (!existing || typeof existing !== 'object') {
      existing = current;
      try { localStorage.setItem(SOURCE_KEY, JSON.stringify(existing)); } catch (e) {}
    } else if (!existing.utm_source && current.utm_source) {
      existing.utm_source = current.utm_source;
      existing.utm_medium = existing.utm_medium || current.utm_medium;
      existing.utm_campaign = existing.utm_campaign || current.utm_campaign;
      existing.utm_content = existing.utm_content || current.utm_content;
      existing.utm_term = existing.utm_term || current.utm_term;
      try { localStorage.setItem(SOURCE_KEY, JSON.stringify(existing)); } catch (e) {}
    }
    return existing;
  }

  function sendAsync(payload) {
    var body;
    try { body = JSON.stringify(payload); } catch (e) { return; }
    try {
      if (typeof navigator !== 'undefined' && navigator && typeof navigator.sendBeacon === 'function' && typeof Blob === 'function') {
        var sent = navigator.sendBeacon('/api/event', new Blob([body], { type: 'application/json' }));
        if (sent) return;
      }
    } catch (e) {}
    try {
      if (typeof fetch === 'function') {
        var p = fetch('/api/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: body,
          keepalive: true
        });
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
    } catch (e) {}
  }

  function trackFunnelEvent(eventName, meta) {
    try {
      var loc = (typeof location !== 'undefined' && location) ? location : {};
      var pagePath = typeof loc.pathname === 'string' ? sliceCodePoints(loc.pathname.split('?')[0].split('#')[0], 512) || '/' : '/';
      var schedule = typeof setTimeout === 'function' ? setTimeout : function (fn) { fn(); };
      schedule(function () {
        try {
          var payload = {
            event: eventName,
            page_path: pagePath,
            source: getFirstTouchSource()
          };
          if (meta && typeof meta === 'object') payload.meta = meta;
          sendAsync(payload);
        } catch (e) {}
      }, 0);
    } catch (e) {}
  }

  function closest(target, selector) {
    if (!target) return null;
    if (typeof target.closest === 'function') return target.closest(selector);
    return null;
  }

  function bind() {
    trackFunnelEvent('visit');
    if (typeof document === 'undefined' || !document.addEventListener) return;
    document.addEventListener('click', function (e) {
      try {
        var t = e && e.target;
        if (!t) return;
        var planBtn = closest(t, '[data-checkout-plan], [data-pricing-plan]');
        if (planBtn) {
          var plan = planBtn.getAttribute('data-checkout-plan') || planBtn.getAttribute('data-pricing-plan');
          trackFunnelEvent('checkout_click', plan ? { plan: plan } : undefined);
          return;
        }
        if (closest(t, '#convert-btn')) {
          trackFunnelEvent('tool_use', { tool: 'image_to_prompt' });
          return;
        }
        if (closest(t, '#opt-run-btn')) {
          trackFunnelEvent('tool_use', { tool: 'prompt_optimizer' });
          return;
        }
        if (closest(t, '#builder-copy-btn, #builder-example-btn')) {
          trackFunnelEvent('tool_use', { tool: 'prompt_builder' });
        }
      } catch (err) {}
    }, { passive: true });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bind);
    } else {
      bind();
    }
  }
})();
