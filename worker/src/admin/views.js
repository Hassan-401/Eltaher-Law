/* واجهة لوحة التحكم — عربية مبسّطة */

import { icons } from '../render/icons.js';
import { esc } from '../render/layout.js';

/* أسماء الأيقونات بالعربي للاختيار من قائمة */
export const ICON_LABELS = {
  scales: 'ميزان العدالة',
  shield: 'درع / حماية',
  court: 'مبنى المحكمة',
  heart: 'قلب / أسرة',
  doc: 'مستند',
  coin: 'عملة / مال',
  percent: 'نسبة / ضرائب',
  home: 'منزل / عقار',
  briefcase: 'حقيبة / شركات',
  users: 'أشخاص / عمال',
  bank: 'مبنى حكومي',
  chat: 'محادثة / استشارة',
  inherit: 'شجرة عائلة / مواريث',
  crane: 'ونش / مقاولات',
  bulb: 'مصباح / أفكار',
  cyber: 'شاشة / إلكتروني',
  bank2: 'بطاقة بنكية',
  customs: 'صندوق شحن / جمارك',
  clock: 'ساعة',
  pin: 'موقع',
  mail: 'بريد',
  phone: 'هاتف',
  calendar: 'تقويم',
  tag: 'وسم'
};

const CSS = `
*,*::before,*::after{box-sizing:border-box}
:root{
  --g:#b8860b; --g2:#d4af37; --ink:#1a1d21; --mut:#6b7280; --line:#e5e7eb;
  --bg:#f5f6f8; --card:#fff; --ok:#15803d; --okbg:#dcfce7; --err:#b91c1c; --errbg:#fee2e2;
  --r:10px;
}
body{margin:0;background:var(--bg);color:var(--ink);
  font-family:'Tajawal',system-ui,'Segoe UI',sans-serif;font-size:16px;line-height:1.8}
a{color:inherit;text-decoration:none}
h1,h2,h3{font-family:'Cairo',sans-serif;margin:0;line-height:1.4}

/* الشريط العلوي */
.top{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding:.8rem 1.2rem;background:var(--ink);color:#fff}
.top__brand{display:flex;align-items:center;gap:.6rem;font-family:'Cairo',sans-serif;font-weight:800}
.top__brand svg{width:26px;height:26px;color:var(--g2)}
.top__right{display:flex;align-items:center;gap:.8rem;font-size:.9rem}
.top a.btn-top{padding:.45rem 1rem;border-radius:99px;background:rgba(255,255,255,.12);font-size:.85rem}
.top a.btn-top:hover{background:rgba(255,255,255,.22)}

.wrap{display:grid;grid-template-columns:240px 1fr;gap:1.4rem;
  max-width:1200px;margin:1.4rem auto;padding:0 1.2rem;align-items:start}

/* القائمة الجانبية */
.side{background:var(--card);border:1px solid var(--line);border-radius:var(--r);
  padding:.5rem;position:sticky;top:70px}
.side a{display:flex;align-items:center;gap:.6rem;padding:.7rem .9rem;border-radius:8px;
  font-family:'Cairo',sans-serif;font-weight:600;font-size:.95rem;color:#374151}
.side a:hover{background:#f3f4f6}
.side a.on{background:var(--ink);color:#fff}
.side .sep{height:1px;background:var(--line);margin:.4rem .6rem}

/* البطاقات */
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:1.4rem;margin-bottom:1.1rem}
.card h2{font-size:1.15rem;margin-bottom:.3rem}
.card .sub{color:var(--mut);font-size:.9rem;margin:0 0 1.2rem}
.page-title{font-size:1.5rem;margin-bottom:.3rem}
.page-sub{color:var(--mut);margin:0 0 1.3rem}

/* الحقول */
.f{margin-bottom:1.05rem}
.f label{display:block;font-family:'Cairo',sans-serif;font-weight:600;font-size:.9rem;margin-bottom:.35rem}
.f .hint{display:block;color:var(--mut);font-size:.8rem;font-weight:400;margin-top:.15rem}
.f input,.f textarea,.f select{width:100%;padding:.7rem .9rem;border:1px solid #d1d5db;border-radius:8px;
  font-family:'Tajawal',sans-serif;font-size:1rem;background:#fff;color:var(--ink)}
.f input:focus,.f textarea:focus,.f select:focus{outline:none;border-color:var(--g);
  box-shadow:0 0 0 3px rgba(184,134,11,.15)}
.f textarea{resize:vertical;min-height:90px;line-height:1.9}
.f input[dir=ltr]{text-align:left}
.row{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
@media(max-width:700px){.row{grid-template-columns:1fr}}

/* القوائم المتكررة */
.rep{border:1px dashed #d1d5db;border-radius:8px;padding:.8rem;background:#fafafa}
.rep__item{display:flex;gap:.5rem;align-items:flex-start;margin-bottom:.55rem}
.rep__item > div{flex:1;display:grid;gap:.45rem}
.rep__item input,.rep__item textarea{width:100%;padding:.6rem .8rem;border:1px solid #d1d5db;
  border-radius:7px;font-family:'Tajawal',sans-serif;font-size:.95rem}
.rep__item textarea{min-height:64px;resize:vertical}
.x{flex:none;width:34px;height:34px;border:1px solid #fca5a5;background:#fef2f2;color:#b91c1c;
  border-radius:7px;cursor:pointer;font-size:17px;line-height:1}
.x:hover{background:#fee2e2}
.add{margin-top:.3rem;padding:.5rem 1rem;border:1px dashed var(--g);background:#fffbeb;color:#92400e;
  border-radius:7px;cursor:pointer;font-family:'Cairo',sans-serif;font-weight:600;font-size:.88rem}
.add:hover{background:#fef3c7}

/* الأزرار */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;padding:.75rem 1.6rem;
  border:0;border-radius:8px;cursor:pointer;font-family:'Cairo',sans-serif;font-weight:700;font-size:.95rem}
.btn--p{background:var(--ink);color:#fff}
.btn--p:hover{background:#000}
.btn--g{background:linear-gradient(135deg,var(--g2),var(--g));color:#1a1203}
.btn--o{background:#fff;border:1px solid #d1d5db;color:#374151}
.btn--o:hover{background:#f9fafb}
.btn--d{background:#fff;border:1px solid #fca5a5;color:#b91c1c}
.btn--d:hover{background:#fef2f2}
.bar{position:sticky;bottom:0;display:flex;gap:.7rem;align-items:center;flex-wrap:wrap;
  padding:.9rem 0;background:linear-gradient(transparent,var(--bg) 25%)}

/* التنبيهات */
.msg{padding:.8rem 1.1rem;border-radius:8px;margin-bottom:1.1rem;font-weight:600;font-size:.93rem}
.msg--ok{background:var(--okbg);color:var(--ok)}
.msg--err{background:var(--errbg);color:var(--err)}

/* الجداول */
.tbl{width:100%;border-collapse:collapse;background:var(--card);
  border:1px solid var(--line);border-radius:var(--r);overflow:hidden}
.tbl th,.tbl td{padding:.85rem 1rem;text-align:right;border-bottom:1px solid var(--line);font-size:.93rem}
.tbl th{background:#f9fafb;font-family:'Cairo',sans-serif;font-size:.85rem;color:#4b5563}
.tbl tr:last-child td{border-bottom:0}
.tbl tr:hover td{background:#fcfcfd}
.tbl .acts{display:flex;gap:.4rem;justify-content:flex-start}
.tbl .acts a,.tbl .acts button{padding:.35rem .8rem;border-radius:6px;font-size:.82rem;
  font-family:'Cairo',sans-serif;font-weight:600;border:1px solid var(--line);background:#fff;cursor:pointer}
.tbl .acts a:hover{background:#f3f4f6}
.tbl .acts .del{border-color:#fca5a5;color:#b91c1c}
.tbl .acts .del:hover{background:#fef2f2}
.pill{display:inline-block;padding:.15rem .6rem;border-radius:99px;font-size:.75rem;font-weight:700}
.pill--on{background:var(--okbg);color:var(--ok)}
.pill--off{background:#f3f4f6;color:var(--mut)}

/* الرئيسية */
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1rem}
.tile{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:1.4rem;
  transition:.2s;display:block}
.tile:hover{border-color:var(--g);transform:translateY(-2px);box-shadow:0 8px 20px -12px rgba(0,0,0,.25)}
.tile .ic{font-size:1.7rem;margin-bottom:.5rem;display:block}
.tile h3{font-size:1.02rem;margin-bottom:.25rem}
.tile p{margin:0;color:var(--mut);font-size:.86rem;line-height:1.7}

/* رفع الصور */
.f input[type=file]{padding:.55rem;background:#fafafa;cursor:pointer}
.cover-prev{margin-bottom:1rem}
.cover-prev img{max-width:100%;width:320px;border:1px solid var(--line);border-radius:8px;display:block}
.cover-del{display:inline-flex;align-items:center;gap:.45rem;margin-top:.6rem;
  font-size:.88rem;color:#b91c1c;cursor:pointer}
.cover-del input{width:auto;margin:0}

/* مكتبة الصور */
.mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:1rem}
.mgrid--sm{grid-template-columns:repeat(auto-fill,minmax(170px,1fr));max-height:430px;overflow-y:auto;
  padding:.6rem;border:1px dashed #d1d5db;border-radius:8px;background:#fafafa}
.mcard{background:#fff;border:1px solid var(--line);border-radius:9px;overflow:hidden;display:flex;flex-direction:column}
.mcard img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block;background:#f3f4f6}
.mcard__b{padding:.6rem;display:flex;flex-direction:column;gap:.4rem;flex:1}
.mcard__b b{font-size:.84rem;word-break:break-all}
.mcard__b small{font-size:.76rem;color:var(--mut);word-break:break-all}
.mcard__acts{display:flex;gap:.35rem;margin-top:auto}
.mcard__acts .btn{flex:1;padding:.4rem .5rem;font-size:.8rem}
.mcard form{margin-top:auto}
.mcard form .btn{width:100%;padding:.4rem;font-size:.8rem}
.mused{font-size:.75rem;color:#92400e;background:#fef3c7;padding:.2rem .5rem;border-radius:5px}
.munused{font-size:.75rem;color:var(--mut)}

.upstatus{margin-top:.5rem;font-size:.86rem;min-height:1.2em}
.upstatus--ok{color:var(--ok)}
.upstatus--err{color:var(--err)}
.upstatus--warn{color:#92400e}
.upstatus--busy{color:var(--mut)}

/* أزرار تنسيق النص */
.tools{display:flex;flex-wrap:wrap;gap:.4rem;margin-bottom:.6rem}
.tool{padding:.45rem .85rem;border:1px solid #d1d5db;background:#fff;border-radius:7px;cursor:pointer;
  font-family:'Cairo',sans-serif;font-weight:600;font-size:.83rem;color:#374151}
.tool:hover{background:#f3f4f6;border-color:var(--g)}
.tool--prev.is-on{background:var(--ink);color:#fff;border-color:var(--ink)}

/* المعاينة */
.prevbox{margin-top:1rem;padding:1.3rem 1.5rem;border:1px solid var(--line);border-radius:9px;
  background:#fff;line-height:1.95;max-height:520px;overflow-y:auto}
.prevbox h2{font-size:1.2rem;margin:1.4rem 0 .6rem;color:#111}
.prevbox h3{font-size:1.05rem;margin:1.1rem 0 .5rem;color:#374151}
.prevbox p{margin:0 0 .9rem}
.prevbox ul,.prevbox ol{margin:0 0 1rem;padding-inline-start:1.5rem}
.prevbox li{margin-bottom:.4rem}
.prevbox figure{margin:1.2rem 0}
.prevbox img{max-width:100%;height:auto;border-radius:8px;display:block}
.prevbox figure.post-img--md img{max-width:65%;margin-inline:auto}
.prevbox figcaption{font-size:.85rem;color:var(--mut);text-align:center;margin-top:.4rem}

/* الدخول */
.auth{max-width:420px;margin:7vh auto;padding:0 1.2rem}
.auth .card{padding:2rem}
.auth h1{font-size:1.4rem;text-align:center;margin-bottom:.3rem}
.auth p.lead{text-align:center;color:var(--mut);font-size:.9rem;margin:0 0 1.6rem}
.auth .logo{display:flex;justify-content:center;margin-bottom:1rem}
.auth .logo svg{width:46px;height:46px;color:var(--g)}

@media(max-width:860px){
  .wrap{grid-template-columns:1fr}
  .side{position:static;display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}
  .side .sep{display:none}
}
`;

