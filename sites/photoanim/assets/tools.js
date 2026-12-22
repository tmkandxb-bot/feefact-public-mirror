/* PhotoAnim — Shared client logic for:
   - /image-prompt-generator/ (structured prompt builder)
   - /ai-prompt-optimizer/ (prompt optimizer)
   - /pricing/ (Waffo checkout & credit code restore)
   - /payment-success/ (order status polling & credit code delivery) */
(function () {
  'use strict';

  var STORAGE_CODE = 'photoanim.creditCode';
  var STORAGE_ORDERS = 'photoanim.orders';
  var STORAGE_PENDING_OPT = 'photoanim.pendingOptimize';

  function qs(id) { return document.getElementById(id); }

  function copyText(text, btn) {
    if (!text) return;
    var done = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = 'Copied';
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(done);
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      done();
    }
  }

  /* -------------------------------------------------------
     1. /image-prompt-generator/ — Structured Prompt Builder
     ------------------------------------------------------- */
  function initBuilder() {
    var root = qs('builder-app');
    if (!root) return;

    var bSubject = qs('b-subject');
    var bSetting = qs('b-setting');
    var bStyle = qs('b-style');
    var bLighting = qs('b-lighting');
    var bCamera = qs('b-camera');
    var bAr = qs('b-ar');
    var bMood = qs('b-mood');
    var bAvoid = qs('b-avoid');
    var out = qs('builder-output');
    var countEl = qs('builder-count');
    var copyBtn = qs('builder-copy-btn');
    var optLink = qs('builder-opt-link');
    var exampleBtn = qs('builder-example-btn');

    var activeFmt = 'general';

    function buildPrompt() {
      var subject = (bSubject.value || '').trim() || 'artisan ceramicist shaping a stoneware vase on a pottery wheel';
      var setting = (bSetting.value || '').trim() || 'sunlit minimalist studio with wooden shelves and raw clay tools';
      var style = bStyle.value;
      var lighting = bLighting.value;
      var camera = bCamera.value;
      var ar = bAr.value;
      var mood = (bMood.value || '').trim() || 'warm earthy palette, authentic tactile textures';
      var avoid = (bAvoid.value || '').trim();

      var prompt = '';
      if (activeFmt === 'midjourney') {
        prompt = [subject, setting, style, lighting, camera, mood].filter(Boolean).join(', ') + ' --ar ' + ar + ' --stylize 150';
        if (avoid) prompt += ' --no ' + avoid;
      } else if (activeFmt === 'flux') {
        prompt = 'A ' + style + ' capturing ' + subject + ' in ' + setting + '. Illuminated by ' + lighting + ', framed with ' + camera + ' (' + ar + ' composition). ' + mood + '.';
        if (avoid) prompt += ' Keep the frame completely free of ' + avoid + '.';
      } else if (activeFmt === 'nano_banana') {
        prompt = 'Create a ' + style + ' of ' + subject + ' set in ' + setting + '. Camera & framing: ' + camera + ' (' + ar + '). Lighting: ' + lighting + '. Color & mood: ' + mood + '.';
        if (avoid) prompt += ' Avoid: ' + avoid + '.';
      } else {
        prompt = [subject + ' in ' + setting, style, lighting, camera, mood, 'aspect ratio ' + ar].filter(Boolean).join(', ') + '.';
        if (avoid) prompt += ' Avoid: ' + avoid + '.';
      }

      out.textContent = prompt;
      countEl.textContent = prompt.length + ' characters';
      optLink.href = '/ai-prompt-optimizer/';
    }

    optLink.addEventListener('click', function () {
      try {
        sessionStorage.setItem(STORAGE_PENDING_OPT, JSON.stringify({
          prompt: out.textContent || '',
          format: activeFmt,
          ar: bAr.value
        }));
      } catch (e) {}
    });

    document.querySelectorAll('[data-bformat]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        activeFmt = tab.getAttribute('data-bformat');
        document.querySelectorAll('[data-bformat]').forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        buildPrompt();
      });
    });

    [bSubject, bSetting, bStyle, bLighting, bCamera, bAr, bMood, bAvoid].forEach(function (el) {
      el.addEventListener('input', buildPrompt);
      el.addEventListener('change', buildPrompt);
    });

    copyBtn.addEventListener('click', function () {
      copyText(out.textContent || '', copyBtn);
    });

    exampleBtn.addEventListener('click', function () {
      bSubject.value = 'artisan baker dusting freshly scored sourdough loaves with flour';
      bSetting.value = 'rustic brick bakery kitchen at dawn, weathered oak workbench';
      bStyle.value = 'documentary 35mm film photograph';
      bLighting.value = 'soft natural morning window light';
      bCamera.value = '50mm lens, shallow depth of field, eye-level medium shot';
      bAr.value = '4:5';
      bMood.value = 'warm wheat tones, flour dust catching light, calm authentic atmosphere';
      bAvoid.value = 'text, watermark, plastic sheen';
      buildPrompt();
    });

    buildPrompt();
  }

  /* -------------------------------------------------------
     2. /ai-prompt-optimizer/ — Prompt Optimizer
     ------------------------------------------------------- */
  function initOptimizer() {
    var root = qs('optimizer-app');
    if (!root) return;

    var inputEl = qs('opt-input');
    var formatEl = qs('opt-format');
    var detailEl = qs('opt-detail');
    var lightEl = qs('opt-light');
    var arEl = qs('opt-ar');
    var runBtn = qs('opt-run-btn');
    var sampleBtn = qs('opt-sample-btn');
    var outEl = qs('opt-output');
    var statsEl = qs('opt-stats');
    var countEl = qs('opt-count');
    var copyBtn = qs('opt-copy-btn');
    var notesEl = qs('opt-notes');

    var FILLER_RE = /^(please\s+)?(can you\s+)?(create|generate|make|draw|render|give me|show me)\s+(an?\s+|the\s+)?(image|picture|photo|photograph|illustration|art)\s+of\s+/i;
    var BLOAT_TERMS = [
      /\b(ultra|hyper)\s*-?\s*realistic\b/gi,
      /\bphotorealistic\b/gi,
      /\b(4k|8k|16k|uhd|hdr)\b/gi,
      /\bmasterpiece\b/gi,
      /\bbest quality\b/gi,
      /\bhigh quality\b/gi,
      /\btrending on artstation\b/gi,
      /\bunreal engine\s*\d*\b/gi,
      /\boctane render\b/gi,
      /\baward\s*-?\s*winning\b/gi
    ];

    function runOptimize() {
      var raw = (inputEl.value || '').trim();
      if (!raw) {
        outEl.innerHTML = '<span class="output-placeholder">Enter a draft prompt on the left to optimize it.</span>';
        copyBtn.disabled = true;
        countEl.textContent = '0 characters';
        statsEl.textContent = 'Waiting for input';
        return;
      }

      var changes = [];
      var cleaned = raw.replace(/\s+/g, ' ');
      var avoid = '';

      // Extract & strip existing model flags / trailing aspect ratio or avoid clauses
      var noMatch = cleaned.match(/\s*--no\s+(.+?)(?=\s+--[a-z]+\b|$)/i);
      if (noMatch) {
        avoid = noMatch[1].trim().replace(/[.]+$/, '');
        cleaned = cleaned.replace(noMatch[0], '');
        changes.push('normalized --no clause');
      }
      var avoidMatch = cleaned.match(/\s*(?:Avoid:\s*|Keep the frame completely free of\s+)(.+?)\.?\s*$/i);
      if (avoidMatch) {
        if (!avoid) avoid = avoidMatch[1].trim();
        cleaned = cleaned.replace(avoidMatch[0], '');
      }
      if (/\s--(?:ar|stylize|s|v|q)\s+\S+/i.test(cleaned)) {
        cleaned = cleaned.replace(/\s*--(?:ar|stylize|s|v|q)\s+\S+/gi, '');
        changes.push('deduplicated model parameters');
      }
      if (/\(\s*\d+:\d+\s*(?:aspect ratio|composition)?\s*\)|,?\s*aspect ratio\s+\d+:\d+/i.test(cleaned)) {
        cleaned = cleaned.replace(/\s*\(\s*\d+:\d+\s*(?:aspect ratio|composition)?\s*\)/gi, '');
        cleaned = cleaned.replace(/,?\s*aspect ratio\s+\d+:\d+/gi, '');
        changes.push('normalized aspect ratio');
      }

      // Strip quality buzzwords first so conversational prefixes collapse cleanly
      var bloatRemoved = 0;
      BLOAT_TERMS.forEach(function (re) {
        if (re.test(cleaned)) {
          bloatRemoved++;
          cleaned = cleaned.replace(re, '');
        }
      });
      if (bloatRemoved > 0) changes.push('removed ' + bloatRemoved + ' redundant quality buzzword(s)');

      cleaned = cleaned.replace(/\s{2,}/g, ' ').trim();
      if (FILLER_RE.test(cleaned)) {
        cleaned = cleaned.replace(FILLER_RE, '');
        changes.push('stripped conversational prefix');
      }

      // Clean leftover duplicate commas / whitespace
      cleaned = cleaned
        .replace(/\s*,\s*,+/g, ', ')
        .replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '')
        .replace(/\s{2,}/g, ' ');

      if (!cleaned) cleaned = raw;

      var fmt = formatEl.value;
      var detail = detailEl.value;
      var light = lightEl.value;
      var ar = arEl.value;

      var extraCues = [];
      if (light) extraCues.push(light);
      if (detail === 'detailed') {
        extraCues.push('crisp surface texture, natural color balance, 50mm lens depth of field');
      } else if (detail === 'balanced') {
        extraCues.push('clean composition, natural tonal balance');
      }

      var result = '';
      if (fmt === 'midjourney') {
        var mjParts = [cleaned].concat(extraCues);
        var stylize = detail === 'concise' ? '100' : (detail === 'detailed' ? '250' : '150');
        result = mjParts.join(', ') + ' --ar ' + ar + ' --stylize ' + stylize;
        if (avoid) result += ' --no ' + avoid;
      } else if (fmt === 'flux') {
        var fluxTail = extraCues.length ? ', featuring ' + extraCues.join(', ') : '';
        result = 'A natural, well-composed photograph of ' + cleaned + fluxTail + ', framed cleanly in ' + ar + ' aspect ratio.';
        if (avoid) result += ' Keep the frame completely free of ' + avoid + '.';
      } else if (fmt === 'nano_banana') {
        result = 'Create a clear, cohesive image of ' + cleaned + '. Framing: balanced ' + ar + ' composition.' +
          (light ? ' Lighting: ' + light + '.' : '') +
          (detail === 'detailed' ? ' Texture & detail: realistic physical materials with natural depth of field.' : '');
        if (avoid) result += ' Avoid: ' + avoid + '.';
      } else {
        result = [cleaned].concat(extraCues).join(', ') + ' (' + ar + ' aspect ratio).';
        if (avoid) result += ' Avoid: ' + avoid + '.';
      }

      outEl.textContent = result;
      copyBtn.disabled = false;
      countEl.textContent = result.length + ' characters';
      statsEl.textContent = raw.split(/\s+/).length + ' → ' + result.split(/\s+/).length + ' words';
      notesEl.innerHTML = '<strong>Applied optimizations:</strong> ' +
        (changes.length ? changes.join('; ') + '; ' : '') +
        'formatted for <strong>' + fmt.replace('_', ' ') + '</strong> (' + detail + ').';
    }

    // Read handoff payload from sessionStorage (keeps private prompts out of URLs)
    try {
      var rawPending = sessionStorage.getItem(STORAGE_PENDING_OPT);
      if (rawPending) {
        sessionStorage.removeItem(STORAGE_PENDING_OPT);
        var pending = JSON.parse(rawPending);
        if (pending && pending.prompt) inputEl.value = pending.prompt;
        if (pending && pending.format && ['general', 'midjourney', 'flux', 'nano_banana'].indexOf(pending.format) !== -1) {
          formatEl.value = pending.format;
        }
        if (pending && pending.ar) {
          for (var i = 0; i < arEl.options.length; i++) {
            if (arEl.options[i].value === pending.ar) { arEl.value = pending.ar; break; }
          }
        }
        if (pending && pending.prompt) runOptimize();
      }
    } catch (e) {}

    runBtn.addEventListener('click', runOptimize);
    copyBtn.addEventListener('click', function () {
      copyText(outEl.textContent || '', copyBtn);
    });
    sampleBtn.addEventListener('click', function () {
      inputEl.value = 'please create an ultra realistic 8k UHD masterpiece trending on artstation photo of a vintage red bicycle leaning against a weathered stone wall in a narrow alley, photorealistic, best quality';
      lightEl.value = 'warm golden hour side-lighting with soft shadows';
      runOptimize();
    });
  }

  /* -------------------------------------------------------
     3. /pricing/ — Waffo Checkout & Code Restore
     ------------------------------------------------------- */
  function initPricing() {
    var drawer = qs('pricing-checkout-drawer');
    if (!drawer) return;

    var planLabel = qs('pricing-plan-label');
    var modeNote = qs('pricing-mode-note');
    var emailInput = qs('pricing-email');
    var submitBtn = qs('pricing-submit-btn');
    var msgEl = qs('pricing-msg');
    var selectedPlan = 'credits_200';
    var checkoutMode;
    var STORAGE_SOURCE = 'photoanim.firstTouchSource';

    function parseQueryParam(search, key) {
      if (!search) return null;
      var q = search.charAt(0) === '?' ? search.slice(1) : search;
      var parts = q.split('&');
      for (var i = 0; i < parts.length; i++) {
        var eq = parts[i].indexOf('=');
        var k = eq >= 0 ? parts[i].slice(0, eq) : parts[i];
        if (k === key) {
          try {
            var v = decodeURIComponent((eq >= 0 ? parts[i].slice(eq + 1) : '').replace(/\+/g, ' ')).trim();
            return v ? Array.from(v).slice(0, 128).join('') : null;
          } catch (e) { return null; }
        }
      }
      return null;
    }

    function referrerOrigin(raw) {
      if (!raw || typeof raw !== 'string') return null;
      try {
        var u = new URL(raw);
        if (u.protocol === 'http:' || u.protocol === 'https:') return u.origin.slice(0, 256);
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
      return (kept.length ? (p + '?' + kept.join('&')) : p).slice(0, 512);
    }

    function getFirstTouchSource() {
      var existing = null;
      try { existing = JSON.parse(localStorage.getItem(STORAGE_SOURCE) || 'null'); } catch (e) { existing = null; }
      var loc = typeof window !== 'undefined' && window.location ? window.location : null;
      var search = loc && typeof loc.search === 'string' ? loc.search : '';
      var pathname = loc && typeof loc.pathname === 'string' ? loc.pathname : '/pricing/';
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
        try { localStorage.setItem(STORAGE_SOURCE, JSON.stringify(existing)); } catch (e) {}
      } else if (!existing.utm_source && current.utm_source) {
        existing.utm_source = current.utm_source;
        existing.utm_medium = existing.utm_medium || current.utm_medium;
        existing.utm_campaign = existing.utm_campaign || current.utm_campaign;
        existing.utm_content = existing.utm_content || current.utm_content;
        existing.utm_term = existing.utm_term || current.utm_term;
        try { localStorage.setItem(STORAGE_SOURCE, JSON.stringify(existing)); } catch (e) {}
      }
      return existing;
    }

    function trackFunnelEvent(eventName, meta) {
      if (typeof fetch !== 'function') return;
      try {
        var loc = typeof window !== 'undefined' && window.location ? window.location : null;
        var payload = {
          event: eventName,
          page_path: (loc && typeof loc.pathname === 'string' ? loc.pathname : '/pricing/').slice(0, 512),
          source: getFirstTouchSource()
        };
        if (meta && typeof meta === 'object') payload.meta = meta;
        fetch('/api/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          keepalive: true
        }).catch(function () {});
      } catch (e) {}
    }

    trackFunnelEvent('visit');

    function checkoutModeCopy(mode) {
      var base = 'Enter your email address to receive your Waffo receipt and personal credit code. ';
      if (mode === 'test') {
        return base + 'Waffo checkout is currently in Test Mode (no real charge will be made).';
      }
      if (mode === 'live') {
        return base + 'Payments are processed securely in USD by Waffo.';
      }
      return base + 'Checkout mode could not be confirmed right now.';
    }

    function syncCheckoutModeNote() {
      return fetch('/api/health', { cache: 'no-store' })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) {
            return { ok: r.ok, data: j };
          });
        })
        .then(function (res) {
          checkoutMode = res.ok && res.data && (res.data.mode === 'test' || res.data.mode === 'live') ? res.data.mode : null;
          if (modeNote) modeNote.textContent = checkoutModeCopy(checkoutMode);
          return checkoutMode;
        })
        .catch(function () {
          checkoutMode = null;
          if (modeNote) modeNote.textContent = checkoutModeCopy(null);
          return null;
        });
    }

    document.querySelectorAll('[data-pricing-plan]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedPlan = btn.getAttribute('data-pricing-plan');
        trackFunnelEvent('checkout_click', { plan: selectedPlan });
        drawer.hidden = false;
        planLabel.textContent = selectedPlan === 'pro_monthly'
          ? 'Selected: Pro Monthly Subscription — $9.99/month (1,000 conversions/month · all 4 formats, batch 10 & history)'
          : 'Selected: 200 Credits Pack — $4.99 one-time (never expires)';
        msgEl.textContent = '';
        syncCheckoutModeNote();
        drawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        emailInput.focus();
      });
    });

    submitBtn.addEventListener('click', function () {
      var email = (emailInput.value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        msgEl.textContent = 'Enter a valid email address for your receipt and credit code.';
        msgEl.style.color = '#dc2626';
        return;
      }
      var shownMode = checkoutMode;
      submitBtn.disabled = true;
      msgEl.textContent = 'Confirming checkout mode…';
      msgEl.style.color = '';

      syncCheckoutModeNote()
        .then(function (freshMode) {
          if (!freshMode) {
            throw new Error('Checkout mode could not be confirmed right now. Please try again.');
          }
          if (shownMode !== freshMode) {
            throw new Error(
              freshMode === 'live'
                ? 'Checkout is now in Live Mode (real USD charge). Review the notice above and click Continue again to confirm.'
                : 'Checkout is now in Test Mode (no real charge). Review the notice above and click Continue again to confirm.'
            );
          }
          var token = crypto.randomUUID();
          msgEl.textContent = 'Opening Waffo checkout…';
          return fetch('/api/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plan: selectedPlan, email: email, expectedMode: freshMode, token: token, source: getFirstTouchSource() })
          })
            .then(function (r) {
              return r.json().catch(function () { return {}; }).then(function (j) {
                return { ok: r.ok, status: r.status, data: j };
              });
            })
            .then(function (res) {
              if (res.status === 409 && res.data && res.data.code === 'CHECKOUT_MODE_CHANGED') {
                checkoutMode = res.data.mode === 'test' || res.data.mode === 'live' ? res.data.mode : null;
                if (modeNote) modeNote.textContent = checkoutModeCopy(checkoutMode);
                throw new Error(res.data.error || 'Checkout mode changed. Review the notice above and confirm again.');
              }
              if (!res.ok || !res.data || !res.data.checkoutUrl) {
                throw new Error((res.data && res.data.error) || 'Could not start Waffo checkout.');
              }
              var saved = false;
              try {
                var orders = JSON.parse(localStorage.getItem(STORAGE_ORDERS) || '[]');
                orders.unshift({ orderId: res.data.orderId || '', plan: selectedPlan, at: Date.now(), token: token });
                var orderHistory = JSON.stringify(orders.slice(0, 10));
                localStorage.setItem(STORAGE_ORDERS, orderHistory);
                saved = localStorage.getItem(STORAGE_ORDERS) === orderHistory;
              } catch (e) {}
              if (!saved) throw new Error('Enable browser storage to continue to payment and receive your credit code.');
              window.location.href = res.data.checkoutUrl;
            });
        })
        .catch(function (err) {
          submitBtn.disabled = false;
          msgEl.textContent = (err && err.message) || 'Checkout service unavailable right now. Please try again shortly.';
          msgEl.style.color = '#dc2626';
        });
    });

    // Credit code restore on pricing page
    var restoreInput = qs('pricing-code-input');
    var restoreBtn = qs('pricing-restore-btn');
    var restoreMsg = qs('pricing-restore-msg');
    if (restoreBtn && restoreInput) {
      restoreBtn.addEventListener('click', function () {
        var code = (restoreInput.value || '').trim();
        if (!code) {
          restoreMsg.textContent = 'Enter a credit code to check and restore.';
          return;
        }
        restoreMsg.textContent = 'Verifying credit code…';
        restoreMsg.style.color = '';
        fetch('/api/credits/status?code=' + encodeURIComponent(code))
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, data: j }; }); })
          .then(function (res) {
            if (!res.ok || !res.data || res.data.valid === false) {
              restoreMsg.textContent = (res.data && res.data.error) || 'Credit code not found.';
              restoreMsg.style.color = '#dc2626';
              return;
            }
            try { localStorage.setItem(STORAGE_CODE, code); } catch (e) {}
            var isPro = res.data.tier === 'pro_monthly' || res.data.plan === 'pro' || res.data.plan === 'pro_monthly';
            var rem = isPro
              ? (typeof res.data.remaining === 'number' ? res.data.remaining : null)
              : (typeof res.data.remaining === 'number'
                ? res.data.remaining
                : (typeof res.data.creditsBalance === 'number'
                  ? res.data.creditsBalance
                  : (typeof res.data.creditsRemaining === 'number' ? res.data.creditsRemaining : 0)));
            restoreMsg.textContent = isPro
              ? (rem !== null
                ? 'Restored! Pro Monthly active · ' + rem + ' of 1,000 conversions remaining this billing period. Return to the homepage tool to use them.'
                : 'Restored! Pro Monthly active (1,000 conversions/month). Return to the homepage tool to use them.')
              : 'Restored! ' + rem + ' credits active. Return to the homepage tool to use them.';
            restoreMsg.style.color = '#059669';
          })
          .catch(function () {
            restoreMsg.textContent = 'Could not reach /api/credits/status right now. Please try again shortly.';
            restoreMsg.style.color = '#b45309';
          });
      });
    }
  }

  /* -------------------------------------------------------
     4. /payment-success/ — Poll Order & Deliver Credit Code
     ------------------------------------------------------- */
  function initPaymentSuccess() {
    var root = qs('payment-success-app');
    if (!root) return;

    var statusBadge = qs('ps-badge');
    var heading = qs('ps-heading');
    var desc = qs('ps-desc');
    var codeWrap = qs('ps-code-wrap');
    var codeDisplay = qs('ps-code-display');
    var copyBtn = qs('ps-copy-btn');
    var planMeta = qs('ps-plan-meta');

    var params;
    try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
    var orderId = params && (params.get('order') || params.get('order_id') || params.get('payment_id') || params.get('session_id'));
    var token = params && (params.get('token') || '');

    if (!orderId) {
      statusBadge.textContent = 'No order reference';
      statusBadge.className = 'pill pill-warn';
      heading.textContent = 'Already completed a payment?';
      desc.textContent = 'Open the confirmation link from Waffo or check your email receipt for your personal credit code, then restore it on the homepage.';
      return;
    }

    if (!token) {
      try {
        var orders = JSON.parse(localStorage.getItem(STORAGE_ORDERS) || '[]');
        var order = orders.find(function (entry) { return entry && entry.orderId === orderId; });
        if (order) token = order.token || '';
      } catch (e) {}
    }

    var attempts = 0;
    var maxAttempts = 12;

    function poll() {
      attempts++;
      var url = '/api/order-status?order=' + encodeURIComponent(orderId) + (token ? '&token=' + encodeURIComponent(token) : '');
      fetch(url)
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, data: j }; }); })
        .then(function (res) {
          if (res.ok && res.data && res.data.paid && res.data.creditCode) {
            statusBadge.textContent = 'Payment confirmed';
            statusBadge.className = 'pill pill-ok';
            heading.textContent = 'Your PhotoAnim credit code is ready';
            desc.textContent = 'We automatically saved this code in your current browser. Save a copy so you can restore your balance on any other device.';
            codeDisplay.textContent = res.data.creditCode;
            codeWrap.hidden = false;
            var isProPlan = res.data.plan === 'pro_monthly' || res.data.plan === 'pro' || res.data.tier === 'pro_monthly';
            var remVal = isProPlan
              ? (typeof res.data.remaining === 'number' ? res.data.remaining : null)
              : (typeof res.data.remaining === 'number'
                ? res.data.remaining
                : (typeof res.data.creditsBalance === 'number'
                  ? res.data.creditsBalance
                  : (typeof res.data.creditsRemaining === 'number' ? res.data.creditsRemaining : 200)));
            planMeta.textContent = isProPlan
              ? 'Plan: Pro Monthly ($9.99/month · 1,000 conversions/month)' + (remVal !== null ? ' · ' + remVal + ' conversions remaining' : ' · Active')
              : 'Plan: 200 Credits Pack ($4.99 one-time) · ' + remVal + ' credits active';
            try { localStorage.setItem(STORAGE_CODE, res.data.creditCode); } catch (e) {}
            return;
          }
          if (attempts < maxAttempts) {
            setTimeout(poll, 2000);
          } else {
            statusBadge.textContent = 'Still confirming';
            statusBadge.className = 'pill pill-warn';
            heading.textContent = 'Waiting for Waffo confirmation';
            desc.textContent = 'Your payment webhook has not finished yet. Refresh this page in a few seconds, or contact admin@photoanim.net with order ID: ' + orderId;
          }
        })
        .catch(function () {
          if (attempts < 3) {
            setTimeout(poll, 2000);
          } else {
            statusBadge.textContent = 'Verification pending';
            statusBadge.className = 'pill pill-warn';
            heading.textContent = 'Could not reach the order status service';
            desc.textContent = 'Your order reference is ' + orderId + '. Please refresh in a moment or email admin@photoanim.net if you do not receive your credit code.';
          }
        });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        copyText(codeDisplay.textContent || '', copyBtn);
      });
    }

    poll();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initBuilder();
    initOptimizer();
    initPricing();
    initPaymentSuccess();
  });
})();
