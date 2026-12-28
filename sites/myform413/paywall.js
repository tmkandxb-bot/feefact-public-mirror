/* MyForm413 export paywall. Filling stays free; the download button opens checkout.
   Loaded after app.js. Form answers stay in sessionStorage. SSN is never stored. */
(function () {
  'use strict';
  var DRAFT_KEY = 'mf413.applicantDraft';
  var CHECKOUT_DRAFT_KEY = 'mf413.checkoutDraft';
  var ORDER_PREFIX = 'mf413.applicantOrders.';
  var PREPARED_PREFIX = 'mf413.preparedCheckout.';
  var WAIT_KEY = 'mf413.waiting';      // sessionStorage: set when leaving for checkout, cleared on the first load back
  var CHECKOUT_HOSTS = { 'checkout.waffo.ai': true, 'pancake.waffo.ai': true };
  var btn, panel, unlockedApplicant = '', preparedApplicant = '';
  var forwardingDownload = false;
  var downloadLabel = '';

  function pageState() {
    if (window.state) return window.state;
    return state;
  }

  function pageRefreshTotals() {
    if (typeof window.refreshTotals === 'function') return window.refreshTotals();
    if (typeof refreshTotals === 'function') return refreshTotals();
  }

  function pageShowStep(step) {
    if (typeof window.showStep === 'function') return window.showStep(step);
    if (typeof showStep === 'function') return showStep(step);
  }

  function pageResetWizard() {
    if (typeof window.resetWizard === 'function') return window.resetWizard();
    if (typeof resetWizard === 'function') return resetWizard();
    pageRefreshTotals();
  }

  function randomId(bytes) {
    var b = new Uint8Array(bytes); crypto.getRandomValues(b);
    return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }

  function applicantName() {
    return String(pageState().personal.name || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  }

  async function applicantHash(name) {
    var hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name)));
    return Array.prototype.map.call(hash, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }

  function isAllowedCheckoutUrl(url) {
    if (typeof url !== 'string' || !url) return false;
    var parsed;
    try { parsed = new URL(url); } catch (e) { return false; }
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port) return false;
    return CHECKOUT_HOSTS[parsed.hostname] === true;
  }

  function loadOrders(hash) {
    try {
      var stored = JSON.parse(localStorage.getItem(ORDER_PREFIX + hash));
      return Array.isArray(stored) ? stored : [];
    } catch (e) { return []; }
  }

  function saveOrder(hash, order) {
    localStorage.setItem(ORDER_PREFIX + hash, JSON.stringify([order].concat(loadOrders(hash))));
  }

  function discardStored(storage, key) {
    try { storage.removeItem(key); } catch (e) {}
  }

  function serializeDraft() {
    var current = pageState();
    var personal = Object.assign({}, current.personal);
    delete personal.ssn;
    return JSON.stringify(Object.assign({}, current, { personal: personal }));
  }

  // Drop personal.ssn. Try a stripped rewrite, and if that write fails try removal.
  // Each attempt is independent: neither failure may escape the read path.
  function stripStoredSsn(storage, key, saved) {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved) || !saved.personal ||
        !Object.prototype.hasOwnProperty.call(saved.personal, 'ssn')) return saved;
    delete saved.personal.ssn;
    try {
      storage.setItem(key, JSON.stringify(saved));
    } catch (e) {
      discardStored(storage, key);
    }
    return saved;
  }

  function readStoredJson(storage, key) {
    var raw;
    try { raw = storage.getItem(key); } catch (e) { return null; }
    if (!raw) return null;
    var saved;
    try { saved = JSON.parse(raw); } catch (e) {
      discardStored(storage, key);
      return null;
    }
    if (!saved || typeof saved !== 'object') {
      discardStored(storage, key);
      return null;
    }
    if (!Array.isArray(saved)) stripStoredSsn(storage, key, saved);
    return saved;
  }

  function scrubStoredDrafts() {
    [sessionStorage, localStorage].forEach(function (storage) {
      try {
        var keys = [];
        for (var i = 0; i < storage.length; i++) {
          var key = storage.key(i);
          if (key && key.indexOf('mf413.') === 0) keys.push(key);
        }
        keys.forEach(function (key) {
          var raw;
          try { raw = storage.getItem(key); } catch (e) { return; }
          if (!raw) return;
          var trimmed = String(raw).trim();
          if (!trimmed || (trimmed.charAt(0) !== '{' && trimmed.charAt(0) !== '[')) return;
          readStoredJson(storage, key);
        });
      } catch (e) {}
    });
  }

  function saveDraft() {
    try {
      sessionStorage.setItem(DRAFT_KEY, serializeDraft());
      try {
        if (localStorage.getItem(DRAFT_KEY)) localStorage.setItem(DRAFT_KEY, serializeDraft());
      } catch (e) {
        discardStored(localStorage, DRAFT_KEY);
      }
      return true;
    } catch (e) { return false; }
  }

  function applyDraft(saved) {
    var current = pageState();
    Object.keys(saved).forEach(function (k) { if (k in current) current[k] = saved[k]; });
    if (current.personal) delete current.personal.ssn;
    document.querySelectorAll('[data-g][data-k]').forEach(function (el) {
      if (el.dataset.g === 'personal' && el.dataset.k === 'ssn') { el.value = ''; return; }
      var v = (current[el.dataset.g] || {})[el.dataset.k]; if (v != null) el.value = v;
    });
    document.querySelectorAll('[data-arr][data-k]').forEach(function (el) {
      var row = (current[el.dataset.arr] || [])[+el.dataset.idx]; if (row && row[el.dataset.k] != null) el.value = row[el.dataset.k];
    });
    pageRefreshTotals();
  }

  function restoreDraft() {
    scrubStoredDrafts();
    var saved = readStoredJson(sessionStorage, DRAFT_KEY);
    if (!saved) saved = readStoredJson(sessionStorage, CHECKOUT_DRAFT_KEY);
    if (!saved) saved = readStoredJson(localStorage, DRAFT_KEY);
    if (!saved || Array.isArray(saved)) return false;
    try {
      applyDraft(saved);
      return true;
    } catch (e) { return false; }
  }

  function clearMf413Keys(storage) {
    try {
      var doomed = [];
      for (var i = 0; i < storage.length; i++) {
        var key = storage.key(i);
        if (key && key.indexOf('mf413.') === 0) doomed.push(key);
      }
      doomed.forEach(function (key) { storage.removeItem(key); });
    } catch (e) {}
  }

  function checkOrderStatus(order, hash) {
    return fetch('/api/order-status?order=' + encodeURIComponent(order.orderId) + '&applicant=' + encodeURIComponent(hash), {
      headers: {Authorization: 'Bearer ' + order.token}
    })
      .then(function (r) { return r.json(); })
      .catch(function () { return null; });
  }

  function setMsg(text, isError) {
    var m = panel.querySelector('.pw-msg');
    m.textContent = text || '';
    if (m.classList) m.classList.toggle('err', !!isError);
  }

  function hidePrepared() {
    panel.querySelector('.pw-next').hidden = true;
    panel.querySelector('.pw-issued-code').value = '';
    panel.querySelector('.pw-continue').onclick = null;
    panel.querySelector('.pw-pay').disabled = false;
    preparedApplicant = '';
  }

  function rejectCheckout(hash, message) {
    try { if (hash) sessionStorage.removeItem(PREPARED_PREFIX + hash); } catch (e) {}
    hidePrepared();
    setMsg(message || 'Checkout could not be opened because the payment link failed a safety check.', true);
  }

  function showPrepared(name, hash, checkout) {
    if (!isAllowedCheckoutUrl(checkout && checkout.checkoutUrl)) {
      rejectCheckout(hash);
      return false;
    }
    panel.querySelector('.pw-email').value = checkout.email;
    panel.querySelector('.pw-issued-code').value = checkout.token;
    panel.querySelector('.pw-continue').onclick = function () {
      if (name !== applicantName() || !saveDraft()) {
        setMsg('Return to the original applicant name and allow browser storage to continue.', true);
        return;
      }
      if (checkout.expiresAt <= Date.now()) {
        sessionStorage.removeItem(PREPARED_PREFIX + hash);
        hidePrepared();
        setMsg('This checkout has expired. Prepare a new checkout to continue.', true);
        return;
      }
      if (!isAllowedCheckoutUrl(checkout.checkoutUrl)) {
        rejectCheckout(hash);
        return;
      }
      sessionStorage.setItem(WAIT_KEY, '1');
      window.location.href = checkout.checkoutUrl;
    };
    panel.querySelector('.pw-next').hidden = false;
    panel.querySelector('.pw-pay').disabled = true;
    preparedApplicant = name;
    setMsg('');
    return true;
  }

  function resumePrepared(name, hash) {
    try {
      var key = PREPARED_PREFIX + hash;
      var raw = sessionStorage.getItem(key);
      if (!raw) return false;
      var checkout;
      try { checkout = JSON.parse(raw); } catch (e) {
        discardStored(sessionStorage, key);
        return false;
      }
      if (!checkout) return false;
      if (!(checkout.expiresAt > Date.now()) || !isAllowedCheckoutUrl(checkout.checkoutUrl)) {
        sessionStorage.removeItem(key);
        if (preparedApplicant === name) hidePrepared();
        if (checkout && !isAllowedCheckoutUrl(checkout.checkoutUrl)) {
          setMsg('Checkout could not be opened because the payment link failed a safety check.', true);
        }
        return false;
      }
      return showPrepared(name, hash, checkout);
    } catch (e) { return false; }
  }

  function buildPanel() {
    panel = document.createElement('div');
    panel.id = 'paywall'; panel.hidden = true;
    panel.innerHTML =
      '<p class="pw-lead"><b>Filling was free.</b> Downloading your completed Form 413 is $29 — $19 for your first statement.</p>' +
      '<label>Email for your payment <input type="email" class="pw-email" autocomplete="email" placeholder="you@example.com"></label>' +
      '<div class="btnrow pw-payrow"><button class="btn pw-pay" type="button">Prepare secure checkout</button></div>' +
      '<div class="pw-next" hidden><label>Save this private recovery code before paying <input class="pw-issued-code" type="text" readonly></label>' +
      '<p class="small">Use the same applicant name, checkout email and this code to download on another browser.</p>' +
      '<button class="btn pw-continue" type="button">Continue to secure checkout</button></div>' +
      '<details><summary>Already paid? Restore your download</summary>' +
      '<label>Recovery code <input type="text" class="pw-recovery" autocomplete="off" spellcheck="false"></label>' +
      '<button class="btn ghost pw-restore" type="button">Restore download</button></details>' +
      '<p class="small pw-msg" role="status"></p>';
    btn.closest('.btnrow').insertAdjacentElement('afterend', panel);
    panel.querySelector('.pw-pay').addEventListener('click', startCheckout);
    panel.querySelector('.pw-restore').addEventListener('click', restorePayment);
  }

  async function startCheckout() {
    var name = applicantName();
    if (!name) { setMsg('Enter the applicant’s full name before checkout.', true); return; }
    var email = panel.querySelector('.pw-email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setMsg('Enter a valid email address.', true); return; }
    var pay = panel.querySelector('.pw-pay'); pay.disabled = true; setMsg('Opening checkout…');
    var token = randomId(32);
    var ready = false;
    var hash = '';
    try {
      hash = await applicantHash(name);
      if (await paidSinceLoad(name, hash)) {
        btn.textContent = 'Payment received — download your Form 413 (PDF)';
        return;
      }
      if (name !== applicantName()) return;
      if (resumePrepared(name, hash)) { ready = true; return; }
      if (!saveDraft()) throw new Error('Allow browser storage before starting checkout.');
      var r = await fetch('/api/checkout', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: email, token: token, applicantHash: hash})
      });
      var result = await r.json();
      if (!r.ok || !result.checkoutUrl || !(result.expiresAt > Date.now())) {
        throw new Error(result.error || 'Could not start checkout.');
      }
      if (!isAllowedCheckoutUrl(result.checkoutUrl)) {
        rejectCheckout(hash);
        return;
      }
      var checkout = {email: email, token: token, checkoutUrl: result.checkoutUrl, expiresAt: result.expiresAt};
      sessionStorage.setItem(PREPARED_PREFIX + hash, JSON.stringify(checkout));
      saveOrder(hash, {orderId: result.orderId, token: token});
      if (name !== applicantName()) return;
      showPrepared(name, hash, checkout);
      ready = true;
    } catch (e) {
      setMsg(e.message || 'Could not start checkout. Please try again.', true);
    } finally {
      pay.disabled = ready;
    }
  }

  async function restorePayment() {
    var name = applicantName();
    var email = panel.querySelector('.pw-email').value.trim();
    var code = panel.querySelector('.pw-recovery').value.trim().toLowerCase();
    if (!name || !email || !code) { setMsg('Enter the original applicant name, checkout email and recovery code.', true); return; }
    try {
      var hash = await applicantHash(name);
      var res = await fetch('/api/recover', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: email, applicantHash: hash, recoveryCode: code})
      });
      var result = await res.json();
      if (!res.ok || !result.orderId) throw new Error(result.error || 'Could not restore this download.');
      if (name !== applicantName()) return;
      saveOrder(hash, {orderId: result.orderId, token: code});
      if (await paidSinceLoad(name, hash)) btn.textContent = 'Payment restored — download your Form 413 (PDF)';
    } catch (e) {
      setMsg(e.message || 'Could not restore this download.', true);
    }
  }

  async function paidSinceLoad(name, hash) {
    if (!name) return false;
    hash = hash || await applicantHash(name);
    var orders = loadOrders(hash);
    var results = await Promise.all(orders.map(function (order) { return checkOrderStatus(order, hash); }));
    if (name !== applicantName()) return false;
    try {
      var key = PREPARED_PREFIX + hash;
      var checkout = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (checkout && results.some(function (result, i) {
        return result && (result.paid || result.refunded) && orders[i].token === checkout.token;
      })) {
        sessionStorage.removeItem(key);
        hidePrepared();
      }
    } catch (e) {}
    if (!results.some(function (result) { return result && result.paid === true; })) return false;
    unlockedApplicant = name;
    panel.hidden = true;
    return true;
  }

  // After checkout the webhook can land a few seconds after the buyer returns.
  function waitForPayment(name, tries) {
    paidSinceLoad(name).then(function (paid) {
      if (paid) {
        btn.textContent = 'Payment received — download your Form 413 (PDF)';
      } else if (tries > 0 && name === applicantName()) {
        setTimeout(function () { waitForPayment(name, tries - 1); }, 2000);
      } else {
        panel.hidden = false; panel.querySelector('.pw-pay').disabled = false;
        setMsg('We have not received your payment confirmation yet. If you paid, reload this page in a minute — your answers are kept in this tab.', true);
      }
    });
  }

  function relockDownload() {
    unlockedApplicant = '';
    if (btn) btn.textContent = downloadLabel;
    if (panel) panel.hidden = true;
  }

  function clearPaywallInputs() {
    if (!panel) return;
    var email = panel.querySelector('.pw-email');
    var recovery = panel.querySelector('.pw-recovery');
    if (email) email.value = '';
    if (recovery) recovery.value = '';
  }

  function clearAllFormData() {
    clearMf413Keys(sessionStorage);
    clearMf413Keys(localStorage);
    pageResetWizard();
    preparedApplicant = '';
    relockDownload();
    if (panel) {
      hidePrepared();
      clearPaywallInputs();
      panel.hidden = true;
      setMsg('');
    }
    var status = document.getElementById('clearFormStatus');
    if (status) status.textContent = 'Cleared all form data stored in this browser.';
  }

  function requestClearAllFormData() {
    var confirmed = false;
    try {
      confirmed = window.confirm('Clear all form data stored in this browser? This also removes saved drafts and paid download credentials stored here.');
    } catch (e) { confirmed = false; }
    if (!confirmed) return;
    clearAllFormData();
  }

  document.addEventListener('DOMContentLoaded', function () {
    btn = document.getElementById('downloadBtn');
    var clearBtn = document.getElementById('clearFormBtn');
    if (clearBtn) clearBtn.addEventListener('click', requestClearAllFormData);
    scrubStoredDrafts();
    if (!btn || !['test-checkout', 'live-checkout'].includes(btn.dataset.downloadMode)) return;
    buildPanel();
    downloadLabel = btn.textContent;
    // Capture phase: runs before app.js's own click handler on the button.
    btn.addEventListener('click', function (e) {
      if (forwardingDownload) return;
      var name = applicantName();
      e.stopImmediatePropagation(); e.preventDefault();
      return (async function () {
        var hash = name ? await applicantHash(name) : '';
        if (await paidSinceLoad(name, hash)) {
          forwardingDownload = true;
          try { btn.click(); } finally { forwardingDownload = false; }
          return;
        }
        if (name !== applicantName()) return;
        relockDownload();
        panel.hidden = false; panel.querySelector('.pw-email').focus();
        if (name && resumePrepared(name, hash)) return;
        setMsg(name ? '' : 'Enter the applicant’s full name before checkout.', !name);
      })();
    }, true);

    var hadDraft = restoreDraft();
    var nameField = document.querySelector('[data-g="personal"][data-k="name"]');
    document.addEventListener('input', function (e) {
      if (e.target.matches('[data-g][data-k], [data-arr][data-k]')) saveDraft();
      if (e.target === nameField && preparedApplicant && preparedApplicant !== applicantName()) {
        hidePrepared();
      }
      if (e.target === nameField && unlockedApplicant && unlockedApplicant !== applicantName()) {
        relockDownload();
      }
    });
    var returning = false;
    try { returning = hadDraft && sessionStorage.getItem(WAIT_KEY) === '1'; sessionStorage.removeItem(WAIT_KEY); } catch (e) {}
    if (returning) {
      pageShowStep(6);
      panel.hidden = false; setMsg('Checking your payment…'); panel.querySelector('.pw-pay').disabled = true;
      waitForPayment(applicantName(), 30);
    }
    if (/[?&]paid=/.test(location.search) && history.replaceState) {
      history.replaceState(null, '', location.pathname + location.hash);
    }
  });

  window.MF413Paywall = { isAllowedCheckoutUrl: isAllowedCheckoutUrl };
})();
