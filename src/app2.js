/* ================= model sheet ================= */
function openModel(id) {
  const m = models.find(x => x.id === id); if (!m) return;
  curModelObj = m; curKind = 'model'; curOrder = null; curDel = null;
  m.colors = m.colors || []; m.sizes = m.sizes || []; m.photos = m.photos || [];
  fillForm('#vModel', m);
  renderModelChips();
  renderModelPhotos();
  const st = $('#modelStock'); if (st) st.innerHTML = stockLinesHTML(m);
  navPush();
  showView('#vModel');
  decorateDates($('#vModel'));
  if (LANG === 'en') langWalk($('#vModel'));
}
function newModel() {
  const m = blankModel();
  models.push(m);
  Store.put('models', m).catch(saveFail);
  openModel(m.id);
  setTimeout(() => { const f = $('#vModel [data-k="name"]'); if (f) f.focus(); }, 250);
}
function renderModelChips() {
  const m = curModelObj; if (!m) return;
  const box = $('#modelColors');
  if (box) box.innerHTML = (m.colors || []).map(c =>
    '<span class="chip">' + esc(c) + '<button type="button" data-delcolor="' + esc(c) + '">×</button></span>').join('')
    || '<span class="mini">مفيش ألوان لسه.</span>';
  const bs = $('#modelSizes');
  if (bs) bs.innerHTML = (m.sizes || []).map(s =>
    '<span class="chip">' + esc(s) + '<button type="button" data-delsize="' + esc(s) + '">×</button></span>').join('')
    || '<span class="mini">مفيش مقاسات لسه.</span>';
}
function addChip(kind) {
  const m = curModelObj; if (!m) return;
  const inp = kind === 'color' ? $('#colorIn') : $('#sizeIn');
  const v = String((inp && inp.value) || '').trim();
  if (!v) return;
  const arr = kind === 'color' ? m.colors : m.sizes;
  if (!arr.includes(v)) arr.push(v);
  if (inp) inp.value = '';
  saveSoon(); renderModelChips();
  const st = $('#modelStock'); if (st) st.innerHTML = stockLinesHTML(m);
}
function delChip(kind, v) {
  const m = curModelObj; if (!m) return;
  const arr = kind === 'color' ? m.colors : m.sizes;
  let q = 0;
  modelCombos(m).forEach(x => { if ((kind === 'color' ? x.c : x.s) === v) q += stockGet(m.id, x.c, x.s); });
  if (q > 0 && !confirm((kind === 'color' ? 'اللون' : 'المقاس') + ' «' + v + '» فيه ' + q + ' قطعة في المخزون. هيتشال هو والكمية؟')) return;
  if (kind === 'color') m.colors = m.colors.filter(x => x !== v); else m.sizes = m.sizes.filter(x => x !== v);
  Object.keys(stockQ).forEach(k => {
    const p = k.split('|');
    if (p[0] === m.id && ((kind === 'color' && p[1] === v) || (kind === 'size' && p[2] === v))) delete stockQ[k];
  });
  saveStock();
  saveSoon(); renderModelChips();
  const st = $('#modelStock'); if (st) st.innerHTML = stockLinesHTML(m);
}
function renderModelPhotos() {
  const box = $('#modelPhotos'); if (!box || !curModelObj) return;
  const ps = curModelObj.photos || [];
  box.innerHTML = ps.map((p, i) =>
    '<div class="gitem"><img src="' + p + '" data-photo="' + i + '" alt=""><button class="gx" type="button" data-delphoto="' + i + '">×</button></div>').join('');
}
let photoViewIdx = 0;
function openPhoto(i) {
  const m = curModelObj; if (!m || !m.photos || !m.photos[i]) return;
  photoViewIdx = i;
  $('#viewerImg').src = m.photos[i];
  navPush();
  $('#viewer').hidden = false;
  updateFab();
}

