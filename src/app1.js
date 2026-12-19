/* ================= models ================= */
function blankModel() {
  return { id: uid(), code: '', name: '', price: '', cost: '', colors: [], sizes: [], photos: [], notes: '',
    createdAt: Date.now(), updatedAt: Date.now() };
}
function modelLabel(m) { return (m.code ? m.code + ' — ' : '') + (m.name || 'موديل بدون اسم'); }
function modelCombos(m) {
  const cs = (m.colors && m.colors.length) ? m.colors : [''];
  const ss = (m.sizes && m.sizes.length) ? m.sizes : [''];
  const out = [];
  cs.forEach(c => ss.forEach(s => out.push({ c: c, s: s })));
  return out;
}
const stockKey = (mid, c, s) => mid + '|' + (c || '') + '|' + (s || '');
function stockGet(mid, c, s) { return Math.round(numVal(stockQ[stockKey(mid, c, s)])); }
function stockAdd(mid, c, s, d) {
  if (!mid) return;
  const k = stockKey(mid, c, s);
  const v = Math.max(0, Math.round(numVal(stockQ[k]) + d));
  if (v) stockQ[k] = v; else delete stockQ[k];
}
function stockSet(mid, c, s, v) {
  const k = stockKey(mid, c, s);
  const n = Math.max(0, Math.round(numVal(v)));
  if (n) stockQ[k] = n; else delete stockQ[k];
  saveStock();
}
function modelStock(m) { return modelCombos(m).reduce((t, x) => t + stockGet(m.id, x.c, x.s), 0); }
function modelLowCount(m) { const lim = lowLimit(); return modelCombos(m).filter(x => stockGet(m.id, x.c, x.s) <= lim).length; }
function reservedMap() {
  const map = {};
  orders.forEach(o => {
    if (o.status === 'delivered' || o.status === 'canceled') return;
    (o.items || []).forEach(it => {
      if (!it.modelId) return;
      const k = stockKey(it.modelId, it.color, it.size);
      map[k] = (map[k] || 0) + numVal(it.qty);
    });
  });
  return map;
}

function renderModels() {
  const box = $('#modelList'), emp = $('#modelEmpty');
  const term = qm;
  const rows = models.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .filter(m => !term || norm(m.code + ' ' + m.name).includes(norm(term)));
  box.innerHTML = rows.map(m => {
    const st = modelStock(m), low = modelLowCount(m);
    const first = (m.photos && m.photos[0]) ? '<img src="' + m.photos[0] + '" alt="">' : 'صورة';
    const cs = (m.colors || []).join('، '), ss = (m.sizes || []).join('، ');
    return '<button class="mrow" data-id="' + esc(m.id) + '">'
      + '<span class="mthumb">' + first + '</span>'
      + '<span class="mbody"><span class="mname">' + esc(m.name || 'موديل بدون اسم') + '</span>'
      + '<span class="msub">' + (m.code ? 'كود ' + esc(m.code) + ' · ' : '') + esc([cs, ss].filter(Boolean).join(' · ') || 'من غير ألوان أو مقاسات') + '</span></span>'
      + '<span class="mend"><span class="mprice">' + (m.price ? money(m.price) + EG : '—') + '</span>'
      + '<span class="mstock' + (low ? ' low' : '') + '">' + st + ' في المخزن' + (low ? ' · ' + low + ' قرب يخلص' : '') + '</span></span>'
      + '</button>';
  }).join('');
  if (!rows.length) {
    emp.hidden = false;
    emp.innerHTML = term ? 'مفيش موديل مطابق لـ «' + esc(term) + '».' : 'مفيش موديلات لسه.<br>دوس على <b>+</b> تحت عشان تضيف أول موديل.';
  } else emp.hidden = true;
}

