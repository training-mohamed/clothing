/* ================= wiring ================= */
function onItemInput(e) {
  const inp = e.target.closest('[data-k]'); if (!inp || !curOrder) return;
  const box = inp.closest('.item'); if (!box) return;
  const i = Number(box.dataset.i); const it = curOrder.items[i]; if (!it) return;
  it[inp.dataset.k] = inp.value;
  if (inp.dataset.k === 'qty' || inp.dataset.k === 'unitPrice') {
    const lt = box.querySelector('.itv'); if (lt) lt.textContent = money(itemTotal(it)) + EG;
  }
  updateOrderTotals(); saveSoon();
}
function addOrderItem() {
  if (!curOrder) return;
  curOrder.items.push(blankItem());
  renderOrderItems(); updateOrderTotals(); saveSoon();
  openPicker(curOrder.items.length - 1);
}
function wire() {
  $$('.tabbtn').forEach(b => b.addEventListener('click', () => { saveNow(); showTab(b.dataset.tab); }));

  $('#gear').addEventListener('click', () => {
    navPush(); showView('#settings'); settingsRefresh(); storageInfo(); backupState();
    if (typeof driveRender === 'function') driveRender();
  });
  $('#back3').addEventListener('click', () => navBack());
  $('#backOrder').addEventListener('click', () => navBack());
  $('#backModel').addEventListener('click', () => navBack());
  $('#backDel').addEventListener('click', () => navBack());

  $('#fab').addEventListener('click', () => {
    const top = navTop();
    if (top === 'sheet') { addOrderItem(); return; }
    if (top === 'vModel') { photoTarget = 'model'; navPush(); $('#docChoice').hidden = false; updateFab(); return; }
    if (TAB === 'orders') newOrder();
    else if (TAB === 'models' || TAB === 'stock') { showTab('models'); newModel(); }
    else if (TAB === 'showroom') newDelivery();
    else { showTab('orders'); newOrder(); }
  });

  $('#q').addEventListener('input', e => { q = e.target.value; $('#clearQ').hidden = !q; renderOrders(); });
  $('#clearQ').addEventListener('click', () => { q = ''; $('#q').value = ''; $('#clearQ').hidden = true; renderOrders(); });
  $('#qModels').addEventListener('input', e => { qm = e.target.value; $('#clearQM').hidden = !qm; renderModels(); });
  $('#clearQM').addEventListener('click', () => { qm = ''; $('#qModels').value = ''; $('#clearQM').hidden = true; renderModels(); });

  $('#orderList').addEventListener('click', e => { const b = e.target.closest('.orow'); if (b) openOrder(b.dataset.id); });
  $('#modelList').addEventListener('click', e => { const b = e.target.closest('.mrow'); if (b) openModel(b.dataset.id); });
  $('#delList').addEventListener('click', e => { const b = e.target.closest('.drow'); if (b) openDelivery(b.dataset.id); });

  $('#stockSeg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    stockFilter = b.dataset.f;
    $$('#stockSeg button').forEach(x => x.classList.toggle('on', x === b));
    renderStock();
  });
  $('#stockList').addEventListener('click', e => {
    const op = e.target.closest('[data-open]');
    if (op && !e.target.closest('.sq')) { openModel(op.dataset.open); return; }
    stockClick(e);
  });
  $('#stockList').addEventListener('change', stockChange);
  $('#modelStock').addEventListener('click', stockClick);
  $('#modelStock').addEventListener('change', stockChange);

  $('#accSeg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    accPer = b.dataset.per;
    $$('#accSeg button').forEach(x => x.classList.toggle('on', x === b));
    renderAccounts();
  });

  /* --- order sheet --- */
  $('#sheet').addEventListener('input', e => {
    const inp = e.target.closest('[data-k]'); if (!inp || !curOrder) return;
    const k = inp.dataset.k;
    curOrder[k] = inp.value;
    if (k === 'total') curOrder.totalEdited = String(inp.value).trim() !== '';
    updateOrderTotals(); saveSoon();
  });
  $('#orderItems').addEventListener('input', onItemInput);
  $('#orderItems').addEventListener('click', e => {
    const p = e.target.closest('[data-pick]');
    if (p) { openPicker(Number(p.dataset.pick)); return; }
    const d = e.target.closest('[data-delitem]');
    if (d && curOrder) {
      const i = Number(d.dataset.delitem);
      if (!curOrder.items[i]) return;
      if (!confirm('تحذف الموديل ده من الأوردر؟')) return;
      curOrder.items.splice(i, 1);
      renderOrderItems(); updateOrderTotals(); saveSoon();
    }
  });
  $('#addItemBtn').addEventListener('click', addOrderItem);
  $('#statusSeg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !curOrder) return;
    curOrder.status = b.dataset.st;
    setStatusSeg(); saveSoon();
  });
  $('#resetTotal').addEventListener('click', () => {
    if (!curOrder) return;
    curOrder.totalEdited = false; curOrder.total = '';
    updateOrderTotals(); saveSoon();
  });
  $('#orderPdfShare').addEventListener('click', () => orderPdfAction(true));
  $('#orderPdfSave').addEventListener('click', () => orderPdfAction(false));
  $('#delOrder').addEventListener('click', async () => {
    if (!curOrder) return;
    if (!confirm('حذف الأوردر ده بالكامل؟ مش هينفع ترجع.')) return;
    const id = curOrder.id;
    orders = orders.filter(o => o.id !== id);
    try { await Store.del('orders', id); } catch (e) {}
    curOrder = null; curKind = '';
    showTab('orders');
  });

  /* --- model sheet --- */
  $('#vModel').addEventListener('input', e => {
    const inp = e.target.closest('[data-k]'); if (!inp || !curModelObj) return;
    curModelObj[inp.dataset.k] = inp.value;
    saveSoon();
  });
  $('#colorAdd').addEventListener('click', () => addChip('color'));
  $('#sizeAdd').addEventListener('click', () => addChip('size'));
  $('#colorIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addChip('color'); } });
  $('#sizeIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addChip('size'); } });
  $('#modelColors').addEventListener('click', e => { const b = e.target.closest('[data-delcolor]'); if (b) delChip('color', b.dataset.delcolor); });
  $('#modelSizes').addEventListener('click', e => { const b = e.target.closest('[data-delsize]'); if (b) delChip('size', b.dataset.delsize); });
  $('#addPhotoBtn').addEventListener('click', () => { photoTarget = 'model'; navPush(); $('#docChoice').hidden = false; updateFab(); });
  $('#modelPhotos').addEventListener('click', e => {
    const d = e.target.closest('[data-delphoto]');
    if (d && curModelObj) {
      if (!confirm('تحذف الصورة دي؟')) return;
      curModelObj.photos.splice(Number(d.dataset.delphoto), 1);
      saveSoon(); renderModelPhotos(); return;
    }
    const im = e.target.closest('[data-photo]');
    if (im) openPhoto(Number(im.dataset.photo));
  });
  $('#delModel').addEventListener('click', async () => {
    if (!curModelObj) return;
    const id = curModelObj.id;
    const used = orders.filter(o => (o.items || []).some(it => it.modelId === id)).length;
    const msg = 'حذف الموديل ده؟' + (used ? '\nفيه ' + used + ' أوردر فيه الموديل ده — الأوردرات هتفضل زي ما هي، بس الموديل هيتشال من القايمة.' : '');
    if (!confirm(msg)) return;
    try { await Store.del('models', id); } catch (e) {}
    models = models.filter(m => m.id !== id);
    Object.keys(stockQ).forEach(k => { if (k.split('|')[0] === id) delete stockQ[k]; });
    saveStock();
    curModelObj = null; curKind = '';
    showTab('models');
  });

  /* --- delivery sheet --- */
  $('#vDelivery').addEventListener('input', e => {
    const inp = e.target.closest('[data-k]'); if (!inp || !curDel) return;
    curDel[inp.dataset.k] = inp.value;
    if (inp.dataset.k === 'qty') updateDelHint();
    saveSoon();
  });
  $('#delModelSel').addEventListener('change', e => {
    if (!curDel) return;
    if (!e.target.value) { fillModelSelect(curDel.modelId); return; }
    const m = models.find(x => x.id === e.target.value);
    curDel.modelId = e.target.value;
    curDel.name = m ? (m.name || '') : '';
    curDel.code = m ? (m.code || '') : '';
    curDel.color = (m && m.colors && m.colors[0]) || '';
    curDel.size = (m && m.sizes && m.sizes[0]) || '';
    if (m && m.price && !String(curDel.price || '').trim()) curDel.price = m.price;
    fillColorSizeSelects(curDel.modelId, curDel.color, curDel.size);
    updateDelHint(); saveSoon();
  });
  $('#delColorSel').addEventListener('change', e => { if (!curDel) return; curDel.color = e.target.value; updateDelHint(); saveSoon(); });
  $('#delSizeSel').addEventListener('change', e => { if (!curDel) return; curDel.size = e.target.value; updateDelHint(); saveSoon(); });
  $('#delDeduct').addEventListener('change', e => { if (!curDel) return; curDel.deduct = e.target.checked; updateDelHint(); saveSoon(); });
  $('#delDel').addEventListener('click', async () => {
    if (!curDel) return;
    if (!confirm('تحذف التسليم ده؟ الكمية هترجع للمخزون لو كانت متخصومة.')) return;
    const d = curDel;
    if (d.applied) { stockAdd(d.applied.mid, d.applied.c, d.applied.s, +d.applied.q); saveStock(); }
    try { await Store.del('showroom', d.id); } catch (e) {}
    deliveries = deliveries.filter(x => x.id !== d.id);
    curDel = null; curKind = '';
    showTab('showroom');
  });

  /* --- photo / camera / picker --- */
  $('#docCamBtn').addEventListener('click', () => camOpen());
  $('#docChoiceClose').addEventListener('click', () => navBack());
  $('#camClose').addEventListener('click', () => navBack());
  $('#camShutter').addEventListener('click', () => camShoot());
  $('#pickerClose').addEventListener('click', () => navBack());
  $('#pickerSearch').addEventListener('input', e => renderPicker(e.target.value));
  $('#pickerList').addEventListener('click', e => { const b = e.target.closest('.pickrow'); if (b) applyPick(b.dataset.id); });
  $('#vClose').addEventListener('click', () => { $('#viewer').hidden = true; });
  $('#vDel').addEventListener('click', () => {
    if (!curModelObj || !curModelObj.photos) return;
    curModelObj.photos.splice(photoViewIdx, 1);
    saveSoon(); renderModelPhotos();
    $('#viewer').hidden = true;
  });

  /* --- settings --- */
  $('#coName').addEventListener('input', e => lsSet(K.name, e.target.value));
  $('#coPhone').addEventListener('input', e => lsSet(K.phone, e.target.value));
  $('#coAddr').addEventListener('input', e => lsSet(K.addr, e.target.value));
  $('#lowStock').addEventListener('change', e => { lsSet(K.low, e.target.value); renderTab(); });
  $('#coLogoPick').addEventListener('click', () => { photoTarget = 'logo'; navPush(); $('#docChoice').hidden = false; updateFab(); });
  $('#coLogoDel').addEventListener('click', () => {
    try { localStorage.removeItem(K.logo); } catch (e) {}
    applyLogo(); settingsRefresh();
  });
  $('#backupBtn').addEventListener('click', mainBackup);
  $('#setBackupFileBtn').addEventListener('click', localBackup);
  $('#setRestoreFileBtn').addEventListener('click', () => $('#restoreInput').click());
  $('#restoreBtn').addEventListener('click', () => {
    const acct = (typeof driveAccount !== 'undefined' && driveAccount) || (typeof driveRemembered === 'function' ? driveRemembered() : null);
    if (acct && navigator.onLine) { driveOpenList(); return; }
    $('#restoreInput').click();
  });
  $('#restoreInput').addEventListener('change', async e => {
    const f = (e.target.files || [])[0]; e.target.value = '';
    if (!f) return;
    let data = null;
    try { data = JSON.parse(await f.text()); } catch (err) { data = null; }
    const parsed = parseBackup(data);
    if (!parsed) { alert('الملف ده مش نسخة احتياطية من التطبيق.'); return; }
    const ok = confirm('هيتم استرجاع النسخة: ' + ((parsed.models || []).length) + ' موديل و ' + ((parsed.orders || []).length) + ' أوردر.\n\nكل اللي على التطبيق دلوقتي هتتمسح وتتبدل باللي في النسخة. متأكد؟');
    if (!ok) return;
    try { const n = await applyBackup(parsed); alert('تم الاسترجاع: ' + n + '.'); }
    catch (err) { alert('حصلت مشكلة في الاسترجاع. جرب تاني.'); }
  });
  $('#checkUpdateBtn').addEventListener('click', async () => {
    const b = $('#checkUpdateBtn');
    b.disabled = true; b.textContent = 'بيتحقق…';
    try { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch (e) {}
    try { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.unregister())); } catch (e) {}
    location.replace(location.pathname + '?t=' + Date.now());
  });
}

