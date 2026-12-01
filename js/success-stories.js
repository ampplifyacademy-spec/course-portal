// Page logic for success-stories.html, moved out of an inline <script>.
// Loaded with defer after the Firebase/site-content chain; top-level functions stay global for inline handlers.
function toggleMobileNav() {
  document.querySelector('.cnav-links').classList.toggle('open');
}

// A proof screenshot used to open as a raw file in a new tab, which left the
// visitor with no way back. Show it over the page instead.
function closeProof() {
  document.getElementById('proofLightbox').classList.remove('open');
  document.getElementById('proofLightboxImg').src = '';
}
document.querySelectorAll('.proof a').forEach(link => {
  link.removeAttribute('target');
  link.addEventListener('click', e => {
    e.preventDefault();
    const img = document.getElementById('proofLightboxImg');
    img.src = link.getAttribute('href');
    img.alt = link.querySelector('img').alt;
    document.getElementById('proofLightbox').classList.add('open');
  });
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeProof(); });

loadSiteContentFast().then(content => {
  const stories = content.course.successStories || [];
  if (stories.length) {
    document.getElementById('storySection').style.display = '';
    document.getElementById('storyGrid').innerHTML = stories.map(s => `
      <div class="story-card">
        ${s.imageUrl ? `<img src="${driveImgUrl(s.imageUrl, 600)}" alt="${s.name}" loading="lazy" decoding="async">` : ''}
        <div class="body">
          ${s.relationship ? `<span class="tag">${s.relationship}</span>` : ''}
          <div class="name">${s.name}</div>
          <p>${s.text}</p>
          ${s.result ? `<div class="result">${s.result}</div>` : ''}
        </div>
      </div>`).join('');
  }

  const videoReviews = content.course.videoReviews || [];
  if (videoReviews.length) {
    document.getElementById('videoReviewGrid').innerHTML = videoReviewCards(videoReviews);
  }

  renderSocialNav(content.social, 'navSocial');
  renderSiteFooter(content.footer, content.social);
});
