const DRIVE_CLIENT_ID = '335128745880-gfidvkgtjnmbir7ci9jj1mmm8nr2k26t.apps.googleusercontent.com';
const DRIVE_SCOPE = 'openid email https://www.googleapis.com/auth/drive.file';
const DRIVE_FOLDER_NAME = 'الفواتير';
const DRIVE_FILE_NAME = 'نسخة-الفواتير.json';
const DRIVE_ACCOUNT_KEY = 'inv.driveAccount';
const DRIVE_SYNC_KEY = 'inv.driveSync.';
let driveToken = '', driveTokenExp = 0, driveAccount = null, driveFolderId = '', driveBusy = false;

function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function driveRemembered() { try { const v = lsGet(DRIVE_ACCOUNT_KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function driveSyncAt(sub) { const v = sub ? lsGet(DRIVE_SYNC_KEY + sub) : null; return v ? Number(v) : 0; }
function driveSignedIn() { return !!driveToken && Date.now() < driveTokenExp; }

function driveRender() {
  const acct = driveAccount || driveRemembered();
  const whoHtml = acct
    ? 'الحساب: <b>' + esc(acct.email) + '</b>' + (driveSignedIn() ? '' : ' <span style="color:#B00A60">— الدخول هيتجدد لوحده أول ما تدوس نسخة احتياطية</span>')
    : 'لسه مش متصل بحساب جوجل.';
  const ts = acct ? driveSyncAt(acct.sub) : 0;
  const infoHtml = (acct
    ? (ts ? 'آخر نسخة على درايف: ' + fmtWhen(ts) : 'لسه معمولتش نسخة على درايف من الحساب ده.')
      + '<br>الفولدر: «' + DRIVE_FOLDER_NAME + '» جوه درايف الحساب ده.'
    : '') + (driveBusy ? '<br><b>لحظة...</b>' : '');
  $$('.driveWho').forEach(el => { el.innerHTML = whoHtml; });
  $$('.driveInfo').forEach(el => { el.innerHTML = infoHtml; });
  $$('.driveSignIn').forEach(el => { el.hidden = !!acct; });
  $$('.driveSwitchBtn').forEach(el => { el.hidden = !acct; });
  if (typeof backupLabels === 'function') backupLabels();
}

function driveGis() {
  return new Promise((resolve, reject) => {
    if (window.google && google.accounts && google.accounts.oauth2) return resolve();
    let n = 0;
    const t = setInterval(() => {
      if (window.google && google.accounts && google.accounts.oauth2) { clearInterval(t); resolve(); }
      else if (++n > 120) { clearInterval(t); reject(new Error('gis')); }
    }, 100);
  });
}

function driveTokenRequest(prompt) {
  return driveGis().then(() => new Promise((resolve, reject) => {
    let client;
    try {
      client = google.accounts.oauth2.initTokenClient({
        client_id: DRIVE_CLIENT_ID,
        scope: DRIVE_SCOPE,
        ux_mode: 'popup',
        callback: res => {
          if (res && res.access_token) {
            driveToken = res.access_token;
            driveTokenExp = Date.now() + (Number(res.expires_in || 3600) - 90) * 1000;
            resolve(driveToken);
          } else reject(new Error('notoken'));
        },
        error_callback: err => reject(new Error((err && (err.type || err.message)) || 'auth'))
      });
    } catch (e) { return reject(new Error('gis')); }
    try { client.requestAccessToken({ prompt: prompt || '' }); } catch (e) { reject(new Error('auth')); }
  }));
}

async function driveWhoami() {
  const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + driveToken } });
  if (!r.ok) throw new Error('userinfo');
  const j = await r.json();
  if (!j || !j.sub) throw new Error('userinfo');
  return { sub: j.sub, email: j.email || '' };
}

function driveSetAccount(acct) {
  driveAccount = acct;
  lsSet(DRIVE_ACCOUNT_KEY, JSON.stringify({ sub: acct.sub, email: acct.email }));
  driveFolderId = '';
  driveRender();
}

async function driveConnect(forcePick) {
  const remembered = driveRemembered();
  if (!remembered || forcePick) {
    await driveTokenRequest('select_account');
    driveSetAccount(await driveWhoami());
    return;
  }
  if (driveSignedIn()) {
    if (!driveAccount) driveSetAccount(await driveWhoami());
    return;
  }
  try {
    await driveTokenRequest('');
    const a = await driveWhoami();
    if (a.sub === remembered.sub) { driveSetAccount(a); return; }
  } catch (e) {}
  driveToken = ''; driveTokenExp = 0;
  await driveTokenRequest('select_account');
  driveSetAccount(await driveWhoami());
}

