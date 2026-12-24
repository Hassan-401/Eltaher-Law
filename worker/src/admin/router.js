/* موجّه لوحة التحكم */

import { icons } from '../render/icons.js';
import { esc } from '../render/layout.js';
import { bumpRev } from '../db.js';
import {
  adminLayout, field, area, select, iconSelect, listField, textListField,
  pairListField, saveBar, okMsg, errMsg, ICON_LABELS
} from './views.js';
import {
  hasAdmin, createAdmin, verifyPassword, createSession, getUser, destroySession,
  changePassword, sessionCookie, clearCookie, sameOrigin
} from './auth.js';

/* ---------------- أدوات ---------------- */
const html = (body, status = 200, headers = {}) =>
  new Response(body, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers }
  });

const redirect = (to, headers = {}) => new Response(null, { status: 302, headers: { Location: to, ...headers } });

/* بنود قائمة من سطر واحد */
const getList = (fd, name) => fd.getAll(name).map((v) => String(v).trim()).filter(Boolean);

/* بنود من حقلين */
function getPairs(fd, name, keyA = 't', keyB = 'd') {
  const a = fd.getAll(`${name}__${keyA}`);
  const b = fd.getAll(`${name}__${keyB}`);
  const out = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const va = String(a[i] ?? '').trim();
    const vb = String(b[i] ?? '').trim();
    if (va || vb) out.push({ [keyA]: va, [keyB]: vb });
  }
  return out;
}

const str = (fd, name) => String(fd.get(name) ?? '').trim();

async function setBlock(env, key, value) {
  await env.DB.prepare(
    'INSERT INTO blocks (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
  ).bind(key, typeof value === 'string' ? value : JSON.stringify(value)).run();
}

async function setSetting(env, key, value) {
  await env.DB.prepare(
    'INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value'
  ).bind(key, String(value ?? '')).run();
}

/* ---------- رفع الصور إلى R2 ---------- */
const ALLOWED_IMAGES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
};
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

async function storeImage(env, file, folder) {
  if (!env.MEDIA) return { error: 'مخزن الصور غير مفعّل.' };

  const ext = ALLOWED_IMAGES[file.type];
  if (!ext) return { error: 'نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WebP أو GIF.' };
  if (file.size > MAX_IMAGE_BYTES) {
    return { error: `حجم الصورة ${(file.size / 1048576).toFixed(1)} ميجابايت — الحد الأقصى 5 ميجابايت.` };
  }

  const rand = crypto.randomUUID().slice(0, 8);
  const key = `${folder}/${Date.now()}-${rand}.${ext}`;

  await env.MEDIA.put(key, file.stream(), {
    httpMetadata: { contentType: file.type, cacheControl: 'public, max-age=31536000, immutable' }
  });

  await env.DB.prepare(
    'INSERT OR REPLACE INTO media (key, filename, mime, size, created_at) VALUES (?,?,?,?,?)'
  )
    .bind(key, String(file.name || '').slice(0, 200), file.type, file.size, new Date().toISOString())
    .run();

  return { url: '/media/' + key };
}

/* بطاقة صورة داخل مكتبة الإدراج */
function mediaThumb(key, filename = '') {
  const url = '/media/' + key;
  return `<div class="mcard mcard--pick" data-url="${esc(url)}" data-key="${esc(key)}">
    <img src="${esc(url)}" alt="" loading="lazy">
    <div class="mcard__b">
      <small>${esc(filename || key.split('/').pop())}</small>
      <div class="mcard__acts">
        <button type="button" class="btn btn--g js-insert">إدراج هنا</button>
        <button type="button" class="btn btn--d js-delimg">حذف</button>
      </div>
    </div>
  </div>`;
}

