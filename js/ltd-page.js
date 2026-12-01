// Page logic for ltd.html, moved out of an inline <script>.
// Loaded with defer after the Firebase/site-content chain; top-level functions stay global for inline handlers.
function toggleMobileNav() { document.querySelector('.cnav-links').classList.toggle('open'); }

let ltdServices = [];
let ltdCurrency = 'SAR';
loadSiteContentFast().then(content => {
  const c = content.course;
  ltdCurrency = c.currency || 'SAR';
  ltdServices = (c.services || []).filter(s => /ltd/i.test(s.title || ''));
  if (ltdServices.length) {
    document.getElementById('ltdGrid').innerHTML = ltdServices.map((s, i) => `
      <div class="service-card" style="cursor:default;">
        <div class="thumb" style="background:linear-gradient(135deg,#16a34a,#5fe0a0);"><span class="tag">Legal &amp; Setup</span>📄</div>
        <div class="body">
          <h4>${s.title}</h4>
          <p class="desc">${s.desc || ''}</p>
          ${(s.points && s.points.length) ? `<ol class="points">${s.points.map(p => `<li>${p}</li>`).join('')}</ol>` : ''}
          <div class="service-price-row">
            <span class="one-time">🏷️ One-time</span>
            <span class="service-price-wrap">${s.oldPrice ? `<span class="service-price-old">${s.oldPrice} ${ltdCurrency}</span>` : ''}${s.price ? `<span class="service-price">${s.price} ${ltdCurrency}</span>` : '<span class="service-price" style="font-size:.95rem;">On request</span>'}</span>
          </div>
          <button type="button" onclick="orderLtd(${i})" style="margin-top:1rem;">Order Now</button>
        </div>
      </div>`).join('');
  }
  renderSocialNav(content.social, 'navSocial');
  renderSiteFooter(content.footer, content.social);
});
function orderLtd(i) {
  const s = ltdServices[i];
  sessionStorage.setItem('selectedServices', JSON.stringify({ names: [s.title], total: toNum(s.price), currency: ltdCurrency, docFolders: s.docFolders || [], needsScheduling: !!s.needsScheduling }));
  location.href = 'signup.html';
}
