/* ================= backup ================= */
function fmtWhen(ts) {
  const d = new Date(ts), p = n => String(n).padStart(2, '0');
  return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
const lastBackup = () => { const v = lsGet(K.lastBackup); return v ? Number(v) : 0; };
function backupPayload() {
  return {
    app: 'alx', v: 1, at: new Date().toISOString(),
    models: models, orders: orders, showroom: deliveries, stock: stockQ,
    settings: { name: lsGet(K.name) || '', phone: lsGet(K.phone) || '', addr: lsGet(K.addr) || '', logo: lsGet(K.logo) || '', low: lsGet(K.low) || '' }
  };
}
function parseBackup(data) {
  if (!data || Array.isArray(data) || typeof data !== 'object') return null;
  if (data.app !== 'alx') return null;
  if (!Array.isArray(data.models) && !Array.isArray(data.orders)) return null;
  return data;
}
function backupState() {
  const info = $('#backupInfo'), nudge = $('#backupNudge');
  const ts = lastBackup();
  if (info) info.innerHTML = ts
    ? 'آخر نسخة احتياطية: ' + fmtWhen(ts) + '<br>' + models.length + ' موديل و ' + orders.length + ' أوردر و ' + deliveries.length + ' تسليم.'
    : 'لسه معملتش نسخة احتياطية.' + ((models.length || orders.length) ? ' لو التطبيق اتمسح، كل حاجة هتضيع.' : '');
  if (nudge) {
    const days = ts ? (Date.now() - ts) / 86400000 : 999;
    if ((models.length || orders.length) && days >= 7) {
      nudge.hidden = false;
      nudge.innerHTML = '<b>' + (ts ? 'بقالك ' + Math.floor(days) + ' يوم من غير نسخة احتياطية' : 'معملتش نسخة احتياطية لسه') + '</b><br>'
        + 'دوس على زر الإعدادات فوق ← «نسخة احتياطية» عشان تحفظ كل حاجة في ملف واحد على تليفونك أو على درايف.';
    } else nudge.hidden = true;
  }
  if (typeof backupLabels === 'function') backupLabels();
}
function backupFile() {
  const payload = backupPayload();
  return new File([JSON.stringify(payload)], 'نسخة-ALX-' + fmtFile(todayISO()) + '.json', { type: 'application/json' });
}
function downloadFile(file) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function backupDone() {
  try { localStorage.setItem(K.lastBackup, String(Date.now())); } catch (e) {}
  backupState(); renderTab();
}
async function localBackup() {
  const file = backupFile();
  const canShare = !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] }));
  if (canShare) {
    try {
      await navigator.share({ files: [file], title: 'نسخة احتياطية — ALX', text: 'نسخة احتياطية من تطبيق ALX' });
      backupDone(); return;
    } catch (err) {
      if (err && err.name === 'AbortError') { downloadFile(file); backupDone(); return; }
    }
  }
  downloadFile(file); backupDone();
  if (!canShare) alert('الملف نزل على تليفونك.\nالمتصفح ده مش بيدعم المشاركة المباشرة، تقدر تبعته بنفسك من مجلد التنزيلات.');
}
async function mainBackup() {
  const acct = (typeof driveAccount !== 'undefined' && driveAccount) || (typeof driveRemembered === 'function' ? driveRemembered() : null);
  if (acct) { await driveBackupNow(); return; }
  await localBackup();
  if (!navigator.onLine) return;
  if (confirm('النسخة دي اتحفظت على تليفونك.\n\nتحب تسجل دخول بحساب جوجل، عشان النسخ الجاية تروح على درايف في فولدر «الشركة» وتقدر ترجعها من أي تليفون؟')) {
    driveBusy = true; driveRender();
    try {
      await driveConnect(true);
      driveBusy = false; driveRender();
      alert('تم تسجيل الدخول: ' + driveAccount.email + '\nدوس «نسخة احتياطية على درايف» عشان ترفع النسخة دلوقتي.');
    } catch (e) {
      driveBusy = false; driveRender();
      alert('مقدرتش أسجل الدخول بجوجل.\n' + driveErrText(e));
    }
  }
}
function backupLabels() {
  const acct = (typeof driveAccount !== 'undefined' && driveAccount) || (typeof driveRemembered === 'function' ? driveRemembered() : null);
  const label = acct ? 'نسخة احتياطية على درايف' : 'نسخة احتياطية على تليفونك';
  const lbl = (typeof t === 'function') ? t(label) : label;
  ['#backupBtn'].forEach(sel => { const el = $(sel); if (el) el.textContent = lbl; });
}
async function applyBackup(p) {
  for (const st of ['models', 'orders', 'showroom', 'meta']) { try { await Store.clear(st); } catch (e) {} }
  models = (p.models || []).filter(x => x && x.id);
  orders = (p.orders || []).filter(x => x && x.id);
  deliveries = (p.showroom || []).filter(x => x && x.id);
  stockQ = (p.stock && typeof p.stock === 'object') ? p.stock : {};
  for (const m of models) { m.colors = m.colors || []; m.sizes = m.sizes || []; m.photos = m.photos || []; await Store.put('models', m); }
  for (const o of orders) { o.items = o.items || []; await Store.put('orders', o); }
  for (const d of deliveries) { await Store.put('showroom', d); }
  await Store.put('meta', { id: 'stock', q: stockQ });
  const s = p.settings || {};
  if (s.name != null) lsSet(K.name, s.name);
  if (s.phone != null) lsSet(K.phone, s.phone);
  if (s.addr != null) lsSet(K.addr, s.addr);
  if (s.logo != null) lsSet(K.logo, s.logo);
  if (s.low != null) lsSet(K.low, s.low);
  curKind = ''; curOrder = null; curModelObj = null; curDel = null;
  applyLogo(); renderTab(); backupState();
  if (typeof driveRender === 'function') driveRender();
  if (typeof settingsRefresh === 'function') settingsRefresh();
  return models.length + ' موديل و ' + orders.length + ' أوردر و ' + deliveries.length + ' تسليم';
}

