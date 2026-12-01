// Page logic for llc.html, moved out of an inline <script>.
// Loaded with defer after the Firebase/site-content chain; top-level functions stay global for inline handlers.
function toggleMobileNav() { document.querySelector('.cnav-links').classList.toggle('open'); }

let llcCur = 'USD', llcStates = [], llcGeneral = '';
const llcMoney = v => (String(v == null ? '' : v).trim() !== '' && toNum(v) >= 0) ? formatMoney(toNum(v)) + ' ' + llcCur : null;
const na = '<span class="na">On request</span>';
// Optional extras the client can tick. An empty price shows "Price on request" and is not added to the total.
const LLC_ADDONS_DEFAULT = [
  { title: 'Amazon seller account set-up', desc: 'We open your Amazon seller account for you, on top of the LLC.', price: '200', oldPrice: '320' },
  { title: 'Business bank account set-up', desc: 'We guide you through opening a business bank account for the LLC.', price: '150', oldPrice: '200' }
];
let llcAddons = [];
const llcPicked = new Set();
function llcAddonTotal() { return llcAddons.reduce((s, a, k) => s + (llcPicked.has(k) ? toNum(a.price) : 0), 0); }
const CART_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6"/></svg>';
function renderLlcAddons() {
  document.getElementById('llcAddons').innerHTML = llcAddons.length
    ? '<h5>Optional add-ons</h5>' + llcAddons.map((a, k) => {
        const on = llcPicked.has(k), priced = String(a.price || '').trim() !== '';
        return `<div class="llc-addon${on ? ' on' : ''}"><div class="info"><div class="t">${a.title}</div><div class="d">${a.desc || ''}</div></div><div class="side"><div class="p">${priced ? formatMoney(toNum(a.price)) + ' ' + llcCur : 'Price on request'}${priced && String(a.oldPrice || '').trim() !== '' ? `<s class="old">${formatMoney(toNum(a.oldPrice))} ${llcCur}</s>` : ''}</div><button type="button" class="llc-cart${on ? ' added' : ''}" onclick="toggleLlcAddon(${k})">${on ? '✓ Added · Remove' : CART_SVG + ' Add to cart'}</button></div></div>`;
      }).join('')
    : '';
}
function toggleLlcAddon(k) { llcPicked.has(k) ? llcPicked.delete(k) : llcPicked.add(k); renderLlcAddons(); renderLlcOrder(); }
function llcCalc(st) {
  const service = String(st.serviceFee || '').trim() !== '' ? st.serviceFee : llcGeneral;
  const ok = String(st.stateFee == null ? '' : st.stateFee).trim() !== ''; // stateFee is the whole formation package; the rest are optional
  return { service, total: ok ? [st.stateFee, st.agentFee, st.addressFee, service].reduce((s, v) => s + toNum(v), 0) : null };
}
function renderLlcOrder() {
  const i = +document.getElementById('llcState').value;
  const st = llcStates[i];
  if (!st) return;
  const { service, total } = llcCalc(st);
  const row = (a, b) => `<div class="plan-cost-row"><span>${a}</span><span>${b}</span></div>`;
  document.getElementById('llcBreakdown').innerHTML =
    row('LLC formation package, ' + st.state + ' (state filing and card fee, filing service, registered agent year 1)', llcMoney(st.stateFee) || na) +
    row('Business address (own suite, mail scanning)', llcMoney(st.addressFee) || na) +
    llcAddons.map((a, k) => llcPicked.has(k) ? row(a.title, String(a.price || '').trim() !== '' ? formatMoney(toNum(a.price)) + ' ' + llcCur : 'Price on request') : '').join('') +
    `<div class="plan-total-row"><span>Total, year 1</span><span>${total === null ? 'On request' : formatMoney(total + llcAddonTotal()) + ' ' + llcCur}</span></div>` +
    (st.extra ? `<p class="plan-note">${st.extra}</p>` : '');
  document.getElementById('llcAction').innerHTML = total === null
    ? `<a class="llc-quote-btn" href="mailto:contact@ampplifyacademy.com?subject=${encodeURIComponent('US LLC formation - ' + st.state)}">Ask for a quote</a>`
    : `<button type="button" class="llc-order-btn" onclick="orderLlc(${i})">Order LLC in ${st.state}</button>`;
  document.querySelectorAll('#llcRows tr').forEach((tr, k) => tr.classList.toggle('picked', k === i));
}
function orderLlc(i) {
  const st = llcStates[i];
  const { total: base } = llcCalc(st);
  const total = base + llcAddonTotal();
  const extras = llcAddons.filter((a, k) => llcPicked.has(k)).map(a => 'Add-on: ' + a.title + (String(a.price || '').trim() === '' ? ' (price on request)' : ''));
  sessionStorage.setItem('selectedServices', JSON.stringify({ names: ['US LLC Formation - ' + st.state].concat(extras), total, currency: llcCur, docFolders: [], needsScheduling: false }));
  location.href = 'signup.html';
}
// ✓/✗ rules per state. true = a benefit for you. No amounts here on purpose.
const LLC_BENEFITS = [
  ['No yearly state fee',                  { 'Texas': true,  'Wyoming': false, 'Delaware': false, 'New Mexico': true }],
  ['No annual report to file',             { 'Texas': false, 'Wyoming': false, 'Delaware': true,  'New Mexico': true }],
  ['Owner names kept off public record',   { 'Texas': false, 'Wyoming': true,  'Delaware': true,  'New Mexico': true }],
  ['Lowest year-1 total',                  null]
];
function renderLlcBenefits() {
  const mark = v => v === true ? '<span class="yes" aria-label="Yes">✓</span>' : v === false ? '<span class="no" aria-label="No">✗</span>' : '<span class="na">–</span>';
  const totals = llcStates.map(s => llcCalc(s).total);
  const min = Math.min.apply(null, totals.filter(t => t !== null));
  document.getElementById('llcBeneHead').innerHTML = '<tr><th></th>' + llcStates.map(s => `<th>${s.state}</th>`).join('') + '</tr>';
  document.getElementById('llcBeneRows').innerHTML = LLC_BENEFITS.map(([label, map]) =>
    `<tr><td>${label}</td>` + llcStates.map((s, k) => `<td>${mark(map ? map[s.state] : totals[k] === min)}</td>`).join('') + '</tr>'
  ).join('');
}
function pickLlc(i) { document.getElementById('llcState').value = i; renderLlcOrder(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
loadSiteContentFast().then(content => {
  const llc = content.course.llc || {};
  llcCur = llc.currency || 'USD';
  llcGeneral = llc.serviceCharge;
  llcStates = (llc.states || []).filter(s => s.state);
  llcAddons = (llc.addons && llc.addons.length ? llc.addons : LLC_ADDONS_DEFAULT).filter(a => a.title);
  renderLlcAddons();
  if (llc.intro) document.getElementById('llcIntro').textContent = llc.intro;
  document.getElementById('llcIncludes').innerHTML = (llc.includes || []).map(s => `<li><span class="check-mark">✓</span>${s}</li>`).join('');
  document.getElementById('llcNote').textContent = llc.note || '';
  document.getElementById('llcState').innerHTML = llcStates.map((s, i) => `<option value="${i}">${s.state}</option>`).join('');
  document.getElementById('llcRows').innerHTML = llcStates.map((st, i) => {
    const { service, total } = llcCalc(st);
    return `<tr style="cursor:pointer" onclick="pickLlc(${i})"><td>${st.state}</td><td>${llcMoney(st.stateFee) || na}</td><td>${llcMoney(st.addressFee) || na}</td><td>${total === null ? na : formatMoney(total) + ' ' + llcCur}</td></tr>`;
  }).join('');
  document.getElementById('llcExtra').innerHTML = llcStates.filter(st => st.extra).map(st => `<li><b>${st.state}:</b> ${st.extra}</li>`).join('');
  renderLlcOrder();
  renderLlcBenefits();
  renderSocialNav(content.social, 'navSocial');
  renderSiteFooter(content.footer, content.social);
});
