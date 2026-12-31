// Page logic for book-meeting.html: short survey -> calendar -> contact details.
// The client picks only a day. The time is one fixed Bangladesh time (siteContent/main.meeting.bdTime,
// 21:00 by default) shown in the client's own time zone; the final time is confirmed by email.
// Loaded with defer after the Firebase/site-content chain; top-level functions stay global for inline handlers.
function toggleMobileNav() { document.querySelector('.cnav-links').classList.toggle('open'); }

const MEET_DAYS_AHEAD = 45, MEET_MIN_NOTICE_MS = 12 * 3600 * 1000;
const meetTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const meetEl = id => document.getElementById(id);
const pad2 = n => String(n).padStart(2, '0');
const dayKey = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
let meetCfg = { bdTime: '21:00', closedDays: [], blockedDates: [] };
let meetMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let meetPicked = null; // { key: local date, start: Date }

const meetCountry = meetEl('meetCountry');
populateCountrySelect(meetCountry, 'SA');
function syncMeetCode() { meetEl('meetCodeDisplay').textContent = '+' + meetCountry.value; }
meetCountry.addEventListener('change', syncMeetCode);
syncMeetCode();

loadSiteContentFast().then(content => {
  renderSocialNav(content.social, 'navSocial');
  renderSiteFooter(content.footer, content.social);
  meetCfg = Object.assign(meetCfg, content.meeting || {});
  renderMeetCalendar();
  // At the end of a month nothing may be left to choose, so open on the next one.
  if (!document.querySelector('.cal-day:not(:disabled)')) moveMeetMonth(1);
});

// Bangladesh is UTC+6 all year. Around the world the same moment can fall on the day before or after,
// so find the Bangladesh day whose meeting lands on the day the client tapped.
function meetSlot(y, m, d) {
  const [h, min] = meetCfg.bdTime.split(':').map(Number);
  for (const shift of [0, -1, 1]) {
    const start = new Date(Date.UTC(y, m, d + shift, h - 6, min));
    if (start.getFullYear() === y && start.getMonth() === m && start.getDate() === d) {
      return { start, bd: new Date(Date.UTC(y, m, d + shift)) };
    }
  }
  return null;
}

function meetDayOpen(y, m, d) {
  const slot = meetSlot(y, m, d);
  if (!slot) return null;
  const wait = slot.start - Date.now();
  if (wait < MEET_MIN_NOTICE_MS || wait > MEET_DAYS_AHEAD * 86400000) return null;
  if (meetCfg.closedDays.includes(slot.bd.getUTCDay())) return null;
  if (meetCfg.blockedDates.includes(slot.bd.toISOString().slice(0, 10))) return null;
  return slot;
}

