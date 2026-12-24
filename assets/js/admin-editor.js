/* ==========================================================
   محرر المقال بالبلوكات
   كل فقرة / عنوان / قائمة / صورة = كارت مستقل يُرتَّب بسهمين.
   يقرأ HTML المقال ويحوّله لبلوكات، ويعيد تكوين الـHTML عند الحفظ.
   لو فشل لأي سبب، يظل مربع الـHTML الأصلي ظاهرًا فلا يضيع المحتوى.
   ========================================================== */
(function () {
  'use strict';

  var ta = document.getElementById('f_body');
  var host = document.getElementById('blockEditor');
  if (!ta || !host) return;

  var LABELS = { p: 'فقرة', h2: 'عنوان', h3: 'عنوان فرعي', ul: 'قائمة نقطية', ol: 'قائمة مرقمة', img: 'صورة', html: 'كود خاص' };
  var blocks = [];
  var media = [];

  try {
    var raw = document.getElementById('mediaData');
    if (raw) media = JSON.parse(raw.textContent) || [];
  } catch (e) { media = []; }

  /* ---------- تحويل HTML إلى بلوكات ---------- */
  function parse(html) {
    var out = [];
    var doc = new DOMParser().parseFromString('<div id="__r">' + (html || '') + '</div>', 'text/html');
    var root = doc.getElementById('__r');
    if (!root) return out;

    Array.prototype.forEach.call(root.childNodes, function (n) {
      if (n.nodeType === 3) {
        var t = n.textContent.trim();
        if (t) out.push({ type: 'p', text: t });
        return;
      }
      if (n.nodeType !== 1) return;
      var tag = n.tagName.toLowerCase();

      if (tag === 'p') out.push({ type: 'p', text: n.innerHTML.trim() });
      else if (tag === 'h2' || tag === 'h3') out.push({ type: tag, text: n.innerHTML.trim() });
      else if (tag === 'ul' || tag === 'ol') {
        out.push({
          type: tag,
          items: Array.prototype.map.call(n.querySelectorAll('li'), function (li) { return li.innerHTML.trim(); })
        });
      } else if (tag === 'figure') {
        var img = n.querySelector('img');
        var cap = n.querySelector('figcaption');
        out.push({
          type: 'img',
          src: img ? img.getAttribute('src') || '' : '',
          alt: img ? img.getAttribute('alt') || '' : '',
          caption: cap ? cap.innerHTML.trim() : '',
          size: /post-img--md/.test(n.className) ? 'md' : ''
        });
      } else if (tag === 'img') {
        out.push({ type: 'img', src: n.getAttribute('src') || '', alt: n.getAttribute('alt') || '', caption: '', size: '' });
      } else {
        /* أي شيء غير معروف يُحفظ كما هو فلا يضيع */
        out.push({ type: 'html', html: n.outerHTML });
      }
    });
    return out;
  }

  /* ---------- تحويل البلوكات إلى HTML ---------- */
  var escAttr = function (s) { return String(s || '').replace(/"/g, '&quot;'); };

  function toHtml() {
    return blocks.map(function (b) {
      if (b.type === 'p') return b.text.trim() ? '<p>' + b.text.trim() + '</p>' : '';
      if (b.type === 'h2' || b.type === 'h3') {
        return b.text.trim() ? '<' + b.type + '>' + b.text.trim() + '</' + b.type + '>' : '';
      }
      if (b.type === 'ul' || b.type === 'ol') {
        var items = (b.items || []).filter(function (i) { return i.trim(); });
        if (!items.length) return '';
        return '<' + b.type + '>\n' + items.map(function (i) { return '  <li>' + i.trim() + '</li>'; }).join('\n') + '\n</' + b.type + '>';
      }
      if (b.type === 'img') {
        if (!b.src) return '';
        return '<figure class="post-img' + (b.size === 'md' ? ' post-img--md' : '') + '">' +
          '<img src="' + escAttr(b.src) + '" alt="' + escAttr(b.alt) + '" loading="lazy">' +
          (b.caption.trim() ? '<figcaption>' + b.caption.trim() + '</figcaption>' : '') +
          '</figure>';
      }
      if (b.type === 'html') return b.html;
      return '';
    }).filter(Boolean).join('\n\n');
  }

  function sync() { ta.value = toHtml(); }

  /* ---------- بناء الواجهة ---------- */
  var el = function (tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  };

  function insertRow(index) {
    var row = el('div', 'ins');
    var plus = el('button', 'ins__btn', '+');
    plus.type = 'button';
    plus.title = 'إضافة هنا';
    var menu = el('div', 'ins__menu');

    [['p', 'فقرة'], ['h2', 'عنوان'], ['h3', 'عنوان فرعي'], ['ul', 'قائمة'], ['img', 'صورة']].forEach(function (o) {
      var b = el('button', 'ins__opt', o[1]);
      b.type = 'button';
      b.addEventListener('click', function () { addBlock(o[0], index); });
      menu.appendChild(b);
    });

    plus.addEventListener('click', function () { row.classList.toggle('open'); });
    row.appendChild(plus);
    row.appendChild(menu);
    return row;
  }

  function blockCard(b, i) {
    var card = el('div', 'blk blk--' + b.type);

    /* الشريط العلوي */
    var bar = el('div', 'blk__bar');
    bar.appendChild(el('span', 'blk__label', LABELS[b.type] || b.type));

    var acts = el('div', 'blk__acts');
    function act(label, title, fn, cls) {
      var btn = el('button', 'blk__act ' + (cls || ''), label);
      btn.type = 'button';
      btn.title = title;
      btn.addEventListener('click', fn);
      return btn;
    }
    if (i > 0) acts.appendChild(act('▲', 'تحريك لأعلى', function () { move(i, -1); }));
    if (i < blocks.length - 1) acts.appendChild(act('▼', 'تحريك لأسفل', function () { move(i, 1); }));
    acts.appendChild(act('✕', 'حذف هذا الجزء', function () {
      if (confirm('حذف «' + (LABELS[b.type] || b.type) + '» من المقال؟')) { blocks.splice(i, 1); render(); }
    }, 'blk__act--del'));
    bar.appendChild(acts);
    card.appendChild(bar);

    /* المحتوى */
    var body = el('div', 'blk__body');

    if (b.type === 'p' || b.type === 'h2' || b.type === 'h3') {
      var t = el('textarea', 'blk__ta');
      t.value = b.text;
      t.rows = b.type === 'p' ? 3 : 1;
      t.placeholder = b.type === 'p' ? 'اكتب الفقرة...' : 'اكتب العنوان...';
      t.addEventListener('input', function () { b.text = t.value; sync(); });
      body.appendChild(t);

      var bold = el('button', 'blk__mini', 'غامق');
      bold.type = 'button';
      bold.addEventListener('click', function () {
        var s = t.selectionStart, e = t.selectionEnd;
        if (s === e) return;
        t.value = t.value.slice(0, s) + '<strong>' + t.value.slice(s, e) + '</strong>' + t.value.slice(e);
        b.text = t.value; sync(); t.focus();
      });
      body.appendChild(bold);

    } else if (b.type === 'ul' || b.type === 'ol') {
      var l = el('textarea', 'blk__ta');
      l.value = (b.items || []).join('\n');
      l.rows = Math.max(3, (b.items || []).length);
      l.placeholder = 'بند في كل سطر';
      l.addEventListener('input', function () { b.items = l.value.split('\n'); sync(); });
      body.appendChild(l);
      body.appendChild(el('span', 'blk__hint', 'اكتب كل بند في سطر مستقل'));

      var sw = el('button', 'blk__mini', b.type === 'ul' ? 'حوّل لقائمة مرقمة' : 'حوّل لقائمة نقطية');
      sw.type = 'button';
      sw.addEventListener('click', function () { b.type = b.type === 'ul' ? 'ol' : 'ul'; render(); });
      body.appendChild(sw);

    } else if (b.type === 'img') {
      var wrap = el('div', 'blk__img');
      if (b.src) {
        var im = el('img');
        im.src = b.src;
        wrap.appendChild(im);
      } else {
        wrap.appendChild(el('div', 'blk__empty', 'لم تُختَر صورة بعد'));
      }
      body.appendChild(wrap);

      var row = el('div', 'blk__row');
      var pick = el('button', 'btn btn--g', b.src ? 'تغيير الصورة' : 'اختر صورة');
      pick.type = 'button';
      pick.addEventListener('click', function () { openPicker(function (url) { b.src = url; render(); }); });
      row.appendChild(pick);

      var sizeSel = el('select', 'blk__sel');
      [['', 'عرض كامل'], ['md', 'متوسط (وسط الصفحة)']].forEach(function (o) {
        var op = document.createElement('option');
        op.value = o[0]; op.textContent = o[1];
        if (b.size === o[0]) op.selected = true;
        sizeSel.appendChild(op);
      });
      sizeSel.addEventListener('change', function () { b.size = sizeSel.value; sync(); });
      row.appendChild(sizeSel);
      body.appendChild(row);

      var cap = el('input', 'blk__cap');
      cap.type = 'text';
      cap.value = b.caption;
      cap.placeholder = 'تعليق تحت الصورة (اختياري)';
      cap.addEventListener('input', function () { b.caption = cap.value; sync(); });
      body.appendChild(cap);

    } else {
      var h = el('textarea', 'blk__ta');
      h.value = b.html;
      h.rows = 4;
      h.addEventListener('input', function () { b.html = h.value; sync(); });
      body.appendChild(h);
      body.appendChild(el('span', 'blk__hint', 'جزء غير معروف — محفوظ كما هو'));
    }

    card.appendChild(body);
    return card;
  }

  function move(i, dir) {
    var j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    var tmp = blocks[i];
    blocks[i] = blocks[j];
    blocks[j] = tmp;
    render();
  }

  function addBlock(type, index) {
    var b = { type: type, text: '', items: [''], src: '', alt: '', caption: '', size: '' };
    blocks.splice(index, 0, b);
    render();
    if (type === 'img') {
      openPicker(function (url) { b.src = url; render(); });
    } else {
      var cards = host.querySelectorAll('.blk');
      var t = cards[index] && cards[index].querySelector('textarea');
      if (t) t.focus();
    }
  }

  function render() {
    host.innerHTML = '';
    if (!blocks.length) {
      host.appendChild(el('p', 'blk__none', 'المقال فارغ — اضغط + بالأسفل لإضافة أول فقرة.'));
    }
    blocks.forEach(function (b, i) {
      host.appendChild(insertRow(i));
      host.appendChild(blockCard(b, i));
    });
    host.appendChild(insertRow(blocks.length));
    sync();
  }

  /* ---------- نافذة اختيار الصورة ---------- */
  var picker, onPick;

  function buildPicker() {
    picker = el('div', 'pick');
    picker.innerHTML =
      '<div class="pick__box">' +
      '  <div class="pick__head"><b>اختر صورة</b><button type="button" class="pick__x">✕</button></div>' +
      '  <div class="pick__up">' +
      '    <label class="btn btn--g">رفع صورة جديدة<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden></label>' +
      '    <span class="pick__status"></span>' +
      '  </div>' +
      '  <div class="pick__grid"></div>' +
      '</div>';
    document.body.appendChild(picker);

    picker.querySelector('.pick__x').addEventListener('click', closePicker);
    picker.addEventListener('click', function (e) { if (e.target === picker) closePicker(); });

    picker.querySelector('input[type=file]').addEventListener('change', function (e) {
      var files = e.target.files;
      if (!files || !files.length) return;
      var fd = new FormData();
      for (var i = 0; i < files.length; i++) fd.append('files', files[i]);
      var st = picker.querySelector('.pick__status');
      st.textContent = 'جارٍ الرفع...';
      fetch('/admin/media/upload', { method: 'POST', body: fd, credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var errs = [];
          (d.items || []).forEach(function (it) {
            if (it.error) { errs.push(it.error); return; }
            media.unshift({ key: it.key, filename: it.name });
          });
          e.target.value = '';
          st.textContent = errs.length ? errs.join(' | ') : 'تم الرفع ✓';
          fillGrid();
        })
        .catch(function () { st.textContent = 'تعذّر الرفع.'; });
    });
  }

  function fillGrid() {
    var grid = picker.querySelector('.pick__grid');
    grid.innerHTML = '';
    if (!media.length) {
      grid.appendChild(el('p', 'pick__none', 'لا توجد صور — ارفع صورة من الأعلى.'));
      return;
    }
    media.forEach(function (m) {
      var url = '/media/' + m.key;
      var it = el('button', 'pick__item');
      it.type = 'button';
      it.innerHTML = '<img src="' + url + '" alt="" loading="lazy"><span>' + (m.filename || '') + '</span>';
      it.addEventListener('click', function () {
        if (onPick) onPick(url);
        closePicker();
      });
      grid.appendChild(it);
    });
  }

  function openPicker(cb) {
    onPick = cb;
    if (!picker) buildPicker();
    fillGrid();
    picker.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closePicker() {
    if (picker) picker.classList.remove('open');
    document.body.style.overflow = '';
    onPick = null;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && picker && picker.classList.contains('open')) closePicker();
  });

  /* ---------- التبديل إلى تحرير الكود ---------- */
  var toggle = document.getElementById('htmlToggle');
  var htmlWrap = document.getElementById('htmlWrap');
  if (toggle && htmlWrap) {
    toggle.addEventListener('click', function () {
      var showHtml = htmlWrap.hidden;
      htmlWrap.hidden = !showHtml;
      host.hidden = showHtml;
      document.getElementById('addBar').hidden = showHtml;
      toggle.textContent = showHtml ? '⬅ العودة للمحرر' : '⟨⟩ تحرير الكود';
      /* عند الرجوع من الكود، أعد قراءة ما كتبه المستخدم */
      if (!showHtml) { blocks = parse(ta.value); render(); }
    });
  }

  /* ---------- أزرار الإضافة السفلية ---------- */
  var addBar = document.getElementById('addBar');
  if (addBar) {
    addBar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-add]');
      if (!b) return;
      e.preventDefault();
      addBlock(b.dataset.add, blocks.length);
    });
  }

  /* ---------- التشغيل ---------- */
  blocks = parse(ta.value);
  render();
  htmlWrap.hidden = true;        // أخفِ مربع الكود بعد نجاح التحميل
  host.hidden = false;
  if (addBar) addBar.hidden = false;

  /* تأكيد التحويل قبل الإرسال */
  var form = ta.closest('form');
  if (form) form.addEventListener('submit', sync);
})();
