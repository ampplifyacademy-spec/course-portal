// Page logic for services.html, moved out of an inline <script>.
// Loaded with defer after the Firebase/site-content chain; top-level functions stay global for inline handlers.
function toggleMobileNav() {
  document.querySelector('.cnav-links').classList.toggle('open');
}

let allServices = [];
let allPlans = [];
let currency = 'SAR';
const selected = new Set();

const SERVICE_THUMBS = [
  { match: /ppc|sponsored|ad(s|vert)/i, emoji: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 17 9 11 13 15 21 7"/><polyline points="15 7 21 7 21 13"/></svg>', color: '#2563eb', tint: '#e8f0ff', tag: 'Advertising' },
  { match: /design|image|a\+|content|store/i, emoji: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-2 0-1.6-1-1.8-1-3 0-1 .8-2 2-2h2.5A3.5 3.5 0 0 0 21 10.5C21 6.4 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/></svg>', color: '#ea6a00', tint: '#fff0de', tag: 'Design' },
  { match: /trademark|registration|brand registr|ltd|confirm statement|renewal/i, emoji: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><polyline points="14 3 14 8 19 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/></svg>', color: '#16a34a', tint: '#e4f6ea', tag: 'Legal & Setup' },
  { match: /bank|paypal|payoneer|stripe|wise/i, emoji: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10 12 4l9 6"/><line x1="5" y1="10" x2="5" y2="18"/><line x1="10" y1="10" x2="10" y2="18"/><line x1="14" y1="10" x2="14" y2="18"/><line x1="19" y1="10" x2="19" y2="18"/><line x1="3" y1="21" x2="21" y2="21"/></svg>', color: '#7c3aed', tint: '#f0e9fe', tag: 'Finance' },
  { match: /keyword|listing|optimi/i, emoji: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>', color: '#0891b2', tint: '#dff5fa', tag: 'Optimization' },
  { match: /research|supplier/i, emoji: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><line x1="8" y1="15" x2="16" y2="15"/></svg>', color: '#db2777', tint: '#fde6f0', tag: 'Research' },
  { match: /coach|call|consult/i, emoji: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5 21 8v8l-5-2.5"/></svg>', color: '#4f46e5', tint: '#e9eaff', tag: 'Coaching' },
  { match: /account setup|seller account|reactivat/i, emoji: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9v1a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9"/><path d="M5 13v7h14v-7"/><path d="M10 20v-4h4v4"/></svg>', color: '#334155', tint: '#e8edf3', tag: 'Account' },
  { match: /writ|title|bullet|description/i, emoji: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19Z"/><line x1="14" y1="7" x2="17" y2="10"/></svg>', color: '#b7791f', tint: '#fcf1d2', tag: 'Copywriting' }
];
function serviceThumb(title) {
  const found = SERVICE_THUMBS.find(t => t.match.test(title || ''));
  return found || { color: '#2563eb', tint: '#e8f0ff', emoji: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6"/></svg>', tag: 'Service' };
}

loadSiteContentFast().then(content => {
  const c = content.course;
  currency = c.currency || 'SAR';
  allServices = c.services || [];
  allPlans = c.plans || [];

  const plansSection = document.getElementById('plansSection');
  if (!allPlans.length) {
    plansSection.style.display = 'none';
  } else {
    plansSection.style.display = '';
    document.getElementById('planGrid').innerHTML = allPlans.map((p, i) => {
      const costs = p.oneTimeCosts || [];
      const base = toNum(p.basePrice);
      const costsTotal = costs.reduce((sum, ct) => sum + toNum(ct.amount), 0);
      const total = base + costsTotal;
      const included = p.includedServices || [];
      return `
      <div class="plan-card">
        <h4>${p.title}</h4>
        ${p.desc ? `<p class="desc">${p.desc}</p>` : ''}
        <div class="plan-cost-row"><span>Service charge</span><span>${p.basePrice || 0} ${currency}</span></div>
        ${included.length ? `<ul class="plan-included-list">${included.map(s => `<li><span class="check-mark">✓</span>${s}</li>`).join('')}</ul>` : ''}
        ${costs.map(ct => `<div class="plan-cost-row"><span>${ct.label}</span><span>${ct.amount || 0} ${currency}</span></div>`).join('')}
        <div class="plan-total-row"><span>Total</span><span>${formatMoney(total)} ${currency}</span></div>
        ${included.some(s => /seller account setup/i.test(s)) ? '' : `<p class="plan-note">Note: If you don't already have an Amazon Seller Account, a one-time charge of 200 SAR applies to set one up.</p>`}
        <button onclick="choosePlan(${i})">Choose this plan</button>
      </div>`;
    }).join('');
  }

  // UK LTD and US LLC have their own pages (ltd.html, llc.html)
  const isLtd = x => /ltd|llc/i.test(x.title || '');
  const cardHtml = (s, i) => {
    const thumb = serviceThumb(s.title);
    return `
      <div class="service-card" id="serviceCard${i}" onclick="toggleService(${i})">
        ${s.imageUrl
          ? `<img src="${driveImgUrl(s.imageUrl, 600)}" alt="${s.title}" loading="lazy" decoding="async">`
          : `<div class="thumb" style="--tc:${thumb.color};background:${thumb.tint};"><span class="ico">${thumb.emoji}</span><span class="tag">${thumb.tag}</span></div>`}
        <div class="body">
          <div class="check">✓</div>
          <h4>${s.title}</h4>
          <p class="desc">${s.desc}</p>
          ${(s.points && s.points.length) ? `
            <button type="button" class="see-more-btn" onclick="event.stopPropagation(); togglePoints(${i})" id="seeMoreBtn${i}">See More ▾</button>
            <ol class="points" id="servicePoints${i}" style="display:none;">${s.points.map(p => `<li>${p}</li>`).join('')}</ol>` : ''}
          ${s.price ? `
            <div class="service-price-row">
              <span class="one-time"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.2"/></svg> One-time</span>
              <span class="service-price-wrap">${s.oldPrice ? `<span class="service-price-old">${s.oldPrice} ${currency}</span>` : ''}<span class="service-price">${s.price} ${currency}</span></span>
            </div>` : ''}
        </div>
      </div>`;
  };
  const renderCards = pick => allServices.map((x, i) => pick(x) ? cardHtml(x, i) : '').join('');
  document.getElementById('serviceGrid').innerHTML = allServices.some(x => !x._company && !isLtd(x))
    ? renderCards(x => !x._company && !isLtd(x))
    : '<p style="text-align:center; color:var(--text-muted); grid-column:1/-1;">Services coming soon.</p>';

  const bankBox = document.getElementById('bankBox');
  const accounts = (content.bankDetails.accounts || []).filter(a => a.bankName || a.accountNumber);
  if (accounts.length) {
    const tabs = accounts.map((a, i) => `<button type="button" class="bank-tab-btn${i === 0 ? ' active' : ''}" onclick="showBankTab2(${i})">${a.bankName || 'Bank ' + (i + 1)}</button>`).join('');
    const panels = accounts.map((a, i) => {
      const rows = [
        ['Bank Name', a.bankName], ['Account Name', a.accountName],
        ['Account Number', a.accountNumber], ['IBAN', a.iban]
      ].filter(r => r[1]).map(r => `<div class="row"><span>${r[0]}</span><span>${r[1]}</span></div>`).join('');
      return `<div class="bank-panel2${i === 0 ? ' active' : ''}" id="bankPanel2_${i}">${rows}</div>`;
    }).join('');
    bankBox.innerHTML = `<div class="bank-tabs">${tabs}</div>${panels}`;
  } else {
    bankBox.innerHTML = '<div class="row"><span>Bank details not set up yet — contact us.</span></div>';
  }
  bankBox.innerHTML += (content.bankDetails.instructions ? `<div class="note">${content.bankDetails.instructions}</div>` : '');

  fbLoadApproved('service').then(list => {
    if (list.length) {
      const cardsHtml = list.map(fbCard).join('');
      const row = document.getElementById('serviceFeedbackRow');
      if ((cardsHtml.match(/class="testimonial-card/g) || []).length >= 4) { row.innerHTML = cardsHtml + cardsHtml; }
      else { row.innerHTML = cardsHtml; row.style.animation = 'none'; row.style.margin = '0 auto'; }
    } else {
      document.getElementById('serviceFeedbackRow').innerHTML = '<p style="text-align:center; color:var(--text-muted); flex:1;">No feedback yet — be the first to share.</p>';
    }
  });

  fbInitForm('serviceFb', 'service', content.bankDetails.uploadScriptUrl);
  renderSocialNav(content.social, 'navSocial');
  renderSiteFooter(content.footer, content.social);
});

function showBankTab2(i) {
  document.querySelectorAll('.bank-tab-btn').forEach((btn, idx) => btn.classList.toggle('active', idx === i));
  document.querySelectorAll('.bank-panel2').forEach((panel, idx) => panel.classList.toggle('active', idx === i));
}

function togglePoints(i) {
  const ol = document.getElementById('servicePoints' + i);
  const btn = document.getElementById('seeMoreBtn' + i);
  const showing = ol.style.display !== 'none';
  ol.style.display = showing ? 'none' : 'block';
  btn.textContent = showing ? 'See More ▾' : 'See Less ▴';
}

function toggleService(i) {
  if (selected.has(i)) selected.delete(i); else selected.add(i);
  document.getElementById('serviceCard' + i).classList.toggle('selected', selected.has(i));
  updateTotal();
}

function updateTotal() {
  const bar = document.getElementById('totalBar');
  const total = [...selected].reduce((sum, i) => sum + toNum(allServices[i].price), 0);
  document.getElementById('totalCount').textContent = selected.size;
  document.getElementById('totalAmount').textContent = formatMoney(total) + ' ' + currency;
  bar.classList.toggle('show', selected.size > 0);
  if (!selected.size) document.getElementById('paymentPanel').classList.remove('show');
}

function showPaymentPanel() {
  const names = [...selected].map(i => allServices[i].title);
  const total = [...selected].reduce((sum, i) => sum + toNum(allServices[i].price), 0);
  document.getElementById('selectedSummary').textContent = names.join(', ') + ' — Total: ' + formatMoney(total) + ' ' + currency;
  document.getElementById('paymentPanel').classList.add('show');
  document.getElementById('paymentPanel').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function choosePlan(i) {
  const p = allPlans[i];
  const base = toNum(p.basePrice);
  const costsTotal = (p.oneTimeCosts || []).reduce((sum, ct) => sum + toNum(ct.amount), 0);
  sessionStorage.setItem('selectedServices', JSON.stringify({
    names: [p.title], total: base + costsTotal, currency, docFolders: [], needsScheduling: false
  }));
  location.href = 'signup.html';
}

function goToSignup() {
  const names = [...selected].map(i => allServices[i].title);
  const total = [...selected].reduce((sum, i) => sum + toNum(allServices[i].price), 0);
  const docFolders = [...new Set([...selected].flatMap(i => allServices[i].docFolders || []))];
  const needsScheduling = [...selected].some(i => allServices[i].needsScheduling);
  sessionStorage.setItem('selectedServices', JSON.stringify({ names, total, currency, docFolders, needsScheduling }));
  location.href = 'signup.html';
}
