// Meetings tab of admin.html: requests sent from book-meeting.html, plus the calendar settings.
// The requests are typed in by the public, so every value goes through mEsc before it reaches the page.
const mEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const MEET_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
let meetingList = [];

function meetTimeIn(iso, timeZone) {
  const opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true };
  const d = new Date(iso);
  if (isNaN(d)) return '';
  try { return d.toLocaleString('en-GB', Object.assign({ timeZone }, opts)); }
  catch (e) { return d.toLocaleString('en-GB', Object.assign({ timeZone: 'Asia/Dhaka' }, opts)) + ' (Bangladesh time)'; }
}

// <input type="datetime-local"> holds Bangladesh time (UTC+6, no daylight saving).
const isoToBdInput = iso => { const d = new Date(iso); return isNaN(d) ? '' : new Date(d.getTime() + 6 * 3600000).toISOString().slice(0, 16); };
const bdInputToIso = v => new Date(v + ':00+06:00').toISOString();

function loadMeetings() {
  return db.collection('meetingRequests').orderBy('createdAt', 'desc').get().then(snap => {
    meetingList = snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
    renderMeetings();
  }).catch(err => { document.getElementById('meetingRows').textContent = 'Could not load meeting requests: ' + err.message; });
}

function meetingMessage(m) {
  return 'Hello ' + m.name + ',\n\nYour meeting with Ampplify Academy is confirmed.\n\n' +
    'Time: ' + meetTimeIn(m.confirmedUtc, m.timezone) + ' (' + m.timezone + ', your local time)\n' +
    (m.meetingLink ? 'Meeting link: ' + m.meetingLink + '\n' : '') +
    '\nIf this time does not suit you, reply to this message and we will find another one.\n\nAmpplify Academy';
}

function renderMeetings() {
  const box = document.getElementById('meetingRows');
  if (!meetingList.length) { box.innerHTML = '<p style="color:var(--text-muted);">No meeting requests yet.</p>'; return; }
  box.innerHTML = meetingList.map((m, i) => {
    const ok = !!m.confirmedUtc, text = ok ? encodeURIComponent(meetingMessage(m)) : '';
    const list = v => mEsc([].concat(v || []).join(', ')) || '—';
    return `
    <div style="border:1px solid var(--border-strong); border-radius:var(--radius); padding:1rem 1.1rem; margin-bottom:.9rem;">
      <div style="display:flex; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
        <strong>${mEsc(m.name)}</strong>
        <span class="status-${ok ? 'approved' : 'pending'}">${ok ? 'confirmed' : 'new'}</span>
      </div>
      <p style="font-size:.88rem; color:var(--text-soft); line-height:1.8; margin:.4rem 0 .8rem; overflow-wrap:anywhere;">
        ${mEsc(m.email)} · ${mEsc(m.whatsapp)}<br>
        Budget: <b>${mEsc(m.budget)}</b> · Marketplace: <b>${list(m.marketplaces)}</b> · Category: <b>${mEsc(m.category) || '—'}</b><br>
        Needs: ${list(m.helpWith)}${m.note ? '<br>Note: ' + mEsc(m.note) : ''}<br>
        Requested: ${mEsc(meetTimeIn(m.startUtc, 'Asia/Dhaka'))} Bangladesh · ${mEsc(m.localTime)} client (${mEsc(m.timezone)})
      </p>
      <div style="display:flex; flex-wrap:wrap; gap:.6rem; align-items:end;">
        <div><label for="meetAt${i}" style="margin-top:0;">Time (Bangladesh)</label><input type="datetime-local" id="meetAt${i}" value="${isoToBdInput(m.confirmedUtc || m.startUtc)}" style="width:auto; margin:0;"></div>
        <div style="flex:1; min-width:180px;"><label for="meetLink${i}" style="margin-top:0;">Meeting link (optional)</label><input id="meetLink${i}" value="${mEsc(m.meetingLink)}" placeholder="https://meet.google.com/..." style="margin:0;"></div>
        <button onclick="confirmMeeting(${i})" style="width:auto; margin:0;">${ok ? 'Update time' : 'Confirm'}</button>
        <button class="danger" onclick="deleteMeeting(${i})" style="width:auto; margin:0;">Remove</button>
      </div>
      ${ok ? `<p style="font-size:.88rem; margin-top:.8rem;">Now tell the client:
        <a href="mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Your meeting with Ampplify Academy')}&body=${text}">Email</a> ·
        <a href="https://wa.me/${String(m.whatsapp).replace(/\D/g, '')}?text=${text}" target="_blank" rel="noopener">WhatsApp</a> ·
        <a href="#" onclick="copyMeetingMessage(${i}, this); return false;">Copy message</a></p>` : ''}
    </div>`;
  }).join('');
}

function confirmMeeting(i) {
  const at = document.getElementById('meetAt' + i).value;
  if (!at) { alert('Choose the meeting time first.'); return; }
  db.collection('meetingRequests').doc(meetingList[i].id).update({
    status: 'confirmed',
    confirmedUtc: bdInputToIso(at),
    meetingLink: document.getElementById('meetLink' + i).value.trim()
  }).then(loadMeetings).catch(err => alert(err.message));
}

function copyMeetingMessage(i, link) {
  navigator.clipboard.writeText(meetingMessage(meetingList[i])).then(() => { link.textContent = 'Copied'; });
}

function deleteMeeting(i) {
  if (!confirm('Remove this meeting request?')) return;
  db.collection('meetingRequests').doc(meetingList[i].id).delete().then(loadMeetings).catch(err => alert(err.message));
}

function loadMeetingConfig() {
  return loadSiteContent().then(content => {
    const c = content.meeting || { bdTime: '21:00', closedDays: [], blockedDates: [] };
    document.getElementById('meetCfgTime').value = c.bdTime;
    document.getElementById('meetCfgBlocked').value = c.blockedDates.join('\n');
    document.getElementById('meetCfgDays').innerHTML = MEET_WEEKDAYS.map((name, d) =>
      `<label style="display:flex; align-items:center; gap:.4rem; margin:0;"><input type="checkbox" value="${d}" ${c.closedDays.includes(d) ? '' : 'checked'} style="width:auto; margin:0;">${name}</label>`).join('');
  });
}

function saveMeetingConfig() {
  const msg = document.getElementById('meetCfgMsg');
  const show = (text, ok) => { msg.style.color = ok ? 'var(--success)' : 'var(--danger)'; msg.textContent = text; };
  const bdTime = document.getElementById('meetCfgTime').value;
  const blockedDates = document.getElementById('meetCfgBlocked').value.split(/[\s,]+/).filter(Boolean);
  const wrong = blockedDates.find(d => !/^\d{4}-\d{2}-\d{2}$/.test(d));
  if (!bdTime) return show('Choose a meeting time.');
  if (wrong) return show('"' + wrong + '" is not a date like 2027-01-15.');
  const closedDays = [...document.querySelectorAll('#meetCfgDays input:not(:checked)')].map(el => Number(el.value));
  if (closedDays.length === 7) return show('Keep at least one day open.');
  db.collection('siteContent').doc('main').set({ meeting: { bdTime, closedDays, blockedDates } }, { merge: true })
    .then(() => show('Calendar saved.', true)).catch(err => show(err.message));
}