/* ================= stock tab ================= */
function renderStock() {
  const box = $('#stockList'), emp = $('#stockEmpty');
  const lim = lowLimit();
  let rows = models.slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
  if (stockFilter === 'low') rows = rows.filter(m => modelLowCount(m) > 0);
  box.innerHTML = rows.map(m => {
    const low = modelLowCount(m);
    return '<div class="stockcard" data-mid="' + esc(m.id) + '">'
      + '<div class="sch" data-open="' + esc(m.id) + '"><span class="snm">' + esc(m.name || 'موديل بدون اسم') + '</span>'
      + (m.code ? '<span class="sco">' + esc(m.code) + '</span>' : '')
      + (low ? '<span class="warnchip">' + low + ' قرب يخلص</span>' : '')
      + '<span class="stot">' + modelStock(m) + '</span></div>'
      + '<div class="slines">' + stockLinesHTML(m) + '</div>'
      + '</div>';
  }).join('');
  if (!rows.length) {
    emp.hidden = false;
    emp.innerHTML = stockFilter === 'low'
      ? 'مفيش حاجة قربت تخلص دلوقتي.'
      : 'مفيش مخزون لسه.<br>ضيف موديل الأول، وبعدين اكتب الكمية اللي عندك.';
  } else emp.hidden = true;
}
function stockLinesHTML(m) {
  const combos = modelCombos(m);
  const lim = lowLimit();
  return combos.map(x => {
    const q = stockGet(m.id, x.c, x.s);
    const low = q <= lim;
    const lab = [x.c, x.s].filter(Boolean).join(' · ') || 'الكمية';
    return '<div class="sline' + (low ? ' low' : '') + '"><span class="sl">' + esc(lab)
      + (low ? ' <span class="warnchip">' + (q === 0 ? 'خلص' : 'قرب يخلص') + '</span>' : '') + '</span>'
      + qtyCtl(m.id, x.c, x.s, q) + '</div>';
  }).join('');
}
function qtyCtl(mid, c, s, q) {
  return '<span class="sq"><button type="button" data-dec="' + esc(mid) + '" data-c="' + esc(c || '') + '" data-s="' + esc(s || '') + '">−</button>'
    + '<input data-q="' + esc(mid) + '" data-c="' + esc(c || '') + '" data-s="' + esc(s || '') + '" value="' + q + '" inputmode="numeric">'
    + '<button type="button" data-inc="' + esc(mid) + '" data-c="' + esc(c || '') + '" data-s="' + esc(s || '') + '">+</button></span>';
}
function stockClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const mid = b.dataset.inc || b.dataset.dec; if (!mid) return;
  const c = b.dataset.c || '', s = b.dataset.s || '';
  const cur = stockGet(mid, c, s);
  stockSet(mid, c, s, b.dataset.inc ? cur + 1 : Math.max(0, cur - 1));
  refreshStock();
}
function stockChange(e) {
  const inp = e.target.closest('[data-q]'); if (!inp) return;
  stockSet(inp.dataset.q, inp.dataset.c || '', inp.dataset.s || '', inp.value);
  if (TAB === 'stock') renderStock();
}
function refreshStock() {
  if (TAB === 'stock') renderStock();
  if (curKind === 'model' && curModelObj) {
    const box = $('#modelStock');
    if (box) box.innerHTML = stockLinesHTML(curModelObj);
  }
}

/* ================= orders ================= */
function blankItem() {
  return { id: uid(), modelId: '', name: '', code: '', color: '', size: '', qty: 1, unitPrice: '', cost: '' };
}
function nextOrderNumber() {
  let mx = 0;
  orders.forEach(o => { const n = parseInt(String(o.number || '').replace(/\D/g, ''), 10); if (isFinite(n) && n > mx) mx = n; });
  return String(mx + 1);
}
function blankOrder() {
  return { id: uid(), number: nextOrderNumber(), customerName: '', phone: '', address: '', date: todayISO(),
    items: [blankItem()], discount: '', deposit: '', total: '', totalEdited: false, status: 'under', notes: '',
    createdAt: Date.now(), updatedAt: Date.now() };
}
function itemTotal(it) { return numVal(it.qty) * numVal(it.unitPrice); }
function orderBase(o) { return (o.items || []).reduce((s, it) => s + itemTotal(it), 0); }
function orderTotal(o) {
  if (o.totalEdited && String(o.total == null ? '' : o.total).trim() !== '') return numVal(o.total);
  return Math.max(0, orderBase(o) - numVal(o.discount));
}
function orderCost(o) { return (o.items || []).reduce((s, it) => s + numVal(it.qty) * numVal(it.cost), 0); }
function orderQty(o) { return (o.items || []).reduce((s, it) => s + numVal(it.qty), 0); }
function statusLabel(st) { return ({ under: 'تحت التنفيذ', ready: 'جاهز', delivered: 'اتسلّم', canceled: 'ملغي' })[st] || 'تحت التنفيذ'; }
function orderMatches(o, term) {
  if (!term) return true;
  const hay = [o.number, o.customerName, o.phone].concat((o.items || []).map(i => (i.name || '') + ' ' + (i.code || ''))).join(' ');
  return norm(hay).includes(norm(term));
}
function renderOrders() {
  const list = $('#orderList'), emp = $('#orderEmpty');
  const rows = orders.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).filter(o => orderMatches(o, q));
  list.innerHTML = rows.map(o => {
    const total = orderTotal(o), due = total - numVal(o.deposit);
    return '<button class="orow" data-id="' + esc(o.id) + '">'
      + '<span class="obody"><span class="oname">' + esc(o.customerName || 'عميل بدون اسم') + '</span>'
      + '<span class="osub">' + (o.number ? '#' + esc(o.number) + ' · ' : '') + fmtD(o.date) + ' · ' + orderQty(o) + ' قطعة</span><br>'
      + '<span class="ochip st-' + esc(o.status || 'under') + '">' + statusLabel(o.status) + '</span></span>'
      + '<span class="oend"><span class="ototal">' + money(total) + EG + '</span>'
      + (due > 0 ? '<span class="orest">متبقي ' + money(due) + '</span>' : '<span class="orest">مدفوع بالكامل</span>')
      + '</span></button>';
  }).join('');
  if (!rows.length) {
    emp.hidden = false;
    emp.innerHTML = q ? 'مفيش أوردر مطابق لـ «' + esc(q) + '».' : 'مفيش أوردرات لسه.<br>دوس على <b>+</b> تحت عشان تضيف أول أوردر.';
  } else emp.hidden = true;
}

