/* الهيكل المشترك: الهيدر والفوتر وقالب الصفحة
   كل النصوص تأتي من قاعدة البيانات عبر الكائن data */

import { icons } from './icons.js';

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const waLink = (site, text) =>
  `https://wa.me/${site.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`;

/* ------------------------------------------------------------------ */
/* الهيدر                                                              */
/* ------------------------------------------------------------------ */
export function header(data, active) {
  const { site, services } = data;
  const on = (k) => (active === k ? ' class="active"' : '');

  const megaItems = services
    .map(
      (s) => `
        <a href="/services/${esc(s.slug)}">
          <span class="mega__icon">${icons[s.icon] || icons.scales}</span>
          <span class="mega__txt"><b>${esc(s.nav_title)}</b><small>${esc(s.tagline)}</small></span>
        </a>`
    )
    .join('');

  return `
<div class="page-progress" id="pageProgress"></div>

<header class="nav" id="nav">
  <div class="container nav__inner">
    <a href="/" class="brand" aria-label="${esc(site.fullName)}">
      <span class="brand__mark" aria-hidden="true">${icons.scales}</span>
      <span class="brand__text">
        <strong>${esc(site.shortName)}</strong>
        <small>للمحاماة والاستشارات القانونية</small>
      </span>
    </a>

    <nav class="nav__links" id="navLinks">
      <a href="/"${on('home')}>الرئيسية</a>
      <a href="/about"${on('about')}>عن المكتب</a>

      <div class="nav__drop${active === 'services' ? ' is-active' : ''}">
        <button type="button" class="nav__drop-btn" aria-expanded="false">
          مجالات العمل <span class="nav__chev" aria-hidden="true">${icons.chevronDown}</span>
        </button>
        <div class="nav__mega">
          <div class="mega__grid">${megaItems}</div>
          <a class="mega__all" href="/services">
            عرض كل مجالات العمل <span aria-hidden="true">${icons.arrow}</span>
          </a>
        </div>
      </div>

      <a href="/articles"${on('articles')}>المقالات</a>
      <a href="/contact"${on('contact')}>تواصل معنا</a>
      <a href="tel:${esc(site.phone1)}" class="btn btn--call nav__cta-mobile">اتصل الآن</a>
    </nav>

    <div class="nav__actions">
      <a href="tel:${esc(site.phone1)}" class="btn btn--call btn--sm btn--pulse">
        ${icons.phone}<span>${esc(site.phone1)}</span>
      </a>
      <button class="nav__toggle" id="navToggle" aria-label="فتح القائمة" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    </div>
  </div>
</header>

<div class="nav__scrim" id="navScrim" hidden></div>`;
}

