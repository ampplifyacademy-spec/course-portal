// Nav toggle + social nav + footer for the plain content pages (about, privacy, SEO guides).
// Moved out of an identical inline <script>; loaded with defer after site-content.js.
function toggleMobileNav() { document.querySelector('.cnav-links').classList.toggle('open'); }
loadSiteContentFast().then(content => {
  renderSiteFooter(content.footer, content.social);
  if (typeof renderSocialNav === 'function') renderSocialNav(content.social, 'navSocial');
});