/* ================= showroom ================= */
function blankDelivery() {
  return { id: uid(), date: todayISO(), modelId: '', code: '', name: '', color: '', size: '', qty: '', price: '',
    notes: '', deduct: true, applied: null, createdAt: Date.now() };
}
function fillModelSelect(sel) {
  const s = $('#delModelSel'); if (!s) return;
  s.innerHTML = '<option value="">—</option>' + models.map(m => '<option value="' + esc(m.id) + '">' + esc(modelLabel(m)) + '</option>').join('');
  s.value = sel || '';
}
function fillColorSizeSelects(mid, c, s) {
  const m = models.find(x => x.id === mid);
  const cs = (m && m.colors && m.colors.length) ? m.colors : [];
  const ss = (m && m.sizes && m.sizes.length) ? m.sizes : [];
  const opts = arr => arr.length ? arr.map(v => '<option value="' + esc(v) + '">' + esc(v) + '</option>').join('') : '<option value="">—</option>';
  const ce = $('#delColorSel'), se = $('#delSizeSel');
  if (ce) { ce.innerHTML = opts(cs); if (cs.length) ce.value = cs.includes(c) ? c : cs[0]; }
  if (se) { se.innerHTML = opts(ss); if (ss.length) se.value = ss.includes(s) ? s : ss[0]; }
}
function openDelivery(id) {
  const d = deliveries.find(x => x.id === id); if (!d) return;
  curDel = d; curKind = 'delivery'; curOrder = null; curModelObj = null;
  fillForm('#vDelivery', d);
  fillModelSelect(d.modelId);
  fillColorSizeSelects(d.modelId, d.color, d.size);
  const cb = $('#delDeduct'); if (cb) cb.checked = d.deduct !== false;
  updateDelHint();
  navPush();
  showView('#vDelivery');
  decorateDates($('#vDelivery'));
  if (LANG === 'en') langWalk($('#vDelivery'));
}
function newDelivery() {
  if (!models.length) {
    alert('ضيف موديل الأول، وبعدين سجّل اللي بيتسلّم للمعرض.');
    showTab('models');
    newModel();
    return;
  }
  const d = blankDelivery();
  if (models.length === 1) {
    const m = models[0];
    d.modelId = m.id; d.name = m.name; d.code = m.code;
    d.color = (m.colors && m.colors[0]) || ''; d.size = (m.sizes && m.sizes[0]) || '';
    if (m.price) d.price = m.price;
  }
  deliveries.push(d);
  Store.put('showroom', d).catch(saveFail);
  openDelivery(d.id);
}
function updateDelHint() {
  const d = curDel, box = $('#delStockHint'); if (!d || !box) return;
  const m = models.find(x => x.id === d.modelId);
  if (!m) { box.textContent = 'اختار موديل الأول عشان الكمية تتخصم من المخزون.'; return; }
  const have = stockGet(m.id, d.color || '', d.size || '');
  const ap = d.applied;
  const back = (ap && ap.mid === m.id && (ap.c || '') === (d.color || '') && (ap.s || '') === (d.size || '')) ? ap.q : 0;
  const avail = have + back;
  const q = numVal(d.qty);
  box.textContent = 'المخزون المتاح من ' + [d.color, d.size].filter(Boolean).join(' · ') + ': ' + avail + ' قطعة'
    + (q ? ' — هيفضل بعد التسليم ' + Math.max(0, avail - q) + ' قطعة.' : '.');
}
function applyDelStock(d) {
  if (!d) return;
  const ap = d.applied;
  if (ap && ap.mid) stockAdd(ap.mid, ap.c, ap.s, +ap.q);
  d.applied = null;
  if (d.deduct !== false && d.modelId && numVal(d.qty) > 0) {
    stockAdd(d.modelId, d.color || '', d.size || '', -numVal(d.qty));
    d.applied = { mid: d.modelId, c: d.color || '', s: d.size || '', q: numVal(d.qty) };
  }
  saveStock();
}
function renderShowroom() {
  const list = $('#delList'), emp = $('#delEmpty'), sum = $('#delSummary');
  const rows = deliveries.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
  const tot = rows.reduce((t, d) => t + numVal(d.qty), 0);
  if (sum) sum.innerHTML = '<b>اتسلّم للمعرض: ' + tot + ' قطعة</b> في ' + rows.length + ' تسليم.';
  if (list) list.innerHTML = rows.map(d =>
    '<button class="drow" data-id="' + esc(d.id) + '">'
    + '<span class="dq">' + numVal(d.qty) + '<small>قطعة</small></span>'
    + '<span class="obody"><span class="oname">' + esc(d.name || 'موديل بدون اسم') + '</span>'
    + '<span class="osub">' + fmtD(d.date) + ' · ' + esc([d.code ? 'كود ' + d.code : '', d.color, d.size].filter(Boolean).join(' · ') || '—') + '</span>'
    + (d.notes ? '<span class="osub">' + esc(d.notes) + '</span>' : '') + '</span></button>').join('');
  if (emp) emp.hidden = !!rows.length;
}

