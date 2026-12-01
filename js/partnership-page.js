// Page logic for partnership.html, moved out of an inline <script>.
// Loaded with defer after the Firebase/site-content chain; top-level functions stay global for inline handlers.
function toggleMobileNav() {
  document.querySelector('.cnav-links').classList.toggle('open');
}

const partnerCountrySelect = document.getElementById('partnerCountry');
const partnerCodeDisplay = document.getElementById('partnerCodeDisplay');
populateCountrySelect(partnerCountrySelect, 'SA');
function syncPartnerCodeDisplay() { partnerCodeDisplay.textContent = '+' + partnerCountrySelect.value; }
partnerCountrySelect.addEventListener('change', syncPartnerCodeDisplay);
syncPartnerCodeDisplay();

loadSiteContentFast().then(content => {
  renderSocialNav(content.social, 'navSocial');
  renderSiteFooter(content.footer, content.social);

  const allCosts = (content.course.partnershipCosts || []).filter(c => c.label && c.amount);
  if (allCosts.length) {
    const currency = content.course.currency || 'SAR';
    document.getElementById('partnershipCostsFallback').style.display = 'none';
    document.getElementById('partnershipPlanToggle').style.display = 'flex';
    window.renderPartnershipCosts = function(plan) {
      const costs = plan === 'mpl' ? allCosts.filter(c => c.showForMpl) : allCosts.filter(c => !c.hideFromPl);
      const list = document.getElementById('partnershipCostsList');
      const fallback = document.getElementById('partnershipCostsFallback');
      if (!costs.length) {
        list.style.display = 'none';
        fallback.style.display = 'block';
        fallback.textContent = 'No one-time setup costs listed for this plan yet.';
        return;
      }
      fallback.style.display = 'none';
      list.style.display = 'block';
      const total = costs.reduce((sum, c) => sum + toNum(c.amount), 0);
      list.innerHTML = costs.map(c => `<li><span>${c.label}</span><span>${c.amount} ${currency}</span></li>`).join('')
        + `<li class="cost-total"><span>Total one-time cost</span><span>${formatMoney(total)} ${currency}</span></li>`;
    };
    window.setPartnershipPlanView = function(plan) {
      document.querySelectorAll('#partnershipPlanToggle .plan-toggle-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.plan === plan);
      });
      renderPartnershipCosts(plan);
      document.getElementById('partnerPlanType').value = plan.toUpperCase();
    };
    renderPartnershipCosts('pl');
  }
});

function submitPartnership() {
  const name = document.getElementById('partnerName').value.trim();
  const email = document.getElementById('partnerEmail').value.trim();
  const numberRaw = document.getElementById('partnerNumber').value.trim().replace(/\D/g, '').replace(/^0+/, '');
  const code = partnerCountrySelect.value;
  const whatsapp = numberRaw ? '+' + code + ' ' + numberRaw : '';
  const amount = document.getElementById('partnerAmount').value.trim();
  const marketplace = document.getElementById('partnerMarketplace').value;
  const category = document.getElementById('partnerCategory').value.trim();
  const planType = document.getElementById('partnerPlanType').value;
  const msg = document.getElementById('partnerMsg');

  if (!name || !email || !numberRaw || !amount || !marketplace) {
    msg.style.color = 'var(--danger)';
    msg.textContent = 'Please fill in all required fields.';
    return;
  }
  if (!document.getElementById('partnerAgreeTerms').checked) {
    msg.style.color = 'var(--danger)';
    msg.textContent = 'Please agree to the Terms & Conditions to continue.';
    return;
  }

  msg.style.color = 'var(--text-muted)';
  msg.textContent = 'Submitting...';

  db.collection('partnershipLeads').add({
    name, email, whatsapp, amount, marketplace, category, planType,
    status: 'new',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  }).then(() => {
    msg.style.color = 'var(--success)';
    msg.textContent = "Thanks! We'll reach out to you on WhatsApp soon.";
    sendAdminAlert('New partnership application', 'Open the admin panel to review it.');
    document.getElementById('partnerName').value = '';
    document.getElementById('partnerEmail').value = '';
    document.getElementById('partnerNumber').value = '';
    document.getElementById('partnerAmount').value = '';
    document.getElementById('partnerMarketplace').value = '';
    document.getElementById('partnerCategory').value = '';
    document.getElementById('partnerPlanType').value = 'PL';
  }).catch(err => {
    msg.style.color = 'var(--danger)';
    msg.textContent = err.message;
  });
}
