const LANG_KEY = 'alx.lang';
let LANG = 'ar';
const FR_SORTED = FR.slice().sort((a, b) => b[0].length - a[0].length);
function frag(s) {
  if (LANG !== 'en' || !s) return s;
  let out = String(s);
  for (const [ar, en] of FR_SORTED) if (out.indexOf(ar) !== -1) out = out.split(ar).join(en);
  return out;
}

function t(ar) { return LANG === 'en' ? (EN[ar] != null ? EN[ar] : ar) : ar; }

const ORIG_TEXT = new WeakMap();
const ORIG_ATTR = new WeakMap();
function langWalk(root) {
  if (!root || !root.nodeType) return;
  const skip = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT']);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
  let n = walker.currentNode;
  while (n) {
    if (n.nodeType === 3) {
      const p = n.parentNode;
      if (p && !skip.has(p.nodeName)) {
        if (!ORIG_TEXT.has(n)) ORIG_TEXT.set(n, n.nodeValue);
        const orig = ORIG_TEXT.get(n);
        const key = orig.trim();
        if (key && EN[key] != null) {
          n.nodeValue = LANG === 'en' ? orig.replace(key, EN[key]) : orig;
        } else if (LANG === 'en') {
          n.nodeValue = frag(orig);
        } else n.nodeValue = orig;
      }
    } else if (n.nodeType === 1) {
      ['placeholder', 'aria-label', 'title', 'alt'].forEach(a => {
        if (n.hasAttribute && n.hasAttribute(a)) {
          let m = ORIG_ATTR.get(n); if (!m) { m = {}; ORIG_ATTR.set(n, m); }
          if (m[a] == null) m[a] = n.getAttribute(a);
          const v = m[a], k = (v || '').trim();
          if (k && ATTR_DICT[k] != null) n.setAttribute(a, LANG === 'en' ? ATTR_DICT[k] : v);
          else if (LANG !== 'en') n.setAttribute(a, v);
        }
      });
    }
    n = walker.nextNode();
  }
}
function applyLang(v) {
  LANG = v === 'en' ? 'en' : 'ar';
  document.documentElement.setAttribute('lang', LANG === 'ar' ? 'ar-EG' : 'en');
  document.documentElement.setAttribute('dir', LANG === 'en' ? 'ltr' : 'rtl');
  lsSet(LANG_KEY, LANG);
  $$('.langbtn').forEach(b => b.classList.toggle('on', b.dataset.lang === LANG));
  if (typeof driveRender === 'function') driveRender();
  if (typeof backupState === 'function') backupState();
  if (typeof renderHome === 'function') renderHome();
  langWalk(document.body);
  setTimeout(() => langWalk(document.body), 0);
}
let langObserver = null;
const rawAlert = window.alert.bind(window), rawConfirm = window.confirm.bind(window);
window.alert = m => rawAlert(frag(m));
window.confirm = m => rawConfirm(frag(m));
function langWatch() {
  if (langObserver) return;
  langObserver = new MutationObserver(muts => {
    if (LANG !== 'en') return;
    for (const m of muts) {
      m.addedNodes.forEach(nd => { const t = nd.nodeType === 1 ? nd : nd.parentNode; if (t && t.nodeType === 1) langWalk(t); });
    }
  });
  langObserver.observe(document.body, { childList: true, subtree: true });
}
