// Landing page logic shared by index.html and course.html (moved out of an inline <script>).
// Loaded with defer after site-content.js and feedback.js, so top-level functions stay global.
function toggleMobileNav() {
  document.querySelector('.cnav-links').classList.toggle('open');
}
function closeMobileNav() {
  document.querySelector('.cnav-links').classList.remove('open');
}

function scrollVideoReviews(dir) {
  const row = document.querySelector('.video-review-row');
  const card = row.querySelector('.video-review-card');
  const step = card ? card.offsetWidth + 22 : 240;
  row.scrollBy({ left: dir * step, behavior: 'smooth' });
}

function toggleModuleShowMore() {
  const hidden = document.querySelectorAll('.module-hidden');
  const btn = document.getElementById('moduleShowMoreBtn');
  if (!hidden.length || !btn) return;
  const isHidden = hidden[0].style.display === 'none';
  hidden.forEach(el => { el.style.display = isHidden ? '' : 'none'; });
  btn.textContent = isHidden ? 'Show Less ▴' : `Show ${hidden.length} More Modules ▾`;
}

let offerCountdownTimer = null;
let renderCoursePrices = null;
function formatSaudiEndDate(isoString) {
  const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const d = new Date(new Date(isoString).getTime() + 3 * 3600000);
  let h = d.getUTCHours();
  const ampm = h < 12 ? 'AM' : 'PM';
  h = h % 12 === 0 ? 12 : h % 12;
  const mins = String(d.getUTCMinutes()).padStart(2, '0');
  return `Ends ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${h}:${mins} ${ampm} (Saudi time)`;
}

function startOfferCountdown(offerEndsAt) {
  const box = document.getElementById('offerCountdown');
  const clock = document.getElementById('offerCountdownClock');
  const endDateLabel = document.getElementById('offerEndDateLabel');
  if (offerCountdownTimer) clearInterval(offerCountdownTimer);
  if (!offerEndsAt) { box.style.display = 'none'; return; }
  const endTime = new Date(offerEndsAt).getTime();
  if (isNaN(endTime)) { box.style.display = 'none'; return; }
  endDateLabel.textContent = formatSaudiEndDate(offerEndsAt);

  function tick() {
    const diff = endTime - Date.now();
    if (diff <= 0) {
      clearInterval(offerCountdownTimer);
      box.style.display = 'none';
      if (renderCoursePrices) renderCoursePrices();
      return;
    }
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor(diff % 86400000 / 3600000);
    const mins = Math.floor(diff % 3600000 / 60000);
    const secs = Math.floor(diff % 60000 / 1000);
    clock.innerHTML = [
      [days, 'Days'], [hours, 'Hrs'], [mins, 'Min'], [secs, 'Sec']
    ].map(([v, label]) => `<div class="unit"><b>${String(v).padStart(2, '0')}</b><span>${label}</span></div>`).join('');
  }
  box.style.display = 'block';
  tick();
  offerCountdownTimer = setInterval(tick, 1000);
}