/* ================= order PDF ================= */
async function pdfRenderOrder(o) {
  const W = 1240, H = 1754, M = 80, CW = W - 2 * M;
  const pages = [];
  let cv = null, ctx = null, y = 0;
  const co = coData();
  const BOTTOM = H - M - 70;
  function newPage() {
    cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    pages.push(cv); y = M;
  }
  function need(h) { if (y + h > BOTTOM) newPage(); }
  function setFont(size, bold) { ctx.font = (bold ? '700 ' : '400 ') + size + 'px Tahoma, "Segoe UI", "Noto Naskh Arabic", Arial, sans-serif'; }
  function para(text, size, bold, color, align, maxw) {
    const s = String(text == null ? '' : text);
    if (!s.trim()) return;
    const sz = Math.round(size * 1.55);
    setFont(sz, bold); ctx.fillStyle = color || '#151515';
    const al = align || 'right';
    ctx.textAlign = al;
    const wrapW = maxw && maxw > 120 ? maxw : CW;
    const x = al === 'center' ? W / 2 : (al === 'left' ? M : W - M);
    for (const ch of s.split(String.fromCharCode(10))) {
      for (const l of pdfLines(ctx, ch, wrapW)) { need(sz * 1.45); ctx.fillText(l, x, y); y += Math.round(sz * 1.45); }
    }
    ctx.textAlign = 'right';
  }
  function rule(color, wdt) {
    ctx.strokeStyle = color || '#E79CC2'; ctx.lineWidth = wdt || 2;
    ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();
  }
  function head(text) { need(90); y += 26; para(text, 25, true, '#B00A60'); y += 4; rule(); y += 14; }
  function field(label, val) { const v = String(val == null ? '' : val).trim(); if (!v) return; para(label + ': ' + v, 21, false); }

  newPage();
  const headImg = await pdfLoadImg(logoSrc());
  if (headImg && headImg.width) {
    const lw = Math.min(CW, 310);
    const lh = Math.round(headImg.height * lw / headImg.width);
    ctx.drawImage(headImg, Math.round((W - lw) / 2), y, lw, lh);
    y += lh + 8;
  }
  if (co.name) para(co.name, 30, true, '#151515', 'center');
  const osub = [co.phone, co.addr].filter(Boolean).join('  —  ');
  if (osub) para(osub, 20, false, '#4a4a4a', 'center');
  y += 10; rule('#2b2b2b', 2); y += 22;
  setFont(60, true); ctx.fillStyle = '#B00A60'; ctx.textAlign = 'right';
  ctx.fillText('أوردر', W - M, y);
  ctx.textAlign = 'left'; setFont(24, false); ctx.fillStyle = '#4a4a4a';
  if (o.date) ctx.fillText('التاريخ: ' + fmtD(o.date), M, y + 16);
  ctx.textAlign = 'right';
  y += 88;
  if (o.number) para('رقم الأوردر: ' + o.number, 26, true, '#151515');
  y += 8; rule(); y += 16;

  head('بيانات العميل');
  field('اسم العميل', o.customerName);
  field('رقم الهاتف', o.phone);
  field('العنوان', o.address);
  field('الحالة', statusLabel(o.status));

  head('الموديلات');
  const items = o.items || [];
  if (!items.length) para('مفيش موديلات في الأوردر ده.', 20, false, '#666');
  let i = 0;
  for (const it of items) {
    i++;
    const rows = [];
    const push = (lab, val) => { const v = String(val == null ? '' : val).trim(); if (v) rows.push(lab + ': ' + v); };
    push('الكود', it.code); push('اللون', it.color); push('المقاس', it.size);
    push('العدد', it.qty ? String(numVal(it.qty)) : '');
    push('سعر القطعة', it.unitPrice ? money(it.unitPrice) + EG : '');
    const lt = itemTotal(it);
    const m = models.find(x => x.id === it.modelId);
    const src = (m && m.photos && m.photos[0]) ? m.photos[0] : null;
    const thumb = src ? await pdfLoadImg(src) : null;
    const thumbOK = !!(thumb && thumb.width);
    const TW = 120, TGAP = 18;
    const wrapW = thumbOK ? CW - TW - TGAP - 8 : 0;
    const est = Math.max(60 + rows.length * 50 + (lt ? 60 : 0) + 12, thumbOK ? TW + 40 : 0);
    need(est);
    const top = y;
    if (thumbOK) {
      const tx = M + 14, ty = top - 6, boxW = TW, boxH = 120;
      const sc2 = Math.min(boxW / thumb.width, boxH / thumb.height);
      const dw = Math.round(thumb.width * sc2), dh = Math.round(thumb.height * sc2);
      ctx.drawImage(thumb, tx + Math.round((boxW - dw) / 2), ty + Math.round((boxH - dh) / 2), dw, dh);
      ctx.strokeStyle = '#d9cbd3'; ctx.lineWidth = 2; ctx.strokeRect(tx, ty, boxW, boxH);
    }
    para((i) + '. ' + (it.name || 'موديل'), 24, true, '#B00A60', 'right', wrapW);
    for (const r of rows) para(r, 21, false, null, 'right', wrapW);
    if (lt) para('الإجمالي: ' + money(lt) + EG, 23, true, '#151515', 'right', wrapW);
    const boxTop = top - 10;
    const boxBot = Math.max(y + 8, thumbOK ? top - 6 + 120 + 8 : 0);
    ctx.strokeStyle = '#E79CC2'; ctx.lineWidth = 2;
    ctx.strokeRect(M, boxTop, CW, boxBot - boxTop);
    y = boxBot + 22;
  }

  if (String(o.notes || '').trim()) { head('ملاحظات'); para(o.notes, 21, false); }

  need(230);
  const total = orderTotal(o), paid = numVal(o.deposit), due = total - paid;
  y += 10;
  const boxH = 190;
  ctx.fillStyle = '#FCE4F1'; ctx.fillRect(M, y, CW, boxH);
  ctx.strokeStyle = '#B00A60'; ctx.lineWidth = 3; ctx.strokeRect(M, y, CW, boxH);
  ctx.textAlign = 'right'; setFont(30, false); ctx.fillStyle = '#151515';
  ctx.fillText('الإجمالي: ' + money(total) + EG, W - M - 24, y + 26);
  ctx.fillText('العربون المدفوع: ' + money(paid) + EG, W - M - 24, y + 74);
  setFont(34, true); ctx.fillStyle = '#B00A60';
  ctx.fillText((due < 0 ? 'مدفوع زيادة: ' : 'المتبقي: ') + money(Math.abs(due)) + EG, W - M - 24, y + 128);
  ctx.textAlign = 'right';
  y += boxH + 20;

  const today = fmtD(todayISO());
  pages.forEach((p, i2) => {
    const c2 = p.getContext('2d');
    c2.direction = 'rtl'; c2.textAlign = 'center'; c2.textBaseline = 'top';
    c2.fillStyle = '#777'; c2.font = '400 18px Tahoma, Arial, sans-serif';
    c2.fillText('ALX — ' + today + (pages.length > 1 ? '  ·  صفحة ' + (i2 + 1) + ' من ' + pages.length : ''), W / 2, H - 56);
  });
  return pages;
}
async function pdfBuildOrder(o) {
  pdfProg('بنجهز ورقة الأوردر…');
  const pages = await pdfRenderOrder(o);
  return pdfAssemble(pages.map(pdfJpegFromCanvas), []);
}
function orderSafeName(o) {
  const parts = ['أوردر', o.number || '', fmtFile(o.date || todayISO())].filter(Boolean);
  return pdfEscName(parts.join('-')) + '.pdf';
}
async function orderPdfAction(share) {
  const o = curOrder; if (!o) return;
  const btn = share ? $('#orderPdfShare') : $('#orderPdfSave');
  const old = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = 'بيتجهز…'; }
  try {
    pdfProg('بيتجهز ملف الـ PDF…');
    const blob = await pdfBuildOrder(o);
    pdfProg('بنكتب الملف…');
    const name = orderSafeName(o);
    const f = new File([blob], name, { type: 'application/pdf' });
    if (share && navigator.canShare && navigator.canShare({ files: [f] })) {
      await navigator.share({ files: [f], title: name });
    } else {
      downloadFile(f);
      alert('الملف جاهز على تليفونك: ' + name);
    }
  } catch (e) {
    alert('مقدرتش أطلع ملف PDF. جرّب تاني.');
  } finally {
    pdfProg('');
    if (btn) { btn.disabled = false; btn.textContent = old; }
  }
}

