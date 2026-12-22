/* PhotoAnim — Homepage Image-to-Prompt Generator client
   Connects to photoanim-api Cloudflare Worker (/api/convert, /api/credits/status, /api/checkout).
   Images are kept in memory only and never persisted to disk. */
(function () {
  'use strict';

  var STORAGE_CODE = 'photoanim.creditCode';
  var STORAGE_FREE_TOKEN = 'photoanim.freePassToken';
  var STORAGE_GUEST = 'photoanim.guestUsed';
  var STORAGE_FREE = 'photoanim.freeUsage';
  var STORAGE_HISTORY = 'photoanim.history';
  var STORAGE_ORDERS = 'photoanim.orders';
  var STORAGE_PENDING_OPT = 'photoanim.pendingOptimize';
  var STORAGE_SOURCE = 'photoanim.firstTouchSource';

  function parseQueryParam(search, key) {
    if (!search || typeof search !== 'string') return null;
    var q = search.charAt(0) === '?' ? search.slice(1) : search;
    var parts = q.split('&');
    for (var i = 0; i < parts.length; i++) {
      var eq = parts[i].indexOf('=');
      var k = eq >= 0 ? parts[i].slice(0, eq) : parts[i];
      if (k === key) {
        try { return decodeURIComponent((eq >= 0 ? parts[i].slice(eq + 1) : '').replace(/\+/g, ' ')) || null; } catch (e) { return null; }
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
        try { kept.push(keys[i] + '=' + encodeURIComponent(Array.from(val).slice(0, 128).join(''))); } catch (e) {}
      }
    }
    var p = (pathname || '/').split('?')[0].split('#')[0];
    return (kept.length ? (p + '?' + kept.join('&')) : p).slice(0, 512);
  }

  function getFirstTouchSource() {
    var existing = null;
    try {
      existing = JSON.parse(localStorage.getItem(STORAGE_SOURCE) || 'null');
    } catch (e) {}
    var loc = (typeof window !== 'undefined' && window.location) ? window.location : {};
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

  function trackFunnelEvent(event, meta) {
    try {
      var loc = (typeof window !== 'undefined' && window.location) ? window.location : {};
      var payload = {
        event: event,
        page_path: typeof loc.pathname === 'string' ? loc.pathname.slice(0, 512) : '/',
        source: getFirstTouchSource()
      };
      if (meta && typeof meta === 'object') payload.meta = meta;
      var req = fetch('/api/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      });
      if (req && typeof req.catch === 'function') req.catch(function () {});
    } catch (e) {}
  }

  var MAX_FILE_BYTES = 2 * 1024 * 1024;
  var MAX_BATCH = 10;
  var FREE_DAILY_LIMIT = 5;
  var ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  var PAID_FORMATS = ['midjourney', 'flux', 'nano_banana'];

  var state = {
    mode: 'single',
    files: [],
    previewUrls: [],
    activeFormat: 'general',
    results: null,       // { general, midjourney, flux, nano_banana } or batch array
    resultsPaid: false,
    batchResults: [],
    currentOptimizePrompt: '',
    creditCode: '',
    freePassToken: '',
    guestUsed: false,
    plan: 'guest',       // 'guest' | 'free' | 'credits' | 'pro'
    creditsRemaining: null,
    freeUsedToday: 0,
    freeUsageDate: '',
    freePassPendingEmail: '',
    resendCooldownUntil: 0,
    resendTimerId: null,
    selectedCheckoutPlan: null
  };

  var els = {};

  function qs(id) { return document.getElementById(id); }

  function todayKey() {
    var d = new Date();
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }

  function isPaid() {
    return (state.plan === 'credits' && (state.creditsRemaining === null || state.creditsRemaining > 0)) || state.plan === 'pro';
  }

  function syncDailyReset() {
    var today = todayKey();
    if (state.freeUsageDate !== today) {
      state.freeUsageDate = today;
      state.freeUsedToday = 0;
    }
  }

  function loadLocalUsage() {
    try {
      var code = localStorage.getItem(STORAGE_CODE);
      if (code) state.creditCode = code.trim();
    } catch (e) {}

    try {
      var ft = localStorage.getItem(STORAGE_FREE_TOKEN);
      if (ft) state.freePassToken = ft.trim();
    } catch (e) {}

    var today = todayKey();
    state.freeUsageDate = today;
    try {
      var raw = JSON.parse(localStorage.getItem(STORAGE_FREE) || '{}');
      if (raw && raw.date === today && typeof raw.count === 'number') {
        state.freeUsedToday = raw.count;
      } else {
        state.freeUsedToday = 0;
      }
    } catch (e) { state.freeUsedToday = 0; }

    var guestUsed = false;
    try { guestUsed = localStorage.getItem(STORAGE_GUEST) === '1'; } catch (e) {}
    state.guestUsed = guestUsed;

    if (state.creditCode && state.creditsRemaining !== 0) {
      state.plan = 'credits';
    } else if (state.freePassToken) {
      state.plan = 'free';
    } else {
      state.plan = 'guest';
    }
  }

  function recordLocalConversion(count) {
    if (isPaid()) return;
    syncDailyReset();
    if (state.plan === 'guest') {
      try { localStorage.setItem(STORAGE_GUEST, '1'); } catch (e) {}
      state.guestUsed = true;
      return;
    }
    state.freeUsedToday += count;
    try {
      localStorage.setItem(STORAGE_FREE, JSON.stringify({ date: state.freeUsageDate, count: state.freeUsedToday }));
    } catch (e) {}
  }

  function hashCreditCode(code) {
    var h1 = 0x811c9dc5;
    var h2 = 0x9e3779b9;
    for (var i = 0; i < code.length; i++) {
      var c = code.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  }

  function historyKey() {
    return state.creditCode ? (STORAGE_HISTORY + '.' + hashCreditCode(state.creditCode)) : '';
  }

  function loadHistory() {
    var key = historyKey();
    if (!key) return [];
    try {
      var list = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function saveHistoryItem(entry, allowSave) {
    var key = historyKey();
    if (!key || (!isPaid() && !allowSave)) return;
    var list = loadHistory();
    list.unshift(entry);
    try { localStorage.setItem(key, JSON.stringify(list.slice(0, 30))); } catch (e) {}
    renderHistory();
  }

  function showToolMsg(text, kind) {
    if (!text) {
      els.toolMsg.hidden = true;
      els.toolMsg.textContent = '';
      return;
    }
    els.toolMsg.hidden = false;
    els.toolMsg.className = 'msg' + (kind ? ' msg-' + kind : '');
    els.toolMsg.textContent = text;
  }

  function updateQuotaUI() {
    syncDailyReset();
    var paid = isPaid();
    if (state.plan === 'pro') {
      els.planBadge.textContent = 'Pro';
      els.planBadge.className = 'pill pill-ok';
      els.quotaText.textContent = typeof state.creditsRemaining === 'number'
        ? 'Pro subscription active · ' + state.creditsRemaining + ' of 1,000 conversions remaining this billing period · All 4 formats & batch 10 unlocked'
        : 'Pro subscription active · Remaining allowance temporarily unavailable · All 4 formats & batch 10 unlocked';
    } else if (state.plan === 'credits' && (state.creditsRemaining === null || state.creditsRemaining > 0)) {
      els.planBadge.textContent = 'Credits';
      els.planBadge.className = 'pill pill-ok';
      els.quotaText.textContent = typeof state.creditsRemaining === 'number'
        ? state.creditsRemaining + ' credits remaining · All 4 formats, batch 10 & history unlocked'
        : 'Credit balance temporarily unavailable · All 4 formats, batch 10 & history unlocked';
    } else if (state.plan === 'free') {
      var left = Math.max(0, FREE_DAILY_LIMIT - state.freeUsedToday);
      els.planBadge.textContent = 'Free';
      els.planBadge.className = 'pill pill-accent';
      els.quotaText.textContent = left + ' of ' + FREE_DAILY_LIMIT + ' free conversions left today (General format)';
    } else if (state.guestUsed) {
      els.planBadge.textContent = 'Guest (0/1)';
      els.planBadge.className = 'pill pill-accent';
      els.quotaText.textContent = 'Guest trial used (1/1) · Activate your free pass for 5/day (General format)';
    } else {
      els.planBadge.textContent = 'Guest';
      els.planBadge.className = 'pill pill-accent';
      els.quotaText.textContent = '1 free guest try · Free tier: 5/day (General format)';
    }

    els.clearCodeBtn.hidden = !state.creditCode;
    if (els.toggleFreePassBtn) els.toggleFreePassBtn.hidden = paid || !!state.freePassToken;
    if (els.freePassPanel && (paid || state.freePassToken)) els.freePassPanel.hidden = true;
    els.modeBatch.textContent = paid ? 'Batch (up to 10)' : 'Batch (up to 10) 🔒';
    document.querySelectorAll('[data-lock-tag]').forEach(function (el) {
      el.hidden = paid;
    });

    if (paid) {
      els.historyBadge.textContent = 'Active';
      els.historyBadge.className = 'pill pill-ok';
      els.historyLocked.hidden = true;
      els.historyList.hidden = false;
      renderHistory();
    } else {
      els.historyBadge.textContent = 'Paid feature';
      els.historyBadge.className = 'pill';
      els.historyLocked.hidden = false;
      els.historyList.hidden = true;
      els.clearHistoryBtn.hidden = true;
    }
  }

  function renderHistory() {
    var list = loadHistory();
    els.clearHistoryBtn.hidden = !list.length;
    if (!list.length) {
      els.historyList.innerHTML = '<p class="small" style="margin:0">No saved prompts yet. Generate a prompt to add it here.</p>';
      return;
    }
    els.historyList.innerHTML = '';
    list.forEach(function (item) {
      var card = document.createElement('div');
      card.className = 'history-item';

      var meta = document.createElement('div');
      meta.className = 'history-meta';
      var left = document.createElement('span');
      left.textContent = (item.fileName || 'Image') + ' · ' + (item.format || 'general').toUpperCase();
      var right = document.createElement('span');
      right.textContent = item.at || '';
      meta.appendChild(left);
      meta.appendChild(right);

      var text = document.createElement('p');
      text.className = 'history-prompt';
      text.textContent = item.prompt || '';

      var actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.gap = '8px';
      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-secondary btn-sm';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', function () {
        copyText(item.prompt || '', copyBtn);
      });
      actions.appendChild(copyBtn);

      card.appendChild(meta);
      card.appendChild(text);
      card.appendChild(actions);
      els.historyList.appendChild(card);
    });
  }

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

  function highlightPaywall(heading, copy) {
    if (heading) els.paywallHeading.textContent = heading;
    if (copy) els.paywallCopy.textContent = copy;
    els.upgradePanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function setMode(mode) {
    if (mode === 'batch' && !isPaid()) {
      highlightPaywall(
        'Batch upload (up to 10 images) requires Credits or Pro',
        'Process up to 10 photos in one pass with all 4 prompt formats. Choose $4.99 for 200 one-time credits or $9.99/month Pro.'
      );
      showToolMsg('Batch upload (up to 10 images) is a paid feature. Unlock with $4.99 / 200 credits or $9.99/mo Pro, or restore your credit code above.', 'warn');
      return;
    }
    state.mode = mode;
    els.modeSingle.classList.toggle('active', mode === 'single');
    els.modeBatch.classList.toggle('active', mode === 'batch');
    els.fileInput.multiple = mode === 'batch';
    els.dropzoneTitle.textContent = mode === 'batch'
      ? 'Drop up to 10 images, or click to select a batch'
      : 'Drop an image, click to browse, or paste (Ctrl+V)';
    if (mode === 'single' && state.files.length > 1) {
      state.files = state.files.slice(0, 1);
      renderPreviews();
    }
  }

  function addFiles(fileList) {
    var incoming = Array.prototype.slice.call(fileList || []);
    if (!incoming.length) return;
    showToolMsg('', '');

    if (incoming.length > 1 && state.mode === 'single') {
      if (!isPaid()) {
        incoming = incoming.slice(0, 1);
        showToolMsg('Single-image mode is active on the free tier. Using the first image — upgrade for batch upload up to 10 images.', 'warn');
      } else {
        setMode('batch');
      }
    }

    var valid = [];
    var rejected = 0;
    incoming.forEach(function (f) {
      if (ALLOWED_TYPES.indexOf(f.type) === -1 || f.size > MAX_FILE_BYTES) {
        rejected++;
      } else {
        valid.push(f);
      }
    });

    if (rejected > 0) {
      showToolMsg('Skipped ' + rejected + ' unsupported file(s). Please upload JPG, PNG, or WebP images under 2 MB.', 'err');
    }
    if (!valid.length) return;

    if (state.mode === 'batch') {
      state.files = state.files.concat(valid).slice(0, MAX_BATCH);
    } else {
      state.files = [valid[0]];
    }
    renderPreviews();
  }

  function revokePreviewUrls() {
    state.previewUrls.forEach(function (u) {
      try { URL.revokeObjectURL(u); } catch (e) {}
    });
    state.previewUrls = [];
  }

  function renderPreviews() {
    revokePreviewUrls();
    els.previewContainer.innerHTML = '';
    els.convertBtn.disabled = state.files.length === 0;
    els.clearFilesBtn.hidden = state.files.length === 0;

    if (!state.files.length) return;

    if (state.mode === 'single') {
      var wrap = document.createElement('div');
      wrap.className = 'preview-single';
      var img = document.createElement('img');
      img.alt = 'Uploaded preview: ' + state.files[0].name;
      var singleUrl = URL.createObjectURL(state.files[0]);
      state.previewUrls.push(singleUrl);
      img.src = singleUrl;
      wrap.appendChild(img);
      els.previewContainer.appendChild(wrap);
      return;
    }

    var grid = document.createElement('div');
    grid.className = 'preview-list';
    state.files.forEach(function (file, idx) {
      var item = document.createElement('div');
      item.className = 'preview-item';
      var img = document.createElement('img');
      img.alt = file.name;
      var itemUrl = URL.createObjectURL(file);
      state.previewUrls.push(itemUrl);
      img.src = itemUrl;
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'preview-remove';
      rm.setAttribute('aria-label', 'Remove ' + file.name);
      rm.textContent = '×';
      rm.addEventListener('click', function () {
        state.files.splice(idx, 1);
        renderPreviews();
      });
      item.appendChild(img);
      item.appendChild(rm);
      grid.appendChild(item);
    });
    els.previewContainer.appendChild(grid);
  }

  function renderOutput() {
    var fmt = state.activeFormat;
    var locked = PAID_FORMATS.indexOf(fmt) !== -1 && !isPaid() && !state.resultsPaid;
    els.optimizeLink.href = '/ai-prompt-optimizer/';

    if (locked) {
      els.outputBox.innerHTML = '<span class="output-placeholder">The <strong>' + formatLabel(fmt) + '</strong> prompt format is available on the $4.99 / 200 Credits pack and $9.99/month Pro plan. Unlock all 4 formats below or restore your credit code above.</span>';
      els.charCount.textContent = 'Locked format';
      els.copyBtn.disabled = true;
      state.currentOptimizePrompt = '';
      return;
    }

    if (state.batchResults && state.batchResults.length) {
      var combined = state.batchResults.map(function (entry, i) {
        var p = (entry.prompts && entry.prompts[fmt]) || entry.prompt || '';
        return '[' + (i + 1) + '. ' + (entry.fileName || 'Image ' + (i + 1)) + ']\n' + p;
      }).join('\n\n');
      els.outputBox.textContent = combined;
      els.charCount.textContent = combined.length + ' characters · ' + state.batchResults.length + ' images';
      els.copyBtn.disabled = !combined;
      state.currentOptimizePrompt = (state.batchResults[0].prompts && state.batchResults[0].prompts[fmt]) || '';
      return;
    }

    if (state.results && state.results[fmt]) {
      var text = state.results[fmt];
      els.outputBox.textContent = text;
      els.charCount.textContent = text.length + ' characters';
      els.copyBtn.disabled = false;
      state.currentOptimizePrompt = text;
      return;
    }

    els.outputBox.innerHTML = '<span class="output-placeholder">Your generated prompt will appear here. Upload a photo on the left and click Generate Prompt.</span>';
    els.charCount.textContent = '0 characters';
    els.copyBtn.disabled = true;
    state.currentOptimizePrompt = '';
  }

  function formatLabel(fmt) {
    if (fmt === 'midjourney') return 'Midjourney';
    if (fmt === 'flux') return 'Flux';
    if (fmt === 'nano_banana') return 'Nano Banana';
    return 'General';
  }

  function selectFormat(fmt) {
    state.activeFormat = fmt;
    document.querySelectorAll('.tab[data-format]').forEach(function (t) {
      var active = t.getAttribute('data-format') === fmt;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (PAID_FORMATS.indexOf(fmt) !== -1 && !isPaid()) {
      highlightPaywall(
        'Unlock ' + formatLabel(fmt) + ' + all 4 prompt formats',
        'Free conversions output General format. Get Midjourney, Flux, Nano Banana, batch upload (up to 10 images), and prompt history for $4.99 (200 credits, one-time) or $9.99/month.'
      );
    }
    renderOutput();
  }

  function extractPrompts(data) {
    if (data && Array.isArray(data.results) && data.results.length && data.results[0] && data.results[0].prompts) {
      return data.results[0].prompts;
    }
    if (data && data.prompts) return data.prompts;
    return {
      general: (data && data.prompt) || '',
      midjourney: (data && data.midjourney) || '',
      flux: (data && data.flux) || '',
      nano_banana: (data && data.nano_banana) || ''
    };
  }

  function markBalanceUnavailableAndRefresh() {
    state.creditsRemaining = null;
    updateQuotaUI();
    if (state.creditCode) {
      restoreCreditCode(state.creditCode, true);
    }
  }

  function handleConvertQuotaError(res, wasPaid) {
    if (wasPaid) {
      if (res.data && typeof res.data.remaining === 'number') {
        state.creditsRemaining = res.data.remaining;
        updateQuotaUI();
      } else {
        markBalanceUnavailableAndRefresh();
      }
    }

    if (res.status === 409 || (res.data && res.data.code === 'PRO_SUBSCRIPTION_CHANGED')) {
      showToolMsg((res.data && res.data.error) || 'Your subscription changed while this request was being processed. Nothing was counted; please try again.', 'warn');
      return;
    }

    if (res.data && res.data.code === 'PRO_PERIOD_UNCONFIRMED') {
      showToolMsg((res.data && res.data.error) || 'Your current billing period is not confirmed yet. Nothing was counted; please try again in a few minutes.', 'warn');
      return;
    }

    if ((res.data && (res.data.code === 'PRO_MONTHLY_LIMIT_REACHED' || res.data.upgradeRequired === false)) || state.plan === 'pro') {
      var proMsg = (res.data && res.data.error) || 'You have reached your Pro monthly limit of 1,000 conversions for this billing period.';
      if (proMsg.toLowerCase().indexOf('reset') === -1 && proMsg.toLowerCase().indexOf('renew') === -1) {
        proMsg += ' Your allowance resets on your renewal date.';
      }
      showToolMsg(proMsg, 'warn');
      return;
    }

    if (res.data && res.data.code === 'GUEST_QUOTA_EXCEEDED') {
      state.guestUsed = true;
      try { localStorage.setItem(STORAGE_GUEST, '1'); } catch (e) {}
      updateQuotaUI();
      if (els.freePassPanel && !state.freePassToken) {
        els.freePassPanel.hidden = false;
        if (els.toggleFreePassBtn) els.toggleFreePassBtn.setAttribute('aria-expanded', 'true');
        if (els.freePassEmail) els.freePassEmail.focus();
      }
      showToolMsg((res.data && res.data.error) || 'Guest trial used (1/1). Verify your email above to unlock 5 free conversions/day, or upgrade below.', 'warn');
      return;
    }

    showToolMsg((res.data && res.data.error) || 'Quota reached. Upgrade or restore a credit code to continue.', 'warn');
    highlightPaywall('Upgrade for 200 credits or Pro monthly access', 'Choose $4.99 / 200 credits one-time or $9.99/month Pro (1,000 conversions/month) via Waffo.');
  }

  function convertFiles(files) {
    var fd = new FormData();
    files.forEach(function (file) {
      fd.append(files.length > 1 ? 'images' : 'image', file);
    });
    fd.append('format', isPaid() ? 'all' : 'general');
    var headers = {};
    if (state.creditCode && isPaid()) {
      headers['X-Credit-Code'] = state.creditCode;
    } else if (state.freePassToken) {
      headers['X-Client-Token'] = state.freePassToken;
    }

    return fetch('/api/convert', { method: 'POST', body: fd, headers: headers })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          return { ok: r.ok, status: r.status, data: j };
        });
      });
  }

  function runConversion() {
    if (!state.files.length) return;
    trackFunnelEvent('tool_use', { mode: state.mode, count: state.files.length });
    syncDailyReset();

    var wasPaid = isPaid();
    if (state.files.length > 1 && !wasPaid) {
      showToolMsg('Batch conversion (up to 10 images) requires active credits or a Pro subscription. Upgrade below or switch to Single Image mode for free conversions.', 'warn');
      highlightPaywall('Batch conversion (up to 10 images) is a paid feature', 'Choose $4.99 / 200 credits one-time or $9.99/month Pro (1,000 conversions/month) via Waffo.');
      return;
    }

    if (!wasPaid && state.plan === 'free' && state.freeUsedToday >= FREE_DAILY_LIMIT) {
      showToolMsg('You have used all 5 free conversions for today. Upgrade to $4.99 / 200 credits or $9.99/mo Pro to continue immediately.', 'warn');
      highlightPaywall('Daily free limit reached (5/5)', 'Get 200 never-expiring credits for $4.99 one-time or $9.99/month Pro via Waffo.');
      return;
    }

    els.convertBtn.disabled = true;
    els.convertBtn.textContent = state.files.length > 1 ? 'Converting batch…' : 'Analyzing image…';
    showToolMsg('', '');

    if (state.files.length === 1) {
      var targetFile = state.files[0];
      var targetFileName = targetFile.name;
      convertFiles([targetFile]).then(function (res) {
        els.convertBtn.disabled = false;
        els.convertBtn.textContent = 'Generate Prompt';

        if (!res.ok) {
          if (wasPaid && res.status === 401) {
            disconnectStoredCreditCode();
            showToolMsg(
              state.freePassToken
                ? 'Your saved credit code is invalid or expired and was removed. Switched back to your 5/day free pass — try generating again.'
                : 'Your saved credit code is invalid or expired and was removed. Restore a valid code or use free conversions.',
              'warn'
            );
            return;
          }
          if (res.status === 402 || res.status === 409 || res.status === 429) {
            handleConvertQuotaError(res, wasPaid);
            return;
          }
          showToolMsg((res.data && res.data.error) || 'Conversion service unavailable right now. Please try again in a moment.', 'err');
          return;
        }

        var prompts = extractPrompts(res.data);
        state.batchResults = [];
        state.results = prompts;
        state.resultsPaid = wasPaid;
        if (wasPaid) {
          if (typeof res.data.remaining === 'number') {
            state.creditsRemaining = res.data.remaining;
          } else if (res.data && res.data.remaining === null) {
            markBalanceUnavailableAndRefresh();
          } else if (typeof res.data.creditsRemaining === 'number') {
            state.creditsRemaining = res.data.creditsRemaining;
          } else if (typeof res.data.creditsBalance === 'number') {
            state.creditsRemaining = res.data.creditsBalance;
          } else {
            markBalanceUnavailableAndRefresh();
          }
        } else {
          recordLocalConversion(1);
          if (res.data && res.data.tier === 'free' && typeof res.data.remaining === 'number') {
            state.freeUsedToday = Math.min(FREE_DAILY_LIMIT, Math.max(0, FREE_DAILY_LIMIT - res.data.remaining));
            try {
              localStorage.setItem(STORAGE_FREE, JSON.stringify({ date: state.freeUsageDate, count: state.freeUsedToday }));
            } catch (e) {}
          }
          if (state.plan === 'guest' && state.guestUsed && !state.freePassToken && els.freePassPanel) {
            els.freePassPanel.hidden = false;
            if (els.toggleFreePassBtn) els.toggleFreePassBtn.setAttribute('aria-expanded', 'true');
          }
          if (PAID_FORMATS.indexOf(state.activeFormat) !== -1) {
            selectFormat('general');
          }
        }
        saveHistoryItem({
          fileName: targetFileName,
          format: state.activeFormat,
          prompt: prompts[state.activeFormat] || prompts.general || '',
          at: new Date().toLocaleString()
        }, wasPaid);
        updateQuotaUI();
        renderOutput();
        showToolMsg('Prompt generated. Image was processed in memory and discarded.', 'ok');
      }).catch(function () {
        els.convertBtn.disabled = false;
        els.convertBtn.textContent = 'Generate Prompt';
        showToolMsg('Could not reach /api/convert. If you are previewing static pages locally without the Worker, start photoanim-api to run live vision conversions.', 'err');
      });
      return;
    }

    // Batch mode (up to 10 images, paid users): send as one atomic /api/convert request
    var batchFiles = state.files.slice();
    convertFiles(batchFiles).then(function (res) {
      els.convertBtn.disabled = false;
      els.convertBtn.textContent = 'Generate Prompt';

      if (!res.ok) {
        if (wasPaid && res.status === 401) {
          disconnectStoredCreditCode();
          showToolMsg(
            state.freePassToken
              ? 'Your saved credit code is invalid or expired and was removed. Switched back to your 5/day free pass (switch to Single Image mode for free conversions).'
              : 'Your saved credit code is invalid or expired and was removed. Restore a valid code or upgrade below.',
            'warn'
          );
          return;
        }
        if (res.status === 402 || res.status === 409 || res.status === 429) {
          handleConvertQuotaError(res, wasPaid);
          return;
        }
        showToolMsg((res.data && res.data.error) || 'Batch conversion failed: could not reach /api/convert or remaining allowance was insufficient.', 'err');
        return;
      }

      var rawResults = (res.data && Array.isArray(res.data.results)) ? res.data.results : [];
      var succeeded = rawResults.map(function (item, idx) {
        var fileIdx = typeof item.index === 'number' ? item.index : idx;
        var fName = (batchFiles[fileIdx] && batchFiles[fileIdx].name) || ('Image ' + (idx + 1));
        var prompts = (item && item.prompts) ? item.prompts : extractPrompts(item);
        return { fileName: fName, prompts: prompts };
      });

      if (!succeeded.length) {
        showToolMsg('Batch conversion returned no prompts. Please try again.', 'err');
        return;
      }

      if (typeof res.data.remaining === 'number') {
        state.creditsRemaining = res.data.remaining;
      } else if (res.data && res.data.remaining === null) {
        markBalanceUnavailableAndRefresh();
      } else if (typeof res.data.creditsRemaining === 'number') {
        state.creditsRemaining = res.data.creditsRemaining;
      } else if (typeof res.data.creditsBalance === 'number') {
        state.creditsRemaining = res.data.creditsBalance;
      } else {
        markBalanceUnavailableAndRefresh();
      }

      succeeded.forEach(function (entry) {
        saveHistoryItem({
          fileName: entry.fileName,
          format: state.activeFormat,
          prompt: entry.prompts[state.activeFormat] || entry.prompts.general || '',
          at: new Date().toLocaleString()
        }, wasPaid);
      });

      state.results = null;
      state.resultsPaid = wasPaid;
      state.batchResults = succeeded;
      updateQuotaUI();
      renderOutput();
      showToolMsg('Converted ' + succeeded.length + ' of ' + batchFiles.length + ' images in memory.', 'ok');
    }).catch(function () {
      els.convertBtn.disabled = false;
      els.convertBtn.textContent = 'Generate Prompt';
      showToolMsg('Could not reach /api/convert. If you are previewing static pages locally without the Worker, start photoanim-api to run live vision conversions.', 'err');
    });
  }

  function syncFreeQuota() {
    if (!state.freePassToken) return;
    fetch('/api/quota', { headers: { 'X-Client-Token': state.freePassToken } })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          return { ok: r.ok, data: j };
        });
      })
      .then(function (res) {
        if (!res.ok || !res.data) return;
        if (res.data.tier === 'free' && typeof res.data.remaining === 'number') {
          var limit = typeof res.data.limit === 'number' ? res.data.limit : FREE_DAILY_LIMIT;
          if (!isPaid()) state.plan = 'free';
          state.freeUsedToday = Math.min(limit, Math.max(0, limit - res.data.remaining));
          try {
            localStorage.setItem(STORAGE_FREE, JSON.stringify({ date: state.freeUsageDate, count: state.freeUsedToday }));
          } catch (e) {}
          updateQuotaUI();
        } else if (res.data.tier === 'guest') {
          state.freePassToken = '';
          try { localStorage.removeItem(STORAGE_FREE_TOKEN); } catch (e) {}
          loadLocalUsage();
          updateQuotaUI();
        }
      })
      .catch(function () {});
  }

  function setFreePassMsg(text, color) {
    if (!els.freePassMsg) return;
    els.freePassMsg.textContent = text || '';
    els.freePassMsg.style.color = color || '';
  }

  function clearResendCooldown() {
    if (state.resendTimerId) {
      clearInterval(state.resendTimerId);
      state.resendTimerId = null;
    }
    state.resendCooldownUntil = 0;
    if (els.resendFreeCodeBtn) {
      els.resendFreeCodeBtn.disabled = false;
      els.resendFreeCodeBtn.textContent = 'Resend code';
    }
    if (els.sendFreeCodeBtn) {
      els.sendFreeCodeBtn.disabled = false;
    }
  }

  function startResendCooldown(seconds) {
    clearResendCooldown();
    var secs = Math.max(1, Math.ceil(Number(seconds) || 60));
    state.resendCooldownUntil = Date.now() + secs * 1000;

    function tick() {
      var left = Math.ceil((state.resendCooldownUntil - Date.now()) / 1000);
      if (left <= 0) {
        clearResendCooldown();
        return;
      }
      if (els.resendFreeCodeBtn) {
        els.resendFreeCodeBtn.disabled = true;
        els.resendFreeCodeBtn.textContent = 'Resend in ' + left + 's';
      }
    }

    tick();
    state.resendTimerId = setInterval(tick, 1000);
  }

  function formatFreePassError(data, status, fallback) {
    var code = data && data.code;
    if (code === 'INVALID_EMAIL') {
      return 'Please enter a valid email address.';
    }
    if (code === 'DISPOSABLE_EMAIL') {
      return 'Disposable or temporary email addresses are not accepted. Please use a mainstream email provider (e.g. Gmail, Outlook, iCloud, Yahoo, Proton, QQ, 163).';
    }
    if (code === 'EMAIL_DOMAIN_NOT_ALLOWED') {
      return 'Only mainstream email providers are supported for the free daily pass (e.g. Gmail, Outlook, iCloud, Yahoo, Proton, QQ, 163). Please use a supported mailbox.';
    }
    if (code === 'SEND_RATE_LIMITED') {
      var retry = data && typeof data.retryAfterSeconds === 'number' ? Math.ceil(data.retryAfterSeconds) : null;
      return retry
        ? 'Too many verification code requests. Please wait ' + retry + ' seconds before trying again.'
        : 'Too many verification code requests. Please wait a moment before trying again.';
    }
    if (code === 'EMAIL_NOT_CONFIGURED') {
      return 'Email verification is temporarily unavailable because mail delivery is not configured yet. Please try again later.';
    }
    if (code === 'EMAIL_SEND_FAILED') {
      return 'Could not deliver the verification email right now. Please try again in a moment.';
    }
    if (code === 'VERIFICATION_REQUIRED') {
      return 'Email verification is required. Request a 6-digit verification code first, then enter it to activate your 5/day free pass.';
    }
    if (code === 'INVALID_CODE') {
      var rem = data && typeof data.attemptsRemaining === 'number' ? data.attemptsRemaining : null;
      return rem !== null
        ? 'Incorrect verification code. ' + rem + ' attempt' + (rem === 1 ? '' : 's') + ' remaining.'
        : 'Incorrect verification code. Please check the 6-digit code and try again.';
    }
    if (code === 'CODE_EXPIRED' || status === 410) {
      return 'This verification code has expired or was already used. Click "Resend code" to request a new 6-digit code.';
    }
    if (code === 'TOO_MANY_ATTEMPTS') {
      return 'Too many incorrect attempts for this verification code. Please request a new 6-digit code.';
    }
    if (code === 'TOKEN_EMAIL_MISMATCH') {
      return 'This browser token is linked to a different email address. Please request a new verification code.';
    }
    return (data && data.error) || fallback;
  }

  function sendFreePassCode() {
    if (!els.freePassEmail || !els.sendFreeCodeBtn) return;
    var email = (els.freePassEmail.value || '').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFreePassMsg('Please enter a valid email address.', '#dc2626');
      return;
    }

    els.sendFreeCodeBtn.disabled = true;
    if (els.resendFreeCodeBtn) els.resendFreeCodeBtn.disabled = true;
    setFreePassMsg('Sending 6-digit verification code…', '');

    fetch('/api/send-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email })
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          return { ok: r.ok, status: r.status, data: j };
        });
      })
      .then(function (res) {
        els.sendFreeCodeBtn.disabled = false;
        if (!res.ok || !res.data || !res.data.sent) {
          if (res.data && res.data.code === 'SEND_RATE_LIMITED' && typeof res.data.retryAfterSeconds === 'number') {
            startResendCooldown(res.data.retryAfterSeconds);
          } else if (els.resendFreeCodeBtn && Date.now() >= state.resendCooldownUntil) {
            els.resendFreeCodeBtn.disabled = false;
          }
          setFreePassMsg(
            formatFreePassError(res.data, res.status, 'Could not send verification code right now. Please try again.'),
            '#dc2626'
          );
          return;
        }

        state.freePassPendingEmail = email;
        if (els.freePassCodeRow) els.freePassCodeRow.hidden = false;
        if (els.freePassCode) {
          els.freePassCode.value = '';
          els.freePassCode.focus();
        }
        var expMin = Math.max(1, Math.round((Number(res.data.expiresInSeconds) || 600) / 60));
        startResendCooldown(res.data.resendAfterSeconds || 60);
        setFreePassMsg(
          'Verification code sent to ' + email + '. Enter the 6-digit code within ' + expMin + ' minutes to activate 5 free conversions/day.',
          '#059669'
        );
      })
      .catch(function () {
        els.sendFreeCodeBtn.disabled = false;
        if (els.resendFreeCodeBtn && Date.now() >= state.resendCooldownUntil) {
          els.resendFreeCodeBtn.disabled = false;
        }
        setFreePassMsg('Could not reach /api/send-code right now. Please try again in a moment.', '#b45309');
      });
  }

  function activateFreePass() {
    if (!els.freePassEmail || !els.claimFreePassBtn || !els.freePassMsg) return;
    var email = (els.freePassEmail.value || '').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFreePassMsg('Please enter a valid email address.', '#dc2626');
      return;
    }
    var code = els.freePassCode ? (els.freePassCode.value || '').replace(/\s+/g, '') : '';
    if (!/^\d{6}$/.test(code)) {
      setFreePassMsg('Enter the 6-digit verification code sent to your email.', '#dc2626');
      if (els.freePassCode) els.freePassCode.focus();
      return;
    }

    els.claimFreePassBtn.disabled = true;
    setFreePassMsg('Verifying code…', '');

    fetch('/api/verify-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, code: code })
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          return { ok: r.ok, status: r.status, data: j };
        });
      })
      .then(function (res) {
        els.claimFreePassBtn.disabled = false;
        if (!res.ok || !res.data || !res.data.token) {
          var errCode = res.data && res.data.code;
          if (errCode === 'CODE_EXPIRED' || errCode === 'TOO_MANY_ATTEMPTS' || res.status === 410) {
            if (els.freePassCode) els.freePassCode.value = '';
          }
          setFreePassMsg(
            formatFreePassError(res.data, res.status, 'Verification failed. Your free pass was not activated — please try again.'),
            '#dc2626'
          );
          return;
        }

        state.freePassToken = String(res.data.token).trim();
        try { localStorage.setItem(STORAGE_FREE_TOKEN, state.freePassToken); } catch (e) {}
        if (!isPaid()) state.plan = 'free';
        var limit = typeof res.data.dailyLimit === 'number' ? res.data.dailyLimit : FREE_DAILY_LIMIT;
        if (typeof res.data.remaining === 'number') {
          state.freeUsedToday = Math.min(limit, Math.max(0, limit - res.data.remaining));
          try {
            localStorage.setItem(STORAGE_FREE, JSON.stringify({ date: state.freeUsageDate, count: state.freeUsedToday }));
          } catch (e) {}
        }
        state.freePassPendingEmail = '';
        clearResendCooldown();
        els.freePassEmail.value = '';
        if (els.freePassCode) els.freePassCode.value = '';
        if (els.freePassCodeRow) els.freePassCodeRow.hidden = true;
        var left = Math.max(0, limit - state.freeUsedToday);
        if (res.data.alreadyClaimed) {
          setFreePassMsg(
            'This email has already claimed its free pass — switched to this browser (' + left + ' of ' + limit + ' free conversions left today).',
            '#059669'
          );
          showToolMsg('Free pass moved to this browser: ' + left + ' of ' + limit + ' free conversions left today.', 'ok');
        } else {
          setFreePassMsg(
            'Email verified! Free daily pass active: ' + left + ' of ' + limit + ' free conversions left today.',
            '#059669'
          );
          showToolMsg('Email verified — 5 free conversions/day activated. You can generate prompts now.', 'ok');
        }
        if (els.toggleFreePassBtn) els.toggleFreePassBtn.setAttribute('aria-expanded', 'false');
        updateQuotaUI();
      })
      .catch(function () {
        els.claimFreePassBtn.disabled = false;
        setFreePassMsg('Could not reach /api/verify-code right now. Please try again in a moment.', '#b45309');
      });
  }

  function disconnectStoredCreditCode() {
    var prevHistoryKey = historyKey();
    state.creditCode = '';
    state.creditsRemaining = 0;
    state.resultsPaid = false;
    try {
      localStorage.removeItem(STORAGE_CODE);
      if (prevHistoryKey) localStorage.removeItem(prevHistoryKey);
    } catch (e) {}
    loadLocalUsage();
    updateQuotaUI();
    renderOutput();
    if (state.freePassToken) {
      syncFreeQuota();
    }
  }

  function restoreCreditCode(code, silent) {
    var clean = (code || '').trim();
    if (!clean) {
      if (!silent) els.restoreMsg.textContent = 'Enter a credit code to restore.';
      return;
    }
    if (!silent) els.restoreMsg.textContent = 'Checking credit code…';

    fetch('/api/credits/status?code=' + encodeURIComponent(clean))
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          return { ok: r.ok, status: r.status, data: j };
        });
      })
      .then(function (res) {
        var explicitlyInvalid = res.status === 401 || res.status === 404 || (res.data && res.data.valid === false);
        if (!res.ok || !res.data || res.data.valid === false) {
          if (explicitlyInvalid && state.creditCode === clean) {
            disconnectStoredCreditCode();
            if (silent) {
              showToolMsg(
                state.freePassToken
                  ? 'Saved credit code is invalid or expired and was removed. Switched back to your 5/day free pass.'
                  : 'Saved credit code is invalid or expired and was removed.',
                'warn'
              );
            }
          }
          if (!silent) {
            var invalidMsg = (res.data && res.data.error) || 'Credit code not found or expired.';
            if (explicitlyInvalid && state.freePassToken) {
              invalidMsg += ' Switched back to your 5/day free pass.';
            }
            els.restoreMsg.textContent = invalidMsg;
            els.restoreMsg.style.color = '#dc2626';
          }
          return;
        }
        var isPro = res.data.tier === 'pro_monthly' || res.data.plan === 'pro' || res.data.plan === 'pro_monthly';
        var rem = isPro
          ? (typeof res.data.remaining === 'number' ? res.data.remaining : null)
          : (typeof res.data.remaining === 'number'
            ? res.data.remaining
            : (typeof res.data.creditsBalance === 'number'
              ? res.data.creditsBalance
              : (typeof res.data.creditsRemaining === 'number' ? res.data.creditsRemaining : 0)));
        if (!isPro && rem <= 0) {
          if (state.creditCode === clean) {
            state.creditsRemaining = 0;
            loadLocalUsage();
            if (state.freePassToken) syncFreeQuota();
          }
          if (!silent) {
            els.restoreMsg.textContent = 'This credit code has 0 credits remaining. Top up or subscribe below, or continue with free conversions.';
            els.restoreMsg.style.color = '#b45309';
          }
          updateQuotaUI();
          renderOutput();
          return;
        }
        state.creditCode = clean;
        state.plan = isPro ? 'pro' : 'credits';
        state.creditsRemaining = rem;
        try { localStorage.setItem(STORAGE_CODE, clean); } catch (e) {}
        if (!silent) {
          els.restoreMsg.textContent = isPro
            ? (typeof state.creditsRemaining === 'number'
              ? 'Pro subscription restored: ' + state.creditsRemaining + ' of 1,000 conversions remaining this billing period.'
              : 'Pro subscription restored: remaining allowance temporarily unavailable (1,000 conversions/month plan).')
            : 'Credit code restored: ' + state.creditsRemaining + ' credits active.';
          els.restoreMsg.style.color = '#059669';
        }
        updateQuotaUI();
        renderOutput();
      })
      .catch(function () {
        if (!silent) {
          els.restoreMsg.textContent = 'Could not reach /api/credits/status right now. Your code is saved locally and will sync when the API is available.';
          els.restoreMsg.style.color = '#b45309';
        }
      });
  }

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
        var mode = res.ok && res.data && (res.data.mode === 'test' || res.data.mode === 'live') ? res.data.mode : null;
        state.checkoutMode = mode;
        if (els.checkoutModeNote) els.checkoutModeNote.textContent = checkoutModeCopy(mode);
        return mode;
      })
      .catch(function () {
        state.checkoutMode = null;
        if (els.checkoutModeNote) els.checkoutModeNote.textContent = checkoutModeCopy(null);
        return null;
      });
  }

  function openCheckoutDrawer(plan) {
    state.selectedCheckoutPlan = plan;
    els.checkoutDrawer.hidden = false;
    els.checkoutPlanLabel.textContent = plan === 'pro_monthly'
      ? 'Selected: Pro Monthly Subscription ($9.99/month · 1,000 conversions/month · all 4 formats, batch 10 & history)'
      : 'Selected: 200 Credits Pack ($4.99 one-time · never expires)';
    els.checkoutMsg.textContent = '';
    syncCheckoutModeNote();
    els.checkoutEmail.focus();
  }

  function submitCheckout() {
    var email = (els.checkoutEmail.value || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      els.checkoutMsg.textContent = 'Enter a valid email address for your receipt and credit code.';
      els.checkoutMsg.style.color = '#dc2626';
      return;
    }
    var plan = state.selectedCheckoutPlan || 'credits_200';
    var shownMode = state.checkoutMode;
    els.checkoutSubmitBtn.disabled = true;
    els.checkoutMsg.textContent = 'Confirming checkout mode…';
    els.checkoutMsg.style.color = '';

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
        els.checkoutMsg.textContent = 'Opening Waffo checkout…';
        return fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan: plan, email: email, expectedMode: freshMode, token: token, source: getFirstTouchSource() })
        })
          .then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (j) {
              return { ok: r.ok, status: r.status, data: j };
            });
          })
          .then(function (res) {
            if (res.status === 409 && res.data && res.data.code === 'CHECKOUT_MODE_CHANGED') {
              var serverMode = res.data.mode === 'test' || res.data.mode === 'live' ? res.data.mode : null;
              state.checkoutMode = serverMode;
              if (els.checkoutModeNote) els.checkoutModeNote.textContent = checkoutModeCopy(serverMode);
              throw new Error(res.data.error || 'Checkout mode changed. Review the notice above and confirm again.');
            }
            if (!res.ok || !res.data || !res.data.checkoutUrl) {
              throw new Error((res.data && res.data.error) || 'Could not start Waffo checkout.');
            }
            var saved = false;
            try {
              var orders = JSON.parse(localStorage.getItem(STORAGE_ORDERS) || '[]');
              orders.unshift({ orderId: res.data.orderId || '', plan: plan, at: Date.now(), token: token });
              var orderHistory = JSON.stringify(orders.slice(0, 10));
              localStorage.setItem(STORAGE_ORDERS, orderHistory);
              saved = localStorage.getItem(STORAGE_ORDERS) === orderHistory;
            } catch (e) {}
            if (!saved) throw new Error('Enable browser storage to continue to payment and receive your credit code.');
            window.location.href = res.data.checkoutUrl;
          });
      })
      .catch(function (err) {
        els.checkoutSubmitBtn.disabled = false;
        els.checkoutMsg.textContent = (err && err.message) || 'Checkout service unavailable right now. Please try again shortly.';
        els.checkoutMsg.style.color = '#dc2626';
      });
  }

  function init() {
    els.planBadge = qs('plan-badge');
    els.quotaText = qs('quota-text');
    els.toggleFreePassBtn = qs('toggle-free-pass-btn');
    els.freePassPanel = qs('free-pass-panel');
    els.freePassEmail = qs('free-pass-email');
    els.sendFreeCodeBtn = qs('send-free-code-btn');
    els.freePassCodeRow = qs('free-pass-code-row');
    els.freePassCode = qs('free-pass-code');
    els.claimFreePassBtn = qs('claim-free-pass-btn');
    els.resendFreeCodeBtn = qs('resend-free-code-btn');
    els.freePassMsg = qs('free-pass-msg');
    els.toggleRestoreBtn = qs('toggle-restore-btn');
    els.restorePanel = qs('restore-panel');
    els.creditCodeInput = qs('credit-code-input');
    els.restoreCodeBtn = qs('restore-code-btn');
    els.clearCodeBtn = qs('clear-code-btn');
    els.restoreMsg = qs('restore-msg');
    els.modeSingle = qs('mode-single');
    els.modeBatch = qs('mode-batch');
    els.dropzone = qs('dropzone');
    els.dropzoneTitle = qs('dropzone-title');
    els.fileInput = qs('file-input');
    els.previewContainer = qs('preview-container');
    els.convertBtn = qs('convert-btn');
    els.clearFilesBtn = qs('clear-files-btn');
    els.toolMsg = qs('tool-msg');
    els.outputBox = qs('output-box');
    els.charCount = qs('char-count');
    els.copyBtn = qs('copy-btn');
    els.optimizeLink = qs('optimize-link');
    els.upgradePanel = qs('upgrade-panel');
    els.paywallHeading = qs('paywall-heading');
    els.paywallCopy = qs('paywall-copy');
    els.checkoutDrawer = qs('checkout-drawer');
    els.checkoutPlanLabel = qs('checkout-plan-label');
    els.checkoutModeNote = qs('checkout-mode-note');
    els.checkoutEmail = qs('checkout-email');
    els.checkoutSubmitBtn = qs('checkout-submit-btn');
    els.checkoutMsg = qs('checkout-msg');
    els.historyBadge = qs('history-badge');
    els.historyLocked = qs('history-locked');
    els.historyList = qs('history-list');
    els.clearHistoryBtn = qs('clear-history-btn');
    els.historyRestoreLink = qs('history-restore-link');

    if (!els.dropzone) return;

    loadLocalUsage();
    updateQuotaUI();
    if (state.creditCode) {
      els.creditCodeInput.value = state.creditCode;
      restoreCreditCode(state.creditCode, true);
    } else if (state.freePassToken) {
      syncFreeQuota();
    }

    if (els.toggleFreePassBtn && els.freePassPanel) {
      els.toggleFreePassBtn.addEventListener('click', function () {
        var open = els.freePassPanel.hidden;
        els.freePassPanel.hidden = !open;
        els.toggleFreePassBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && els.freePassEmail) els.freePassEmail.focus();
      });
    }

    if (els.sendFreeCodeBtn) {
      els.sendFreeCodeBtn.addEventListener('click', sendFreePassCode);
    }

    if (els.resendFreeCodeBtn) {
      els.resendFreeCodeBtn.addEventListener('click', sendFreePassCode);
    }

    if (els.claimFreePassBtn) {
      els.claimFreePassBtn.addEventListener('click', activateFreePass);
    }

    if (els.freePassEmail) {
      els.freePassEmail.addEventListener('input', function () {
        var cur = (els.freePassEmail.value || '').trim();
        if (state.freePassPendingEmail && cur !== state.freePassPendingEmail) {
          state.freePassPendingEmail = '';
          if (els.freePassCodeRow) els.freePassCodeRow.hidden = true;
          if (els.freePassCode) els.freePassCode.value = '';
          clearResendCooldown();
        }
      });
      els.freePassEmail.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          sendFreePassCode();
        }
      });
    }

    if (els.freePassCode) {
      els.freePassCode.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          activateFreePass();
        }
      });
    }

    els.toggleRestoreBtn.addEventListener('click', function () {
      var open = els.restorePanel.hidden;
      els.restorePanel.hidden = !open;
      els.toggleRestoreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) els.creditCodeInput.focus();
    });

    if (els.historyRestoreLink) {
      els.historyRestoreLink.addEventListener('click', function (e) {
        e.preventDefault();
        els.restorePanel.hidden = false;
        els.toggleRestoreBtn.setAttribute('aria-expanded', 'true');
        els.creditCodeInput.focus();
      });
    }

    els.restoreCodeBtn.addEventListener('click', function () {
      restoreCreditCode(els.creditCodeInput.value, false);
    });

    els.clearCodeBtn.addEventListener('click', function () {
      var prevHistoryKey = historyKey();
      state.creditCode = '';
      state.creditsRemaining = 0;
      state.resultsPaid = false;
      try {
        localStorage.removeItem(STORAGE_CODE);
        if (prevHistoryKey) localStorage.removeItem(prevHistoryKey);
      } catch (e) {}
      loadLocalUsage();
      els.creditCodeInput.value = '';
      els.restoreMsg.textContent = 'Credit code disconnected from this browser.';
      els.restoreMsg.style.color = '';
      updateQuotaUI();
      renderOutput();
    });

    els.modeSingle.addEventListener('click', function () { setMode('single'); });
    els.modeBatch.addEventListener('click', function () { setMode('batch'); });

    els.fileInput.addEventListener('change', function () {
      addFiles(els.fileInput.files);
      els.fileInput.value = '';
    });

    ['dragenter', 'dragover'].forEach(function (evt) {
      els.dropzone.addEventListener(evt, function (e) {
        e.preventDefault();
        els.dropzone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach(function (evt) {
      els.dropzone.addEventListener(evt, function (e) {
        e.preventDefault();
        els.dropzone.classList.remove('dragover');
      });
    });
    els.dropzone.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
    });

    document.addEventListener('paste', function (e) {
      if (!e.clipboardData || !e.clipboardData.files || !e.clipboardData.files.length) return;
      var imgs = Array.prototype.filter.call(e.clipboardData.files, function (f) {
        return f.type && f.type.indexOf('image/') === 0;
      });
      if (imgs.length) addFiles(imgs);
    });

    els.clearFilesBtn.addEventListener('click', function () {
      state.files = [];
      state.results = null;
      state.resultsPaid = false;
      state.batchResults = [];
      state.currentOptimizePrompt = '';
      try { sessionStorage.removeItem(STORAGE_PENDING_OPT); } catch (e) {}
      renderPreviews();
      renderOutput();
      showToolMsg('', '');
    });

    els.optimizeLink.addEventListener('click', function () {
      try {
        if (state.currentOptimizePrompt) {
          sessionStorage.setItem(STORAGE_PENDING_OPT, JSON.stringify({
            prompt: state.currentOptimizePrompt,
            format: state.activeFormat
          }));
        } else {
          sessionStorage.removeItem(STORAGE_PENDING_OPT);
        }
      } catch (e) {}
    });

    window.addEventListener('pagehide', revokePreviewUrls);

    els.convertBtn.addEventListener('click', runConversion);

    document.querySelectorAll('.tab[data-format]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        selectFormat(tab.getAttribute('data-format'));
      });
    });

    els.copyBtn.addEventListener('click', function () {
      copyText(els.outputBox.textContent || '', els.copyBtn);
    });

    document.querySelectorAll('[data-checkout-plan]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var plan = btn.getAttribute('data-checkout-plan');
        trackFunnelEvent('checkout_click', { plan: plan });
        openCheckoutDrawer(plan);
      });
    });

    els.checkoutSubmitBtn.addEventListener('click', submitCheckout);

    els.clearHistoryBtn.addEventListener('click', function () {
      var key = historyKey();
      if (key) { try { localStorage.removeItem(key); } catch (e) {} }
      renderHistory();
    });

    trackFunnelEvent('visit');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
