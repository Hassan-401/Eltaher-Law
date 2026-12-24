/* صفحات الموقع العامة */

import { icons } from './icons.js';
import { layout, esc, waLink } from './layout.js';
import {
  pageHero, ctaBand, serviceCard, articleCard, asideContact, quickContact,
  whyItems, stepItems, formatDate, minutesLabel, countLabel, readTime
} from './components.js';

const ORDINALS = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'];

/* عنوان ووصف SEO لكل صفحة — ما يُكتب في لوحة التحكم يسبق الافتراضي */
function seo(data, key, fallbackTitle, fallbackDesc) {
  const p = (data.blocks.seo_pages || {})[key] || {};
  return { title: p.t || fallbackTitle, description: p.d || fallbackDesc };
}

/* بطاقة فرع (تُستخدم للفرع الرئيسي والثاني) */
function branchCard(site, b, delay) {
  return `
  <div class="branch reveal"${delay ? ` data-delay="${delay}"` : ''}>
    <h3>${icons.pin} ${esc(b.name)}</h3>
    <ul class="branch__list">
      <li>${icons.pin}<span>${esc(b.address)}</span></li>
      ${b.phone ? `<li>${icons.phone}<a href="tel:${esc(b.phone)}" dir="ltr">${esc(b.phone)}</a></li>` : ''}
      ${b.hours ? `<li>${icons.clock}<span>${esc(b.hours)}</span></li>` : ''}
    </ul>
    ${b.mapEmbed ? `<div class="branch__map"><iframe title="خريطة ${esc(b.name)}" src="${esc(b.mapEmbed)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>` : ''}
    ${b.mapUrl ? `<a href="${esc(b.mapUrl)}" target="_blank" rel="noopener" class="btn btn--gold btn--block">${icons.pin} افتح على خرائط جوجل</a>` : ''}
  </div>`;
}

const branches = (site) => {
  const list = [
    {
      name: 'المقر الرئيسي',
      address: site.address,
      phone: site.phone1,
      hours: site.hours,
      mapUrl: site.mapUrl,
      mapEmbed: site.mapEmbed
    }
  ];
  if (site.branch2_enabled === '1' && (site.branch2_address || site.branch2_map_embed)) {
    list.push({
      name: site.branch2_name || 'الفرع الثاني',
      address: site.branch2_address,
      phone: site.branch2_phone,
      hours: site.branch2_hours,
      mapUrl: site.branch2_map_url,
      mapEmbed: site.branch2_map_embed
    });
  }
  return list;
};

function orgJsonLd(site) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'LegalService',
    name: site.fullName,
    description: `مكتب محاماة واستشارات قانونية وعقارية بخبرة ${site.experience} عامًا في جميع التخصصات.`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.addressStreet,
      addressLocality: site.addressCity,
      addressRegion: site.addressRegion,
      addressCountry: 'EG'
    },
    telephone: ['+2' + site.phone1, '+2' + site.phone2],
    email: site.email,
    hasMap: site.mapUrl,
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'],
        opens: String(site.opensHour).padStart(2, '0') + ':00',
        closes: String(site.closesHour).padStart(2, '0') + ':00'
      }
    ]
  });
}

/* ================================================================== */
/* الصفحة الرئيسية                                                     */
/* ================================================================== */
export function homePage(data) {
  const { site, blocks, groups, services, articles } = data;
  const bySlug = Object.fromEntries(services.map((s) => [s.slug, s]));

  const groupPanels = groups
    .map(
      (g, gi) => `
      <div class="gcard reveal"${gi ? ` data-delay="${gi}"` : ''}>
        <span class="gcard__icon">${icons[g.icon] || icons.scales}</span>
        <h3>${esc(g.title)}</h3>
        <p>${esc(g.sub)}</p>
        <ul class="gcard__list">
          ${g.slugs
            .filter((s) => bySlug[s])
            .map((s) => `<li><a href="/services/${esc(s)}">${esc(bySlug[s].nav_title)}</a></li>`)
            .join('')}
        </ul>
      </div>`
    )
    .join('');

  const stats = blocks.stats
    .map((st, i) => {
      const num = st.num === '' ? String(services.length) : st.num;
      return `
      <div class="stat reveal"${i ? ` data-delay="${i}"` : ''}>
        <span class="stat__num"><b data-count="${esc(num)}">0</b>${esc(st.suffix || '')}</span>
        <span class="stat__label">${esc(st.label)}</span>
      </div>`;
    })
    .join('');

  const latest = articles.slice(0, 3).map((a, i) => articleCard(a, i)).join('');
  const hero = blocks.hero;
  const ha = blocks.home_about;

  const content = `
<section class="hero" id="home">
  <div class="hero__bg">
    <img src="/assets/img/hero.webp" alt="مكتب محاماة — ميزان العدالة ومطرقة القضاء" fetchpriority="high" />
    <div class="hero__veil"></div>
    <div class="hero__glow"></div>
  </div>

  <div class="container hero__inner">
    <div class="hero__content">
      <span class="pill reveal"><span class="pill__dot"></span>${esc(hero.pill)}</span>

      <h1 class="hero__title reveal" data-delay="1">
        ${esc(hero.line1)}
        <span class="grad">${esc(hero.line2)}</span>
        ${esc(hero.line3)}
      </h1>

      <p class="hero__text reveal" data-delay="2">${esc(hero.text)}</p>

      <div class="hero__cta reveal" data-delay="3">
        <a href="tel:${esc(site.phone1)}" class="btn btn--call btn--lg">
          ${icons.phoneSolid} اتصل الآن — <bdi dir="ltr">${esc(site.phone1)}</bdi>
        </a>
        <a href="${waLink(site, 'السلام عليكم، أرغب في استشارة قانونية')}" target="_blank" rel="noopener" class="btn btn--wa btn--lg">
          ${icons.whatsapp} استشارة عبر واتساب
        </a>
        <a href="/services" class="btn btn--ghost btn--lg">تصفّح مجالات العمل</a>
      </div>

      <ul class="hero__facts reveal" data-delay="4">
        <li>${icons.clock} ${esc(site.hours)}</li>
        <li>${icons.pin} ${esc(site.addressCity)} — ${esc(site.addressRegion)}</li>
      </ul>
    </div>
  </div>

  <a href="#stats" class="hero__scroll" aria-label="انزل للأسفل"><span></span></a>
</section>

<section class="stats" id="stats">
  <div class="container"><div class="stats__grid">${stats}</div></div>
</section>

<section class="section about" id="about">
  <div class="container about__grid">
    <div class="about__media reveal">
      <div class="about__frame">
        <img src="/assets/img/about.webp" alt="${esc(site.fullName)} من الداخل" loading="lazy" />
      </div>
      <div class="about__badge"><b>${esc(site.experience)}</b><span>عامًا من الخبرة</span></div>
    </div>

    <div class="about__content">
      <span class="eyebrow reveal">${esc(ha.eyebrow)}</span>
      <h2 class="h2 reveal" data-delay="1">${ha.title}</h2>
      <p class="lead reveal" data-delay="2">${esc(ha.lead)}</p>
      <ul class="checks reveal" data-delay="3">
        ${ha.checks.map((c) => `<li>${esc(c)}</li>`).join('')}
      </ul>
      <div class="about__actions reveal" data-delay="4">
        <a href="/about" class="btn btn--gold">تعرّف على المكتب</a>
        <a href="tel:${esc(site.phone2)}" class="btn btn--line">${esc(site.phone2)}</a>
      </div>
    </div>
  </div>
</section>

<section class="section services">
  <div class="container">
    <div class="section__head">
      <span class="eyebrow reveal">مجالات العمل</span>
      <h2 class="h2 reveal" data-delay="1">نغطي <span class="grad">${services.length} تخصصًا</span> قانونيًا</h2>
      <p class="section__sub reveal" data-delay="2">
        مقسّمة إلى ${groups.length === 4 ? 'أربع' : groups.length} مجموعات حسب طبيعة النزاع — ولكل تخصص صفحة مستقلة تشرح ما نقدّمه فيه
        ومتى تحتاج محاميًا والأسئلة الشائعة حوله.
      </p>
    </div>
    <div class="gcards">${groupPanels}</div>
    <div class="center-btn reveal">
      <a href="/services" class="btn btn--ghost btn--lg">تفاصيل كل التخصصات</a>
    </div>
  </div>
</section>

<section class="section why">
  <div class="container">
    <div class="section__head">
      <span class="eyebrow reveal">لماذا ${esc(site.shortName)}</span>
      <h2 class="h2 reveal" data-delay="1">أسباب تجعل <span class="grad">ملفك في أمان</span></h2>
    </div>
    <div class="why__grid">${whyItems(blocks)}</div>
  </div>
</section>

<section class="section process">
  <div class="container">
    <div class="section__head">
      <span class="eyebrow reveal">آلية العمل</span>
      <h2 class="h2 reveal" data-delay="1">من أول اتصال <span class="grad">حتى تنفيذ الحكم</span></h2>
    </div>
    <ol class="steps">${stepItems(blocks)}</ol>
  </div>
</section>

${
  latest
    ? `<section class="section articles-teaser">
  <div class="container">
    <div class="section__head">
      <span class="eyebrow reveal">من المدونة</span>
      <h2 class="h2 reveal" data-delay="1">مقالات <span class="grad">تهمّك</span></h2>
      <p class="section__sub reveal" data-delay="2">شروحات قانونية مبسطة كتبناها من واقع أكثر ما يتكرر علينا من أسئلة.</p>
    </div>
    <div class="acards">${latest}</div>
    <div class="center-btn reveal"><a href="/articles" class="btn btn--ghost btn--lg">كل المقالات</a></div>
  </div>
</section>`
    : ''
}

${ctaBand(data)}
${quickContact(data)}
`;

  const m = seo(data, 'home', `${site.fullName} | ${site.addressCity}`, site.metaDescription);
  return layout(data, {
    title: m.title,
    description: m.description,
    active: 'home',
    content,
    jsonLd: orgJsonLd(site)
  });
}

/* ================================================================== */
/* عن المكتب                                                           */
/* ================================================================== */
export function aboutPage(data) {
  const { site, blocks } = data;
  const ap = blocks.about_page;

  const values = blocks.about_values
    .map(
      (v, i) => `
      <div class="why__item reveal"${i ? ` data-delay="${i}"` : ''}>
        <span class="why__icon">${icons[v.icon] || icons.scales}</span>
        <h3>${esc(v.t)}</h3>
        <p>${esc(v.d)}</p>
      </div>`
    )
    .join('');

  const content = `
${pageHero({ eyebrow: 'عن المكتب', title: ap.title, sub: ap.sub, crumbs: [{ label: 'عن المكتب' }] })}

<section class="section">
  <div class="container about__grid">
    <div class="about__media reveal">
      <div class="about__frame">
        <img src="/assets/img/about.webp" alt="${esc(site.fullName)}" loading="lazy" />
      </div>
      <div class="about__badge"><b>${esc(site.experience)}</b><span>عامًا من الخبرة</span></div>
    </div>
    <div class="about__content prose">
      <span class="eyebrow reveal">من نحن</span>
      <h2 class="h2 reveal" data-delay="1">${ap.heading}</h2>
      ${ap.paragraphs
        .map((p, i) => `<p class="${i === 0 ? 'lead ' : ''}reveal" data-delay="${i + 2}">${esc(p)}</p>`)
        .join('')}
    </div>
  </div>
</section>

<section class="section values">
  <div class="container">
    <div class="section__head">
      <span class="eyebrow reveal">مبادئ العمل</span>
      <h2 class="h2 reveal" data-delay="1">ما لا نساوم عليه</h2>
    </div>
    <div class="why__grid">${values}</div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section__head">
      <span class="eyebrow reveal">آلية العمل</span>
      <h2 class="h2 reveal" data-delay="1">كيف نتعامل مع ملفك</h2>
    </div>
    <ol class="steps">${stepItems(blocks)}</ol>
  </div>
</section>

<section class="section why">
  <div class="container">
    <div class="section__head">
      <span class="eyebrow reveal">لماذا نحن</span>
      <h2 class="h2 reveal" data-delay="1">أسباب تجعل ملفك في أمان</h2>
    </div>
    <div class="why__grid">${whyItems(blocks)}</div>
  </div>
</section>

${ctaBand(data)}
${quickContact(data)}
`;

  const m = seo(data, 'about', `عن المكتب | ${site.fullName}`, `تعرّف على ${site.fullName} — ${site.experience} عامًا من الخبرة في جميع التخصصات القانونية، ومبادئ العمل وآليته داخل المكتب.`);
  return layout(data, {
    title: m.title,
    description: m.description,
    active: 'about',
    content
  });
}

/* ================================================================== */
/* فهرس مجالات العمل                                                   */
/* ================================================================== */
export function servicesPage(data) {
  const { site, groups, services } = data;
  const bySlug = Object.fromEntries(services.map((s) => [s.slug, s]));

  const sections = groups
    .map(
      (g, gi) => `
    <section class="gsec reveal" id="${esc(g.key)}">
      <header class="gsec__head">
        <span class="gsec__badge">${icons[g.icon] || icons.scales}</span>
        <div>
          <span class="gsec__no">المجموعة ${ORDINALS[gi] || gi + 1}</span>
          <h2>${esc(g.title)}</h2>
          <p>${esc(g.sub)}</p>
        </div>
        <span class="gsec__count">${countLabel(g.slugs.length)}</span>
      </header>
      <div class="cards">
        ${g.slugs.filter((s) => bySlug[s]).map((s, i) => serviceCard(bySlug[s], i % 4)).join('')}
      </div>
    </section>`
    )
    .join('');

  const jump = groups.map((g) => `<a href="#${esc(g.key)}">${esc(g.title)}</a>`).join('');

  const content = `
${pageHero({
  eyebrow: 'مجالات العمل',
  title: `${services.length} تخصصًا قانونيًا تحت سقف واحد`,
  sub: 'مقسّمة حسب طبيعة كل نزاع — ولكل تخصص صفحة تشرح ما نقدّمه فيه، ومتى تحتاج محاميًا، والمستندات المطلوبة، وأشهر الأسئلة.',
  crumbs: [{ label: 'مجالات العمل' }]
})}

<section class="section">
  <div class="container">
    <nav class="jump reveal" aria-label="تنقّل بين المجموعات">${jump}</nav>
    ${sections}
    <p class="services__note reveal">
      لم تجد تخصصك في القائمة؟ نحن نغطي <b>جميع التخصصات</b> —
      <a href="${waLink(site)}" target="_blank" rel="noopener">راسلنا على واتساب</a> وسنوجّهك.
    </p>
  </div>
</section>

${ctaBand(data)}
${quickContact(data)}
`;

  const m = seo(data, 'services', `مجالات العمل | ${site.fullName}`, `مجالات عمل ${site.fullName}: ${services.slice(0, 8).map((s) => s.nav_title).join('، ')} وغيرها.`);
  return layout(data, {
    title: m.title,
    description: m.description,
    active: 'services',
    content
  });
}

/* ================================================================== */
/* صفحة مجال                                                           */
/* ================================================================== */
export function servicePage(data, s) {
  const { site, services, articles } = data;
  const bySlug = Object.fromEntries(services.map((x) => [x.slug, x]));

  const offer = s.offer
    .map(
      (o, i) => `
      <div class="feat reveal"${i ? ` data-delay="${i % 4}"` : ''}>
        <span class="feat__tick">${icons.check}</span>
        <div><b>${esc(o.t)}</b><p>${esc(o.d)}</p></div>
      </div>`
    )
    .join('');

  const when = s.when_list.map((w) => `<li>${esc(w)}</li>`).join('');
  const docs = s.docs.map((d) => `<li>${esc(d)}</li>`).join('');

  const faq = s.faq
    .map(
      (f, i) => `
      <div class="faq__item reveal"${i ? ` data-delay="${i}"` : ''}>
        <button type="button" class="faq__q" aria-expanded="false">
          <span>${esc(f.q)}</span>
          <span class="faq__ico" aria-hidden="true">${icons.chevronDown}</span>
        </button>
        <div class="faq__a"><p>${esc(f.a)}</p></div>
      </div>`
    )
    .join('');

  const related = s.related.map((sl) => bySlug[sl]).filter(Boolean).map((r, i) => serviceCard(r, i)).join('');
  const relatedArticles = articles.filter((a) => a.service_slug === s.slug).slice(0, 2).map((a, i) => articleCard(a, i)).join('');

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: s.title,
    provider: { '@type': 'LegalService', name: site.fullName, telephone: '+2' + site.phone1 },
    areaServed: { '@type': 'City', name: site.addressCity },
    description: s.short,
    mainEntity: {
      '@type': 'FAQPage',
      mainEntity: s.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a }
      }))
    }
  });

  const content = `
${pageHero({
  eyebrow: 'مجالات العمل',
  title: s.title,
  sub: s.tagline,
  crumbs: [{ label: 'مجالات العمل', href: '/services' }, { label: s.nav_title }]
})}

<section class="section">
  <div class="container split">
    <div class="split__main">
      <div class="prose reveal">
        <span class="svc__icon">${icons[s.icon] || icons.scales}</span>
        ${s.intro.map((p) => `<p class="lead">${esc(p)}</p>`).join('')}
      </div>

      ${offer ? `<h2 class="h3 mt reveal">ما نقدّمه في هذا المجال</h2><div class="feats">${offer}</div>` : ''}

      ${
        when || docs
          ? `<div class="two-col mt">
        ${when ? `<div class="panel reveal"><h3>${icons.clock} متى تحتاج محاميًا؟</h3><ul class="checks">${when}</ul></div>` : ''}
        ${docs ? `<div class="panel reveal" data-delay="1"><h3>${icons.doc} مستندات يُفضَّل إحضارها</h3><ul class="dots">${docs}</ul></div>` : ''}
      </div>`
          : ''
      }

      ${faq ? `<h2 class="h3 mt reveal">أسئلة شائعة</h2><div class="faq">${faq}</div>` : ''}
    </div>

    <div class="split__side">${asideContact(data)}</div>
  </div>
</section>

${
  relatedArticles
    ? `<section class="section pt0">
  <div class="container">
    <div class="section__head section__head--start">
      <span class="eyebrow reveal">اقرأ أيضًا</span>
      <h2 class="h3 reveal" data-delay="1">مقالات في هذا المجال</h2>
    </div>
    <div class="acards acards--2">${relatedArticles}</div>
  </div>
</section>`
    : ''
}

${
  related
    ? `<section class="section pt0">
  <div class="container">
    <div class="section__head section__head--start">
      <span class="eyebrow reveal">مجالات ذات صلة</span>
      <h2 class="h3 reveal" data-delay="1">قد تحتاج أيضًا</h2>
    </div>
    <div class="cards cards--3">${related}</div>
  </div>
</section>`
    : ''
}

${ctaBand(data, {
  title: `هل لديك قضية في ${s.nav_title}؟`,
  text: 'أرسل لنا تفاصيل موقفك وسنوضح لك خياراتك القانونية بصراحة قبل أي التزام.'
})}
`;

  return layout(data, {
    title: s.seo_title || `${s.title} | ${site.fullName}`,
    description: s.seo_description || s.short,
    active: 'services',
    content,
    jsonLd
  });
}

/* ================================================================== */
/* فهرس المقالات                                                       */
/* ================================================================== */
export function articlesPage(data) {
  const { site, articles } = data;
  const cats = [...new Set(articles.map((a) => a.category).filter(Boolean))];

  const chips =
    `<button type="button" class="chip is-on" data-filter="all">الكل</button>` +
    cats.map((c) => `<button type="button" class="chip" data-filter="${esc(c)}">${esc(c)}</button>`).join('');

  const cards = articles.map((a, i) => articleCard(a, i % 3)).join('');

  const content = `
${pageHero({
  eyebrow: 'المدونة القانونية',
  title: 'مقالات وشروحات قانونية',
  sub: 'كتبناها من واقع أكثر ما يتكرر علينا من أسئلة داخل المكتب — بلغة مبسطة بلا مصطلحات غامضة.',
  crumbs: [{ label: 'المقالات' }]
})}

<section class="section">
  <div class="container">
    <div class="chips reveal" id="catFilter">${chips}</div>
    <div class="acards" id="articleGrid">${cards}</div>
    <p class="empty" id="emptyMsg"${articles.length ? ' hidden' : ''}>لا توجد مقالات منشورة حاليًا.</p>
  </div>
</section>

${ctaBand(data, {
  title: 'سؤالك لم تجد إجابته هنا؟',
  text: 'المقالات تشرح القواعد العامة، أما ملفك فله تفاصيله. تواصل معنا لرأي يخص حالتك أنت.'
})}
`;

  const m = seo(data, 'articles', `المقالات القانونية | ${site.fullName}`, 'مقالات وشروحات قانونية مبسطة في الجنائي والأسرة والعقاري والضرائب والعمالي.');
  return layout(data, {
    title: m.title,
    description: m.description,
    active: 'articles',
    content
  });
}

/* ================================================================== */
/* صفحة مقال                                                           */
/* ================================================================== */
export function articlePage(data, a) {
  const { site, services, articles } = data;
  const rel = services.find((s) => s.slug === a.service_slug);
  const others = articles.filter((x) => x.slug !== a.slug).slice(0, 3).map((x, i) => articleCard(x, i)).join('');

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.excerpt,
    datePublished: a.date,
    author: { '@type': 'Organization', name: site.fullName },
    publisher: { '@type': 'Organization', name: site.fullName },
    articleSection: a.category
  });

  const content = `
${pageHero({
  eyebrow: a.category,
  title: a.title,
  crumbs: [{ label: 'المقالات', href: '/articles' }, { label: a.category }]
})}

<section class="section pt-sm">
  <div class="container split">
    <div class="split__main">
      <div class="post__meta reveal">
        <span>${icons.calendar} ${formatDate(a.date)}</span>
        <span>${icons.clock} قراءة ${minutesLabel(readTime(a.body))}</span>
        <span>${icons.tag} ${esc(a.category)}</span>
      </div>

      ${a.cover ? `<figure class="post__cover reveal"><img src="${esc(a.cover)}" alt="${esc(a.title)}" /></figure>` : ''}

      <article class="post prose reveal">
        <p class="lead">${esc(a.excerpt)}</p>
        ${a.body}
      </article>

      <div class="post__note reveal">
        <b>تنويه</b>
        <p>هذا المقال شرح عام للقواعد القانونية ولا يُعد استشارة في حالة بعينها. لكل ملف تفاصيله التي قد
        تغيّر الحكم كليًا، ولذلك ننصح بعرض أوراقك على محامٍ قبل اتخاذ أي إجراء.</p>
      </div>

      ${
        rel
          ? `<a class="post__svc reveal" href="/services/${esc(rel.slug)}">
              <span class="post__svc-ico">${icons[rel.icon] || icons.scales}</span>
              <span><small>هذا المقال يخص مجال</small><b>${esc(rel.title)}</b></span>
              <span class="post__svc-arrow" aria-hidden="true">${icons.arrow}</span>
            </a>`
          : ''
      }
    </div>

    <div class="split__side">${asideContact(data)}</div>
  </div>
</section>

${
  others
    ? `<section class="section pt0">
  <div class="container">
    <div class="section__head section__head--start">
      <span class="eyebrow reveal">مقالات أخرى</span>
      <h2 class="h3 reveal" data-delay="1">اقرأ أيضًا</h2>
    </div>
    <div class="acards">${others}</div>
  </div>
</section>`
    : ''
}

${ctaBand(data)}
`;

  return layout(data, {
    title: a.seo_title || `${a.title} | ${site.fullName}`,
    description: a.seo_description || a.excerpt,
    ogImage: a.cover || '/assets/img/hero.webp',
    active: 'articles',
    content,
    jsonLd
  });
}

/* ================================================================== */
/* تواصل معنا                                                          */
/* ================================================================== */
export function contactPage(data) {
  const { site, services } = data;
  const opts = services.map((s) => `<option>${esc(s.nav_title)}</option>`).join('');
  const list = branches(site);

  const content = `
${pageHero({
  eyebrow: 'تواصل معنا',
  title: 'نحن في انتظارك',
  sub: `اختر الطريقة الأنسب لك — أو أرسل تفاصيل قضيتك في النموذج وسنعاود التواصل معك. المكتب يستقبلكم ${site.hours}.`,
  crumbs: [{ label: 'تواصل معنا' }]
})}

<section class="section">
  <div class="container">
    <div class="contact__grid">
      <div class="contact__info">
        <a class="info reveal" href="tel:${esc(site.phone1)}">
          <span class="info__icon">${icons.phone}</span>
          <span class="info__body"><b>الهاتف وواتساب</b><span dir="ltr">${esc(site.phone1)}</span></span>
        </a>
        <a class="info reveal" data-delay="1" href="tel:${esc(site.phone2)}">
          <span class="info__icon">${icons.phone2}</span>
          <span class="info__body"><b>هاتف إضافي</b><span dir="ltr">${esc(site.phone2)}</span></span>
        </a>
        <a class="info reveal" data-delay="2" href="mailto:${esc(site.email)}">
          <span class="info__icon">${icons.mail}</span>
          <span class="info__body"><b>البريد الإلكتروني</b><span dir="ltr">${esc(site.email)}</span></span>
        </a>
        <a class="info reveal" data-delay="3" href="${esc(site.mapUrl)}" target="_blank" rel="noopener">
          <span class="info__icon">${icons.pin}</span>
          <span class="info__body"><b>العنوان</b><span>${esc(site.address)}</span></span>
        </a>
        <div class="info info--static reveal" data-delay="4">
          <span class="info__icon">${icons.clock}</span>
          <span class="info__body">
            <b>مواعيد العمل</b><span>${esc(site.hours)}</span>
            <span class="badge-open" id="openBadge"></span>
          </span>
        </div>
      </div>

      <form class="form reveal" data-delay="2" id="contactForm" novalidate>
        <h2 class="form__title">أرسل تفاصيل قضيتك</h2>
        <p class="form__hint">تُرسل الرسالة مباشرة إلى واتساب المكتب — سريعة ومضمونة الوصول.</p>

        <div class="field">
          <label for="fName">الاسم</label>
          <input type="text" id="fName" name="name" placeholder="اكتب اسمك بالكامل" required />
        </div>

        <div class="field-row">
          <div class="field">
            <label for="fPhone">رقم الهاتف</label>
            <input type="tel" id="fPhone" name="phone" placeholder="01xxxxxxxxx" dir="ltr" required />
          </div>
          <div class="field">
            <label for="fType">نوع القضية</label>
            <select id="fType" name="type">
              <option>استشارة قانونية عامة</option>
              ${opts}
              <option>أخرى</option>
            </select>
          </div>
        </div>

        <div class="field">
          <label for="fMsg">تفاصيل الموضوع</label>
          <textarea id="fMsg" name="message" rows="5" placeholder="اشرح لنا موقفك باختصار..." required></textarea>
        </div>

        <button type="submit" class="btn btn--wa btn--lg btn--block">
          إرسال عبر واتساب ${icons.whatsapp}
        </button>
        <a class="form__alt" href="mailto:${esc(site.email)}">أو راسلنا على البريد الإلكتروني</a>
      </form>
    </div>

    <div class="branches${list.length > 1 ? ' branches--two' : ''}">
      ${list.map((b, i) => branchCard(site, b, i)).join('')}
    </div>
  </div>
</section>
`;

  const m = seo(data, 'contact', `تواصل معنا | ${site.fullName}`, `تواصل مع ${site.fullName}: ${site.phone1} — ${site.address} — ${site.hours}`);
  return layout(data, {
    title: m.title,
    description: m.description,
    active: 'contact',
    content,
    jsonLd: orgJsonLd(site)
  });
}

/* ================================================================== */
/* 404                                                                 */
/* ================================================================== */
export function notFoundPage(data) {
  const content = `
${pageHero({ title: 'الصفحة غير موجودة', sub: 'الرابط الذي فتحته غير صحيح أو تم نقل الصفحة.', crumbs: [{ label: '404' }] })}
<section class="section">
  <div class="container" style="text-align:center">
    <div class="center-btn reveal" style="gap:.8rem;flex-wrap:wrap">
      <a href="/" class="btn btn--gold btn--lg">العودة للرئيسية</a>
      <a href="/services" class="btn btn--ghost btn--lg">مجالات العمل</a>
      <a href="/contact" class="btn btn--ghost btn--lg">تواصل معنا</a>
    </div>
  </div>
</section>
${ctaBand(data)}
`;
  return layout(data, {
    title: `الصفحة غير موجودة | ${data.site.fullName}`,
    description: 'الصفحة غير موجودة',
    content
  });
}