function renderMeetCalendar() {
  const y = meetMonth.getFullYear(), m = meetMonth.getMonth();
  meetEl('meetMonthName').textContent = meetMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const now = new Date(), last = new Date(Date.now() + MEET_DAYS_AHEAD * 86400000);
  meetEl('meetPrev').disabled = y === now.getFullYear() && m === now.getMonth();
  meetEl('meetNext').disabled = y === last.getFullYear() && m === last.getMonth();
  let html = '<span></span>'.repeat(new Date(y, m, 1).getDay());
  for (let d = 1, n = new Date(y, m + 1, 0).getDate(); d <= n; d++) {
    const key = y + '-' + pad2(m + 1) + '-' + pad2(d);
    const on = meetPicked && meetPicked.key === key;
    const label = new Date(y, m, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    html += `<button type="button" class="cal-day${on ? ' on' : ''}" aria-label="${label}" aria-pressed="${!!on}" ${meetDayOpen(y, m, d) ? '' : 'disabled'} onclick="pickMeetDay(${y},${m},${d})">${d}</button>`;
  }
  meetEl('meetDays').innerHTML = html;
}

function moveMeetMonth(step) {
  meetMonth = new Date(meetMonth.getFullYear(), meetMonth.getMonth() + step, 1);
  renderMeetCalendar();
}

function meetLocalTime(start) {
  return start.toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}

function pickMeetDay(y, m, d) {
  const slot = meetDayOpen(y, m, d);
  if (!slot) return;
  meetPicked = { key: y + '-' + pad2(m + 1) + '-' + pad2(d), start: slot.start };
  renderMeetCalendar();
  meetEl('meetTimeBox').hidden = false;
  meetEl('meetTimeText').textContent = meetLocalTime(slot.start);
  meetEl('meetTzText').textContent = 'Your local time (' + meetTz.replace(/_/g, ' ') + ')';
  meetEl('meetMsg2').textContent = '';
}

const checkedValues = name => [...document.querySelectorAll('input[name="' + name + '"]:checked')].map(i => i.value);

function showMeetStep(n) {
  [1, 2, 3].forEach(i => {
    meetEl('meetStep' + i).hidden = i !== n;
    const dot = meetEl('meetDot' + i);
    dot.classList.toggle('on', i <= n);
    if (i === n) dot.setAttribute('aria-current', 'step'); else dot.removeAttribute('aria-current');
  });
  meetEl('meetDone').hidden = n !== 4;
  meetEl('meetProgress').hidden = n === 4;
  if (n === 3) meetEl('meetSummary').textContent = meetLocalTime(meetPicked.start);
  const top = meetEl('meetCard');
  if (top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function meetToCalendar() {
  if (!checkedValues('meetBudget').length || !checkedValues('meetMarket').length) {
    meetEl('meetMsg1').textContent = 'Please choose your budget and at least one marketplace.';
    return;
  }
  meetEl('meetMsg1').textContent = '';
  showMeetStep(2);
}

function meetToContact() {
  if (!meetPicked) { meetEl('meetMsg2').textContent = 'Please choose a day.'; return; }
  showMeetStep(3);
}

function submitMeeting() {
  const msg = meetEl('meetMsg3'), btn = meetEl('meetSubmit');
  const name = meetEl('meetName').value.trim(), email = meetEl('meetEmail').value.trim();
  const number = meetEl('meetNumber').value.replace(/\D/g, '').replace(/^0+/, '');
  if (!name || !number || !/^\S+@\S+\.\S+$/.test(email)) {
    msg.textContent = 'Please enter your name, a valid email and your WhatsApp number.';
    return;
  }
  const lead = {
    name, email,
    whatsapp: '+' + meetCountry.value + ' ' + number,
    budget: checkedValues('meetBudget')[0],
    marketplaces: checkedValues('meetMarket'),
    category: meetEl('meetCategory').value.trim(),
    helpWith: checkedValues('meetHelp'),
    note: meetEl('meetNote').value.trim(),
    date: meetPicked.key,
    startUtc: meetPicked.start.toISOString(),
    localTime: meetLocalTime(meetPicked.start),
    timezone: meetTz,
    status: 'new',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  btn.disabled = true;
  btn.textContent = 'Sending...';
  msg.textContent = '';
  db.collection('meetingRequests').add(lead).then(() => {
    sendAdminAlert('New meeting request', 'Open the admin panel, Meetings tab, to confirm the time.');
    meetEl('meetDoneTime').textContent = lead.localTime;
    meetEl('meetDoneEmail').textContent = email;
    showMeetStep(4);
  }).catch(() => {
    btn.disabled = false;
    btn.textContent = 'Request meeting';
    const text = 'Hello, I would like to book a meeting.\nName: ' + name + '\nDay: ' + lead.localTime + ' (' + meetTz + ')\nBudget: ' + lead.budget +
      '\nMarketplace: ' + lead.marketplaces.join(', ') + '\nCategory: ' + (lead.category || 'not decided');
    msg.innerHTML = 'Your request could not be sent. Please try again, or <a target="_blank" rel="noopener">send it on WhatsApp</a>.';
    msg.querySelector('a').href = 'https://wa.me/8801409207525?text=' + encodeURIComponent(text);
  });
}
