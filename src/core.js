/* ================= ALX — core ================= */
const BUILD = 'alx-v6';
const APP_VERSION = 6;
const NAV_KEY = 'alx.nav';
let navSaveT = null;
const LOGO_URL = './logo.png';
const K = { lang: 'alx.lang', fs: 'alx.fs', name: 'alx.co.name', phone: 'alx.co.phone', addr: 'alx.co.addr',
  logo: 'alx.co.logo', low: 'alx.low', lastBackup: 'alx.lastBackup' };

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fmtD = iso => { if (!iso) return ''; const p = String(iso).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso; };
const fmtFile = iso => { const v = fmtD(iso); return v.split('/').join('-'); };
function parseD(raw) {
  let s = String(raw == null ? '' : raw);
  const ar = '٠١٢٣٤٥٦٧٨٩', en = '0123456789';
  let out = '';
  for (const ch of s) { const k = ar.indexOf(ch); out += (k === -1 ? ch : en[k]); }
  let parts = out.replace(/,/g, '/').split('/').map(x => x.trim()).filter(x => x !== '');
  if (parts.length !== 3) {
    let dg = '';
    for (const ch of out) { if (ch >= '0' && ch <= '9') dg += ch; }
    if (dg.length === 8) parts = [dg.slice(0, 2), dg.slice(2, 4), dg.slice(4)];
    else if (dg.length === 6) parts = [dg.slice(0, 2), dg.slice(2, 4), dg.slice(4)];
    else return '';
  }
  let d = Number(parts[0]), mo = Number(parts[1]), y = Number(parts[2]);
  if (!isFinite(d) || !isFinite(mo) || !isFinite(y)) return '';
  if (y < 100) y = 2000 + y;
  if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || d < 1) return '';
  const dim = new Date(y, mo, 0).getDate();
  if (d > dim) return '';
  return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}
const norm = s => (s == null ? '' : String(s)).toLowerCase()
  .replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ').trim();
function esc(s) { return (s == null ? '' : String(s)).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m])); }
function numVal(v) {
  if (v == null || v === '') return 0;
  const ar = '٠١٢٣٤٥٦٧٨٩';
  let s = '';
  for (const ch of String(v)) { const k = ar.indexOf(ch); s += (k === -1 ? ch : String(k)); }
  s = s.replace(/[^\d.\-]/g, '');
  const n = parseFloat(s);
  return isFinite(n) ? n : 0;
}
function money(n) {
  const v = Math.round(numVal(n) * 100) / 100;
  const neg = v < 0; const a = Math.abs(v);
  const s = (Math.round(a) === a) ? String(Math.round(a)) : a.toFixed(2);
  const parts = s.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + parts.join('.');
}
function moneyShow(v) { const s = String(v == null ? '' : v).trim(); if (!s) return ''; return money(s); }
function plain(n){ const v=Math.round(numVal(n)*100)/100; return (Math.round(v)===v)? String(Math.round(v)) : v.toFixed(2); }
const EG = ' ج.م';
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

/* ---------- storage ---------- */
const Store = (() => {
  let dbp = null;
  function open() {
    if (!dbp) dbp = new Promise((res, rej) => {
      const r = indexedDB.open('alx', 1);
      r.onupgradeneeded = e => {
        const db = e.target.result;
        ['models', 'orders', 'showroom', 'meta'].forEach(st => {
          if (!db.objectStoreNames.contains(st)) db.createObjectStore(st, { keyPath: 'id' });
        });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  const os = async (st, mode) => (await open()).transaction(st, mode).objectStore(st);
  const wrap = (req, map) => new Promise((ok, no) => { req.onsuccess = () => ok(map ? map(req.result) : undefined); req.onerror = () => no(req.error); });
  return {
    async all(st) { const s = await os(st, 'readonly'); return wrap(s.getAll(), r => r || []); },
    async put(st, o) { const s = await os(st, 'readwrite'); return wrap(s.put(o)); },
    async del(st, id) { const s = await os(st, 'readwrite'); return wrap(s.delete(id)); },
    async clear(st) { const s = await os(st, 'readwrite'); return wrap(s.clear()); }
  };
})();

/* ---------- state ---------- */
let models = [], orders = [], deliveries = [], stockQ = {};
let TAB = 'orders';
let curKind = '', curOrder = null, curModelObj = null, curDel = null;
let q = '', qm = '', qs = '', stockFilter = 'all', accPer = 'month';
let photoTarget = null;
let saveTimer = null, saveWarned = false;

function saveFail(e) {
  console.warn('save failed', e);
  if (saveWarned) return;
  saveWarned = true;
  alert('مقدرتش أحفظ آخر تعديل: مساحة التخزين على الموبايل خلصت.\nاللي على الشاشة موجود، بس ممكن يضيع لو قفلت التطبيق. اعمل نسخة احتياطية وامسح صور قديمة.');
  setTimeout(() => { saveWarned = false; }, 20000);
}
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(flushNow, 350); }
function flushNow() {
  clearTimeout(saveTimer);
  try {
    if (curKind === 'order' && curOrder) { curOrder.updatedAt = Date.now(); Store.put('orders', curOrder).catch(saveFail); }
    else if (curKind === 'model' && curModelObj) { curModelObj.updatedAt = Date.now(); Store.put('models', curModelObj).catch(saveFail); }
    else if (curKind === 'delivery' && curDel) { if (typeof applyDelStock === 'function') applyDelStock(curDel); Store.put('showroom', curDel).catch(saveFail); }
  } catch (e) { saveFail(e); }
}
function saveNow() { flushNow(); }
function saveStock() { Store.put('meta', { id: 'stock', q: stockQ }).catch(saveFail); }
function lowLimit() { const v = numVal(lsGet(K.low)); return v > 0 ? Math.round(v) : 3; }
function coData() { return { name: lsGet(K.name) || '', phone: lsGet(K.phone) || '', addr: lsGet(K.addr) || '' }; }
function logoSrc() { return lsGet(K.logo) || LOGO_URL; }
