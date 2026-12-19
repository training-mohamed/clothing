function pdfLines(ctx, text, maxW) {
  const words = String(text == null ? '' : text).split(' ');
  const out = []; let line = '';
  for (const w of words) {
    if (w === '') continue;
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else { line = test; }
  }
  if (line) out.push(line);
  return out.length ? out : [''];
}
function pdfLoadImg(src) {
  return new Promise(function (res) {
    const im = new Image();
    im.onload = function () { res(im); };
    im.onerror = function () { res(null); };
    try { im.src = src; } catch (e) { res(null); }
  });
}
function pdfJpegFromCanvas(cv) {
  const url = cv.toDataURL('image/jpeg', 0.8);
  const b = atob(String(url).split(',')[1] || '');
  const bytes = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
  return { bytes: bytes, w: cv.width, h: cv.height };
}
function pdfEscName(s) { return String(s || 'file').split('(').join('').split(')').join('').split(String.fromCharCode(10)).join(' '); }
function pdfAssemble(imgs, files) {
  const enc = new TextEncoder();
  const parts = []; let total = 0; const off = {};
  function add(x) { const b = (typeof x === 'string') ? enc.encode(x) : x; parts.push(b); total += b.length; }
  add('%PDF-1.4' + String.fromCharCode(10));
  add(new Uint8Array([37, 226, 227, 207, 211, 10]));
  const n = imgs.length;
  const att = files || [];
  const m = att.length;
  const pO = function (i) { return 3 + i * 3; };
  const cO = function (i) { return 4 + i * 3; };
  const gO = function (i) { return 5 + i * 3; };
  const base = 3 + n * 3;
  const sO = function (i) { return base + i * 2; };
  const eO = function (i) { return base + i * 2 + 1; };
  let names = '';
  if (m) {
    const arr = [];
    for (let i = 0; i < m; i++) arr.push('(' + pdfEscName(att[i].name) + ') ' + sO(i) + ' 0 R');
    names = ' /Names << /EmbeddedFiles << /Names [' + arr.join(' ') + '] >> >>';
  }
  off[1] = total; add('1 0 obj' + String.fromCharCode(10) + '<< /Type /Catalog /Pages 2 0 R' + names + ' >>' + String.fromCharCode(10) + 'endobj' + String.fromCharCode(10));
  const kids = [];
  for (let i = 0; i < n; i++) kids.push(pO(i) + ' 0 R');
  off[2] = total; add('2 0 obj' + String.fromCharCode(10) + '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>' + String.fromCharCode(10) + 'endobj' + String.fromCharCode(10));
  const NL = String.fromCharCode(10);
  for (let i = 0; i < n; i++) {
    const im = imgs[i];
    const pw = 595.28, ph = 841.89;
    off[pO(i)] = total; add(pO(i) + ' 0 obj' + NL + '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im0 ' + gO(i) + ' 0 R >> >> /Contents ' + cO(i) + ' 0 R >>' + NL + 'endobj' + NL);
    const pf = (im && im.pad) ? im.pad : 1;
    const sc = Math.min(pw * pf / im.w, ph * pf / im.h);
    const dw = im.w * sc, dh = im.h * sc;
    const dx = (pw - dw) / 2, dy = (ph - dh) / 2;
    const content = 'q' + NL + dw + ' 0 0 ' + dh + ' ' + dx + ' ' + dy + ' cm' + NL + '/Im0 Do' + NL + 'Q' + NL;
    off[cO(i)] = total; add(cO(i) + ' 0 obj' + NL + '<< /Length ' + content.length + ' >>' + NL + 'stream' + NL + content + 'endstream' + NL + 'endobj' + NL);
    off[gO(i)] = total; add(gO(i) + ' 0 obj' + NL + '<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.bytes.length + ' >>' + NL + 'stream' + NL);
    add(im.bytes);
    add(NL + 'endstream' + NL + 'endobj' + NL);
  }
  for (let i = 0; i < m; i++) {
    const f = att[i];
    const nm = pdfEscName(f.name);
    const sub = String(f.mime || 'application/octet-stream').split('/').join('#2F');
    off[sO(i)] = total;
    add(sO(i) + ' 0 obj' + NL + '<< /Type /Filespec /F (' + nm + ') /UF (' + nm + ') /EF << /F ' + eO(i) + ' 0 R >> >>' + NL + 'endobj' + NL);
    off[eO(i)] = total;
    add(eO(i) + ' 0 obj' + NL + '<< /Type /EmbeddedFile /Subtype /' + sub + ' /Length ' + f.bytes.length + ' >>' + NL + 'stream' + NL);
    add(f.bytes);
    add(NL + 'endstream' + NL + 'endobj' + NL);
  }
  const xrefStart = total;
  const size = 3 + n * 3 + m * 2;
  let xref = 'xref' + NL + '0 ' + size + NL + '0000000000 65535 f ' + NL;
  for (let k = 1; k < size; k++) xref += String(off[k]).padStart(10, '0') + ' 00000 n ' + NL;
  add(xref);
  add('trailer' + NL + '<< /Size ' + size + ' /Root 1 0 R >>' + NL + 'startxref' + NL + xrefStart + NL + '%%EOF' + NL);
  return new Blob(parts, { type: 'application/pdf' });
}
function pdfProg(txt) {
  try {
    const el = document.getElementById('pdfProg');
    if (!el) return;
    if (!txt) { el.className = 'pdfprog'; el.textContent = ''; return; }
    el.className = 'pdfprog on';
    el.textContent = txt;
  } catch (e) {}
}