const NAV = [
  ['/admin', '🏠', 'الرئيسية'],
  ['/admin/settings', '⚙️', 'بيانات المكتب'],
  ['/admin/home', '✨', 'الصفحة الرئيسية'],
  ['/admin/pages', '📄', 'عن المكتب والأقسام'],
  ['/admin/services', '⚖️', 'مجالات العمل'],
  ['/admin/groups', '🗂️', 'المجموعات'],
  ['/admin/articles', '📰', 'المقالات'],
  ['/admin/media', '🖼️', 'مكتبة الصور'],
  ['/admin/seo', '🔎', 'عناوين SEO'],
  ['/admin/tracking', '📊', 'التتبع والإعلانات'],
  ['/admin/password', '🔑', 'كلمة المرور']
];

export function adminLayout({ title, user, content, active = '', msg = '' }) {
  const nav = NAV.map(
    ([href, ic, label]) =>
      `<a href="${href}" class="${active === href ? 'on' : ''}"><span>${ic}</span>${label}</a>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(title)} | لوحة تحكم مكتب الطاهر</title>
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800&family=Tajawal:wght@400;500;700&display=swap" rel="stylesheet">
<style>${CSS}</style>
</head>
<body>
<div class="top">
  <a href="/admin" class="top__brand">${icons.scales} لوحة تحكم الموقع</a>
  <div class="top__right">
    <a class="btn-top" href="/" target="_blank">عرض الموقع ↗</a>
    ${user ? `<span>${esc(user.username)}</span><a class="btn-top" href="/admin/logout">خروج</a>` : ''}
  </div>
</div>

<div class="wrap">
  <nav class="side">${nav}</nav>
  <main>
    ${msg}
    ${content}
  </main>
</div>

<script>
/* إضافة وحذف صفوف القوائم المتكررة */
document.addEventListener('click', function (e) {
  var add = e.target.closest('.add');
  if (add) {
    e.preventDefault();
    var box = document.getElementById(add.dataset.for);
    var tpl = box.dataset.tpl;
    var d = document.createElement('div');
    d.className = 'rep__item';
    d.innerHTML = tpl + '<button type="button" class="x" title="حذف">×</button>';
    box.appendChild(d);
    var first = d.querySelector('input,textarea');
    if (first) first.focus();
    return;
  }
  var x = e.target.closest('.x');
  if (x) {
    e.preventDefault();
    x.closest('.rep__item').remove();
  }
});

/* تأكيد قبل الحذف */
document.addEventListener('submit', function (e) {
  var f = e.target;
  if (f.dataset.confirm && !confirm(f.dataset.confirm)) e.preventDefault();
});

/* ==========================================================
   محرر المقال: أزرار التنسيق + إدراج الصور في مكان المؤشر
   ========================================================== */
(function () {
  var ta = document.getElementById('f_body');
  if (!ta) return;

  /* آخر مكان وقف فيه المؤشر — يُحفظ لأن الضغط على زر يُفقد التركيز */
  var pos = { s: ta.value.length, e: ta.value.length };
  function remember() { pos = { s: ta.selectionStart, e: ta.selectionEnd }; }
  ta.addEventListener('keyup', remember);
  ta.addEventListener('mouseup', remember);
  ta.addEventListener('blur', remember);

  function replaceSel(text, caretBack) {
    var s = pos.s, e = pos.e;
    ta.value = ta.value.slice(0, s) + text + ta.value.slice(e);
    var caret = s + text.length - (caretBack || 0);
    ta.focus();
    ta.setSelectionRange(caret, caret);
    pos = { s: caret, e: caret };
  }

  var sel = function () { return ta.value.slice(pos.s, pos.e); };

  /* أزرار التنسيق */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.tool');
    if (!b) return;
    e.preventDefault();

    if (b.dataset.wrap) {
      var parts = b.dataset.wrap.split('|');
      var inner = sel();
      replaceSel(parts[0] + inner + parts[1], inner ? 0 : parts[1].length);
      return;
    }

    if (b.dataset.list) {
      var tag = b.dataset.list;
      var lines = (sel() || 'البند الأول').split('\\n').filter(function (l) { return l.trim(); });
      var items = lines.map(function (l) { return '  <li>' + l.trim() + '</li>'; }).join('\\n');
      replaceSel('<' + tag + '>\\n' + items + '\\n</' + tag + '>');
      return;
    }

    if (b.dataset.link) {
      var href = prompt('اكتب الرابط:', 'https://');
      if (!href) return;
      var txt = sel() || 'النص الظاهر';
      replaceSel('<a href="' + href + '">' + txt + '</a>');
      return;
    }
  });

  /* المعاينة */
  var prevBtn = document.getElementById('prevBtn');
  var prevBox = document.getElementById('prevBox');
  if (prevBtn && prevBox) {
    prevBtn.addEventListener('click', function () {
      var on = prevBox.hidden;
      prevBox.hidden = !on;
      prevBtn.classList.toggle('is-on', on);
      if (on) prevBox.innerHTML = ta.value;
    });
  }

  /* إدراج صورة في مكان المؤشر */
  var sizeSel = document.getElementById('f_imgsize');
  var titleEl = document.getElementById('f_title');

  function insertImage(url) {
    var size = sizeSel ? sizeSel.value : '';
    var alt = (titleEl && titleEl.value ? titleEl.value : '').replace(/"/g, '');
    var html = '\\n<figure class="post-img' + size + '">' +
               '<img src="' + url + '" alt="' + alt + '" loading="lazy">' +
               '</figure>\\n';
    replaceSel(html);
    if (prevBox && !prevBox.hidden) prevBox.innerHTML = ta.value;
  }

  /* حذف الصورة من النص أيضًا حتى لا تبقى صورة مكسورة */
  function stripFromBody(url) {
    var esc = url.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
    var fig = new RegExp('\\\\s*<figure[^>]*>\\\\s*<img[^>]*src="' + esc + '"[^>]*>\\\\s*(<figcaption>[\\\\s\\\\S]*?</figcaption>)?\\\\s*</figure>', 'g');
    var before = ta.value;
    ta.value = ta.value.replace(fig, '').replace(new RegExp('<img[^>]*src="' + esc + '"[^>]*>', 'g'), '');
    return before !== ta.value;
  }

  var grid = document.getElementById('mediaGrid');

  document.addEventListener('click', function (e) {
    var ins = e.target.closest('.js-insert');
    if (ins) {
      e.preventDefault();
      insertImage(ins.closest('.mcard').dataset.url);
      return;
    }

    var del = e.target.closest('.js-delimg');
    if (del) {
      e.preventDefault();
      var card = del.closest('.mcard');
      var url = card.dataset.url, key = card.dataset.key;
      var inBody = ta.value.indexOf(url) > -1;
      var msg = inBody
        ? 'هذه الصورة مُدرجة في نص المقال. سيتم حذفها من النص ومن المكتبة. متأكد؟'
        : 'حذف الصورة نهائيًا من المكتبة؟';
      if (!confirm(msg)) return;

      var removed = stripFromBody(url);
      var body = new FormData();
      body.append('key', key);
      body.append('json', '1');
      fetch('/admin/media/delete', { method: 'POST', body: body, credentials: 'same-origin' })
        .then(function () {
          card.remove();
          if (removed) {
            setStatus('حُذفت الصورة ومن نص المقال — اضغط «حفظ التعديلات» لتثبيت التغيير.', 'warn');
          } else {
            setStatus('تم حذف الصورة.', 'ok');
          }
          if (prevBox && !prevBox.hidden) prevBox.innerHTML = ta.value;
        })
        .catch(function () { setStatus('تعذّر حذف الصورة.', 'err'); });
    }
  });

  /* رفع الصور */
  var up = document.getElementById('f_inline_up');
  var statusEl = document.getElementById('upStatus');

  function setStatus(msg, kind) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.className = 'upstatus upstatus--' + (kind || 'ok');
  }

  if (up) {
    up.addEventListener('change', function () {
      if (!up.files || !up.files.length) return;
      var body = new FormData();
      for (var i = 0; i < up.files.length; i++) body.append('files', up.files[i]);
      setStatus('جارٍ الرفع...', 'busy');

      fetch('/admin/media/upload', { method: 'POST', body: body, credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var okCount = 0, errs = [];
          (d.items || []).forEach(function (it) {
            if (it.error) { errs.push(it.name + ': ' + it.error); return; }
            okCount++;
            var empty = document.getElementById('mediaEmpty');
            if (empty) empty.remove();
            var div = document.createElement('div');
            div.className = 'mcard mcard--pick';
            div.dataset.url = it.url;
            div.dataset.key = it.key;
            div.innerHTML =
              '<img src="' + it.url + '" alt="" loading="lazy">' +
              '<div class="mcard__b"><small>' + (it.name || '') + '</small>' +
              '<div class="mcard__acts">' +
              '<button type="button" class="btn btn--g js-insert">إدراج هنا</button>' +
              '<button type="button" class="btn btn--d js-delimg">حذف</button>' +
              '</div></div>';
            grid.insertBefore(div, grid.firstChild);
          });
          up.value = '';
          if (errs.length) setStatus(errs.join(' | '), 'err');
          else setStatus('تم رفع ' + okCount + ' صورة. اضغط في النص حيث تريدها ثم «إدراج هنا».', 'ok');
        })
        .catch(function () { setStatus('تعذّر الرفع. حاول مرة أخرى.', 'err'); });
    });
  }
})();
</script>
</body>
</html>`;
}

/* ---------------- حقول النماذج ---------------- */

export function field(name, label, value = '', opts = {}) {
  const { hint = '', type = 'text', dir = '', ph = '' } = opts;
  return `
<div class="f">
  <label for="f_${name}">${esc(label)}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</label>
  <input id="f_${name}" name="${name}" type="${type}" value="${esc(value)}"
    ${dir ? `dir="${dir}"` : ''} ${ph ? `placeholder="${esc(ph)}"` : ''}>
</div>`;
}

export function area(name, label, value = '', opts = {}) {
  const { hint = '', rows = 4, ph = '' } = opts;
  return `
<div class="f">
  <label for="f_${name}">${esc(label)}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</label>
  <textarea id="f_${name}" name="${name}" rows="${rows}" ${ph ? `placeholder="${esc(ph)}"` : ''}>${esc(value)}</textarea>
</div>`;
}

export function select(name, label, value, options, hint = '') {
  const opts = options
    .map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(l)}</option>`)
    .join('');
  return `
<div class="f">
  <label for="f_${name}">${esc(label)}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</label>
  <select id="f_${name}" name="${name}">${opts}</select>
</div>`;
}

export function iconSelect(name, label, value) {
  return select(name, label, value, Object.entries(ICON_LABELS).map(([k, v]) => [k, v]), 'الأيقونة التي تظهر بجانب العنوان');
}

/* قائمة بنود من سطر واحد */
export function listField(name, label, items = [], opts = {}) {
  const { hint = '', ph = '' } = opts;
  const id = 'rep_' + name;
  const tpl = `<div><input name="${name}" placeholder="${esc(ph)}" value=""></div>`;
  const rows = (items.length ? items : [''])
    .map(
      (it) =>
        `<div class="rep__item"><div><input name="${name}" value="${esc(it)}" placeholder="${esc(ph)}"></div><button type="button" class="x" title="حذف">×</button></div>`
    )
    .join('');
  return `
<div class="f">
  <label>${esc(label)}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</label>
  <div class="rep" id="${id}" data-tpl='${tpl.replace(/'/g, '&#39;')}'>${rows}</div>
  <button type="button" class="add" data-for="${id}">+ إضافة بند</button>
