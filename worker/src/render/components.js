/* مكونات مشتركة بين الصفحات */

import { icons } from './icons.js';
import { esc, waLink } from './layout.js';

const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

export function formatDate(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/* صياغة عربية سليمة للأعداد */
export function minutesLabel(n) {
  if (n === 1) return 'دقيقة واحدة';
  if (n === 2) return 'دقيقتان';
  if (n <= 10) return n + ' دقائق';
  return n + ' دقيقة';
}

export function countLabel(n) {
  if (n === 1) return 'تخصص واحد';
  if (n === 2) return 'تخصصان';
  if (n <= 10) return n + ' تخصصات';
  return n + ' تخصصًا';
}

export function readTime(body) {
  const words = String(body || '').replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length;
  return Math.max(2, Math.round(words / 150));
}

/* رأس الصفحات الداخلية */
export function pageHero({ eyebrow, title, sub, crumbs = [] }) {
  const trail = ['<a href="/">الرئيسية</a>']
    .concat(
      crumbs.map((c) => (c.href ? `<a href="${esc(c.href)}">${esc(c.label)}</a>` : `<span>${esc(c.label)}</span>`))
    )
    .join(`<i aria-hidden="true">${icons.chevron}</i>`);

  return `
<section class="phero">
  <div class="phero__bg"></div>
  <div class="container phero__inner">
    <nav class="crumbs" aria-label="مسار التنقل">${trail}</nav>
    ${eyebrow ? `<span class="eyebrow">${esc(eyebrow)}</span>` : ''}
    <h1 class="phero__title">${esc(title)}</h1>
    ${sub ? `<p class="phero__sub">${esc(sub)}</p>` : ''}
  </div>
</section>`;
}

/* شريط الدعوة للتواصل */
export function ctaBand(data, opts = {}) {
  const { site, blocks } = data;
  const h = opts.title || blocks.cta_default.title;
  const p = opts.text || blocks.cta_default.text;
  return `
<section class="cta">
  <div class="container cta__inner reveal">
    <div>
      <h2>${esc(h)}</h2>
      <p>${esc(p)}</p>
    </div>
    <div class="cta__btns">
      <a href="tel:${esc(site.phone1)}" class="btn btn--call btn--lg">${icons.phoneSolid} اتصل الآن — <bdi dir="ltr">${esc(site.phone1)}</bdi></a>
      <a href="/contact" class="btn btn--ghost btn--lg">احجز موعدًا</a>
    </div>
  </div>
</section>`;
}

/* بطاقة مجال عمل */
export function serviceCard(s, delay) {
  return `
<a class="card reveal"${delay ? ` data-delay="${delay}"` : ''} href="/services/${esc(s.slug)}">
  <span class="card__icon">${icons[s.icon] || icons.scales}</span>
  <h3>${esc(s.nav_title)}</h3>
  <p>${esc(s.short)}</p>
  <span class="card__link">اعرف المزيد <span aria-hidden="true">${icons.arrow}</span></span>
</a>`;
}

/* بطاقة مقال */
export function articleCard(a, delay) {
  return `
<a class="acard${a.cover ? ' acard--img' : ''} reveal"${delay ? ` data-delay="${delay}"` : ''} href="/articles/${esc(a.slug)}" data-cat="${esc(a.category)}">
  ${a.cover ? `<span class="acard__img"><img src="${esc(a.cover)}" alt="${esc(a.title)}" loading="lazy" /></span>` : ''}
  <span class="acard__cat">${esc(a.category)}</span>
  <h3>${esc(a.title)}</h3>
  <p>${esc(a.excerpt)}</p>
  <span class="acard__meta">
    <span>${icons.calendar} ${formatDate(a.date)}</span>
    <span>${icons.clock} ${minutesLabel(readTime(a.body))}</span>
  </span>
</a>`;
}

/* بطاقة تواصل جانبية */
export function asideContact(data) {
  const { site } = data;
  return `
<aside class="sticky-card reveal">
  <h3>استشارة سريعة</h3>
  <p>اشرح لنا موقفك ونوجّهك للخطوة الصحيحة. المكتب يستقبلكم ${esc(site.hours)}.</p>
  <a href="${waLink(site, 'السلام عليكم، أرغب في استشارة قانونية')}" target="_blank" rel="noopener" class="btn btn--wa btn--block">
    ${icons.whatsapp} تواصل عبر واتساب
  </a>
  <a href="tel:${esc(site.phone1)}" class="btn btn--call btn--block">${icons.phoneSolid} <bdi dir="ltr">${esc(site.phone1)}</bdi></a>
  <ul class="sticky-card__list">
    <li>${icons.clock}<span>${esc(site.hours)}</span></li>
    <li>${icons.pin}<span>${esc(site.address)}</span></li>
    <li>${icons.mail}<span dir="ltr">${esc(site.email)}</span></li>
  </ul>
  <a href="/contact" class="sticky-card__more">كل بيانات التواصل والخريطة ←</a>
</aside>`;
}

/* شريط التواصل السريع */
export function quickContact(data) {
  const { site } = data;
  return `
<section class="quick">
  <div class="container quick__grid">
    <a class="quick__item reveal" href="tel:${esc(site.phone1)}">
      <span class="quick__icon">${icons.phone}</span>
      <b>الهاتف وواتساب</b><span dir="ltr">${esc(site.phone1)}</span>
    </a>
    <a class="quick__item reveal" data-delay="1" href="tel:${esc(site.phone2)}">
      <span class="quick__icon">${icons.phone2}</span>
      <b>هاتف إضافي</b><span dir="ltr">${esc(site.phone2)}</span>
    </a>
    <a class="quick__item reveal" data-delay="2" href="${esc(site.mapUrl)}" target="_blank" rel="noopener">
      <span class="quick__icon">${icons.pin}</span>
      <b>العنوان</b><span>${esc(site.addressStreet)}، ${esc(site.addressCity)}</span>
    </a>
    <div class="quick__item quick__item--static reveal" data-delay="3">
      <span class="quick__icon">${icons.clock}</span>
      <b>مواعيد العمل</b><span>${esc(site.hours)}</span>
      <span class="badge-open" id="openBadge"></span>
    </div>
  </div>
</section>`;
}

/* عناصر "لماذا نحن" و"آلية العمل" */
export function whyItems(blocks) {
  return blocks.why_items
    .map(
      (w, i) => `
    <div class="why__item reveal"${i ? ` data-delay="${i}"` : ''}>
      <span class="why__num">${String(i + 1).padStart(2, '0')}</span>
      <h3>${esc(w.t)}</h3>
      <p>${esc(w.d)}</p>
    </div>`
    )
    .join('');
}

export function stepItems(blocks) {
  return blocks.process_steps
    .map(
      (s, i) => `
    <li class="step reveal"${i ? ` data-delay="${i}"` : ''}>
      <span class="step__dot">${i + 1}</span>
      <h3>${esc(s.t)}</h3>
      <p>${esc(s.d)}</p>
    </li>`
    )
    .join('');
}