/* ================= order sheet ================= */
function fillForm(sel, obj) {
  $$(sel + ' [data-k]').forEach(inp => {
    const k = inp.dataset.k;
    inp.value = (obj[k] == null) ? '' : obj[k];
    if (inp.type === 'date' && inp._sync) inp._sync();
  });
}
function openOrder(id) {
  const o = orders.find(x => x.id === id); if (!o) return;
  curOrder = o; curKind = 'order'; curModelObj = null; curDel = null;
  o.items = o.items || [];
  fillForm('#sheet', o);
  renderOrderItems();
  setStatusSeg();
  updateOrderTotals();
  navPush();
  showView('#sheet');
  decorateDates($('#sheet'));
  if (LANG === 'en') langWalk($('#sheet'));
}
function newOrder() {
  const o = blankOrder();
  orders.push(o);
  Store.put('orders', o).catch(saveFail);
  openOrder(o.id);
}
function itemHTML(it, i) {
  const m = models.find(x => x.id === it.modelId);
  const cols = m ? (m.colors || []) : [];
  const szs = m ? (m.sizes || []) : [];
  const dl = (id, arr) => arr.length ? '<datalist id="' + id + '">' + arr.map(v => '<option value="' + esc(v) + '">').join('') + '</datalist>' : '';
  return '<div class="item" data-i="' + i + '">'
    + '<div class="ih"><span class="n">موديل ' + (i + 1) + '</span>'
    + '<span class="itp"><button type="button" class="chg" data-pick="' + i + '">' + (it.modelId ? 'تغيير' : 'اختار من الموديلات') + '</button>'
    + '<button type="button" class="del" data-delitem="' + i + '" aria-label="حذف">×</button></span></div>'
    + '<div class="ib">'
    + '<div class="ln"><label>اسم الموديل</label><input data-k="name" value="' + esc(it.name) + '" autocomplete="off"></div>'
    + '<div class="two"><div class="ln"><label>الكود</label><input data-k="code" value="' + esc(it.code) + '" autocomplete="off"></div>'
    + '<div class="ln"><label>اللون</label><input data-k="color" value="' + esc(it.color) + '" list="dc' + i + '" autocomplete="off"></div></div>'
    + '<div class="two"><div class="ln"><label>المقاس</label><input data-k="size" value="' + esc(it.size) + '" list="ds' + i + '" autocomplete="off"></div>'
    + '<div class="ln"><label>العدد</label><input data-k="qty" value="' + esc(it.qty) + '" inputmode="numeric"></div></div>'
    + '<div class="ln"><label>سعر القطعة</label><input data-k="unitPrice" value="' + esc(it.unitPrice) + '" inputmode="decimal"></div>'
    + '<div class="sumline itotal"><span>إجمالي السطر</span><span class="sv itv">' + money(itemTotal(it)) + EG + '</span></div>'
    + '</div>' + dl('dc' + i, cols) + dl('ds' + i, szs) + '</div>';
}
function renderOrderItems() {
  const box = $('#orderItems'); if (!box || !curOrder) return;
  box.innerHTML = (curOrder.items || []).map((it, i) => itemHTML(it, i)).join('');
}
function updateOrderTotals() {
  const o = curOrder; if (!o) return;
  const base = orderBase(o), total = orderTotal(o), due = total - numVal(o.deposit);
  const sb = $('#sumBase'); if (sb) sb.textContent = money(base) + EG;
  const sd = $('#sumDue'); if (sd) sd.textContent = due < 0 ? 'مدفوع زيادة ' + money(-due) + EG : money(due) + EG;
  const ti = $('#sheet [data-k="total"]');
  if (ti && !o.totalEdited) ti.value = plain(Math.max(0, base - numVal(o.discount)));
  const rt = $('#resetTotal'); if (rt) rt.hidden = !o.totalEdited;
  const note = $('#orderTotNote');
  if (note) note.textContent = o.totalEdited
    ? 'الإجمالي اللي انت كتبته هو اللي بيطلع في ورقة الأوردر.'
    : 'الإجمالي بيتحسب لوحده من الموديلات ناقص الخصم، وتقدر تكتبه بإيدك.';
}
function setStatusSeg() {
  const st = (curOrder && curOrder.status) || 'under';
  $$('#statusSeg button').forEach(b => b.classList.toggle('on', b.dataset.st === st));
}
function updateCount() {
  const el = $('#countLabel'); if (!el) return;
  const no = orders.filter(o => o.status !== 'canceled').length;
  el.textContent = models.length + ' موديل · ' + no + ' أوردر';
}
function renderTab() {
  updateCount();
  if (TAB === 'orders') renderOrders();
  else if (TAB === 'models') renderModels();
  else if (TAB === 'stock') renderStock();
  else if (TAB === 'showroom') renderShowroom();
  else if (TAB === 'accounts') renderAccounts();
  if (LANG === 'en') langWalk(document.body);
}