/* ================= accounts ================= */
function periodRange(per) {
  const now = new Date();
  if (per === 'month') return [new Date(now.getFullYear(), now.getMonth(), 1), new Date(now.getFullYear(), now.getMonth() + 1, 1)];
  if (per === 'last') return [new Date(now.getFullYear(), now.getMonth() - 1, 1), new Date(now.getFullYear(), now.getMonth(), 1)];
  return null;
}
function inPeriod(o, per) {
  const r = periodRange(per); if (!r) return true;
  if (!o.date) return true;
  const d = new Date(o.date + 'T00:00:00');
  if (isNaN(d.getTime())) return true;
  return d >= r[0] && d < r[1];
}
function renderAccounts() {
  const box = $('#accCards'), st = $('#accStatus'), md = $('#accModels');
  const list = orders.filter(o => o.status !== 'canceled' && inPeriod(o, accPer));
  const sales = list.reduce((s, o) => s + orderTotal(o), 0);
  const paid = list.reduce((s, o) => s + numVal(o.deposit), 0);
  const cost = list.reduce((s, o) => s + orderCost(o), 0);
  const profit = sales - cost;
  if (box) box.innerHTML =
    '<div class="card pink wide"><div class="cl">إجمالي المبيعات</div><div class="cv">' + money(sales) + EG + '</div></div>'
    + '<div class="card"><div class="cl">المحصّل من العملاء</div><div class="cv">' + money(paid) + EG + '</div></div>'
    + '<div class="card"><div class="cl">المتبقي على العملاء</div><div class="cv">' + money(sales - paid) + EG + '</div></div>'
    + '<div class="card"><div class="cl">تكلفة البضاعة</div><div class="cv">' + money(cost) + EG + '</div></div>'
    + '<div class="card"><div class="cl">' + (profit < 0 ? 'خسارة' : 'الربح') + '</div><div class="cv">' + money(profit) + EG + '</div></div>'
    + '<div class="card wide"><div class="cl">عدد الأوردرات · عدد القطع</div><div class="cv">' + list.length + ' أوردر · ' + list.reduce((s, o) => s + orderQty(o), 0) + ' قطعة</div></div>';
  const bySt = { under: 0, ready: 0, delivered: 0, canceled: 0 };
  const allPer = orders.filter(o => inPeriod(o, accPer));
  allPer.forEach(o => { bySt[o.status || 'under'] = (bySt[o.status || 'under'] || 0) + 1; });
  if (st) st.innerHTML = ['under', 'ready', 'delivered', 'canceled'].map(k =>
    '<div class="statusline"><span class="ochip st-' + k + '">' + statusLabel(k) + '</span><span class="sv">' + (bySt[k] || 0) + '</span></div>').join('');
  const agg = {};
  list.forEach(o => (o.items || []).forEach(it => {
    const key = (it.name || 'بدون اسم') + (it.code ? ' · ' + it.code : '');
    agg[key] = (agg[key] || 0) + numVal(it.qty);
  }));
  const top = Object.keys(agg).map(k => ({ k: k, q: agg[k] })).sort((a, b) => b.q - a.q).slice(0, 8);
  if (md) md.innerHTML = top.length
    ? top.map(x => '<div class="statusline"><span>' + esc(x.k) + '</span><span class="sv">' + x.q + ' قطعة</span></div>').join('')
    : '<div class="mini">مفيش بيانات في الفترة دي.</div>';
}