/* ================= swipe between the main screens ================= */
function wireSwipe() {
  const TABS = ['orders', 'models', 'stock', 'showroom', 'accounts'];
  let sx = 0, sy = 0, active = false, locked = false;
  const blockSel = 'input,textarea,select,[contenteditable],.sq,.dpick,.drv,.viewer,.cam';
  document.addEventListener('touchstart', e => {
    active = false; locked = false;
    if (!e.touches || e.touches.length !== 1) return;
    if (typeof navTop === 'function' && navTop()) return;
    const t = e.target;
    if (t && t.closest && t.closest(blockSel)) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; active = true;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!active || !e.touches || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
    if (!locked && Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) { locked = true; active = false; return; }
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      active = false;
      const i = TABS.indexOf(TAB);
      const ni = dx < 0 ? i + 1 : i - 1;
      if (ni >= 0 && ni < TABS.length) showTab(TABS[ni]);
    }
  }, { passive: true });
  document.addEventListener('touchend', () => { active = false; }, { passive: true });
  document.addEventListener('touchcancel', () => { active = false; }, { passive: true });
}

/* ================= language + font ================= */
const FS_KEY = 'alx.fs';
function applyFs(v) {
  if (v !== 'sm' && v !== 'lg') v = 'md';
  document.documentElement.setAttribute('data-fs', v);
  lsSet(FS_KEY, v);
  $$('.fsbtn').forEach(b => b.classList.toggle('on', b.dataset.fs === v));
}

