// Page logic for monthly.html, moved out of an inline <script>.
// Loaded with defer after the Firebase/site-content chain; top-level functions stay global for inline handlers.
function toggleMobileNav() {
  document.querySelector('.cnav-links').classList.toggle('open');
}

/* Monthly plans. A plan bundles website services; its price per month is the total list price of the
   bundled services spread over the plan's minimum term, rounded up to the next 5. An admin-entered
   fixed "price" (siteContent course.monthlyPlans) wins over the calculation. Keep these numbers in step
   with the prices entered on the Amazon Solution Provider Portal listing. */
const DEFAULT_MONTHLY_PLANS = [
  { title: 'Performance Management',
    desc: 'Ongoing listing and content work to lift your products\' visibility and conversion.',
    months: 6,
    includes: ['Tittle, Bullet, Description Writing', 'Keyword Research And Listing Optimize', 'Listing Image Design', 'A+ Content Basic Design', 'Store Design'] },
  { title: 'Complete Management',
    desc: 'Everything in Performance Management plus advertising and product research, so we run the account end to end.',
    months: 6,
    includes: ['Tittle, Bullet, Description Writing', 'Keyword Research And Listing Optimize', 'Listing Image Design', 'A+ Content Basic Design', 'Store Design',
               'PPC (Sponsored Products)', 'PPC (Sponsored Brands)', 'PPC (Sponsored Display)', '1 Products Research With Supplier Research'] }
];

let MONTHLY_ADDONS = [];
let plans = [];
let currency = 'SAR';

function priceOf(plan, services) {
  if (toNum(plan.price) > 0) return toNum(plan.price);
  const total = plan.includes.reduce((sum, name) => {
    const s = services.find(x => (x.title || '').trim() === name.trim());
    return sum + (s ? toNum(s.price) : 0);
  }, 0);
  return Math.ceil(total / Math.max(1, plan.months || 6) / 5) * 5;
}

loadSiteContentFast().then(content => {
  renderSiteFooter(content.footer, content.social);
  if (typeof renderSocialNav === 'function') renderSocialNav(content.social, 'navSocial');
  currency = content.course.currency || 'SAR';
  const services = content.course.services || [];
  plans = (content.course.monthlyPlans && content.course.monthlyPlans.length) ? content.course.monthlyPlans : DEFAULT_MONTHLY_PLANS;
  MONTHLY_ADDONS = (content.course.monthlyAddons || []).filter(a => a.title).map(a => Object.assign({}, a, { price: toNum(a.price) }));
  plans.forEach(p => { p._price = priceOf(p, services); });
  document.getElementById('monthlyGrid').innerHTML = plans.map((p, i) => `
    <div class="plan-card">
      <h4>${p.title}</h4>
      ${p.desc ? `<p class="desc">${p.desc}</p>` : ''}
      <div class="plan-total-row"><span>Per month</span><span>${formatMoney(p._price)} ${currency}</span></div>
      <p class="plan-note" style="margin-top:.2rem;">Minimum ${p.months || 6} months</p>
      <ul class="plan-included-list">${p.includes.map(s => `<li><span class="check-mark">✓</span>${s.replace(/^Tittle/, 'Title')}</li>`).join('')}</ul>
      <button onclick="chooseMonthly(${i})">Get started</button>
    </div>`).join('');
  renderAddons();
  injectSchema();
});

// Structured data for Google, built from the same live prices the page shows.
function injectSchema() {
  const offer = (name, price, desc) => ({
    '@type': 'Offer', name, description: desc || name, priceCurrency: currency, price: String(price),
    priceSpecification: { '@type': 'UnitPriceSpecification', price: String(price), priceCurrency: currency, unitCode: 'MON' },
    url: 'https://ampplifyacademy.com/monthly.html'
  });
  const offers = plans.map(p => offer(p.title, p._price, p.desc))
    .concat(MONTHLY_ADDONS.map(a => offer(a.title, a.price, a.desc)));
  const ld = {
    '@context': 'https://schema.org', '@type': 'Service', name: 'Amazon account management (monthly plans)',
    serviceType: 'Amazon seller account management', areaServed: 'Worldwide',
    provider: { '@type': 'Organization', name: 'Ampplify Academy', url: 'https://ampplifyacademy.com/' },
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Monthly plans and add-ons', itemListElement: offers }
  };
  const s = document.createElement('script');
  s.type = 'application/ld+json';
  s.text = JSON.stringify(ld);
  document.head.appendChild(s);
}

function renderAddons() {
  document.getElementById('addonGrid').innerHTML = MONTHLY_ADDONS.map((a, i) => `
    <div class="plan-card">
      <h4>${a.title}</h4>
      <p class="desc">${a.desc || ''}</p>
      <div class="plan-total-row"><span>Per month</span><span>${formatMoney(a.price)} ${currency}</span></div>
      <ul class="plan-included-list">${(a.includes || []).map(s => `<li><span class="check-mark">✓</span>${s}</li>`).join('')}</ul>
      <button onclick="chooseAddon(${i})">Get started</button>
    </div>`).join('');
}

function chooseAddon(i) {
  const a = MONTHLY_ADDONS[i];
  sessionStorage.setItem('selectedServices', JSON.stringify({
    names: [a.title + ' (monthly add-on)'], total: a.price, currency, docFolders: [], needsScheduling: false
  }));
  location.href = 'signup.html';
}

function chooseMonthly(i) {
  const p = plans[i];
  sessionStorage.setItem('selectedServices', JSON.stringify({
    names: [p.title + ' (monthly plan)'], total: p._price, currency, docFolders: [], needsScheduling: false
  }));
  location.href = 'signup.html';
}