/* ================= picker ================= */
let pickFor = -1;
function openPicker(i) {
  pickFor = i;
  const s = $('#pickerSearch'); if (s) s.value = '';
  renderPicker('');
  navPush();
  $('#picker').hidden = false;
  updateFab();
  setTimeout(() => { const el = $('#pickerSearch'); if (el) el.focus(); }, 120);
}
function renderPicker(term) {
  const box = $('#pickerList'); if (!box) return;
  const rows = models.filter(m => !term || norm((m.code || '') + ' ' + (m.name || '')).includes(norm(term)));
  if (!rows.length) {
    box.innerHTML = '<div class="mini" style="padding:16px 2px">' + (models.length ? 'مفيش موديل مطابق.' : 'مفيش موديلات لسه. ضيف موديل الأول عشان تقدر تحطه في الأوردر.') + '</div>'
      + (models.length ? '' : '<button class="add" id="pickAddModel" style="margin:6px 0 4px">+ إضافة موديل</button>');
    const b = $('#pickAddModel');
    if (b) b.addEventListener('click', () => { $('#picker').hidden = true; showTab('models'); newModel(); });
    return;
  }
  box.innerHTML = rows.map(m =>
    '<button class="pickrow" type="button" data-id="' + esc(m.id) + '"><span class="pn">' + esc(modelLabel(m)) + '</span>'
    + '<span class="pc">' + (m.price ? money(m.price) + EG : '') + '</span></button>').join('');
}
function applyPick(mid) {
  const m = models.find(x => x.id === mid); if (!m || !curOrder) return;
  const i = pickFor; if (i < 0 || !curOrder.items[i]) return;
  const it = curOrder.items[i];
  it.modelId = m.id; it.name = m.name || ''; it.code = m.code || '';
  if (m.colors && m.colors.length && !it.color) it.color = m.colors[0];
  if (m.sizes && m.sizes.length && !it.size) it.size = m.sizes[0];
  if (!String(it.unitPrice || '').trim() && m.price) it.unitPrice = m.price;
  it.cost = m.cost || '';
  $('#picker').hidden = true;
  renderOrderItems(); updateOrderTotals(); saveSoon();
}

/* ================= photos ================= */
photoTarget = 'model';
async function handleDocFiles(files) {
  if (!files || !files.length) return;
  const f = files[0];
  const isLogo = photoTarget === 'logo';
  const data = await shrink(f, isLogo ? 900 : 1700, isLogo ? 0.9 : 0.82);
  if (!data) { alert('فيه صورة مش اتقرأت. جرب تصورها تاني أو خليها JPG.'); return; }
  if (isLogo) {
    lsSet(K.logo, data);
    applyLogo();
    if (typeof settingsRefresh === 'function') settingsRefresh();
    return;
  }
  if (curKind === 'model' && curModelObj) {
    curModelObj.photos = curModelObj.photos || [];
    curModelObj.photos.push(data);
    saveSoon(); renderModelPhotos();
  }
}
function applyLogo() {
  const src = logoSrc();
  const h = $('#logoImg'); if (h) h.src = lsGet(K.logo) || './logo_header.png';
  const c = $('#coLogoImg'); if (c) { c.src = src; c.hidden = false; }
}
