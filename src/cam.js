let camStream = null;
function camStop() {
  if (camStream) { camStream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} }); camStream = null; }
  const v = $('#camVideo'); if (v) v.srcObject = null;
  const view = $('#camView'); if (view) view.hidden = true;
  const msg = $('#camMsg'); if (msg) { msg.hidden = true; msg.textContent = ''; }
}
function camFail(text) {
  const msg = $('#camMsg');
  if (msg) { msg.textContent = text; msg.hidden = false; }
  setTimeout(() => { navBack(); $('#docInput').click(); }, 1400);
}
async function camOpen() {
  camFromSheet = !!($('#docChoice') && !$('#docChoice').hidden);
  navPush();
  $('#docChoice').hidden = true;
  const view = $('#camView'), v = $('#camVideo'), msg = $('#camMsg');
  if (msg) { msg.hidden = true; msg.textContent = ''; }
  if (!view) return;
  view.hidden = false;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    camFail('المتصفح ده مش بيدعم الكاميرا جوه التطبيق. هنجيب صورة من الجهاز بدل التصوير.');
    return;
  }
  try {
    camStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false
    });
    v.srcObject = camStream;
    try { await v.play(); } catch (e) {}
  } catch (err) {
    const name = err && err.name;
    camFail(name === 'NotAllowedError' || name === 'SecurityError'
      ? 'مفيش إذن للكاميرا. اسمح للتطبيق بالكاميرا من إعدادات المتصفح، أو اختار صورة من الجهاز.'
      : 'مقدرتش أفتح الكاميرا على الجهاز ده. هنجيب صورة من الجهاز بدل التصوير.');
  }
}
function camShoot() {
  const v = $('#camVideo');
  const w = v.videoWidth || 0, h = v.videoHeight || 0;
  if (!w || !h) { camFail('الكاميرا لسه بتفتح. جرب تاني بعد لحظة.'); return; }
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(v, 0, 0, w, h);
  cv.toBlob(blob => {
    camStop();
    if (!blob) { alert('مقدرتش أاخد الصورة. جرب تاني.'); return; }
    handleDocFiles([new File([blob], 'صورة-' + Date.now() + '.jpg', { type: 'image/jpeg' })]);
  }, 'image/jpeg', 0.92);
}
$('#docGalBtn').addEventListener('click', () => { $('#docChoice').hidden = true; $('#docInput').click(); });
$('#docInput').addEventListener('change', e => { const files = [...(e.target.files || [])]; e.target.value = ''; handleDocFiles(files); });

function shrink(file, max = 1700, quality = 0.8) {
  return new Promise(res => {
    let url;
    try { url = URL.createObjectURL(file); } catch (e) { return res(null); }
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        const sc = Math.min(1, max / Math.max(w, h));
        w = Math.max(1, Math.round(w * sc)); h = Math.max(1, Math.round(h * sc));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        res(cv.toDataURL('image/jpeg', quality));
      } catch (err) { URL.revokeObjectURL(url); res(null); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); res(null); };
    img.src = url;
  });
}

