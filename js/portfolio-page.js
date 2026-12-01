// Page logic for portfolio.html, moved out of an inline <script>.
// Loaded with defer after the Firebase/site-content chain; top-level functions stay global for inline handlers.
function toggleMobileNav() {
  document.querySelector('.cnav-links').classList.toggle('open');
}

let allFolders = [];
let ungroupedItems = [];
let activeLightboxItems = [];

function itemCard(p, i) {
  // Amazon's reviewer needs to know what each piece of work actually was, so a
  // card shows the caption fields (client, what was done, result, date) whenever
  // the admin has filled them in.
  const meta = [p.client, p.date].filter(Boolean).join(' · ');
  const hasText = p.title || p.desc || meta || p.result;
  return `
    <div class="portfolio-card" onclick="openLightbox(${i})">
      ${p.imageUrl ? `<div class="img-wrap"><img src="${driveImgUrl(p.imageUrl, 600)}" alt="${p.title || 'Portfolio image'}" loading="lazy" decoding="async">${p.videoUrl ? '<span class="video-badge">▶ Video</span>' : ''}</div>` : (p.videoUrl ? `<div class="img-wrap"><div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:2.5rem; background:var(--surface-alt);">▶</div></div>` : '')}
      ${hasText ? `<div class="body">
        ${p.title ? `<h4>${p.title}</h4>` : ''}
        ${meta ? `<p class="meta">${meta}</p>` : ''}
        ${p.desc ? `<p>${p.desc}</p>` : ''}
        ${p.result ? `<p class="result">Result: ${p.result}</p>` : ''}
      </div>` : ''}
    </div>`;
}

loadSiteContentFast().then(content => {
  ungroupedItems = content.course.portfolio || [];
  allFolders = content.course.portfolioFolders || [];

  const ungroupedSection = document.getElementById('ungroupedSection');
  if (ungroupedItems.length) {
    ungroupedSection.innerHTML = (allFolders.length ? '<div class="section-label">Portfolio</div>' : '')
      + `<div class="portfolio-grid">${ungroupedItems.map((p, i) => itemCard(p, i)).join('')}</div>`;
  }

  const folderSection = document.getElementById('folderGridSection');
  if (allFolders.length) {
    folderSection.innerHTML = (ungroupedItems.length ? '<div class="section-label">Folders</div>' : '')
      + `<div class="folder-grid">${allFolders.map((f, fi) => {
        const cover = (f.items || []).find(it => it.imageUrl);
        const count = (f.items || []).length;
        return `
        <div class="folder-card" onclick="openFolder(${fi})">
          ${cover ? `<div class="img-wrap"><img src="${driveImgUrl(cover.imageUrl, 600)}" alt="${f.name}" loading="lazy" decoding="async"></div>` : ''}
          <div class="body">
            <h4>${f.name}</h4>
            <p>${count} image${count === 1 ? '' : 's'}</p>
          </div>
        </div>`;
      }).join('')}</div>`;
  }

  if (!ungroupedItems.length && !allFolders.length) {
    document.getElementById('ungroupedSection').innerHTML = '<p style="text-align:center; color:var(--text-muted);">Portfolio coming soon.</p>';
  }

  renderSocialNav(content.social, 'navSocial');
  renderSiteFooter(content.footer, content.social);
});

function openFolder(fi) {
  const folder = allFolders[fi];
  activeLightboxItems = folder.items || [];
  document.getElementById('folderDetailTitle').textContent = folder.name;
  document.getElementById('folderDetailGrid').innerHTML = activeLightboxItems.map((p, i) => itemCard(p, i)).join('');
  document.getElementById('folderListView').style.display = 'none';
  document.getElementById('folderDetailView').style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showFolderList() {
  document.getElementById('folderDetailView').style.display = 'none';
  document.getElementById('folderListView').style.display = 'block';
  activeLightboxItems = [];
}

function openLightbox(i) {
  const source = activeLightboxItems.length ? activeLightboxItems : ungroupedItems;
  const p = source[i];
  if (!p.imageUrl && !p.videoUrl) return;

  const img = document.getElementById('lightboxImg');
  const videoWrap = document.getElementById('lightboxVideoWrap');
  const videoFrame = document.getElementById('lightboxVideo');

  if (p.videoUrl) {
    videoFrame.src = fbVideoEmbedUrl(p.videoUrl);
    videoWrap.style.display = 'block';
    img.style.display = 'none';
  } else {
    img.src = driveImgUrl(p.imageUrl);
    img.style.display = 'block';
    videoWrap.style.display = 'none';
    videoFrame.src = '';
  }
  document.getElementById('lightbox').classList.add('show');
}

function closeLightbox() {
  document.getElementById('lightbox').classList.remove('show');
  document.getElementById('lightboxVideo').src = '';
}