async function driveCall(url, opts) {
  opts = opts || {};
  const send = () => fetch(url, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + driveToken }, opts.headers || {}) }));
  let r = await send();
  if (r.status === 401) {
    await driveTokenRequest('');
    const a = await driveWhoami();
    if (!driveAccount || a.sub !== driveAccount.sub) { driveToken = ''; driveTokenExp = 0; throw new Error('switch'); }
    r = await send();
  }
  if (!r.ok) {
    let msg = '';
    try { const j = await r.json(); msg = (j.error && j.error.message) || ''; } catch (e) {}
    throw new Error('drive ' + r.status + (msg ? ': ' + msg : ''));
  }
  return r;
}

async function driveFolder() {
  if (driveFolderId) return driveFolderId;
  const q = "name = '" + DRIVE_FOLDER_NAME + "' and mimeType = 'application/vnd.google-apps.folder' and trashed = false";
  const r = await driveCall('https://www.googleapis.com/drive/v3/files?spaces=drive&fields=files(id,name)&q=' + encodeURIComponent(q));
  const j = await r.json();
  if (j.files && j.files.length) { driveFolderId = j.files[0].id; return driveFolderId; }
  const cr = await driveCall('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: DRIVE_FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder' })
  });
  const cj = await cr.json();
  if (!cj.id) throw new Error('nofolder');
  driveFolderId = cj.id;
  return driveFolderId;
}

async function driveUpload(name, folderId, text) {
  const q = "'" + folderId + "' in parents and name = '" + name + "' and trashed = false";
  const r = await driveCall('https://www.googleapis.com/drive/v3/files?fields=files(id)&q=' + encodeURIComponent(q));
  const j = await r.json();
  const found = (j.files && j.files[0]) || null;
  if (found) {
    await driveCall('https://www.googleapis.com/upload/drive/v3/files/' + found.id + '?uploadType=media', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: text
    });
    return found.id;
  }
  const b = 'lc' + Date.now().toString(36);
  const meta = JSON.stringify({ name: name, parents: [folderId], mimeType: 'application/json' });
  const body = '--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta
    + '\r\n--' + b + '\r\nContent-Type: application/json\r\n\r\n' + text + '\r\n--' + b + '--';
  const cr = await driveCall('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: body
  });
  const cj = await cr.json();
  return cj.id;
}

function driveErrText(e) {
  if (e && e.message === 'switch') return 'الحساب اللي في المتصفح اتغير. دوس «تغيير الحساب» واختار الحساب اللي عايزه.';
  if (e && (e.message === 'gis' || e.message === 'auth' || e.message === 'notoken')) return 'مقدرتش أفتح تسجيل دخول جوجل. لو النت واقف شغّله وجرب تاني.';
  return 'الملفات على تليفونك زي ما هي.' + (e && e.message ? '\n(' + e.message + ')' : '');
}

async function driveBackupNow() {
  if (!navigator.onLine) { alert('مفيش نت دلوقتي.\nالنسخة على درايف محتاجة نت — الملفات على تليفونك شغالة زي ما هي.'); return; }
  if (driveBusy) return;
  driveBusy = true; driveRender();
  try {
    await driveConnect(false);
    const folderId = await driveFolder();
    const name = DRIVE_FILE_NAME;
    const payload = { app: 'invoices', v: 1, at: new Date().toISOString(), invoices: invoices };
    await driveUpload(name, folderId, JSON.stringify(payload));
    lsSet(DRIVE_SYNC_KEY + driveAccount.sub, String(Date.now()));
    driveBusy = false; driveRender(); backupDone();
    alert('اتعملت نسخة على درايف في فولدر «' + DRIVE_FOLDER_NAME + '».\n' + name + '\n\nالحساب: ' + driveAccount.email);
  } catch (e) {
    driveBusy = false; driveRender();
    alert('مقدرتش أعمل النسخة على درايف.\n' + driveErrText(e));
  }
}

