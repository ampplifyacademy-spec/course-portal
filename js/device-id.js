// The id that marks this browser as the one a student's course belongs to.
//
// It has to be on this browser BEFORE the server is told about it. When it was
// saved only after the server answered, a lost reply on a slow connection left
// the account locked to an id nobody had, and the same phone was then refused.
//
// A cookie holds a second copy, so losing one of the two does not look like a
// new device. Clearing all site data still does, as does a private window.
function savedDeviceId(uid) {
  const key = 'device_' + uid;
  let id = null;
  try { id = localStorage.getItem(key); } catch (e) { /* storage blocked */ }
  if (!id) {
    const hit = document.cookie.split('; ').find(c => c.indexOf(key + '=') === 0);
    if (hit) id = decodeURIComponent(hit.slice(key.length + 1));
  }
  return id || null;
}

// Returns this browser's id, creating it the first time. Null means the browser
// keeps nothing at all, so it must not be allowed to claim an account.
function ensureDeviceId(uid) {
  const key = 'device_' + uid;
  const id = savedDeviceId(uid) ||
    (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
  try { localStorage.setItem(key, id); } catch (e) { /* the cookie may still hold it */ }
  document.cookie = key + '=' + encodeURIComponent(id) + '; max-age=34560000; path=/; SameSite=Lax' +
    (location.protocol === 'https:' ? '; Secure' : '');
  // Ask the browser not to evict this site's data when the phone runs low on space.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  return savedDeviceId(uid) === id ? id : null;
}