const slugify = (s) =>
  String(s).trim().toLowerCase().replace(/[^a-z0-9\u0600-\u06FF-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

/* ---------------- الموجّه ---------------- */
export async function handleAdmin(request, env, url, data) {
  const path = url.pathname.replace(/\/+$/, '') || '/admin';
  const method = request.method;
  const flash = url.searchParams.get('ok');
  const msg = flash ? okMsg(decodeURIComponent(flash)) : '';

  if (method === 'POST' && !sameOrigin(request)) {
    return html(adminLayout({ title: 'خطأ', content: errMsg('طلب غير صالح.') }), 403);
  }

  const installed = await hasAdmin(env);

  /* ---------- أول تشغيل: إنشاء حساب ---------- */
  if (!installed) {
    if (path === '/admin/setup' && method === 'POST') {
      const fd = await request.formData();
      const username = str(fd, 'username') || 'admin';
      const p1 = String(fd.get('password') ?? '');
      const p2 = String(fd.get('password2') ?? '');
      if (p1.length < 8) return html(setupPage('كلمة المرور يجب ألا تقل عن 8 أحرف.'));
      if (p1 !== p2) return html(setupPage('كلمتا المرور غير متطابقتين.'));
      const id = await createAdmin(env, username, p1);
      const { token, maxAge } = await createSession(env, id);
      return redirect('/admin?ok=' + encodeURIComponent('تم إنشاء حسابك بنجاح. أهلًا بك!'), {
        'Set-Cookie': sessionCookie(token, maxAge)
      });
    }
    return html(setupPage());
  }

  /* ---------- تسجيل الدخول ---------- */
  if (path === '/admin/login') {
    if (method === 'POST') {
      const fd = await request.formData();
      const username = str(fd, 'username');
      const password = String(fd.get('password') ?? '');
      const row = await env.DB.prepare('SELECT id, password_hash FROM admin_users WHERE username = ?')
        .bind(username)
        .first();
      const ok = row && (await verifyPassword(password, row.password_hash));
      if (!ok) return html(loginPage('اسم المستخدم أو كلمة المرور غير صحيحة.'), 401);
      const { token, maxAge } = await createSession(env, row.id);
      return redirect('/admin', { 'Set-Cookie': sessionCookie(token, maxAge) });
    }
    return html(loginPage());
  }

  /* ---------- من هنا: لازم تسجيل دخول ---------- */
  const user = await getUser(env, request);
  if (!user) return redirect('/admin/login');

  if (path === '/admin/logout') {
    await destroySession(env, request);
    return redirect('/admin/login', { 'Set-Cookie': clearCookie() });
  }

  const page = (title, content, active) => html(adminLayout({ title, user, content, active, msg }));

  /* ================= الرئيسية ================= */
  if (path === '/admin') {
    const counts = await env.DB.batch([
      env.DB.prepare('SELECT COUNT(*) n FROM services'),
      env.DB.prepare('SELECT COUNT(*) n FROM articles'),
      env.DB.prepare('SELECT COUNT(*) n FROM groups')
    ]);
    const tiles = [
      ['/admin/settings', '⚙️', 'بيانات المكتب', 'الاسم، التليفونات، العنوان، المواعيد، البريد والخريطة'],
      ['/admin/home', '✨', 'الصفحة الرئيسية', 'العنوان الكبير، النبذة، والأرقام المعروضة'],
      ['/admin/pages', '📄', 'عن المكتب والأقسام', 'نصوص صفحة «عن المكتب»، لماذا نحن، وآلية العمل'],
      ['/admin/services', '⚖️', `مجالات العمل (${counts[0].results[0].n})`, 'إضافة وتعديل وحذف التخصصات القانونية'],
      ['/admin/groups', '🗂️', `المجموعات (${counts[2].results[0].n})`, 'تقسيم مجالات العمل إلى مجموعات'],
      ['/admin/articles', '📰', `المقالات (${counts[1].results[0].n})`, 'نشر وتعديل مقالات المدونة'],
      ['/admin/password', '🔑', 'كلمة المرور', 'تغيير كلمة مرور الدخول للوحة']
    ]
      .map(
        ([href, ic, t, d]) =>
          `<a class="tile" href="${href}"><span class="ic">${ic}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></a>`
      )
      .join('');

    return page(
      'الرئيسية',
      `<h1 class="page-title">أهلًا ${esc(user.username)} 👋</h1>
       <p class="page-sub">اختر القسم الذي تريد تعديله. أي تغيير تحفظه يظهر على الموقع فورًا.</p>
       <div class="grid">${tiles}</div>`,
      '/admin'
    );
  }

  /* ================= بيانات المكتب ================= */
  if (path === '/admin/settings') {
    if (method === 'POST') {
      const fd = await request.formData();
      const keys = ['fullName','shortName','tagline','phone1','phone2','whatsapp','email',
        'address','addressStreet','addressCity','addressRegion','mapUrl','mapEmbed',
        'hours','hoursShort','opensHour','closesHour','experience','metaDescription',
        'branch2_name','branch2_address','branch2_phone','branch2_hours',
        'branch2_map_url','branch2_map_embed'];
      for (const k of keys) await setSetting(env, k, str(fd, k));
      await setSetting(env, 'branch2_enabled', str(fd, 'branch2_enabled') === '1' ? '1' : '0');
      await bumpRev(env);
      return redirect('/admin/settings?ok=' + encodeURIComponent('تم حفظ بيانات المكتب.'));
    }
    const s = data.site;
    return page(
      'بيانات المكتب',
      `<h1 class="page-title">بيانات المكتب</h1>
       <p class="page-sub">هذه البيانات تظهر في كل صفحات الموقع: الهيدر، الفوتر، أزرار الاتصال وصفحة التواصل.</p>
       <form method="post">
        <div class="card">
          <h2>الاسم</h2><p class="sub">كما يظهر في عنوان الموقع والفوتر</p>
          ${field('fullName', 'الاسم الكامل', s.fullName)}
          <div class="row">${field('shortName', 'الاسم المختصر', s.shortName, { hint: 'يظهر في الهيدر' })}
          ${field('tagline', 'الوصف تحت الاسم', s.tagline)}</div>
        </div>

        <div class="card">
          <h2>التواصل</h2><p class="sub">أي تعديل هنا يغيّر كل أزرار الاتصال وواتساب في الموقع</p>
          <div class="row">
            ${field('phone1', 'الهاتف الأساسي', s.phone1, { dir: 'ltr' })}
            ${field('phone2', 'هاتف إضافي', s.phone2, { dir: 'ltr' })}
          </div>
          <div class="row">
            ${field('whatsapp', 'رقم واتساب بصيغة دولية', s.whatsapp, { dir: 'ltr', hint: 'مثال: 201003041170 — بدون + وبدون صفر البداية' })}
            ${field('email', 'البريد الإلكتروني', s.email, { dir: 'ltr' })}
          </div>
        </div>

        <div class="card">
          <h2>العنوان والخريطة</h2>
          ${field('address', 'العنوان الكامل', s.address)}
          <div class="row">
            ${field('addressStreet', 'الشارع / المجاورة', s.addressStreet)}
            ${field('addressCity', 'المدينة', s.addressCity)}
          </div>
          ${field('addressRegion', 'المحافظة', s.addressRegion)}
          ${field('mapUrl', 'رابط الموقع على خرائط جوجل', s.mapUrl, { dir: 'ltr' })}
          ${area('mapEmbed', 'رابط الخريطة المدمجة', s.mapEmbed, { rows: 3, hint: 'رابط iframe الخاص بالخريطة — لا تغيّره إلا إذا تغيّر مقر المكتب' })}
        </div>

        <div class="card">
          <h2>المواعيد والخبرة</h2>
          <div class="row">
            ${field('hours', 'المواعيد (نص كامل)', s.hours)}
            ${field('hoursShort', 'المواعيد (مختصر)', s.hoursShort, { hint: 'يظهر في الفوتر' })}
          </div>
          <div class="row">
            ${field('opensHour', 'ساعة الفتح (24)', s.opensHour, { type: 'number', dir: 'ltr', hint: 'لحساب لافتة «المكتب مفتوح الآن»' })}
            ${field('closesHour', 'ساعة الإغلاق (24)', s.closesHour, { type: 'number', dir: 'ltr' })}
          </div>
          ${field('experience', 'سنوات الخبرة', s.experience, { type: 'number', dir: 'ltr' })}
        </div>

        <div class="card">
          <h2>الفرع الثاني</h2>
          <p class="sub">اختياري — لو فعّلته هيظهر في صفحة «تواصل معنا» بعنوانه وخريطته بجانب المقر الرئيسي</p>
          ${select('branch2_enabled', 'إظهار الفرع الثاني', s.branch2_enabled || '0', [['0', 'مخفي'], ['1', 'ظاهر على الموقع']])}
          ${field('branch2_name', 'اسم الفرع', s.branch2_name || '', { ph: 'مثال: فرع مدينة نصر' })}
          ${field('branch2_address', 'العنوان الكامل', s.branch2_address || '')}
          <div class="row">
            ${field('branch2_phone', 'هاتف الفرع', s.branch2_phone || '', { dir: 'ltr' })}
            ${field('branch2_hours', 'مواعيد الفرع', s.branch2_hours || '')}
          </div>
          ${field('branch2_map_url', 'رابط الفرع على خرائط جوجل', s.branch2_map_url || '', { dir: 'ltr' })}
          ${area('branch2_map_embed', 'رابط الخريطة المدمجة للفرع', s.branch2_map_embed || '', { rows: 3, hint: 'من خرائط جوجل: مشاركة ← تضمين خريطة ← انسخ الرابط الموجود داخل src' })}
        </div>

        <div class="card">
          <h2>وصف الموقع لمحركات البحث</h2>
          ${area('metaDescription', 'الوصف', s.metaDescription, { rows: 3, hint: 'يظهر تحت عنوان الموقع في نتائج جوجل — حوالي 160 حرفًا' })}
        </div>
        ${saveBar()}
       </form>`,
      '/admin/settings'
    );
  }

  /* ================= الصفحة الرئيسية ================= */
  if (path === '/admin/home') {
    if (method === 'POST') {
      const fd = await request.formData();
      await setBlock(env, 'hero', {
        pill: str(fd, 'pill'),
        line1: str(fd, 'line1'),
        line2: str(fd, 'line2'),
        line3: str(fd, 'line3'),
        text: str(fd, 'text')
      });
      const nums = fd.getAll('stat__num');
      const sufs = fd.getAll('stat__suffix');
      const labs = fd.getAll('stat__label');
      const stats = [];
      for (let i = 0; i < labs.length; i++) {
        const label = String(labs[i] ?? '').trim();
        if (!label) continue;
        stats.push({ num: String(nums[i] ?? '').trim(), suffix: String(sufs[i] ?? '').trim(), label });
      }
      await setBlock(env, 'stats', stats);
      await setBlock(env, 'home_about', {
        eyebrow: str(fd, 'ha_eyebrow'),
        title: str(fd, 'ha_title'),
        lead: str(fd, 'ha_lead'),
        checks: getList(fd, 'ha_checks')
      });
      await bumpRev(env);
      return redirect('/admin/home?ok=' + encodeURIComponent('تم حفظ محتوى الصفحة الرئيسية.'));
    }

    const h = data.blocks.hero;
    const ha = data.blocks.home_about;
    const statRows = (data.blocks.stats.length ? data.blocks.stats : [{ num: '', suffix: '', label: '' }])
      .map(
        (st) => `<div class="rep__item"><div>
          <input name="stat__label" value="${esc(st.label)}" placeholder="الوصف — مثال: عامًا من الخبرة">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:.45rem">
            <input name="stat__num" value="${esc(st.num)}" dir="ltr" placeholder="الرقم (اتركه فارغًا = عدد المجالات)">
            <input name="stat__suffix" value="${esc(st.suffix)}" dir="ltr" placeholder="علامة بعد الرقم مثل + أو %">
          </div>
        </div><button type="button" class="x" title="حذف">×</button></div>`
      )
      .join('');
    const statTpl =
      `<div><input name="stat__label" placeholder="الوصف"><div style="display:grid;grid-template-columns:1fr 1fr;gap:.45rem"><input name="stat__num" dir="ltr" placeholder="الرقم"><input name="stat__suffix" dir="ltr" placeholder="+ أو %"></div></div>`;

    return page(
      'الصفحة الرئيسية',
      `<h1 class="page-title">الصفحة الرئيسية</h1>
       <p class="page-sub">العنوان الكبير الذي يراه الزائر أولًا، والأرقام، ونبذة المكتب.</p>
       <form method="post">
        <div class="card">
          <h2>العنوان الرئيسي</h2><p class="sub">الجزء الأول من الموقع فوق صورة المكتب</p>
          ${field('pill', 'الشريط الصغير أعلى العنوان', h.pill)}
          ${field('line1', 'السطر الأول', h.line1)}
          ${field('line2', 'السطر الثاني (يظهر بالذهبي)', h.line2)}
          ${field('line3', 'السطر الثالث', h.line3)}
          ${area('text', 'الفقرة تحت العنوان', h.text, { rows: 3 })}
        </div>

        <div class="card">
          <h2>الأرقام</h2><p class="sub">الشريط الذي يظهر تحت الصورة مباشرة</p>
          <div class="f">
            <div class="rep" id="rep_stats" data-tpl='${statTpl.replace(/'/g, '&#39;')}'>${statRows}</div>
            <button type="button" class="add" data-for="rep_stats">+ إضافة رقم</button>
          </div>
        </div>

        <div class="card">
          <h2>نبذة المكتب في الرئيسية</h2>
          ${field('ha_eyebrow', 'العنوان الصغير', ha.eyebrow)}
          ${field('ha_title', 'العنوان', ha.title, { hint: 'يمكنك إبراز كلمة بالذهبي هكذا: &lt;span class="grad"&gt;الكلمة&lt;/span&gt;' })}
          ${area('ha_lead', 'الفقرة', ha.lead, { rows: 4 })}
          ${listField('ha_checks', 'النقاط المميزة', ha.checks, { ph: 'نقطة مميزة' })}
        </div>
        ${saveBar()}
       </form>`,
      '/admin/home'
    );
  }

  /* ================= عن المكتب والأقسام ================= */
  if (path === '/admin/pages') {
    if (method === 'POST') {
      const fd = await request.formData();
      await setBlock(env, 'about_page', {
        title: str(fd, 'ap_title'),
        sub: str(fd, 'ap_sub'),
        heading: str(fd, 'ap_heading'),
        paragraphs: getList(fd, 'ap_paragraphs')
      });
      const vIcons = fd.getAll('av__icon');
      const vT = fd.getAll('av__t');
      const vD = fd.getAll('av__d');
      const values = [];
      for (let i = 0; i < vT.length; i++) {
        const t = String(vT[i] ?? '').trim();
        if (!t) continue;
        values.push({ icon: String(vIcons[i] ?? 'scales'), t, d: String(vD[i] ?? '').trim() });
      }
      await setBlock(env, 'about_values', values);
      await setBlock(env, 'why_items', getPairs(fd, 'why'));
      await setBlock(env, 'process_steps', getPairs(fd, 'steps'));
      await setBlock(env, 'cta_default', { title: str(fd, 'cta_title'), text: str(fd, 'cta_text') });
      await setBlock(env, 'footer_about', str(fd, 'footer_about'));
      await setBlock(env, 'disclaimer', str(fd, 'disclaimer'));
      await bumpRev(env);
      return redirect('/admin/pages?ok=' + encodeURIComponent('تم حفظ نصوص الصفحات.'));
    }

    const ap = data.blocks.about_page;
    const iconOpts = Object.entries(ICON_LABELS)
      .map(([k, l]) => `<option value="${k}">${esc(l)}</option>`)
      .join('');
    const valRows = (data.blocks.about_values.length ? data.blocks.about_values : [{ icon: 'scales', t: '', d: '' }])
      .map(
        (v) => `<div class="rep__item"><div>
          <input name="av__t" value="${esc(v.t)}" placeholder="العنوان">
          <textarea name="av__d" placeholder="الشرح">${esc(v.d)}</textarea>
          <select name="av__icon">${Object.entries(ICON_LABELS)
            .map(([k, l]) => `<option value="${k}"${k === v.icon ? ' selected' : ''}>${esc(l)}</option>`)
            .join('')}</select>
        </div><button type="button" class="x" title="حذف">×</button></div>`
      )
      .join('');
    const valTpl = `<div><input name="av__t" placeholder="العنوان"><textarea name="av__d" placeholder="الشرح"></textarea><select name="av__icon">${iconOpts}</select></div>`;

    return page(
      'عن المكتب والأقسام',
      `<h1 class="page-title">عن المكتب والأقسام</h1>
       <p class="page-sub">نصوص صفحة «عن المكتب»، وأقسام «لماذا نحن» و«آلية العمل» التي تظهر في أكثر من صفحة.</p>
       <form method="post">
        <div class="card">
          <h2>صفحة عن المكتب</h2>
          ${field('ap_title', 'عنوان الصفحة', ap.title)}
          ${area('ap_sub', 'الوصف تحت العنوان', ap.sub, { rows: 2 })}
          ${field('ap_heading', 'عنوان القسم الداخلي', ap.heading, { hint: 'يمكنك إبراز كلمة بالذهبي: &lt;span class="grad"&gt;الكلمة&lt;/span&gt;' })}
          ${textListField('ap_paragraphs', 'فقرات التعريف بالمكتب', ap.paragraphs, { ph: 'اكتب الفقرة هنا...' })}
        </div>

        <div class="card">
          <h2>مبادئ العمل</h2><p class="sub">تظهر في صفحة «عن المكتب»</p>
          <div class="f">
            <div class="rep" id="rep_av" data-tpl='${valTpl.replace(/'/g, '&#39;')}'>${valRows}</div>
            <button type="button" class="add" data-for="rep_av">+ إضافة مبدأ</button>
          </div>
        </div>

        <div class="card">
          <h2>لماذا نحن</h2><p class="sub">تظهر في الرئيسية وصفحة «عن المكتب»</p>
          ${pairListField('why', 'الأسباب', data.blocks.why_items, { phA: 'العنوان', phB: 'الشرح' })}
        </div>

        <div class="card">
          <h2>آلية العمل</h2><p class="sub">الخطوات المرقّمة</p>
          ${pairListField('steps', 'الخطوات', data.blocks.process_steps, { phA: 'عنوان الخطوة', phB: 'الشرح' })}
        </div>

        <div class="card">
          <h2>شريط الدعوة للتواصل</h2><p class="sub">الشريط الذهبي الذي يظهر أسفل معظم الصفحات</p>
          ${field('cta_title', 'العنوان', data.blocks.cta_default.title)}
          ${area('cta_text', 'النص', data.blocks.cta_default.text, { rows: 2 })}
        </div>

        <div class="card">
          <h2>الفوتر</h2>
          ${area('footer_about', 'نبذة المكتب في الفوتر', data.blocks.footer_about, { rows: 2 })}
          ${area('disclaimer', 'التنويه القانوني', data.blocks.disclaimer, { rows: 2 })}
        </div>
        ${saveBar()}
       </form>`,
      '/admin/pages'
    );
  }

  /* ================= المجموعات ================= */
  if (path === '/admin/groups') {
    if (method === 'POST') {
      const fd = await request.formData();
      const ids = fd.getAll('g__id');
      const titles = fd.getAll('g__title');
      const subs = fd.getAll('g__sub');
      const gicons = fd.getAll('g__icon');
      for (let i = 0; i < ids.length; i++) {
        await env.DB.prepare('UPDATE groups SET title=?, sub=?, icon=?, sort=? WHERE id=?')
          .bind(String(titles[i] ?? ''), String(subs[i] ?? ''), String(gicons[i] ?? 'scales'), i, Number(ids[i]))
          .run();
      }
      await bumpRev(env);
      return redirect('/admin/groups?ok=' + encodeURIComponent('تم حفظ المجموعات.'));
    }

    const rows = data.groups
      .map(
        (g) => `<div class="card">
        <input type="hidden" name="g__id" value="${g.id}">
        <h2>${esc(g.title)}</h2>
        <p class="sub">${g.slugs.length} تخصص داخل هذه المجموعة</p>
        ${field('g__title', 'اسم المجموعة', g.title)}
        ${field('g__sub', 'الوصف المختصر', g.sub)}
        ${select('g__icon', 'الأيقونة', g.icon, Object.entries(ICON_LABELS))}
      </div>`
      )
      .join('');

    return page(
      'المجموعات',
      `<h1 class="page-title">مجموعات مجالات العمل</h1>
       <p class="page-sub">المجالات مقسّمة إلى مجموعات. لتغيير مجموعة تخصص معيّن، افتح التخصص نفسه من «مجالات العمل».</p>
       <form method="post">${rows}${saveBar()}</form>`,
      '/admin/groups'
    );
  }

  /* ================= مجالات العمل ================= */
  if (path === '/admin/services') {
    const list = await env.DB.prepare(
      'SELECT id, slug, nav_title, group_key, sort, published FROM services ORDER BY sort ASC, id ASC'
    ).all();
    const gTitle = Object.fromEntries(data.groups.map((g) => [g.key, g.title]));

    const rows = list.results
      .map(
        (s) => `<tr>
        <td><b>${esc(s.nav_title)}</b><br><small style="color:#6b7280" dir="ltr">${esc(s.slug)}</small></td>
        <td>${esc(gTitle[s.group_key] || '—')}</td>
        <td>${s.published ? '<span class="pill pill--on">منشور</span>' : '<span class="pill pill--off">مخفي</span>'}</td>
        <td class="acts">
          <a href="/admin/services/edit?slug=${encodeURIComponent(s.slug)}">تعديل</a>
          <a href="/services/${encodeURIComponent(s.slug)}" target="_blank">عرض</a>
          <form method="post" action="/admin/services/delete" style="display:inline"
                data-confirm="هل أنت متأكد من حذف «${esc(s.nav_title)}»؟ لا يمكن التراجع.">
            <input type="hidden" name="slug" value="${esc(s.slug)}">
            <button class="del" type="submit">حذف</button>
          </form>
        </td>
      </tr>`
      )
      .join('');

    return page(
      'مجالات العمل',
      `<h1 class="page-title">مجالات العمل</h1>
       <p class="page-sub">${list.results.length} تخصصًا. الترتيب هنا هو نفس ترتيب ظهورها في الموقع.</p>
       <p><a class="btn btn--g" href="/admin/services/new">+ إضافة مجال جديد</a></p>
       <table class="tbl">
        <tr><th>المجال</th><th>المجموعة</th><th>الحالة</th><th>إجراءات</th></tr>
        ${rows}
       </table>`,
      '/admin/services'
    );
  }

  if (path === '/admin/services/delete' && method === 'POST') {
    const fd = await request.formData();
    await env.DB.prepare('DELETE FROM services WHERE slug = ?').bind(str(fd, 'slug')).run();
    await bumpRev(env);
    return redirect('/admin/services?ok=' + encodeURIComponent('تم حذف المجال.'));
  }

  if (path === '/admin/services/new' || path === '/admin/services/edit') {
    const isNew = path === '/admin/services/new';
    let s = {
      slug: '', group_key: data.groups[0]?.key || '', icon: 'scales', title: '', nav_title: '',
      short: '', tagline: '', intro: [], offer: [], when_list: [], docs: [], faq: [], related: [],
      sort: 999, published: 1, seo_title: '', seo_description: ''
    };
    if (!isNew) {
      const slug = url.searchParams.get('slug') || '';
      const found = data.services.find((x) => x.slug === slug);
      if (!found) return page('غير موجود', errMsg('هذا المجال غير موجود.'), '/admin/services');
      s = found;
    }

    const others = data.services.filter((x) => x.slug !== s.slug);
    const relSelect = (idx) =>
      select(
        `related${idx}`,
        `مجال ذو صلة ${idx + 1}`,
        s.related[idx] || '',
        [['', '— بدون —'], ...others.map((o) => [o.slug, o.nav_title])]
      );

    return page(
      isNew ? 'مجال جديد' : 'تعديل مجال',
      `<h1 class="page-title">${isNew ? 'إضافة مجال جديد' : 'تعديل: ' + esc(s.nav_title)}</h1>
       <p class="page-sub">كل ما تكتبه هنا يظهر في صفحة هذا المجال على الموقع.</p>
       <form method="post" action="/admin/services/save">
        <input type="hidden" name="original_slug" value="${esc(isNew ? '' : s.slug)}">

        <div class="card">
          <h2>الأساسيات</h2>
          ${field('nav_title', 'الاسم المختصر', s.nav_title, { hint: 'يظهر في القوائم والبطاقات — مثال: الجنايات' })}
          ${field('title', 'العنوان الكامل', s.title, { hint: 'يظهر كعنوان الصفحة — مثال: قضايا الجنايات' })}
          ${field('slug', 'الرابط', s.slug, { dir: 'ltr', hint: 'بالإنجليزي بدون مسافات — مثال: ganayat. تغييره يغيّر رابط الصفحة.' })}
          ${field('tagline', 'الجملة التعريفية', s.tagline, { hint: 'سطر قصير يظهر تحت العنوان وفي القائمة المنسدلة' })}
          ${area('short', 'الوصف المختصر', s.short, { rows: 3, hint: 'يظهر في بطاقة المجال وفي نتائج البحث' })}
          <div class="row">
            ${select('group_key', 'المجموعة', s.group_key, data.groups.map((g) => [g.key, g.title]))}
            ${iconSelect('icon', 'الأيقونة', s.icon)}
          </div>
          <div class="row">
            ${field('sort', 'ترتيب الظهور', String(s.sort), { type: 'number', dir: 'ltr', hint: 'الأصغر يظهر أولًا' })}
            ${select('published', 'الحالة', String(s.published), [['1', 'منشور'], ['0', 'مخفي']])}
          </div>
        </div>

        <div class="card">
          <h2>المقدمة</h2><p class="sub">الفقرات التي تفتح بها الصفحة</p>
          ${textListField('intro', 'الفقرات', s.intro, { ph: 'اكتب الفقرة...' })}
        </div>

        <div class="card">
          <h2>ما نقدّمه في هذا المجال</h2>
          ${pairListField('offer', 'الخدمات', s.offer, { phA: 'اسم الخدمة', phB: 'شرح الخدمة' })}
        </div>

        <div class="card">
          <h2>متى تحتاج محاميًا؟</h2>
          ${listField('when_list', 'الحالات', s.when_list, { ph: 'مثال: فور استلامك إنذارًا رسميًا' })}
        </div>

        <div class="card">
          <h2>المستندات المطلوبة</h2>
          ${listField('docs', 'المستندات', s.docs, { ph: 'مثال: صورة بطاقة الرقم القومي' })}
        </div>

        <div class="card">
          <h2>الأسئلة الشائعة</h2>
          ${pairListField('faq', 'الأسئلة', s.faq, { phA: 'السؤال', phB: 'الإجابة', keyA: 'q', keyB: 'a' })}
        </div>

        <div class="card">
          <h2>مجالات ذات صلة</h2><p class="sub">تظهر أسفل الصفحة لتوجيه الزائر</p>
          <div class="row">${relSelect(0)}${relSelect(1)}</div>
          ${relSelect(2)}
        </div>

        <div class="card">
          <h2>SEO — الظهور في جوجل</h2>
          <p class="sub">اتركهما فارغين لاستخدام العنوان والوصف التلقائيين</p>
          ${field('seo_title', 'عنوان الصفحة في جوجل', s.seo_title || '', { hint: 'الأفضل ألا يزيد عن 60 حرفًا' })}
          ${area('seo_description', 'الوصف في نتائج البحث', s.seo_description || '', { rows: 3, hint: 'الأفضل ألا يزيد عن 160 حرفًا' })}
        </div>

        ${saveBar(`<a class="btn btn--o" href="/admin/services">رجوع بدون حفظ</a>`)}
       </form>`,
      '/admin/services'
    );
  }

  if (path === '/admin/services/save' && method === 'POST') {
    const fd = await request.formData();
    const originalSlug = str(fd, 'original_slug');
    const slug = slugify(str(fd, 'slug') || str(fd, 'nav_title'));
    if (!slug) return page('خطأ', errMsg('الرابط مطلوب.'), '/admin/services');

    const related = [0, 1, 2].map((i) => str(fd, `related${i}`)).filter(Boolean);
    const vals = {
      slug,
      group_key: str(fd, 'group_key'),
      icon: str(fd, 'icon') || 'scales',
      title: str(fd, 'title'),
      nav_title: str(fd, 'nav_title'),
      short: str(fd, 'short'),
      tagline: str(fd, 'tagline'),
      intro: JSON.stringify(getList(fd, 'intro')),
      offer: JSON.stringify(getPairs(fd, 'offer')),
      when_list: JSON.stringify(getList(fd, 'when_list')),
      docs: JSON.stringify(getList(fd, 'docs')),
      faq: JSON.stringify(getPairs(fd, 'faq', 'q', 'a')),
      related: JSON.stringify(related),
      sort: Number(str(fd, 'sort')) || 0,
      published: str(fd, 'published') === '1' ? 1 : 0,
      seo_title: str(fd, 'seo_title'),
      seo_description: str(fd, 'seo_description')
    };

    try {
      if (originalSlug) {
        await env.DB.prepare(
          `UPDATE services SET slug=?, group_key=?, icon=?, title=?, nav_title=?, short=?, tagline=?,
             intro=?, offer=?, when_list=?, docs=?, faq=?, related=?, sort=?, published=?,
             seo_title=?, seo_description=?
           WHERE slug=?`
        )
          .bind(...Object.values(vals), originalSlug)
          .run();
      } else {
        await env.DB.prepare(
          `INSERT INTO services (slug,group_key,icon,title,nav_title,short,tagline,intro,offer,when_list,docs,faq,related,sort,published,seo_title,seo_description)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
        )
          .bind(...Object.values(vals))
          .run();
      }
    } catch (e) {
      return page('خطأ', errMsg('تعذّر الحفظ — تأكد أن الرابط غير مستخدم في مجال آخر. (' + e.message + ')'), '/admin/services');
    }

    await bumpRev(env);
    return redirect('/admin/services?ok=' + encodeURIComponent('تم حفظ المجال.'));
  }

  /* ================= المقالات ================= */
  if (path === '/admin/articles') {
    const list = await env.DB.prepare(
      'SELECT id, slug, title, category, date, published FROM articles ORDER BY date DESC, id DESC'
    ).all();

    const rows = list.results
      .map(
        (a) => `<tr>
        <td><b>${esc(a.title)}</b><br><small style="color:#6b7280" dir="ltr">${esc(a.slug)}</small></td>
        <td>${esc(a.category)}</td>
        <td dir="ltr">${esc(a.date)}</td>
        <td>${a.published ? '<span class="pill pill--on">منشور</span>' : '<span class="pill pill--off">مسودة</span>'}</td>
        <td class="acts">
          <a href="/admin/articles/edit?slug=${encodeURIComponent(a.slug)}">تعديل</a>
          <a href="/articles/${encodeURIComponent(a.slug)}" target="_blank">عرض</a>
          <form method="post" action="/admin/articles/delete" style="display:inline"
                data-confirm="هل أنت متأكد من حذف «${esc(a.title)}»؟">
            <input type="hidden" name="slug" value="${esc(a.slug)}">
            <button class="del" type="submit">حذف</button>
          </form>
        </td>
      </tr>`
      )
      .join('');

    return page(
      'المقالات',
      `<h1 class="page-title">المقالات</h1>
       <p class="page-sub">${list.results.length} مقالًا. المقالات المنشورة تظهر في صفحة المدونة وفي الصفحة الرئيسية.</p>
       <p><a class="btn btn--g" href="/admin/articles/new">+ كتابة مقال جديد</a></p>
       <table class="tbl">
        <tr><th>المقال</th><th>التصنيف</th><th>التاريخ</th><th>الحالة</th><th>إجراءات</th></tr>
        ${rows}
       </table>`,
      '/admin/articles'
    );
  }

  if (path === '/admin/articles/delete' && method === 'POST') {
    const fd = await request.formData();
    await env.DB.prepare('DELETE FROM articles WHERE slug = ?').bind(str(fd, 'slug')).run();
    await bumpRev(env);
    return redirect('/admin/articles?ok=' + encodeURIComponent('تم حذف المقال.'));
  }

  if (path === '/admin/articles/new' || path === '/admin/articles/edit') {
    const isNew = path === '/admin/articles/new';
    let a = {
      slug: '', title: '', excerpt: '', category: '', service_slug: '',
      date: new Date().toISOString().slice(0, 10), body: '', published: 1,
      seo_title: '', seo_description: '', cover: ''
    };
    if (!isNew) {
      const slug = url.searchParams.get('slug') || '';
      const row = await env.DB.prepare('SELECT * FROM articles WHERE slug = ?').bind(slug).first();
      if (!row) return page('غير موجود', errMsg('هذا المقال غير موجود.'), '/admin/articles');
      a = row;
    }

    const cats = [...new Set(data.articles.map((x) => x.category).filter(Boolean))];

    /* مكتبة الصور المتاحة للإدراج */
    const lib = await env.DB.prepare('SELECT key, filename FROM media ORDER BY created_at DESC LIMIT 60').all();
    const mediaCards = lib.results.length
      ? lib.results.map((m) => mediaThumb(m.key, m.filename)).join('')
      : '<p class="sub" id="mediaEmpty">لا توجد صور بعد — ارفع صورة من الأعلى.</p>';

    return page(
      isNew ? 'مقال جديد' : 'تعديل مقال',
      `<h1 class="page-title">${isNew ? 'كتابة مقال جديد' : 'تعديل: ' + esc(a.title)}</h1>
       <form method="post" action="/admin/articles/save" enctype="multipart/form-data">
        <input type="hidden" name="original_slug" value="${esc(isNew ? '' : a.slug)}">
        <input type="hidden" name="cover_current" value="${esc(a.cover || '')}">

        <div class="card">
          ${field('title', 'عنوان المقال', a.title)}
          ${field('slug', 'الرابط', a.slug, { dir: 'ltr', hint: 'بالإنجليزي بدون مسافات. اتركه فارغًا ليُولَّد تلقائيًا.' })}
          ${area('excerpt', 'المقدمة المختصرة', a.excerpt, { rows: 3, hint: 'سطران يظهران في بطاقة المقال وفي أول الصفحة' })}
          <div class="row">
            ${field('category', 'التصنيف', a.category, { hint: cats.length ? 'التصنيفات الحالية: ' + cats.join('، ') : '' })}
            ${select('service_slug', 'المجال المرتبط', a.service_slug, [['', '— بدون —'], ...data.services.map((s) => [s.slug, s.nav_title])])}
          </div>
          <div class="row">
            ${field('date', 'تاريخ النشر', a.date, { type: 'date', dir: 'ltr' })}
            ${select('published', 'الحالة', String(a.published), [['1', 'منشور'], ['0', 'مسودة']])}
          </div>
        </div>

        <div class="card">
          <h2>صورة المقال</h2>
          <p class="sub">تظهر في بطاقة المقال وأعلى صفحته، وعند مشاركة الرابط على واتساب وفيسبوك</p>
          ${
            a.cover
              ? `<div class="cover-prev">
                   <img src="${esc(a.cover)}" alt="">
                   <label class="cover-del"><input type="checkbox" name="cover_remove" value="1"> حذف الصورة الحالية</label>
                 </div>`
              : '<p class="sub">لا توجد صورة حاليًا.</p>'
          }
          <div class="f">
            <label for="f_cover_file">${a.cover ? 'استبدال الصورة' : 'رفع صورة'}
              <span class="hint">JPG أو PNG أو WebP — الحد الأقصى 5 ميجابايت. المقاس المفضّل 1200×630.</span></label>
            <input id="f_cover_file" type="file" name="cover_file" accept="image/jpeg,image/png,image/webp,image/gif">
          </div>
        </div>

        <div class="card">
          <h2>صور داخل المقال</h2>
          <p class="sub">ارفع الصورة، حدّد مكانها بالضغط في النص حيث تريدها، ثم اضغط «إدراج هنا».</p>

          <div class="f">
            <label for="f_inline_up">رفع صور جديدة
              <span class="hint">يمكنك اختيار أكثر من صورة مرة واحدة — JPG أو PNG أو WebP حتى 5 ميجابايت للصورة</span></label>
            <input id="f_inline_up" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple>
            <div id="upStatus" class="upstatus"></div>
          </div>

          <div class="f">
            <label for="f_imgsize">حجم الصورة عند الإدراج</label>
            <select id="f_imgsize">
              <option value="">عرض كامل</option>
              <option value=" post-img--md">متوسط (وسط الصفحة)</option>
            </select>
          </div>

          <div id="mediaGrid" class="mgrid mgrid--sm">${mediaCards}</div>
        </div>

        <div class="card">
          <h2>نص المقال</h2>
          <p class="sub">استخدم الأزرار بالأسفل بدل كتابة الأكواد — حدّد الكلام أولًا ثم اضغط الزر.</p>

          <div class="tools">
            <button type="button" class="tool" data-wrap="<p>|</p>">فقرة</button>
            <button type="button" class="tool" data-wrap="<h2>|</h2>">عنوان</button>
            <button type="button" class="tool" data-wrap="<h3>|</h3>">عنوان فرعي</button>
            <button type="button" class="tool" data-wrap="<strong>|</strong>"><b>غامق</b></button>
            <button type="button" class="tool" data-list="ul">قائمة نقطية</button>
            <button type="button" class="tool" data-list="ol">قائمة مرقمة</button>
            <button type="button" class="tool" data-link="1">رابط</button>
            <button type="button" class="tool tool--prev" id="prevBtn">👁 معاينة</button>
          </div>

          ${area('body', 'المحتوى', a.body, { rows: 22, ph: '<p>الفقرة الأولى...</p>' })}
          <div id="prevBox" class="prevbox" hidden></div>
        </div>

        <div class="card">
          <h2>SEO — الظهور في جوجل</h2>
          <p class="sub">اتركهما فارغين لاستخدام عنوان المقال ومقدمته</p>
          ${field('seo_title', 'عنوان المقال في جوجل', a.seo_title || '', { hint: 'الأفضل ألا يزيد عن 60 حرفًا' })}
          ${area('seo_description', 'الوصف في نتائج البحث', a.seo_description || '', { rows: 3, hint: 'الأفضل ألا يزيد عن 160 حرفًا' })}
        </div>

        ${saveBar(`<a class="btn btn--o" href="/admin/articles">رجوع بدون حفظ</a>`)}
       </form>`,
      '/admin/articles'
    );
  }

  if (path === '/admin/articles/save' && method === 'POST') {
    const fd = await request.formData();
    const originalSlug = str(fd, 'original_slug');
    const slug = slugify(str(fd, 'slug') || str(fd, 'title'));
    if (!slug) return page('خطأ', errMsg('العنوان مطلوب.'), '/admin/articles');

    /* الصورة: رفع جديدة أو حذف الحالية أو الإبقاء عليها */
    let cover = str(fd, 'cover_current');
    if (str(fd, 'cover_remove') === '1') cover = '';

    const file = fd.get('cover_file');
    if (file && typeof file === 'object' && file.size > 0) {
      const up = await storeImage(env, file, 'articles');
      if (up.error) return page('خطأ', errMsg(up.error), '/admin/articles');
      cover = up.url;
    }

    const vals = {
      slug,
      title: str(fd, 'title'),
      excerpt: str(fd, 'excerpt'),
      category: str(fd, 'category'),
      service_slug: str(fd, 'service_slug'),
      date: str(fd, 'date'),
      body: String(fd.get('body') ?? ''),
      published: str(fd, 'published') === '1' ? 1 : 0,
      seo_title: str(fd, 'seo_title'),
      seo_description: str(fd, 'seo_description'),
      cover
    };

    try {
      if (originalSlug) {
        await env.DB.prepare(
          `UPDATE articles SET slug=?, title=?, excerpt=?, category=?, service_slug=?, date=?, body=?, published=?,
             seo_title=?, seo_description=?, cover=?
           WHERE slug=?`
        )
          .bind(...Object.values(vals), originalSlug)
          .run();
      } else {
        await env.DB.prepare(
          `INSERT INTO articles (slug,title,excerpt,category,service_slug,date,body,published,seo_title,seo_description,cover)
           VALUES (?,?,?,?,?,?,?,?,?,?,?)`
        )
          .bind(...Object.values(vals))
          .run();
      }
    } catch (e) {
      return page('خطأ', errMsg('تعذّر الحفظ — تأكد أن الرابط غير مستخدم في مقال آخر. (' + e.message + ')'), '/admin/articles');
    }

    await bumpRev(env);
    return redirect('/admin/articles?ok=' + encodeURIComponent('تم حفظ المقال.'));
  }

  /* ================= مكتبة الصور ================= */

  /* رفع صور (استجابة JSON — يُستدعى من صفحة تعديل المقال) */
  if (path === '/admin/media/upload' && method === 'POST') {
    const fd = await request.formData();
    const files = fd.getAll('files').filter((f) => f && typeof f === 'object' && f.size > 0);
    const items = [];
    for (const f of files) {
      const r = await storeImage(env, f, 'articles');
      items.push(r.error ? { error: r.error, name: String(f.name || '') } : { url: r.url, key: r.url.replace('/media/', ''), name: String(f.name || '') });
    }
    return new Response(JSON.stringify({ items }), {
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
    });
  }

  /* حذف صورة */
  if (path === '/admin/media/delete' && method === 'POST') {
    const fd = await request.formData();
    const key = str(fd, 'key');
    const asJson = str(fd, 'json') === '1';

    if (key && env.MEDIA) {
      const url = '/media/' + key;
      await env.MEDIA.delete(key);
      await env.DB.prepare('DELETE FROM media WHERE key = ?').bind(key).run();
      /* أي مقال كان يستخدمها كغلاف يفقد الغلاف بدل أن تبقى صورة مكسورة */
      await env.DB.prepare("UPDATE articles SET cover = '' WHERE cover = ?").bind(url).run();
      await bumpRev(env);
    }

    if (asJson) {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
      });
    }
    return redirect('/admin/media?ok=' + encodeURIComponent('تم حذف الصورة.'));
  }

  if (path === '/admin/media') {
    const [mediaRes, artRes] = await env.DB.batch([
      env.DB.prepare('SELECT * FROM media ORDER BY created_at DESC'),
      env.DB.prepare('SELECT slug, title, body, cover FROM articles')
    ]);

    const usage = (url) => {
      const used = artRes.results.filter((a) => a.cover === url || String(a.body).includes(url));
      return used.map((a) => a.title);
    };

    const cards = mediaRes.results.length
      ? mediaRes.results
          .map((m) => {
            const url = '/media/' + m.key;
            const used = usage(url);
            return `<div class="mcard">
              <img src="${esc(url)}" alt="" loading="lazy">
              <div class="mcard__b">
                <b>${esc(m.filename || m.key)}</b>
                <small>${(m.size / 1024).toFixed(0)} ك.ب</small>
                ${
                  used.length
                    ? `<span class="mused">مستخدمة في: ${used.map((t) => esc(t)).join('، ')}</span>`
                    : `<span class="munused">غير مستخدمة</span>`
                }
                <form method="post" action="/admin/media/delete"
                      data-confirm="${used.length ? 'هذه الصورة مستخدمة في مقال منشور. حذفها سيجعلها تختفي من المقال. متأكد؟' : 'حذف الصورة نهائيًا؟'}">
                  <input type="hidden" name="key" value="${esc(m.key)}">
                  <button class="btn btn--d" type="submit">حذف</button>
                </form>
              </div>
            </div>`;
          })
          .join('')
      : '<p class="sub">لا توجد صور مرفوعة بعد. ارفع الصور من داخل صفحة تعديل أي مقال.</p>';

    return page(
      'مكتبة الصور',
      `<h1 class="page-title">مكتبة الصور</h1>
       <p class="page-sub">كل الصور المرفوعة. الصور تُرفع وتُدرَج من داخل صفحة تعديل المقال —
         هذه الصفحة للمراجعة والحذف.</p>
       <div class="mgrid">${cards}</div>`,
      '/admin/media'
    );
  }

  /* ================= التتبع والإعلانات ================= */
  if (path === '/admin/tracking') {
    if (method === 'POST') {
      const fd = await request.formData();
      for (const k of ['gtm_id', 'ga4_id', 'ads_id']) await setSetting(env, k, str(fd, k));
      await setSetting(env, 'head_code', String(fd.get('head_code') ?? '').trim());
      await setSetting(env, 'body_code', String(fd.get('body_code') ?? '').trim());
      await bumpRev(env);
      return redirect('/admin/tracking?ok=' + encodeURIComponent('تم حفظ أكواد التتبع. تظهر على الموقع فورًا.'));
    }
    const s = data.site;
    return page(
      'التتبع والإعلانات',
      `<h1 class="page-title">التتبع والإعلانات</h1>
       <p class="page-sub">أكواد قياس الزيارات وحملات جوجل. اكتب المعرّف فقط — الكود الكامل يُركَّب تلقائيًا في كل صفحات الموقع.</p>

       <div class="msg msg--ok" style="background:#eff6ff;color:#1e40af">
         ℹ️ بعد الحفظ، الأزرار بتبعت إشارات جاهزة لجوجل عند كل <b>اتصال</b> و<b>ضغطة واتساب</b> و<b>إرسال نموذج</b>،
         فتقدر تقيس مصدر كل عميل من غير أي شغل إضافي.
       </div>

       <form method="post">
        <div class="card">
          <h2>Google Tag Manager</h2>
          <p class="sub">الأسهل والأشمل — يكفي وحده لإدارة كل الأكواد الأخرى من داخل حسابك على Tag Manager</p>
          ${field('gtm_id', 'معرّف الحاوية', s.gtm_id || '', { dir: 'ltr', ph: 'GTM-XXXXXXX', hint: 'تلاقيه أعلى صفحة الحاوية في Tag Manager' })}
        </div>

        <div class="card">
          <h2>Google Analytics 4</h2>
          <p class="sub">لو مش مستخدم Tag Manager، حط معرّف التحليلات هنا</p>
          ${field('ga4_id', 'معرّف القياس', s.ga4_id || '', { dir: 'ltr', ph: 'G-XXXXXXXXXX' })}
        </div>

        <div class="card">
          <h2>Google Ads</h2>
          <p class="sub">معرّف تتبع التحويلات لحملات الإعلانات</p>
          ${field('ads_id', 'معرّف التحويل', s.ads_id || '', { dir: 'ltr', ph: 'AW-XXXXXXXXX' })}
        </div>

        <div class="card">
          <h2>أكواد إضافية</h2>
          <p class="sub">أي كود آخر (فيسبوك بكسل، تيك توك، سناب، أدوات توثيق الملكية...). يُوضع كما هو بدون تعديل.</p>
          ${area('head_code', 'كود داخل &lt;head&gt;', s.head_code || '', { rows: 8, ph: '<!-- الصق الكود هنا -->', hint: 'لأكواد التتبع وتوثيق ملكية الموقع' })}
          ${area('body_code', 'كود قبل نهاية الصفحة', s.body_code || '', { rows: 6, ph: '<!-- الصق الكود هنا -->', hint: 'لأكواد المحادثة المباشرة وما شابهها' })}
          <div class="msg msg--err" style="margin:0">
            ⚠️ الصق أكواد من مصادر تثق فيها فقط. الكود هنا يعمل على كل صفحات الموقع.
          </div>
        </div>
        ${saveBar()}
       </form>`,
      '/admin/tracking'
    );
  }

  /* ================= عناوين SEO ================= */
  if (path === '/admin/seo') {
    const KEYS = [
      ['home', 'الصفحة الرئيسية', '/'],
      ['about', 'عن المكتب', '/about'],
      ['services', 'مجالات العمل', '/services'],
      ['articles', 'المقالات', '/articles'],
      ['contact', 'تواصل معنا', '/contact']
    ];

    if (method === 'POST') {
      const fd = await request.formData();
      const out = {};
      for (const [k] of KEYS) out[k] = { t: str(fd, `${k}_t`), d: str(fd, `${k}_d`) };
      await setBlock(env, 'seo_pages', out);
      await bumpRev(env);
      return redirect('/admin/seo?ok=' + encodeURIComponent('تم حفظ عناوين SEO.'));
    }

    const cur = data.blocks.seo_pages || {};
    const cards = KEYS.map(([k, label, href]) => {
      const v = cur[k] || {};
      return `<div class="card">
        <h2>${esc(label)}</h2>
        <p class="sub">الرابط: <span dir="ltr">${esc(href)}</span> — اتركه فارغًا لاستخدام العنوان التلقائي</p>
        ${field(`${k}_t`, 'عنوان الصفحة في جوجل', v.t || '', { hint: 'الأفضل ألا يزيد عن 60 حرفًا' })}
        ${area(`${k}_d`, 'الوصف في نتائج البحث', v.d || '', { rows: 3, hint: 'الأفضل ألا يزيد عن 160 حرفًا' })}
      </div>`;
    }).join('');

    return page(
      'عناوين SEO',
      `<h1 class="page-title">عناوين SEO للصفحات</h1>
       <p class="page-sub">العنوان والوصف اللي بيظهروا لصفحتك في نتائج بحث جوجل.
         صفحات <b>مجالات العمل</b> و<b>المقالات</b> لكل واحدة منها حقول SEO خاصة داخل صفحة تعديلها.</p>
       <form method="post">${cards}${saveBar()}</form>`,
      '/admin/seo'
    );
  }

  /* ================= كلمة المرور ================= */
  if (path === '/admin/password') {
    if (method === 'POST') {
      const fd = await request.formData();
      const cur = String(fd.get('current') ?? '');
      const p1 = String(fd.get('password') ?? '');
      const p2 = String(fd.get('password2') ?? '');
      const row = await env.DB.prepare('SELECT password_hash FROM admin_users WHERE id = ?').bind(user.id).first();
      if (!(await verifyPassword(cur, row.password_hash)))
        return page('كلمة المرور', errMsg('كلمة المرور الحالية غير صحيحة.') + passwordForm(), '/admin/password');
      if (p1.length < 8)
        return page('كلمة المرور', errMsg('كلمة المرور الجديدة يجب ألا تقل عن 8 أحرف.') + passwordForm(), '/admin/password');
      if (p1 !== p2)
        return page('كلمة المرور', errMsg('كلمتا المرور غير متطابقتين.') + passwordForm(), '/admin/password');
      await changePassword(env, user.id, p1);
      return redirect('/admin/login');
    }
    return page('كلمة المرور', passwordForm(), '/admin/password');
  }

  return page('غير موجود', errMsg('الصفحة غير موجودة داخل لوحة التحكم.'), '');
}

/* ---------------- صفحات مستقلة ---------------- */

function passwordForm() {
  return `<h1 class="page-title">تغيير كلمة المرور</h1>
  <p class="page-sub">بعد التغيير سيُطلب منك تسجيل الدخول من جديد.</p>
  <form method="post"><div class="card">
    ${field('current', 'كلمة المرور الحالية', '', { type: 'password' })}
    ${field('password', 'كلمة المرور الجديدة', '', { type: 'password', hint: '8 أحرف على الأقل' })}
    ${field('password2', 'تأكيد كلمة المرور الجديدة', '', { type: 'password' })}
  </div>${saveBar()}</form>`;
}

function authShell(title, lead, body, err) {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(title)} | مكتب الطاهر</title>
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800&family=Tajawal:wght@400;500;700&display=swap" rel="stylesheet">
<style>
*,*::before,*::after{box-sizing:border-box}
body{margin:0;background:#f5f6f8;color:#1a1d21;font-family:'Tajawal',system-ui,sans-serif;font-size:16px}
.auth{max-width:430px;margin:8vh auto;padding:0 1.2rem}
.card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:2rem}
.logo{display:flex;justify-content:center;margin-bottom:1rem}
.logo svg{width:48px;height:48px;color:#b8860b}
h1{font-family:'Cairo',sans-serif;font-size:1.35rem;text-align:center;margin:0 0 .3rem}
p.lead{text-align:center;color:#6b7280;font-size:.9rem;margin:0 0 1.6rem;line-height:1.8}
.f{margin-bottom:1rem}
.f label{display:block;font-family:'Cairo',sans-serif;font-weight:600;font-size:.9rem;margin-bottom:.35rem}
.f .hint{display:block;color:#6b7280;font-size:.8rem;font-weight:400}
.f input{width:100%;padding:.75rem .9rem;border:1px solid #d1d5db;border-radius:8px;
  font-family:'Tajawal',sans-serif;font-size:1rem}
.f input:focus{outline:none;border-color:#b8860b;box-shadow:0 0 0 3px rgba(184,134,11,.15)}
.btn{width:100%;padding:.85rem;border:0;border-radius:8px;background:#1a1d21;color:#fff;cursor:pointer;
  font-family:'Cairo',sans-serif;font-weight:700;font-size:1rem;margin-top:.4rem}
.btn:hover{background:#000}
.err{background:#fee2e2;color:#b91c1c;padding:.75rem 1rem;border-radius:8px;margin-bottom:1rem;
  font-size:.9rem;font-weight:600}
</style>
</head>
<body><div class="auth"><div class="card">
  <div class="logo">${icons.scales}</div>
  <h1>${esc(title)}</h1>
  <p class="lead">${lead}</p>
  ${err ? `<div class="err">⚠️ ${esc(err)}</div>` : ''}
  ${body}
</div></div></body></html>`;
}

function loginPage(err) {
  return authShell(
    'لوحة تحكم الموقع',
    'سجّل دخولك لتعديل محتوى الموقع',
    `<form method="post">
      ${field('username', 'اسم المستخدم', '')}
      ${field('password', 'كلمة المرور', '', { type: 'password' })}
      <button class="btn" type="submit">دخول</button>
    </form>`,
    err
  );
}

function setupPage(err) {
  return authShell(
    'أهلًا بك 👋',
    'هذه أول مرة تفتح فيها لوحة التحكم.<br>اختر اسم مستخدم وكلمة مرور للدخول من الآن فصاعدًا.',
    `<form method="post" action="/admin/setup">
      ${field('username', 'اسم المستخدم', 'admin', { hint: 'يمكنك تركه كما هو' })}
      ${field('password', 'كلمة المرور', '', { type: 'password', hint: '8 أحرف على الأقل — اختر كلمة قوية واحتفظ بها' })}
      ${field('password2', 'تأكيد كلمة المرور', '', { type: 'password' })}
      <button class="btn" type="submit">إنشاء الحساب والدخول</button>
    </form>`,
    err
  );
}