async function driveOpenList() {
  if (!navigator.onLine) { alert('مفيش نت دلوقتي — قائمة درايف محتاجة نت.'); return; }
  if (driveBusy) return;
  driveBusy = true; driveRender();
  try {
    await driveConnect(false);
    const folderId = await driveFolder();
    const q = "'" + folderId + "' in parents and trashed = false";
    const r = await driveCall('https://www.googleapis.com/drive/v3/files?fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc&pageSize=50&q=' + encodeURIComponent(q));
    const j = await r.json();
    const files = j.files || [];
    driveBusy = false; driveRender();
    const box = $('#driveFiles');
    if (!files.length) {
      box.innerHTML = '<div class="mini">مفيش نسخ على درايف في فولدر «' + DRIVE_FOLDER_NAME + '» للحساب ده.</div>';
    } else {
      box.innerHTML = files.map(f => {
        const kb = f.size ? Math.max(1, Math.round(Number(f.size) / 1024)) + ' ك.ب' : '';
        return '<button class="drvrow" data-id="' + esc(f.id) + '" data-name="' + esc(f.name) + '">'
          + '<span class="n">' + esc(f.name) + '</span>'
          + '<span class="d">' + fmtWhen(new Date(f.modifiedTime).getTime()) + (kb ? ' · ' + kb : '') + '</span></button>';
      }).join('');
      box.querySelectorAll('.drvrow').forEach(btn => btn.addEventListener('click', () => driveRestoreFrom(btn.dataset.id, btn.dataset.name)));
    }
    $('#driveListTitle').textContent = 'النسخ على درايف — ' + driveAccount.email;
    navPush();
    $('#driveList').hidden = false;
  } catch (e) {
    driveBusy = false; driveRender();
    alert('مقدرتش أجيب قائمة النسخ من درايف.\n' + driveErrText(e));
  }
}

async function driveRestoreFrom(id, name) {
  const ok = confirm('هيتم تنزيل «' + name + '» من درايف واسترجاعها.\n\nكل الملفات اللي على التطبيق دلوقتي (' + invoices.length + ' ملف) هتتمسح وتتبدل باللي في النسخة. متأكد؟');
  if (!ok) return;
  driveBusy = true; driveRender();
  try {
    const r = await driveCall('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media');
    const txt = await r.text();
    let data = null;
    try { data = JSON.parse(txt); } catch (e) { data = null; }
    const incoming = Array.isArray(data) ? data : (data && data.app === 'invoices' ? data.invoices : null);
    if (!incoming || !incoming.length) { driveBusy = false; driveRender(); alert('الملف ده مش نسخة احتياطية من التطبيق.'); return; }
    const n = await applyRestore(incoming);
    driveBusy = false; driveRender();
    $('#driveList').hidden = true;
    alert('تم الاسترجاع من درايف: ' + n + ' ملف.');
  } catch (e) {
    driveBusy = false; driveRender();
    alert('مقدرتش أسترجع من درايف.\n' + driveErrText(e));
  }
}

(function driveWire() {
  if (!$('#driveSignIn')) return;
  $$('.driveSignIn').forEach(el => el.addEventListener('click', async () => {
    if (!navigator.onLine) { alert('تسجيل الدخول بجوجل محتاج نت.'); return; }
    driveBusy = true; driveRender();
    try {
      await driveConnect(true);
      driveBusy = false; driveRender();
      alert('تم تسجيل الدخول: ' + driveAccount.email);
    } catch (e) { driveBusy = false; driveRender(); alert('مقدرتش أسجل الدخول بجوجل.\n' + driveErrText(e)); }
  }));
  $$('.driveSwitchBtn').forEach(el => el.addEventListener('click', async () => {
    if (!navigator.onLine) { alert('تغيير الحساب محتاج نت.'); return; }
    driveBusy = true; driveRender();
    try {
      driveToken = ''; driveTokenExp = 0; driveFolderId = '';
      await driveConnect(true);
      driveBusy = false; driveRender();
      alert('بقيت على الحساب: ' + driveAccount.email);
    } catch (e) { driveBusy = false; driveRender(); alert('مقدرتش أغير الحساب.\n' + driveErrText(e)); }
  }));
  $$('.driveBackupBtn').forEach(el => el.addEventListener('click', driveBackupNow));
  $$('.driveRestoreBtn').forEach(el => el.addEventListener('click', driveOpenList));
  $('#driveListClose').addEventListener('click', () => { navBack(); });
  setTimeout(() => { try { driveRender(); } catch (e) {} }, 0);
})();


