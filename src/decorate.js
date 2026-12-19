function decorateDates(root) {
  (root || document).querySelectorAll('input[type=date]').forEach(inp => {
    if (inp.dataset.dt) { if (inp._sync) inp._sync(); return; }
    inp.dataset.dt = '1';
    inp.setAttribute('lang', 'ar-EG');
    const wrap = document.createElement('div');
    wrap.className = 'dt';
    inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(inp);
    inp.classList.add('dtnative');
    inp.setAttribute('tabindex', '-1');
    const lab = document.createElement('input');
    lab.type = 'text'; lab.className = 'dtv'; lab.placeholder = 'يوم/شهر/سنة';
    lab.setAttribute('inputmode', 'numeric'); lab.setAttribute('autocomplete', 'off');
    lab.addEventListener('input', function () {
      const raw = lab.value;
      const caret = lab.selectionStart == null ? raw.length : lab.selectionStart;
      const before = raw.slice(0, caret).replace(/\D/g, '').length;
      const f = dpFmt(raw);
      if (f === raw) return;
      lab.value = f;
      const pos = dpPlace(f, before);
      try { lab.setSelectionRange(pos, pos); } catch (e) {}
    });
    wrap.appendChild(lab);
    const ico = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ico.setAttribute('class', 'dti'); ico.setAttribute('viewBox', '0 0 24 24'); ico.setAttribute('width', '19'); ico.setAttribute('height', '19');
    ico.setAttribute('fill', 'none'); ico.setAttribute('stroke', '#D32F2F');
    ico.setAttribute('stroke-width', '1.8'); ico.setAttribute('stroke-linecap', 'round');
    ico.innerHTML = '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>';
    wrap.appendChild(ico);
    const sync = () => {
      const v = inp.value;
      lab.value = v ? fmtD(v) : '';
    };
    inp._sync = sync;
    inp.addEventListener('input', sync);
    inp.addEventListener('change', sync);
    const commit = () => {
      const raw = String(lab.value || '').trim();
      if (!raw) {
        if (inp.value) { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); }
        sync(); return;
      }
      const iso = parseD(raw);
      if (!iso) { alert('التاريخ مش صح. اكتبه كده: يوم/شهر/سنة — مثال 22/12/2026'); sync(); return; }
      inp.value = iso;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      sync();
    };
    lab.addEventListener('blur', commit);
    lab.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); commit(); lab.blur(); } });
    ico.style.pointerEvents = 'auto'; ico.style.cursor = 'pointer';
    let openedAt = 0;
    ['pointerdown', 'touchstart'].forEach(function (ty) {
      ico.addEventListener(ty, function (ev) { ev.preventDefault(); ev.stopPropagation(); openedAt = Date.now(); dpOpen(inp, ico); }, { passive: false });
    });
    ico.addEventListener('mousedown', function (ev) { ev.preventDefault(); ev.stopPropagation(); });
    ico.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (Date.now() - openedAt > 600) { dpOpen(inp, ico); }
    });
    sync();
  });
}
