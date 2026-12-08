/* MyForm413 export paywall. Filling stays free; the download button opens checkout.
   Loaded after app.js. Form answers stay in sessionStorage with the form ID and its orders. */
(function () {
  'use strict';
  var DRAFT_KEY = 'mf413.draft';       // sessionStorage: {formId, answers, orders}
  var WAIT_KEY = 'mf413.waiting';      // sessionStorage: set when leaving for checkout, cleared on the first load back
  var btn, panel, formId, orders = [], unlocked = false;

  function randomId(bytes) {
    var b = new Uint8Array(bytes); crypto.getRandomValues(b);
    return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }

  function saveDraft() {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({formId: formId, answers: state, orders: orders}));
      return true;
    } catch (e) { return false; }
  }
  function restoreDraft() {
    var raw; try { raw = sessionStorage.getItem(DRAFT_KEY); } catch (e) {}
    if (!raw) return false;
    try {
      var saved = JSON.parse(raw);
      if (!saved || !/^[a-f0-9]{32}$/.test(saved.formId) || !saved.answers) return false;
      formId = saved.formId;
      orders = Array.isArray(saved.orders) ? saved.orders : [];
      Object.keys(saved.answers).forEach(function (k) { if (k in state) state[k] = saved.answers[k]; });
      document.querySelectorAll('[data-g][data-k]').forEach(function (el) {
        var v = (state[el.dataset.g] || {})[el.dataset.k]; if (v != null) el.value = v;
      });
      document.querySelectorAll('[data-arr][data-k]').forEach(function (el) {
        var row = (state[el.dataset.arr] || [])[+el.dataset.idx]; if (row && row[el.dataset.k] != null) el.value = row[el.dataset.k];
      });
      refreshTotals();
      return true;
    } catch (e) { return false; }
  }

  function checkPaid(order) {
    return fetch('/api/order-status?order=' + encodeURIComponent(order.orderId) + '&token=' +
      encodeURIComponent(order.token) + '&form=' + encodeURIComponent(formId))
      .then(function (r) { return r.json(); })
      .then(function (j) { return !!(j && j.paid); })
      .catch(function () { return false; });
  }

  function setMsg(text, isError) {
    var m = panel.querySelector('.pw-msg'); m.textContent = text || ''; m.style.color = isError ? '#b3261e' : '';
  }

  function buildPanel() {
    panel = document.createElement('div');
    panel.id = 'paywall'; panel.hidden = true;
    panel.style.cssText = 'margin-top:18px;padding:16px;border:1px solid #9fb3c9;border-radius:10px;background:#f3f7fb';
    panel.innerHTML =
      '<p style="margin:0 0 10px"><b>Filling was free.</b> Downloading your completed Form 413 is $29 — $19 for your first statement.</p>' +
      '<label>Email for your payment <input type="email" class="pw-email" autocomplete="email" placeholder="you@example.com"></label>' +
      '<div class="btnrow" style="margin-top:12px;padding-top:0;border-top:0"><button class="btn pw-pay" type="button">Continue to secure checkout</button></div>' +
      '<p class="small pw-msg" role="status" style="margin:10px 0 0"></p>';
    btn.closest('.btnrow').insertAdjacentElement('afterend', panel);
    panel.querySelector('.pw-pay').addEventListener('click', startCheckout);
  }

  function startCheckout() {
    var email = panel.querySelector('.pw-email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setMsg('Enter a valid email address.', true); return; }
    var pay = panel.querySelector('.pw-pay'); pay.disabled = true; setMsg('Opening checkout…');
    var token = randomId(32);
    paidSinceLoad().then(function (paid) {
      if (paid) { btn.textContent = 'Payment received — download your Form 413 (PDF)'; throw {alreadyPaid: true}; }
      if (!saveDraft()) throw new Error('Allow browser storage before starting checkout.');
      return fetch('/api/checkout', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: email, token: token, formId: formId})
      });
    }).then(function (r) { return r.json().then(function (j) { return {ok: r.ok, j: j}; }); })
      .then(function (res) {
        if (!res.ok || !res.j.checkoutUrl) throw new Error(res.j && res.j.error || 'Could not start checkout.');
        orders.unshift({orderId: res.j.orderId, token: token});
        if (!saveDraft()) {
          orders.shift();
          throw new Error('Could not save this checkout in your browser.');
        }
        try { sessionStorage.setItem(WAIT_KEY, '1'); } catch (e) {}
        window.location.href = res.j.checkoutUrl;
      })
      .catch(function (e) { pay.disabled = false; if (e && e.alreadyPaid) return; setMsg(e.message || 'Could not start checkout. Please try again.', true); });
  }

  function unlock() {
    unlocked = true;
    if (panel) panel.hidden = true;
  }

  function anyPaid() {
    return Promise.all(orders.map(checkPaid)).then(function (r) { return r.indexOf(true) !== -1; });
  }

  function paidSinceLoad() {
    if (!orders.length) return Promise.resolve(false);
    return anyPaid().then(function (paid) { if (paid) unlock(); return paid; });
  }

  // After checkout the webhook can land a few seconds after the buyer returns.
  function waitForPayment(tries, returning) {
    anyPaid().then(function (paid) {
      if (paid) {
        unlock();
        if (returning) btn.textContent = 'Payment received — download your Form 413 (PDF)';
      } else if (tries > 0) {
        setTimeout(function () { waitForPayment(tries - 1, returning); }, 2000);
      } else if (returning) {
        panel.hidden = false; panel.querySelector('.pw-pay').disabled = false;
        setMsg('We have not received your payment confirmation yet. If you paid, reload this page in a minute — your answers are kept in this tab.', true);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    btn = document.getElementById('downloadBtn');
    if (!btn) return;
    buildPanel();
    // Capture phase: runs before app.js's own click handler on the button.
    btn.addEventListener('click', function (e) {
      if (unlocked) return;
      e.stopImmediatePropagation(); e.preventDefault();
      // A payment may have been confirmed since the page loaded: ask again before offering checkout.
      paidSinceLoad().then(function (paid) {
        if (paid) { btn.click(); return; }
        panel.hidden = false; panel.querySelector('.pw-email').focus();
      });
    }, true);

    var hadDraft = restoreDraft();
    if (!formId) formId = randomId(16);
    document.addEventListener('input', function (e) {
      if (e.target.matches('[data-g][data-k], [data-arr][data-k]')) saveDraft();
    });
    var returning = false;
    try { returning = hadDraft && sessionStorage.getItem(WAIT_KEY) === '1'; sessionStorage.removeItem(WAIT_KEY); } catch (e) {}
    if (returning) showStep(6);
    if (returning && orders.length) { panel.hidden = false; setMsg('Checking your payment…'); panel.querySelector('.pw-pay').disabled = true; }
    if (orders.length) waitForPayment(returning ? 30 : 0, returning);
    if (/[?&]paid=/.test(location.search) && history.replaceState) {
      history.replaceState(null, '', location.pathname + location.hash);
    }
  });
})();
