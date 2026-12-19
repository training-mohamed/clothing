/* ---------- in-app date picker (dd/mm/yyyy, never the phone's) ---------- */
let dpEl = null;
let dpKeepY = null;
let dpOpenedAt = 0;
const LC_DIAG_ON = (function () { try { return /[?&]diag=1/.test(location.search) || localStorage.getItem('lc.diag') === '1'; } catch (e) { return false; } })();
function diagStep(tag) {
  if (!LC_DIAG_ON) return;
  try {
    const el = document.getElementById('scrollDiag');
    if (!el) return;
    window.__lcDiag = window.__lcDiag || [];
    window.__lcDiag.push(tag + ':' + Math.round(window.scrollY || 0) + '/' + history.length + '/' + (typeof lcPopCount === 'number' ? lcPopCount : 0));
    if (window.__lcDiag.length > 6) window.__lcDiag.shift();
    el.textContent = window.__lcDiag.join('  |  ');
    el.style.display = 'block';
  } catch (e) {}
}
function pinScroll(y) {
  if (y == null) return;
  const back = function () { if (Math.abs((window.scrollY || 0) - y) > 4) { try { window.scrollTo(0, y); } catch (e) {} } };
  back();
  requestAnimationFrame(back);
  [70, 160, 320, 600, 1000].forEach(function (ms) { setTimeout(back, ms); });
}
function keepScroll(fn) {
  const y = Math.round(window.scrollY || 0);
  try { fn(); } finally { pinScroll(y); }
}
function dpClose() {
  const y = dpKeepY;
  try { if (dpEl && document.activeElement && dpEl.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {}
  if (dpEl) { try { dpEl.remove(); } catch (e) {} dpEl = null; }
  if (y != null) pinScroll(y);
  diagStep('close');
  dpKeepY = null;
}
function dpFmt(raw) {
  const ar = '٠١٢٣٤٥٦٧٨٩', en = '0123456789';
  let s = '';
  for (const ch of String(raw == null ? '' : raw)) { const k = ar.indexOf(ch); s += (k === -1 ? ch : en[k]); }
  const d = s.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d.length === 2 ? d + '/' : d;
  if (d.length <= 4) return d.slice(0, 2) + '/' + d.slice(2) + (d.length === 4 ? '/' : '');
  return d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4);
}
function dpPlace(f, n) {
  let c = 0, i = 0;
  for (; i < f.length; i++) { if (f[i] >= '0' && f[i] <= '9') { c++; if (c === n) { i++; break; } } }
  while (i < f.length && f[i] === '/') i++;
  return Math.min(i, f.length);
}
function dpOpen(inp, anchor) {
  dpOpenedAt = Date.now();
  dpKeepY = null;
  dpClose();
  const p0 = String(inp.value || '').split('-');
  const now = new Date();
  let y = p0.length === 3 ? Number(p0[0]) : now.getFullYear();
  let m = p0.length === 3 ? Number(p0[1]) : now.getMonth() + 1;
  let sel = p0.length === 3 ? Number(p0[2]) : 0;
  let typed = sel ? (String(sel).padStart(2, '0') + '/' + String(m).padStart(2, '0') + '/' + y) : '';
  const el = document.createElement('div');
  el.className = 'dpick';
  document.body.appendChild(el);
  dpEl = el;
  el.addEventListener('click', function (ev) { ev.stopPropagation(); });
  const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const WD = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];
  const CAL = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#5f6368" stroke-width="1.6" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"></rect><path d="M8 3v4M16 3v4M3.5 10h17"></path></svg>';
  let lastSwipe = 0;
  function gridHTML() {
    const first = new Date(y, m - 1, 1);
    const off = (first.getDay() + 1) % 7;
    const days = new Date(y, m, 0).getDate();
    const td = new Date();
    let h = '';
    for (const w of WD) h += '<div class="dpw">' + w + '</div>';
    for (let i = 0; i < off; i++) h += '<div></div>';
    for (let d = 1; d <= days; d++) {
      const isToday = (td.getFullYear() === y && td.getMonth() + 1 === m && td.getDate() === d);
      h += '<button type="button" class="dpd' + (sel === d ? ' sel' : (isToday ? ' today' : '')) + '" data-d="' + d + '">' + d + '</button>';
    }
    return h;
  }
  function shell() {
    const big = typed || 'يوم/شهر/سنة';
    let h = '<div class="dptitle">اختار التاريخ</div>';
    h += '<div class="dpbig"><span class="dpbigv' + (typed ? '' : ' empty') + '">' + big + '</span>' + CAL + '</div>';
    h += '<div class="dpfieldlbl">التاريخ</div>';
    h += '<div class="dpfld"><input type="text" class="dpin" inputmode="numeric" autocomplete="off" placeholder="يوم/شهر/سنة" readonly value="' + typed + '"><button type="button" class="dpclearx" aria-label="مسح">✕</button></div>';
    h += '<div class="dperr" hidden></div>';
    h += '<div class="dph"><button type="button" class="dpn" data-nav="-1">‹</button><div class="dpt">' + MN[m - 1] + ' ' + y + '</div><button type="button" class="dpn" data-nav="1">›</button></div>';
    h += '<div class="dpg">' + gridHTML() + '</div>';
    h += '<div class="dpf"><button type="button" class="dpbtn dpcancel">إلغاء</button><button type="button" class="dpbtn dpok"' + (typed && parseD(typed) ? '' : ' disabled') + '>موافق</button></div>';
    return h;
  }
  function syncInput() {
    const tin = el.querySelector('.dpin');
    if (tin && tin.value !== typed) tin.value = typed;
    const big = el.querySelector('.dpbigv');
    if (big) { big.textContent = typed || 'يوم/شهر/سنة'; big.className = 'dpbigv' + (typed ? '' : ' empty'); }
    const dg = String(typed || '').replace(/\D/g, '');
    const full = dg.length === 8 && !!parseD(typed);
    const ok = el.querySelector('.dpok');
    if (ok) ok.disabled = !full;
    const err = el.querySelector('.dperr');
    if (err) {
      if (dg.length < 8) err.hidden = true;
      else if (!full) { err.textContent = 'التاريخ مش صح. اكتبه يوم/شهر/سنة — مثال 22/12/2026'; err.hidden = false; }
      else err.hidden = true;
    }
  }
  function wireGrid() {
    const g = el.querySelector('.dpg');
    if (!g) return;
    g.querySelectorAll('[data-d]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        if (Date.now() - lastSwipe < 500) return;
        sel = Number(b.dataset.d);
        typed = String(sel).padStart(2, '0') + '/' + String(m).padStart(2, '0') + '/' + y;
        syncInput();
        g.querySelectorAll('[data-d]').forEach(function (x) { x.classList.toggle('sel', Number(x.dataset.d) === sel); });
      });
    });
    if (g._sw) return;
    g._sw = true;
    let sx = 0, sy = 0, moved = false;
    g.addEventListener('touchstart', function (ev) {
      if (!ev.touches || ev.touches.length !== 1) return;
      sx = ev.touches[0].clientX; sy = ev.touches[0].clientY; moved = false;
    }, { passive: true });
    g.addEventListener('touchmove', function (ev) {
      if (!ev.touches || ev.touches.length !== 1) return;
      const dx = ev.touches[0].clientX - sx, dy = ev.touches[0].clientY - sy;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { moved = true; if (ev.cancelable) ev.preventDefault(); }
    }, { passive: false });
    g.addEventListener('touchend', function (ev) {
      if (!moved) return;
      const tt = ev.changedTouches && ev.changedTouches[0];
      if (!tt) return;
      const dx = tt.clientX - sx, dy = tt.clientY - sy;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      lastSwipe = Date.now();
      if (ev.cancelable) ev.preventDefault();
      shift(dx < 0 ? 1 : -1);
    }, { passive: false });
  }
  function paintGrid() {
    const t2 = el.querySelector('.dpt');
    if (t2) t2.textContent = MN[m - 1] + ' ' + y;
    const g = el.querySelector('.dpg');
    if (g) { g.innerHTML = gridHTML(); wireGrid(); }
  }
  function shift(n) {
    m += n;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    sel = 0;
    paintGrid();
  }
  el.innerHTML = shell();
  try { if (document.activeElement && document.activeElement.blur && document.activeElement !== document.body) document.activeElement.blur(); } catch (e) {}
  el.querySelectorAll('[data-nav]').forEach(function (b) {
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      shift(Number(b.dataset.nav));
    });
  });
  const tin = el.querySelector('.dpin');
  if (tin) {
    const unlockField = function () { if (tin.readOnly) { tin.readOnly = false; try { tin.focus(); } catch (e) {} } };
    tin.addEventListener('pointerdown', unlockField);
    tin.addEventListener('touchstart', unlockField, { passive: true });
    tin.addEventListener('click', function (ev) { ev.stopPropagation(); unlockField(); });
    tin.addEventListener('input', function () {
      const raw = tin.value;
      const caret = tin.selectionStart == null ? raw.length : tin.selectionStart;
      const before = raw.slice(0, caret).replace(/\D/g, '').length;
      const f = dpFmt(raw);
      typed = f;
      if (tin.value !== f) tin.value = f;
      const pos = dpPlace(f, before);
      try { tin.setSelectionRange(pos, pos); } catch (e) {}
      const iso = parseD(typed);
      if (iso && String(typed).replace(/\D/g, '').length === 8) {
        const pp = iso.split('-');
        y = Number(pp[0]); m = Number(pp[1]); sel = Number(pp[2]);
      } else { sel = 0; }
      syncInput();
      paintGrid();
    });
  }
  wireGrid();
  const cx = el.querySelector('.dpclearx');
  if (cx) cx.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); typed = ''; sel = 0; syncInput(); paintGrid(); });
  const cc = el.querySelector('.dpcancel');
  if (cc) cc.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); dpClose(); });
  const okb = el.querySelector('.dpok');
  if (okb) okb.addEventListener('click', function (ev) {
    ev.preventDefault(); ev.stopPropagation();
    const iso = parseD(typed);
    if (!iso) return;
    inp.value = iso;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    if (inp._sync) inp._sync();
    dpClose();
  });
  let cm = 37.8;
  try {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;width:1cm;height:1px';
    document.body.appendChild(probe);
    cm = probe.getBoundingClientRect().width || cm;
    probe.remove();
  } catch (e) {}
  const safeLeft = cm + 4;
  const maxW = Math.max(220, window.innerWidth - safeLeft - 12);
  el.style.width = Math.min(340, maxW) + 'px';
  function place() {
    const r = anchor.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = window.innerWidth;
    const vh = vv ? Math.round(vv.height) : window.innerHeight;
    const vTop = vv ? Math.round(vv.offsetTop) : 0;
    const vBot = vTop + vh;
    const w = el.offsetWidth, h = el.offsetHeight;
    let left = Math.max(safeLeft, Math.min(vw - w - 8, r.right - w));
    let top = r.bottom + 6;
    if (top + h > vBot - 8) top = r.top - h - 6;
    if (top < vTop + 8) top = vTop + 8;
    if (top + h > vBot - 8) {
      el.style.maxHeight = Math.max(200, vh - 16) + 'px';
      el.style.overflowY = 'auto';
      top = vTop + 8;
    }
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }
  place();
  const keepY = Math.round(window.scrollY || 0);
  dpKeepY = keepY;
  diagStep('open');
  function holdScroll() {
    if (Math.abs((window.scrollY || 0) - keepY) > 40) { try { window.scrollTo(0, keepY); } catch (e) {} }
  }
  requestAnimationFrame(function () { place(); holdScroll(); });
  setTimeout(function () { place(); holdScroll(); }, 120);
  setTimeout(holdScroll, 340);
  const vv2 = window.visualViewport;
  if (vv2) {
    const vvStartH = Math.round(vv2.height);
    const onVV = function () { place(); holdScroll(); if (Math.round(vv2.height) >= vvStartH - 4) { pinScroll(keepY); } };
    try { vv2.addEventListener('resize', onVV); vv2.addEventListener('scroll', onVV); } catch (e) {}
    const stopVV = setInterval(function () { if (!document.body.contains(el)) { try { vv2.removeEventListener('resize', onVV); vv2.removeEventListener('scroll', onVV); } catch (e) {} clearInterval(stopVV); } }, 500);
  }
}
document.addEventListener('click', function (e) {
  if (!dpEl) return;
  if (Date.now() - dpOpenedAt < 400) return;
  if (!e.target || e.target.isConnected === false) return;
  if (dpEl.contains(e.target)) return;
  if (e.target && e.target.closest && e.target.closest('.dti')) return;
  dpClose();
});
