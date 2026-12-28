(function () {
'use strict';
const state = {
  personal: {}, assets: {}, liabilities: {}, income: {}, contingent: {}, desc: {},
  notes: Array.from({length: 5}, () => ({})),
  securities: Array.from({length: 4}, () => ({})),
  properties: Array.from({length: 3}, () => ({}))
};
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const parseMoney = v => { const n = parseFloat(String(v || '').replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; };
const fmt = n => n.toLocaleString('en-US', {maximumFractionDigits: 2});
const fmtUSD = n => '$' + fmt(n);

/* ---------- schedule row rendering ---------- */
function renderSchedules() {
  const noteCols = [['holder','Name & address of noteholder'],['original','Original balance'],['current','Current balance'],['payment','Payment amount'],['frequency','Frequency'],['secured','How secured / collateral']];
  $('#notesRows').innerHTML = '<table class="sched"><tr>' + noteCols.map(c => '<th>' + c[1] + '</th>').join('') + '</tr>' +
    state.notes.map((r, i) => '<tr>' + noteCols.map(c => '<td><input type="text" data-arr="notes" data-idx="' + i + '" data-k="' + c[0] + '"></td>').join('') + '</tr>').join('') + '</table>';
  const secCols = [['shares','No. of shares'],['name','Name of securities'],['cost','Cost'],['market','Market value / exchange'],['date','Date of quotation'],['total','Total value']];
  $('#securitiesRows').innerHTML = '<table class="sched"><tr>' + secCols.map(c => '<th>' + c[1] + '</th>').join('') + '</tr>' +
    state.securities.map((r, i) => '<tr>' + secCols.map(c => '<td><input type="text" data-arr="securities" data-idx="' + i + '" data-k="' + c[0] + '"></td>').join('') + '</tr>').join('') + '</table>';
  const propFields = [['type','Type (primary residence, rental, land…)'],['address','Address'],['purchased','Date purchased'],['cost','Original cost'],['value','Present market value'],['holder','Mortgage holder — name & address'],['account','Mortgage account no.'],['balance','Mortgage balance'],['payment','Payment per month/year'],['status','Status of mortgage']];
  $('#propertyRows').innerHTML = state.properties.map((p, i) =>
    '<div class="prop-card"><b>Property ' + 'ABC'[i] + '</b><div class="grid2">' +
    propFields.map(f => '<div><label>' + f[1] + '<input type="text" data-arr="properties" data-idx="' + i + '" data-k="' + f[0] + '"></label></div>').join('') +
    '</div></div>').join('');
}

/* ---------- binding & totals ---------- */
function sumGroup(g, keys) { return keys.reduce((a, k) => a + parseMoney(state[g][k]), 0); }
const ASSET_KEYS = ['cash','savings','ira','receivables','lifeInsurance','stocksBonds','realEstate','automobiles','otherProperty','otherAssets'];
const LIAB_KEYS = ['accountsPayable','notesPayable','installmentAuto','installmentOther','lifeLoans','mortgages','unpaidTaxes','otherLiabilities'];
function totals() {
  const ta = sumGroup('assets', ASSET_KEYS), tl = sumGroup('liabilities', LIAB_KEYS);
  return {ta, tl, nw: ta - tl};
}
function refreshTotals() {
  const t = totals();
  $('#totalAssets').textContent = fmtUSD(t.ta);
  $('#totalLiabilities').textContent = fmtUSD(t.tl);
  const nw = $('#netWorth'); nw.textContent = fmtUSD(t.nw);
  nw.classList.toggle('neg', t.nw < 0);
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.g && el.dataset.k) state[el.dataset.g][el.dataset.k] = el.value;
  if (el.dataset.arr) state[el.dataset.arr][+el.dataset.idx][el.dataset.k] = el.value;
  refreshTotals();
});

/* ---------- step navigation ---------- */
const STEP_NAMES = ['About you', 'Assets', 'Liabilities', 'Income', 'Schedules', 'Review & download'];
let cur = 1;
function showStep(n) {
  cur = n;
  $$('.step').forEach(s => { s.hidden = +s.dataset.step !== n; });
  $('#progress').innerHTML = STEP_NAMES.map((name, i) =>
    '<span class="' + (i + 1 === n ? 'on' : i + 1 < n ? 'done' : '') + '">' + (i + 1) + '. ' + name + '</span>').join('');
  if (n === 6) buildReview();
  window.scrollTo({top: 0, behavior: 'smooth'});
}
document.addEventListener('click', e => {
  if (e.target.hasAttribute('data-next')) showStep(Math.min(6, cur + 1));
  if (e.target.hasAttribute('data-back')) showStep(Math.max(1, cur - 1));
});

/* ---------- review checks ---------- */
function buildReview() {
  const t = totals();
  const warns = [];
  const notesSum = state.notes.reduce((a, r) => a + parseMoney(r.current), 0);
  const secSum = state.securities.reduce((a, r) => a + parseMoney(r.total), 0);
  const propVal = state.properties.reduce((a, r) => a + parseMoney(r.value), 0);
  const mortSum = state.properties.reduce((a, r) => a + parseMoney(r.balance), 0);
  const cmp = (sched, summary, label) => { if (Math.abs(sched - summary) > 0.005 && (sched || summary)) warns.push(label + ': schedules total ' + fmtUSD(sched) + ' but Step summary says ' + fmtUSD(summary) + '. Lenders cross-check these — make them match.'); };
  cmp(notesSum, parseMoney(state.liabilities.notesPayable), 'Notes payable (Section 2)');
  cmp(secSum, parseMoney(state.assets.stocksBonds), 'Stocks & bonds (Section 3)');
  cmp(propVal, parseMoney(state.assets.realEstate), 'Real estate value (Section 4)');
  cmp(mortSum, parseMoney(state.liabilities.mortgages), 'Mortgage balances (Section 4)');
  if (!state.personal.name) warns.push('Your name is blank — the form cannot be submitted without it.');
  if (t.nw < 0) warns.push('Your net worth is negative (' + fmtUSD(t.nw) + '). That is allowed, but expect your lender to ask about it.');
  const box = $('#reviewBox');
  box.innerHTML =
    '<div class="rowline total"><span>Total assets</span><b>' + fmtUSD(t.ta) + '</b></div>' +
    '<div class="rowline total"><span>Total liabilities</span><b>' + fmtUSD(t.tl) + '</b></div>' +
    '<div class="rowline total"><span>Net worth</span><b>' + fmtUSD(t.nw) + '</b></div>' +
    '<div class="check ok">✓ Balanced: ' + fmtUSD(t.tl) + ' liabilities + ' + fmtUSD(t.nw) + ' net worth = ' + fmtUSD(t.ta) + ' assets.</div>' +
    warns.map(w => '<div class="check warn">⚠ ' + w + '</div>').join('');
}

/* ---------- PDF generation ---------- */
function setText(form, name, value) {
  if (value === undefined || value === null || String(value).trim() === '') return;
  try { form.getTextField(name).setText(String(value)); } catch (e) { /* field renamed in a future form version */ }
}
function setBtn(form, name) {
  try { form.getCheckBox(name).check(); return; } catch (e) {}
  try { const rg = form.getRadioGroup(name); const opts = rg.getOptions(); if (opts.length) rg.select(opts[0]); } catch (e) {}
}
function buildValues() {
  const p = state.personal, a = state.assets, l = state.liabilities, inc = state.income, c = state.contingent, d = state.desc;
  const t = totals();
  const M = o => { const r = {}; for (const k in o) r[k] = o[k] ? fmt(parseMoney(o[k])) : ''; return r; };
  const am = M(a), lm = M(l), im = M(inc), cm = M(c);
  const v = {};
  v['Name'] = p.name || ''; v['Print Name'] = p.name || ''; v['Print Name_2'] = p.name || '';
  v['Home Address'] = p.homeAddress || ''; v['City, State, & Zip Code'] = p.cityStateZip || '';
  v['Home Phone xxx-xxx-xxxx'] = p.homePhone || ''; v['Business Phone xxx-xxx-xxxx'] = p.businessPhone || '';
  v['Business Name of Applicant/Borrower'] = p.businessName || '';
  v['Business Address (if different than home address)'] = p.businessAddress || '';
  v['Social Security No'] = p.ssn || '';
  if (p.asOfDate) { const dt = new Date(p.asOfDate + 'T12:00:00'); const s = (dt.getMonth() + 1) + '/' + dt.getDate() + '/' + dt.getFullYear(); v['This information is current as of month/day/year'] = s; v['Date'] = s; v['Date2'] = s; }
  v['Cash on Hand & in banks'] = am.cash; v['Savings Accounts'] = am.savings; v['IRA or Other Retirement Account'] = am.ira;
  v['Accounts and Notes Receivable'] = am.receivables; v['Life Insurance - Cash Surrender Value Only'] = am.lifeInsurance;
  v['Stocks and Bonds'] = am.stocksBonds; v['Real Estate'] = am.realEstate; v['Automobiles'] = am.automobiles;
  v['Other Personal Property'] = am.otherProperty; v['Other Assets'] = am.otherAssets; v['TotalAssets'] = fmt(t.ta);
  v['Accounts Payable'] = lm.accountsPayable; v['Notes Payable to Banks and Others'] = lm.notesPayable;
  v['Installment Account (Auto)'] = lm.installmentAuto; v['Installment Account - Monthly Payments (Auto)'] = lm.installmentAutoPmt;
  v['Installment Account (Other)'] = lm.installmentOther; v['Installment Account - Monthly Payments (Other)'] = lm.installmentOtherPmt;
  v['Loan(s) Against Life Insurance'] = lm.lifeLoans; v['Mortgages on Real Estate'] = lm.mortgages;
  v['Unpaid Taxes'] = lm.unpaidTaxes; v['Other Liabilities'] = lm.otherLiabilities;
  v['TotalLiabilities'] = fmt(t.tl); v['Net Worth'] = fmt(t.nw);
  v['Salary'] = im.salary; v['Net Investment Income'] = im.investment; v['Real Estate Income'] = im.realEstate; v['Other Income'] = im.other;
  v['Description of Other Income in Section 1: Alimony or child support payments should not be disclosed in Other Income unless it is desired to have such payments counted toward total incomeRow1'] = inc.otherDesc || '';
  v['As Endorser or Co-Maker'] = cm.endorser; v['Legal Claims and Judgements'] = cm.legalClaims;
  v['Provision for Federal Income Tax'] = cm.taxProvision; v['Other Special Debt'] = cm.otherSpecial;
  state.notes.forEach((r, i) => { const n = i + 1;
    v['Names and Addresses of NoteholdersRow' + n] = r.holder || ''; v['Original BalanceRow' + n] = r.original ? fmt(parseMoney(r.original)) : '';
    v['Current BalanceRow' + n] = r.current ? fmt(parseMoney(r.current)) : ''; v['Payment AmountRow' + n] = r.payment ? fmt(parseMoney(r.payment)) : '';
    v['Frequency monthly etcRow' + n] = r.frequency || ''; v['How Secured or Endorsed Type of CollateralRow' + n] = r.secured || ''; });
  state.securities.forEach((r, i) => { const n = i + 1;
    v['Number of SharesRow' + n] = r.shares || ''; v['Name of SecuritiesRow' + n] = r.name || '';
    v['CostRow' + n] = r.cost ? fmt(parseMoney(r.cost)) : ''; v['Market Value QuotationExchangeRow' + n] = r.market || '';
    v['Date of QuotationExchangeRow' + n] = r.date || ''; v['Total ValueRow' + n] = r.total ? fmt(parseMoney(r.total)) : ''; });
  state.properties.forEach((r, i) => { const P = 'Property ' + 'ABC'[i];
    v[P + 'Type of Real Estate eg Primary Residence Other Residence Rental Property Land etc'] = r.type || '';
    v[P + 'Address'] = r.address || ''; v[P + 'Date Purchased_es_:date'] = r.purchased || '';
    v[P + 'Original Cost'] = r.cost ? fmt(parseMoney(r.cost)) : ''; v[P + 'Present Market Value'] = r.value ? fmt(parseMoney(r.value)) : '';
    v[P + 'Name  Address of Mortgage Holder'] = r.holder || ''; v[P + 'Mortgage Account Number'] = r.account || '';
    v[P + 'Mortgage Balance'] = r.balance ? fmt(parseMoney(r.balance)) : ''; v[P + 'Amount of Payment per MonthYear'] = r.payment || '';
    v[P + 'Status of Mortgage'] = r.status || ''; });
  v['Section 5  Other Personal Property and Other Assets: Describe and if any is pledged as security state name and address of lien holder amount of lien terms of payment and if delinquent describe delinquencyRow1'] = d.otherProperty || '';
  v['Section 6 Unpaid Taxes Describe in detail as to type to whom payable when due amount and to what property if any a tax lien attachesRow1'] = d.unpaidTaxes || '';
  v['Section 7 Other Liabilities Describe in detailRow1'] = d.otherLiabilities || '';
  v['Section 8 Life Insurance Held Give face amount and cash surrender value of policies  name of insurance company and BeneficiariesRow1'] = d.lifeInsurance || '';
  return v;
}
async function downloadPdf() {
  const btn = $('#downloadBtn'); btn.textContent = 'Building your PDF…'; btn.disabled = true;
  try {
    const res = await fetch('/assets/form413.pdf');
    const bytes = await res.arrayBuffer();
    const doc = await PDFLib.PDFDocument.load(bytes);
    const form = doc.getForm();
    const values = buildValues();
    for (const k in values) setText(form, k, values[k]);
    const lp = state.personal.loanPurpose;
    if (lp) setBtn(form, lp);
    const bt = state.personal.businessType;
    if (bt) setBtn(form, 'Business Type: ' + (bt === 'Corporation' ? 'Corporation' : bt));
    if (state.personal.married === 'Yes') setBtn(form, 'WOSB Applicant Married Yes');
    if (state.personal.married === 'No') setBtn(form, 'WOSB Applicant Married No');
    const out = await doc.save();
    const blob = new Blob([out], {type: 'application/pdf'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'SBA-Form-413-Personal-Financial-Statement.pdf'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    btn.textContent = 'Download again';
  } catch (e) {
    btn.textContent = 'Something went wrong — try again';
    console.error(e);
  }
  btn.disabled = false;
}
function emptyState() {
  state.personal = {}; state.assets = {}; state.liabilities = {};
  state.income = {}; state.contingent = {}; state.desc = {};
  state.notes = Array.from({length: 5}, () => ({}));
  state.securities = Array.from({length: 4}, () => ({}));
  state.properties = Array.from({length: 3}, () => ({}));
}
function resetWizard() {
  emptyState();
  $$('[data-g][data-k], [data-arr][data-k]').forEach(el => { el.value = ''; });
  renderSchedules();
  refreshTotals();
  showStep(1);
  const box = $('#reviewBox'); if (box) box.innerHTML = '';
}
window.state = state;
window.refreshTotals = refreshTotals;
window.showStep = showStep;
window.resetWizard = resetWizard;
document.addEventListener('DOMContentLoaded', () => {
  renderSchedules(); showStep(1); refreshTotals();
  const d = $('#downloadBtn'); if (d) d.addEventListener('click', downloadPdf);
});
})();