loadSiteContentFast().then(content => {
  const c = content.course;
  document.getElementById('heroTitle').firstChild.textContent = c.heroTitlePrefix + ' ';
  document.getElementById('heroHighlight').textContent = c.heroHighlight;
  document.getElementById('heroSubtitle').textContent = c.heroSubtitle;
  document.getElementById('mentorName').textContent = c.mentorName;
  document.getElementById('mentorBio').textContent = c.mentorBio;
  if (c.heroImageUrl && c.heroImageUrl.indexOf('15SuGvVJEyZwh5vgq6hzEghaWalEWSGP7') < 0) document.getElementById('heroImg').src = driveImgUrl(c.heroImageUrl);
  renderCoursePrices = () => {
    const p = getCoursePricing(c);
    const priceOldEl = document.getElementById('priceOld');
    if (p.strike) { priceOldEl.textContent = p.strike + ' ' + c.currency; priceOldEl.style.display = ''; }
    else { priceOldEl.style.display = 'none'; }
    document.getElementById('priceNew').textContent = p.current + ' ' + c.currency;
    document.getElementById('heroPriceNow').textContent = p.current + ' ' + c.currency;
    const hOld = document.getElementById('heroPriceOld'), hOff = document.getElementById('heroPriceOff');
    const nNow = parseFloat(p.current), nOld = parseFloat(p.strike);
    if (p.strike && nOld > nNow) {
      hOld.textContent = p.strike + ' ' + c.currency; hOld.style.display = '';
      hOff.textContent = Math.round((1 - nNow / nOld) * 100) + '% OFF'; hOff.style.display = '';
    } else { hOld.style.display = 'none'; hOff.style.display = 'none'; }
  };
  renderCoursePrices();
  startOfferCountdown(c.offerEndsAt);
  document.getElementById('priceFeatures').innerHTML = (c.priceFeatures || []).map(f => `<div><span>✓</span>${f}</div>`).join('');

  document.getElementById('moduleCountLead').textContent = c.curriculumTopics.length + ' modules. Lifetime access. Real templates and tools included.';
  document.getElementById('heroModuleCountChip').textContent = '🎓 ' + c.curriculumTopics.length + '+ Modules';
  const VISIBLE_MODULE_COUNT = 4;
  const cardsHtml = c.curriculumTopics.map((m, i) => `
    <details class="module-card${i >= VISIBLE_MODULE_COUNT ? ' module-hidden' : ''}"${i >= VISIBLE_MODULE_COUNT ? ' style="display:none;"' : ''}>
      <summary>
        <div class="module-num">${String(i + 1).padStart(2, '0')}</div>
        <div class="module-head">
          <h4>${m.title}</h4>
          <div class="module-meta">${m.duration}</div>
        </div>
        <span class="chevron">+</span>
      </summary>
      <div class="module-body"><p>${m.desc}</p></div>
    </details>`).join('');
  const extraCount = c.curriculumTopics.length - VISIBLE_MODULE_COUNT;
  const showMoreBtn = extraCount > 0
    ? `<button type="button" class="secondary" id="moduleShowMoreBtn" onclick="toggleModuleShowMore()" style="width:auto; margin:.5rem auto 0; display:block;">Show ${extraCount} More Modules ▾</button>`
    : '';
  document.getElementById('moduleGrid').innerHTML = cardsHtml + showMoreBtn;

  const manualCards = c.testimonials.map(t => `
    <div class="testimonial-card">
      <div class="stars">★★★★★</div>
      <p>"${t.quote}"</p>
      <div class="tname">${t.name}</div>
      <div class="tresult">${t.result}</div>
    </div>`).join('');

  const videoReviews = c.videoReviews || [];
  if (videoReviews.length) {
    document.getElementById('videoReviews').style.display = '';
    document.getElementById('videoReviewGrid').innerHTML = videoReviewCards(videoReviews);
    if (location.hash === '#videoReviews') {
      setTimeout(() => document.getElementById('videoReviews').scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }

  fbLoadApproved('course').then(list => {
    const cardsHtml = manualCards + list.map(fbCard).join('');
    const row = document.getElementById('testimonialRow');
      if ((cardsHtml.match(/class="testimonial-card/g) || []).length >= 4) { row.innerHTML = cardsHtml + cardsHtml; }
      else { row.innerHTML = cardsHtml; row.style.animation = 'none'; row.style.margin = '0 auto'; }
  });

  fbInitForm('courseFb', 'course', content.bankDetails.uploadScriptUrl);
  renderSocialNav(content.social, 'navSocial');
  renderSiteFooter(content.footer, content.social);

  document.getElementById('faqWrap').innerHTML = c.faqs.map(q => `
    <details>
      <summary>${q.q}<span>+</span></summary>
      <p>${q.a}</p>
    </details>`).join('');
});