/* ================= start ================= */
(async function init() {
  try {
    const res = await Promise.all([Store.all('models'), Store.all('orders'), Store.all('showroom'), Store.all('meta')]);
    models = res[0] || []; orders = res[1] || []; deliveries = res[2] || [];
    const mrec = (res[3] || []).find(x => x.id === 'stock');
    stockQ = (mrec && mrec.q && typeof mrec.q === 'object') ? mrec.q : {};
  } catch (e) { models = []; orders = []; deliveries = []; stockQ = {}; }
  models.forEach(m => { m.colors = m.colors || []; m.sizes = m.sizes || []; m.photos = m.photos || []; });
  orders.forEach(o => { o.items = o.items || []; });

  applyLogo();
  wire();
  decorateDates(document);
  try { history.replaceState({ lc: 0 }, ''); } catch (e) {}

  wireSwipe();
  applyFs(lsGet(FS_KEY) || 'md');
  applyLang(lsGet(LANG_KEY) || 'ar');
  langWatch();
  $$('.langbtn').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));
  $$('.fsbtn').forEach(b => b.addEventListener('click', () => applyFs(b.dataset.fs)));

  let restored = false;
  try { restored = restoreNav(); } catch (e) { restored = false; }
  if (!restored) showTab('orders');
  window.__lcReady = true;

  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  spaceWarning();
  backupState();
  settingsRefresh();
  if (typeof driveRender === 'function') driveRender();
  const bl = $('#buildLine'); if (bl) bl.textContent = 'الإصدار ' + APP_VERSION;
  $$('.verline').forEach(el => { el.textContent = APP_VERSION; });
  const dg = $('#diag');
  if (dg) {
    const canShare = (() => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 't.json', { type: 'application/json' })] })); } catch (e) { return false; } })();
    dg.textContent = 'الإصدار ' + APP_VERSION + ' · مشاركة الملفات: ' + (canShare ? 'مدعومة' : 'غير مدعومة على المتصفح ده');
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
      try { reg.update(); } catch (e) {}
      const ping = () => { try { reg.update(); } catch (e) {} };
      document.addEventListener('visibilitychange', () => { if (!document.hidden) ping(); });
      setInterval(ping, 15 * 60 * 1000);
    }).catch(e => console.warn('sw', e));
    const SW_BOOT_AT = Date.now();
    navigator.serviceWorker.addEventListener('message', ev => {
      const d = ev.data || {};
      if (d.type !== 'sw-active') return;
      if (d.ver && d.ver !== BUILD) {
        try { if (sessionStorage.getItem('alx.swVer') === d.ver) return; sessionStorage.setItem('alx.swVer', d.ver); } catch (e) {}
        if ((Date.now() - SW_BOOT_AT) > 20000) { try { location.reload(); } catch (e) {} }
      }
    });
  }
})();