/* ================= settings ================= */
function settingsRefresh() {
  const d = coData();
  const n = $('#coName'), p = $('#coPhone'), a = $('#coAddr'), l = $('#lowStock');
  if (n) n.value = d.name;
  if (p) p.value = d.phone;
  if (a) a.value = d.addr;
  if (l) l.value = lowLimit();
  const custom = lsGet(K.logo);
  const img = $('#coLogoImg');
  if (img) { img.src = custom || LOGO_URL; img.hidden = false; }
  const del = $('#coLogoDel'); if (del) del.hidden = !custom;
}
async function storageInfo() {
  const box = $('#spaceInfo'); if (!box) return;
  let text = '';
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const e = await navigator.storage.estimate();
      const mb = n => (n / 1048576).toFixed(n > 104857600 ? 0 : 1);
      text = 'المساحة المستخدمة: ' + mb(e.usage || 0) + ' ميجا' + (e.quota ? ' من حوالي ' + mb(e.quota) + ' ميجا متاحة للتطبيق.' : '');
    }
  } catch (err) {}
  let persisted = false;
  try { if (navigator.storage && navigator.storage.persisted) persisted = await navigator.storage.persisted(); } catch (err) {}
  box.innerHTML = (text ? esc(text) + '<br>' : '')
    + (persisted ? 'التخزين محمي: المتصفح مش هيمسح بياناتك من نفسه.' : 'التخزين مش محمي بالكامل — اعمل نسخة احتياطية كل فترة.');
}
async function spaceWarning() {
  const box = $('#spaceWarn'); if (!box) return;
  try {
    if (!(navigator.storage && navigator.storage.estimate)) return;
    const e = await navigator.storage.estimate();
    const pct = e.quota ? (e.usage / e.quota) * 100 : 0;
    if (pct >= 80) {
      box.hidden = false;
      box.innerHTML = '<b>مساحة التخزين قربت تخلص (' + pct.toFixed(0) + '%)</b><br>اعمل نسخة احتياطية وامسح صور قديمة.';
    } else box.hidden = true;
  } catch (err) {}
}