</div>`;
}

/* قائمة فقرات طويلة (مربع نص لكل فقرة) */
export function textListField(name, label, items = [], opts = {}) {
  const { hint = '', ph = '' } = opts;
  const id = 'rep_' + name;
  const tpl = `<div><textarea name="${name}" placeholder="${esc(ph)}"></textarea></div>`;
  const rows = (items.length ? items : [''])
    .map(
      (it) =>
        `<div class="rep__item"><div><textarea name="${name}" placeholder="${esc(ph)}">${esc(it)}</textarea></div><button type="button" class="x" title="حذف">×</button></div>`
    )
    .join('');
  return `
<div class="f">
  <label>${esc(label)}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</label>
  <div class="rep" id="${id}" data-tpl='${tpl.replace(/'/g, '&#39;')}'>${rows}</div>
  <button type="button" class="add" data-for="${id}">+ إضافة فقرة</button>
</div>`;
}

/* قائمة بنود من حقلين (عنوان + شرح) */
export function pairListField(name, label, items = [], opts = {}) {
  const { hint = '', phA = 'العنوان', phB = 'الشرح', keyA = 't', keyB = 'd' } = opts;
  const id = 'rep_' + name;
  const na = `${name}__${keyA}`;
  const nb = `${name}__${keyB}`;
  const tpl =
    `<div><input name="${na}" placeholder="${esc(phA)}" value=""><textarea name="${nb}" placeholder="${esc(phB)}"></textarea></div>`;
  const rows = (items.length ? items : [{ [keyA]: '', [keyB]: '' }])
    .map(
      (it) => `<div class="rep__item"><div>
        <input name="${na}" value="${esc(it[keyA] || '')}" placeholder="${esc(phA)}">
        <textarea name="${nb}" placeholder="${esc(phB)}">${esc(it[keyB] || '')}</textarea>
      </div><button type="button" class="x" title="حذف">×</button></div>`
    )
    .join('');
  return `
<div class="f">
  <label>${esc(label)}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</label>
  <div class="rep" id="${id}" data-tpl='${tpl.replace(/'/g, '&#39;')}'>${rows}</div>
  <button type="button" class="add" data-for="${id}">+ إضافة بند</button>
</div>`;
}

export const saveBar = (extra = '') =>
  `<div class="bar"><button type="submit" class="btn btn--p">💾 حفظ التعديلات</button>${extra}</div>`;

export const okMsg = (t) => `<div class="msg msg--ok">✅ ${esc(t)}</div>`;
export const errMsg = (t) => `<div class="msg msg--err">⚠️ ${esc(t)}</div>`;
