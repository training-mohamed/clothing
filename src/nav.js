/* ---------- views + phone back button (Android) ---------- */
const VIEWS = ['#tab-orders', '#tab-models', '#tab-stock', '#tab-showroom', '#tab-accounts', '#sheet', '#vModel', '#vDelivery', '#settings'];
function showView(sel) {
  VIEWS.forEach(v => { const el = $(v); if (el) el.hidden = (v !== sel); });
  window.scrollTo(0, 0);
  updateFab();
}
function updateFab() {
  const fb = $('#fab'); if (!fb) return;
  const top = navTop();
  let show = true;
  if (top === 'settings' || top === 'vDelivery' || top === 'cam' || top === 'docChoice' ||
      top === 'viewer' || top === 'picker' || top === 'driveList') show = false;
  if (!top && TAB === 'accounts') show = false;
  fb.hidden = !show;
  try { fb.setAttribute('aria-label', top === 'sheet' ? 'إضافة موديل للأوردر' : top === 'vModel' ? 'إضافة صورة' : 'إضافة'); } catch (e) {}
}
function showTab(name) {
  TAB = name;
  $$('.tabbtn').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  showView('#tab-' + name);
  try { renderTab(); } catch (e) { console.warn(e); }
  saveNav();
}
function renderHome() { renderTab(); }
function pushSentinel() { try { if (!history.state || history.state.lc !== 'spare') history.pushState({ lc: 'spare' }, ''); } catch (e) {} }
function navPush() { pushSentinel(); }
let camFromSheet = false;
function navTop() {
  const cam = $('#camView'); if (cam && !cam.hidden) return 'cam';
  const dc = $('#docChoice'); if (dc && !dc.hidden) return 'docChoice';
  const pk = $('#picker'); if (pk && !pk.hidden) return 'picker';
  const dl = $('#driveList'); if (dl && !dl.hidden) return 'driveList';
  const vw = $('#viewer'); if (vw && !vw.hidden) return 'viewer';
  const st = $('#settings'); if (st && !st.hidden) return 'settings';
  const sh = $('#sheet'); if (sh && !sh.hidden) return 'sheet';
  const md = $('#vModel'); if (md && !md.hidden) return 'vModel';
  const dv = $('#vDelivery'); if (dv && !dv.hidden) return 'vDelivery';
  return '';
}
function navClose() {
  if (dpEl) { dpClose(); return true; }
  const top = navTop();
  if (!top) return false;
  if (top === 'cam') { camStop(); if (camFromSheet) { camFromSheet = false; const d = $('#docChoice'); if (d) d.hidden = false; } return true; }
  if (top === 'docChoice') { $('#docChoice').hidden = true; return true; }
  if (top === 'picker') { $('#picker').hidden = true; return true; }
  if (top === 'viewer') { $('#viewer').hidden = true; return true; }
  if (top === 'driveList') { $('#driveList').hidden = true; return true; }
  try { saveNow(); } catch (e) {}
  showTab(TAB);
  return true;
}
function navBack() { navClose(); }
function ensureSpare() {
  try {
    if (navTop() && (!history.state || history.state.lc !== 'spare')) history.pushState({ lc: 'spare' }, '');
  } catch (e) {}
}
function assertSpareLater() { setTimeout(ensureSpare, 60); setTimeout(ensureSpare, 260); setTimeout(ensureSpare, 900); }
let lcAllowExit = false;
let lcPopCount = 0;
let lcLastBack = 0;
window.addEventListener('popstate', function () {
  lcPopCount++;
  if (lcAllowExit) { lcAllowExit = false; return; }
  try { history.pushState({ lc: 'spare' }, ''); } catch (e) {}
  if (!window.__lcReady) return;
  const wasOpen = !!navTop();
  if (wasOpen) { navClose(); return; }
  const now = Date.now();
  if (now - lcLastBack < 1500) {
    lcLastBack = 0;
    lcAllowExit = true;
    try { history.back(); } catch (e) { lcAllowExit = false; }
    return;
  }
  lcLastBack = now;
});
window.addEventListener('pageshow', function (ev) {
  if (!window.__lcReady) return;
  if (ev && ev.persisted) { try { restoreNav(); } catch (e) {} }
  assertSpareLater();
});

function saveNav() {
  try {
    const top = navTop();
    let view = 'tab', id = null;
    if (top === 'sheet') { view = 'order'; id = curOrder && curOrder.id; }
    else if (top === 'vModel') { view = 'model'; id = curModelObj && curModelObj.id; }
    else if (top === 'vDelivery') { view = 'delivery'; id = curDel && curDel.id; }
    else if (top === 'settings') { view = 'settings'; }
    const st = { view: view, tab: TAB, id: id, y: Math.round(window.scrollY || 0), t: Date.now() };
    sessionStorage.setItem(NAV_KEY, JSON.stringify(st));
  } catch (e) {}
}
function restoreNav() {
  let st = null;
  try { const raw = sessionStorage.getItem(NAV_KEY); if (raw) st = JSON.parse(raw); } catch (e) {}
  if (!st || !st.view) return false;
  if (st.tab) TAB = st.tab;
  if (st.view === 'tab') { showTab(TAB); return true; }
  if (st.view === 'settings') { navPush(); showView('#settings'); return true; }
  if (st.view === 'order') { const o = orders.find(x => x.id === st.id); if (!o) return false; openOrder(o.id); return true; }
  if (st.view === 'model') { const m = models.find(x => x.id === st.id); if (!m) return false; openModel(m.id); return true; }
  if (st.view === 'delivery') { const d = deliveries.find(x => x.id === st.id); if (!d) return false; openDelivery(d.id); return true; }
  return false;
}
window.addEventListener('scroll', () => { clearTimeout(navSaveT); navSaveT = setTimeout(saveNav, 300); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNav(); });
window.addEventListener('pagehide', () => { saveNav(); });
