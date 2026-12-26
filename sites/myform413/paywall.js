/* MyForm413 local drafts and export paywall. Loaded after app.js. */
(function () {
  'use strict';
  var DRAFT_KEY = 'mf413.applicantDraft';
  var DRAFT_CLEAR_KEY = 'mf413.draftCleared';
  var ORDER_PREFIX = 'mf413.applicantOrders.';
  var PREPARED_PREFIX = 'mf413.preparedCheckout.';
  var CHECKOUT_DRAFT_KEY = 'mf413.checkoutDraft';
  var WAIT_KEY = 'mf413.waiting';      // sessionStorage: set when leaving for checkout, cleared on the first load back
  var DRAFT_FIELDS = '[data-g][data-k], [data-arr][data-k]';
  var draftTimer, draftStatus, draftGeneration, statementId, draftRevision, sharedStatementId;
  var openedNewStatement = /[?&]new-statement=1(?:&|$)/.test(location.search);
  var startBlank = openedNewStatement;
  var btn, panel, unlockedApplicant = '', preparedApplicant = '';
  var forwardingDownload = false;

  function randomId(bytes) {
    var b = new Uint8Array(bytes); crypto.getRandomValues(b);
    return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }

  function applicantName() {
    return String(state.personal.name || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  }

  async function applicantHash(name) {
    var hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name)));
    return Array.prototype.map.call(hash, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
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

  function isCheckoutMode() {
    return !!(btn && (btn.dataset.downloadMode === 'test-checkout' || btn.dataset.downloadMode === 'live-checkout'));
  }

  function discardStored(storage, key) {
    try { storage.removeItem(key); } catch (e) {}
  }

  function serializeDraft(id, revision, checkoutBase) {
    var personal = Object.assign({}, state.personal);
    delete personal.ssn;
    return JSON.stringify(Object.assign({}, state, {personal: personal, statementId: id, draftRevision: revision, checkoutBase: checkoutBase}));
  }

  // Drop personal.ssn. Try a stripped rewrite, and if that write fails try removal.
  // Each attempt is independent: neither failure may escape the read path.
  function stripStoredSsn(storage, key, saved) {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved) || !saved.personal ||
        !Object.prototype.hasOwnProperty.call(saved.personal, 'ssn')) return null;
    delete saved.personal.ssn;
    var raw = JSON.stringify(saved);
    try {
      storage.setItem(key, raw);
    } catch (e) {
      discardStored(storage, key);
    }
    return raw;
  }

  function readSharedDraft() {
    var raw;
    try { raw = localStorage.getItem(DRAFT_KEY); } catch (e) { return {revision: null}; }
    if (!raw) return {revision: null};
    var saved;
    try { saved = JSON.parse(raw); } catch (e) {
      discardStored(localStorage, DRAFT_KEY);
      return {revision: null};
    }
    var stripped = stripStoredSsn(localStorage, DRAFT_KEY, saved);
    if (stripped) raw = stripped;
    // Pre-revision drafts still participate in conflict detection until first saved.
    return {raw: raw, id: saved && saved.statementId, revision: (saved && saved.draftRevision) || raw};
  }

  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = undefined;
    try {
      var currentGeneration = localStorage.getItem(DRAFT_CLEAR_KEY);
      if (currentGeneration !== draftGeneration) {
        invalidateDraft(currentGeneration);
        return false;
      }
      var shared = readSharedDraft();
      if (shared.id !== sharedStatementId || shared.revision !== draftRevision) {
        if (!shared.raw) invalidateDraft(currentGeneration, statementId);
        else if (draftStatus) draftStatus.textContent = 'Another tab saved a newer draft. Reopen the form to edit it.';
        return false;
      }
      if (!statementId) statementId = randomId(16);
      var revision = randomId(16);
      localStorage.setItem(DRAFT_KEY, serializeDraft(statementId, revision));
      draftRevision = revision;
      sharedStatementId = statementId;
      if (draftStatus) draftStatus.textContent = 'Autosaved in this browser on this device only — never uploaded.';
    } catch (e) {
      if (draftStatus) draftStatus.textContent = 'This browser could not save your draft. Form answers are never uploaded.';
      return false;
    }
    if (startBlank) {
      try {
        var url = new URL(location.href);
        url.searchParams.delete('new-statement');
        history.replaceState(null, '', url.pathname + url.search + url.hash);
        startBlank = false;
      } catch (e) {}
    }
    return true;
  }

  function applyDraft(saved) {
    document.querySelectorAll(DRAFT_FIELDS).forEach(function (el) {
      var group = el.dataset.g, key = el.dataset.k, arr = el.dataset.arr, idx = +el.dataset.idx;
      var values = arr ? (saved[arr] || [])[idx] : saved[group];
      var value = values && values[key];
      el.value = (group === 'personal' && key === 'ssn') || typeof value !== 'string' ? '' : value;
      var target = arr ? state[arr][idx] : state[group];
      if (el.value === '') delete target[key];
      else target[key] = el.value;
    });
    refreshTotals();
  }

  function readLegacyDraft() {
    try {
      var raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      var saved;
      try { saved = JSON.parse(raw); } catch (e) {
        discardStored(sessionStorage, DRAFT_KEY);
        return null;
      }
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
        discardStored(sessionStorage, DRAFT_KEY);
        return null;
      }
      return stripStoredSsn(sessionStorage, DRAFT_KEY, saved) || raw;
    } catch (e) { return null; }
  }

  function restoreDraft(returning) {
    var checkoutDraft, checkoutSaved, shared, stored = {};
    var legacy = readLegacyDraft();
    try {
      if (isCheckoutMode()) {
        checkoutDraft = sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
        if (checkoutDraft) {
          try {
            checkoutSaved = JSON.parse(checkoutDraft);
          } catch (e) {
            discardStored(sessionStorage, CHECKOUT_DRAFT_KEY);
            checkoutDraft = null;
            checkoutSaved = undefined;
          }
          if (checkoutSaved) {
            var strippedCheckout = stripStoredSsn(sessionStorage, CHECKOUT_DRAFT_KEY, checkoutSaved);
            if (strippedCheckout) checkoutDraft = strippedCheckout;
          }
        }
      }
    } catch (e) {}
    try {
      stored = readSharedDraft();
      shared = stored.raw;
    } catch (e) {}
    var base = checkoutSaved && checkoutSaved.checkoutBase;
    if (checkoutSaved && (!base || (base.id || undefined) !== stored.id || base.revision !== stored.revision ||
        base.generation !== (draftGeneration || null))) {
      discardCheckoutDraft();
      discardStored(sessionStorage, DRAFT_KEY);
      if (stored.revision === null) draftRevision = null;
      if (draftStatus) draftStatus.textContent = 'Saved form data changed in another tab. Re-enter the original applicant name to access a paid download.';
      return false;
    }
    draftRevision = stored.revision;
    sharedStatementId = stored.id;
    if (startBlank) return false;
    try {
      var raw = checkoutDraft || (returning && legacy) || shared || legacy;
      if (!raw) return false;
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return false;
      // A different legacy body stays visible for payment return, but it must not
      // become the writable head of the other applicant's shared slot. A sentinel
      // revision stays unequal even when statementId and draftRevision collide.
      if (raw === legacy && shared && raw !== shared) {
        statementId = saved.statementId;
        sharedStatementId = statementId;
        draftRevision = randomId(16);
        if (draftRevision === stored.revision) draftRevision += '0';
      } else if (raw === shared || raw === checkoutDraft) statementId = saved.statementId;
      applyDraft(saved);
      if (!checkoutDraft && !shared && raw === legacy && saveDraft()) {
        discardStored(sessionStorage, DRAFT_KEY);
      }
      return true;
    } catch (e) {
      if (draftStatus) draftStatus.textContent = 'This browser could not restore your draft. Form answers are never uploaded.';
      return false;
    }
  }

  function resetDraft() {
    statementId = undefined;
    applyDraft({});
    var nameField = document.querySelector('[data-g="personal"][data-k="name"]');
    if (nameField) nameField.dispatchEvent(new Event('input', {bubbles: true}));
    clearTimeout(draftTimer);
    draftTimer = undefined;
    discardCheckoutDraft();
    discardStored(sessionStorage, DRAFT_KEY);
    showStep(1);
  }

  function clearDraft() {
    var clearedStatement = statementId;
    resetDraft();
    try {
      localStorage.removeItem(DRAFT_KEY);
      draftRevision = null;
      sharedStatementId = undefined;
      if (draftStatus) draftStatus.textContent = 'Saved form data cleared from this browser.';
    } catch (e) {
      if (draftStatus) draftStatus.textContent = 'The form was cleared, but the saved draft could not be removed. Clear this site’s data in your browser settings.';
    }
    try {
      var generation = randomId(16) + ':' + (clearedStatement || '');
      localStorage.setItem(DRAFT_CLEAR_KEY, generation);
      draftGeneration = generation;
    } catch (e) {}
  }

  function invalidateDraft(generation, clearedStatement) {
    clearTimeout(draftTimer);
    draftTimer = undefined;
    if (!openedNewStatement || (statementId && clearedStatement === statementId)) resetDraft();
    if (!localStorage.getItem(DRAFT_KEY)) {
      draftRevision = null;
      sharedStatementId = undefined;
    }
    draftGeneration = generation;
    if (draftStatus) draftStatus.textContent = 'Saved form data cleared from this browser.';
  }

  function discardCheckoutDraft() {
    discardStored(sessionStorage, CHECKOUT_DRAFT_KEY);
  }

  function checkOrderStatus(order, hash) {
    return fetch('/api/order-status?order=' + encodeURIComponent(order.orderId) + '&applicant=' + encodeURIComponent(hash), {
      headers: {Authorization: 'Bearer ' + order.token}
    })
      .then(function (r) { return r.json(); })
      .catch(function () { return null; });
  }

  function setMsg(text, isError) {
    var m = panel.querySelector('.pw-msg'); m.textContent = text || ''; m.style.color = isError ? '#b3261e' : '';
  }

  function hidePrepared() {
    panel.querySelector('.pw-next').hidden = true;
    panel.querySelector('.pw-issued-code').value = '';
    panel.querySelector('.pw-continue').onclick = null;
    panel.querySelector('.pw-pay').disabled = false;
    preparedApplicant = '';
  }

  function showPrepared(name, hash, checkout) {
    panel.querySelector('.pw-email').value = checkout.email;
    panel.querySelector('.pw-issued-code').value = checkout.token;
    panel.querySelector('.pw-continue').onclick = function () {
      if (name !== applicantName()) {
        setMsg('Return to the original applicant name to continue.', true);
        return;
      }
      if (checkout.expiresAt <= Date.now()) {
        sessionStorage.removeItem(PREPARED_PREFIX + hash);
        hidePrepared();
        setMsg('This checkout has expired. Prepare a new checkout to continue.', true);
        return;
      }
      try {
        if (draftTimer !== undefined) saveDraft();
        if (name !== applicantName()) return;
        sessionStorage.setItem(CHECKOUT_DRAFT_KEY, serializeDraft(statementId, undefined, {
          id: sharedStatementId,
          revision: draftRevision === null || /^[a-f0-9]{32}$/.test(draftRevision) ? draftRevision : undefined,
          generation: draftGeneration || null
        }));
        sessionStorage.setItem(WAIT_KEY, '1');
      } catch (e) {
        setMsg('Allow browser storage to continue.', true);
        return;
      }
      window.location.href = checkout.checkoutUrl;
    };
    panel.querySelector('.pw-next').hidden = false;
    panel.querySelector('.pw-pay').disabled = true;
    preparedApplicant = name;
    setMsg('');
  }

  function resumePrepared(name, hash) {
    try {
      var key = PREPARED_PREFIX + hash;
      var checkout = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (!checkout) return false;
      if (!(checkout.expiresAt > Date.now())) {
        sessionStorage.removeItem(key);
        if (preparedApplicant === name) hidePrepared();
        return false;
      }
      showPrepared(name, hash, checkout);
      return true;
    } catch (e) { return false; }
  }

  function buildPanel() {
    panel = document.createElement('div');
    panel.id = 'paywall'; panel.hidden = true;
    panel.style.cssText = 'margin-top:18px;padding:16px;border:1px solid #9fb3c9;border-radius:10px;background:#f3f7fb';
    panel.innerHTML =
      '<p style="margin:0 0 10px"><b>Filling was free.</b> Downloading your completed Form 413 is $29 — $19 for your first statement.</p>' +
      '<label>Email for your payment <input type="email" class="pw-email" autocomplete="email" placeholder="you@example.com"></label>' +
      '<div class="btnrow" style="margin-top:12px;padding-top:0;border-top:0"><button class="btn pw-pay" type="button">Prepare secure checkout</button></div>' +
      '<div class="pw-next" hidden><label>Save this private recovery code before paying <input class="pw-issued-code" type="text" readonly></label>' +
      '<p class="small">Use the same applicant name, checkout email and this code to download on another browser.</p>' +
      '<button class="btn pw-continue" type="button">Continue to secure checkout</button></div>' +
      '<details><summary>Already paid? Restore your download</summary>' +
      '<label>Recovery code <input type="text" class="pw-recovery" autocomplete="off" spellcheck="false"></label>' +
      '<button class="btn ghost pw-restore" type="button">Restore download</button></details>' +
      '<p class="small pw-msg" role="status" style="margin:10px 0 0"></p>';
    btn.closest('.btnrow').insertAdjacentElement('afterend', panel);
    panel.querySelector('.pw-pay').addEventListener('click', startCheckout);
    panel.querySelector('.pw-restore').addEventListener('click', restorePayment);
  }

  async function startCheckout() {
    var name = applicantName();
    if (!name) { setMsg('Enter the applicant’s full name before checkout.', true); return; }
    var email = panel.querySelector('.pw-email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setMsg('Enter a valid email address.', true); return; }
    saveDraft();
    var pay = panel.querySelector('.pw-pay'); pay.disabled = true; setMsg('Opening checkout…');
    var token = randomId(32);
    var ready = false;
    try {
      var hash = await applicantHash(name);
      if (await paidSinceLoad(name, hash)) {
        btn.textContent = 'Payment received — download your Form 413 (PDF)';
        return;
      }
      if (name !== applicantName()) return;
      if (resumePrepared(name, hash)) { ready = true; return; }
      var r = await fetch('/api/checkout', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: email, token: token, applicantHash: hash})
      });
      var result = await r.json();
      if (!r.ok || !result.checkoutUrl || !(result.expiresAt > Date.now())) {
        throw new Error(result.error || 'Could not start checkout.');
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
    if (!results.some(function (result) { return result && result.paid; })) return false;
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

  document.addEventListener('DOMContentLoaded', function () {
    btn = document.getElementById('downloadBtn');
    if (!btn) return;
    draftStatus = document.getElementById('draftStatus');
    var clear = document.getElementById('clearDraft');
    if (clear) clear.addEventListener('click', clearDraft);
    try { draftGeneration = localStorage.getItem(DRAFT_CLEAR_KEY); } catch (e) {}
    window.addEventListener('storage', function (e) {
      if (e.storageArea === localStorage &&
          (e.key === DRAFT_CLEAR_KEY || e.key === null || (e.key === DRAFT_KEY && e.newValue === null))) {
        var generation = localStorage.getItem(DRAFT_CLEAR_KEY);
        if (generation !== draftGeneration) invalidateDraft(generation, generation && generation.split(':')[1]);
        else if (draftRevision && (e.key === DRAFT_KEY || e.key === null)) {
          var removed;
          try { removed = JSON.parse(e.oldValue); } catch (err) {}
          if (e.key === null || (removed && ((removed.draftRevision || e.oldValue) === draftRevision ||
              (statementId && removed.statementId === statementId)))) invalidateDraft(generation, statementId);
        }
      }
    });
    var returning = false;
    if (isCheckoutMode()) {
      try { returning = sessionStorage.getItem(WAIT_KEY) === '1'; sessionStorage.removeItem(WAIT_KEY); } catch (e) {}
    }
    var hadDraft = restoreDraft(returning);
    document.addEventListener('input', function (e) {
      if (!e.target.matches(DRAFT_FIELDS) || (e.target.dataset.g === 'personal' && e.target.dataset.k === 'ssn')) return;
      discardCheckoutDraft();
      clearTimeout(draftTimer);
      draftTimer = setTimeout(saveDraft, 300);
    });
    window.addEventListener('pagehide', function () {
      if (draftTimer !== undefined) saveDraft();
    });

    if (!isCheckoutMode()) return;
    buildPanel();
    var downloadLabel = btn.textContent;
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
        unlockedApplicant = '';
        btn.textContent = downloadLabel;
        panel.hidden = false; panel.querySelector('.pw-email').focus();
        if (name && resumePrepared(name, hash)) return;
        setMsg(name ? '' : 'Enter the applicant’s full name before checkout.', !name);
      })();
    }, true);

    var nameField = document.querySelector('[data-g="personal"][data-k="name"]');
    document.addEventListener('input', function (e) {
      if (e.target === nameField && preparedApplicant && preparedApplicant !== applicantName()) {
        hidePrepared();
      }
      if (e.target === nameField && unlockedApplicant && unlockedApplicant !== applicantName()) {
        btn.textContent = downloadLabel;
        panel.hidden = true;
      }
    });
    if (returning && hadDraft) {
      showStep(6);
      panel.hidden = false; setMsg('Checking your payment…'); panel.querySelector('.pw-pay').disabled = true;
      waitForPayment(applicantName(), 30);
    }
    if (/[?&]paid=/.test(location.search) && history.replaceState) {
      history.replaceState(null, '', location.pathname + location.hash);
    }
  });
})();