/* ------------------------------------------------------------------ */
/* الفوتر                                                              */
/* ------------------------------------------------------------------ */
export function footer(data) {
  const { site, services, blocks } = data;
  const topServices = services
    .slice(0, 6)
    .map((s) => `<a href="/services/${esc(s.slug)}">${esc(s.nav_title)}</a>`)
    .join('');

  return `
<footer class="footer">
  <div class="container footer__grid">
    <div class="footer__brand">
      <a href="/" class="brand">
        <span class="brand__mark" aria-hidden="true">${icons.scales}</span>
        <span class="brand__text">
          <strong>${esc(site.shortName)}</strong>
          <small>${esc(site.tagline)}</small>
        </span>
      </a>
      <p>${esc(blocks.footer_about)}</p>
      <div class="footer__social">
        <a href="${waLink(site)}" target="_blank" rel="noopener" aria-label="واتساب">${icons.whatsapp}</a>
        <a href="tel:${esc(site.phone1)}" aria-label="اتصال">${icons.phone}</a>
        <a href="mailto:${esc(site.email)}" aria-label="بريد إلكتروني">${icons.mail}</a>
        <a href="${esc(site.mapUrl)}" target="_blank" rel="noopener" aria-label="الموقع">${icons.pin}</a>
      </div>
    </div>

    <div class="footer__col">
      <h4>روابط الموقع</h4>
      <a href="/">الرئيسية</a>
      <a href="/about">عن المكتب</a>
      <a href="/services">مجالات العمل</a>
      <a href="/articles">المقالات</a>
      <a href="/contact">تواصل معنا</a>
    </div>

    <div class="footer__col">
      <h4>مجالات العمل</h4>
      ${topServices}
      <a href="/services" class="footer__more">عرض الكل ←</a>
    </div>

    <div class="footer__col">
      <h4>بيانات التواصل</h4>
      <a href="tel:${esc(site.phone1)}" dir="ltr">${esc(site.phone1)}</a>
      <a href="tel:${esc(site.phone2)}" dir="ltr">${esc(site.phone2)}</a>
      <a href="mailto:${esc(site.email)}" dir="ltr">${esc(site.email)}</a>
      <span>${esc(site.address)}</span>
      <span>${esc(site.hoursShort)}</span>
    </div>
  </div>

  <div class="container footer__bottom">
    <p>© <span id="year">${new Date().getFullYear()}</span> ${esc(site.fullName)} — جميع الحقوق محفوظة.</p>
    <p class="footer__disclaimer">${esc(blocks.disclaimer)}</p>
  </div>
</footer>

<a href="${waLink(site, 'السلام عليكم')}" class="fab fab--wa" target="_blank" rel="noopener" aria-label="تواصل عبر واتساب">
  ${icons.whatsapp}
  <span class="fab__tip">استشارة واتساب</span>
</a>

<button class="fab fab--top" id="toTop" aria-label="العودة للأعلى">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
</button>

<div class="callbar">
  <a class="callbar__btn callbar__btn--call" href="tel:${esc(site.phone1)}">
    ${icons.phoneSolid}
    <span><b>اتصل الآن</b><small dir="ltr">${esc(site.phone1)}</small></span>
  </a>
  <a class="callbar__btn callbar__btn--wa" href="${waLink(site, 'السلام عليكم')}" target="_blank" rel="noopener">
    ${icons.whatsapp}
    <span><b>واتساب</b><small>رد سريع</small></span>
  </a>
</div>`;
}

/* ------------------------------------------------------------------ */
/* قالب الصفحة الكامل                                                  */
/* ------------------------------------------------------------------ */
/* أكواد التتبع — تُكتب كما هي (يكتبها صاحب الموقع من لوحة التحكم) */
function trackingHead(site) {
  const out = [];

  if (site.gtm_id) {
    out.push(`<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${site.gtm_id}');</script>`);
  }

  /* gtag يغطي GA4 وGoogle Ads معًا */
  const gtagIds = [site.ga4_id, site.ads_id].filter(Boolean);
  if (gtagIds.length) {
    out.push(`<script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gtagIds[0])}"></script>`);
    out.push(
      `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());` +
        gtagIds.map((id) => `gtag('config','${id}');`).join('') +
        `</script>`
    );
  }

  if (site.head_code) out.push(site.head_code);
  return out.join('\n');
}

function trackingBodyStart(site) {
  if (!site.gtm_id) return '';
  return `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(site.gtm_id)}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;
}

export function layout(data, { title, description, active = '', content, jsonLd = '', canonical = '', ogImage = '/assets/img/hero.webp' }) {
  const { site } = data;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="author" content="${esc(site.fullName)}" />
<meta name="theme-color" content="#0a0c0f" />
${canonical ? `<link rel="canonical" href="${esc(canonical)}" />` : ''}

<meta property="og:type" content="website" />
<meta property="og:locale" content="ar_EG" />
<meta property="og:site_name" content="${esc(site.fullName)}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="${esc(ogImage)}" />
<meta name="twitter:card" content="summary_large_image" />

<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Tajawal:wght@300;400;500;700&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="/assets/css/style.css" />
${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : ''}
${trackingHead(site)}
</head>
<body>
${trackingBodyStart(site)}
${header(data, active)}
${content}
${footer(data)}
<script src="/assets/js/main.js"></script>
${site.body_code || ''}
</body>
</html>`;
}
