// Page logic for tools.html, moved out of an inline <script>.
// Loaded with defer after the Firebase/site-content chain; top-level functions stay global for inline handlers.
function toggleMobileNav() {
  document.querySelector('.cnav-links').classList.toggle('open');
}

let allTools = [];
let toolCurrency = 'SAR';

loadSiteContentFast().then(content => {
  const c = content.course;
  const currency = c.currency || 'SAR';
  toolCurrency = currency;
  allTools = c.tools || [];

  document.getElementById('toolGrid').innerHTML = allTools.length
    ? allTools.map((t, i) => `
      <div class="tool-card" ${t.link ? `onclick="openTool(${i})" style="cursor:pointer;"` : ''}>
        ${t.imageUrl ? `<img src="${driveImgUrl(t.imageUrl, 600)}" alt="${t.name}" loading="lazy" decoding="async">` : ''}
        <div class="body">
          <h4>${t.name}</h4>
          <p class="desc">${t.desc || ''}</p>
          ${t.link ? `<p class="tool-note">Opens in a new tab, on the tool&rsquo;s own site.</p>` : ''}
          ${t.price ? `<div class="tool-price">${t.price} ${currency} <span>/ month</span></div>` : ''}
          <button onclick="event.stopPropagation(); subscribeToTool(${i})">Subscribe</button>
        </div>
      </div>`).join('')
    : '<p style="text-align:center; color:var(--text-muted); grid-column:1/-1;">Tools coming soon.</p>';

  renderSocialNav(content.social, 'navSocial');
  renderSiteFooter(content.footer, content.social);
});

// The tool runs on its own site. Opening it is the visitor's own click and it
// lands in a new tab, so this page - and the rest of the site - stays put.
function openTool(i) {
  const t = allTools[i];
  if (t.link) window.open(t.link, '_blank', 'noopener');
}

function subscribeToTool(i) {
  const t = allTools[i];
  sessionStorage.setItem('selectedTool', JSON.stringify({ name: t.name, price: t.price, currency: toolCurrency, link: t.link }));
  location.href = 'signup.html';
}
