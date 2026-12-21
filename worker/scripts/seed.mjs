/* يولّد ملف SQL يملأ قاعدة البيانات بكل محتوى الموقع الحالي.
   التشغيل:  node worker/scripts/seed.mjs                */

import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..', '..');

const site = require(join(ROOT, 'build/data/site.js'));
const services = require(join(ROOT, 'build/data/services.js'));
const groups = require(join(ROOT, 'build/data/groups.js'));
const articles = require(join(ROOT, 'build/data/articles.js'));

/* تهريب النص لـ SQL */
const q = (v) => "'" + String(v ?? '').replace(/'/g, "''") + "'";
const j = (v) => q(JSON.stringify(v ?? []));

const out = [];
const push = (s) => out.push(s);

/* ---------- الإعدادات العامة ---------- */
const settings = {
  name: site.name,
  fullName: site.fullName,
  shortName: site.shortName,
  tagline: site.tagline,
  phone1: site.phone1,
  phone2: site.phone2,
  whatsapp: site.whatsapp,
  email: site.email,
  address: site.address,
  addressStreet: site.addressStreet,
  addressCity: site.addressCity,
  addressRegion: site.addressRegion,
  mapUrl: site.mapUrl,
  mapEmbed: site.mapEmbed,
  hours: site.hours,
  hoursShort: site.hoursShort,
  opensHour: String(site.opensHour),
  closesHour: String(site.closesHour),
  experience: String(site.experience),
  metaDescription:
    `${site.fullName} — خبرة ${site.experience} عامًا في جميع التخصصات: جنايات، جنح، أحوال شخصية، مدني، تعويضات، ضرائب، عقاري. ${site.addressCity} - ${site.addressRegion}. اتصل: ${site.phone1}`
};
for (const [k, v] of Object.entries(settings)) {
  push(`INSERT INTO settings (key,value) VALUES (${q(k)},${q(v)});`);
}

/* ---------- كتل المحتوى ---------- */
const blocks = {
  hero: {
    pill: `خبرة تمتد لأكثر من ${site.experience} عامًا في الساحة القانونية`,
    line1: 'نُدافع عن حقك',
    line2: 'بخبرة ومهنية',
    line3: 'لا تقبل المساومة',
    text: `${site.fullName} — فريق قانوني متكامل يقدّم لك الاستشارة الدقيقة والترافع القوي أمام كافة درجات التقاضي، في جميع التخصصات.`
  },

  stats: [
    { num: String(site.experience), suffix: '+', label: 'عامًا من الخبرة العملية' },
    { num: '', suffix: '', label: 'تخصصًا قانونيًا نغطيه' }, // num فارغ = عدد المجالات تلقائيًا
    { num: '4', suffix: '', label: 'درجات تقاضٍ نترافع أمامها' },
    { num: '100', suffix: '%', label: 'سرّية تامة للموكلين' }
  ],

  home_about: {
    eyebrow: 'عن المكتب',
    title: 'كيان قانوني <span class="grad">يوثَق به</span> منذ ' + site.experience + ' عامًا',
    lead: `تأسّس ${site.fullName} ليكون سندًا قانونيًا لعملائه من الأفراد والشركات. نؤمن أن كل قضية لها تفاصيلها الخاصة، ولذلك نبني دفاعنا على دراسة مستفيضة للملف، وخطة عمل واضحة تُطلع عليها من اليوم الأول.`,
    checks: [
      'دراسة مجانية مبدئية لملف القضية قبل التعاقد',
      'تقرير واضح عن فرص النجاح والمخاطر المحتملة',
      'سرّية مطلقة في التعامل مع بيانات ومستندات الموكل',
      'متابعة دورية وإخطارك بكل جلسة وكل مستجد'
    ]
  },

  why_items: [
    { t: 'خبرة ' + site.experience + ' عامًا', d: 'خبرة تراكمية أمام مختلف المحاكم والنيابات تجعلنا نتوقع مسار قضيتك قبل أن يبدأ.' },
    { t: 'مكتب لكل التخصصات', d: 'لن تحتاج للبحث عن محامٍ آخر لكل نوع قضية — كل ملفاتك القانونية تُدار من مكان واحد.' },
    { t: 'وضوح في الأتعاب', d: 'اتفاق مكتوب على الأتعاب والمصروفات من البداية، بلا مفاجآت في منتصف الطريق.' },
    { t: 'تواصل مباشر', d: 'تتواصل مع المحامي المسؤول عن ملفك مباشرة عبر الهاتف أو واتساب، وتصلك تحديثات كل جلسة.' },
    { t: 'سرّية تامة', d: 'كل ما يُقال داخل جدران المكتب أو يُرسل إلينا يظل سرًا مهنيًا لا يُفشى تحت أي ظرف.' },
    { t: 'مواعيد مرنة', d: 'نستقبلك ' + site.hours + ' — مواعيد تناسب ارتباطات عملك.' }
  ],

  process_steps: [
    { t: 'التواصل والاستماع', d: 'تتصل أو تراسلنا، ونستمع لتفاصيل موقفك كاملة دون استعجال، ونحدد موعدًا للقاء بالمكتب.' },
    { t: 'دراسة الملف والمستندات', d: 'نفحص الأوراق ونحدد المركز القانوني، ونخبرك بصراحة بفرصك والمخاطر المحتملة.' },
    { t: 'خطة الدفاع والاتفاق', d: 'نضع خطة واضحة بالخطوات والمواعيد والأتعاب، ونوقّع اتفاقًا مكتوبًا يحفظ حق الطرفين.' },
    { t: 'الترافع والمتابعة', d: 'نحضر الجلسات ونقدّم المذكرات، ونوافيك بنتيجة كل جلسة أولًا بأول حتى صدور الحكم وتنفيذه.' }
  ],

  about_page: {
    title: `${site.experience} عامًا في خدمة الحق`,
    sub: `${site.fullName} — كيان قانوني متكامل يقدّم الاستشارة والترافع في جميع التخصصات، من قلب ${site.addressCity}.`,
    heading: 'مكتب يبدأ من <span class="grad">تفاصيل ملفك</span>',
    paragraphs: [
      `تأسّس المكتب ليكون سندًا قانونيًا للأفراد والشركات على السواء. وعلى مدى ${site.experience} عامًا، تعاملنا مع ملفات تتراوح بين الجنايات الكبرى والمنازعات العقارية والضريبية وقضايا الأسرة، وخرجنا منها بقناعة واحدة: لا توجد قضيتان متطابقتان، وأي حل جاهز هو حل خاطئ.`,
      'لهذا نبدأ دائمًا من الأوراق. نقرأ الملف كاملًا، ونحدد المركز القانوني بدقة، ثم نضع خطة مكتوبة بالخطوات والمواعيد والاحتمالات. وإن كان الأنفع للموكل ألا يدخل في نزاع قضائي من الأساس، نقول له ذلك صراحة — فالنصيحة الصادقة أبقى من قضية تُكسب اليوم وتخسر الثقة غدًا.',
      `موقع المكتب في ${site.addressCity} جعل لنا خبرة خاصة بمنازعات وحدات وأراضي المدن الجديدة وقرارات التخصيص والأقساط، إلى جانب تخصصنا المعلن في الاستشارات العقارية عمومًا.`
    ]
  },

  about_values: [
    { icon: 'shield', t: 'الصراحة قبل التعاقد', d: 'نخبرك بفرصك الحقيقية ومخاطر قضيتك قبل أن تدفع جنيهًا واحدًا، حتى لو كان ذلك سببًا في ألا تتعاقد معنا.' },
    { icon: 'doc', t: 'كل شيء مكتوب', d: 'الأتعاب والمصروفات ونطاق العمل تُحدَّد في اتفاق مكتوب يحفظ حق الطرفين ويمنع أي خلاف لاحق.' },
    { icon: 'chat', t: 'لا تنقطع عنك', d: 'تصلك نتيجة كل جلسة أولًا بأول، وتتواصل مع المحامي المسؤول عن ملفك مباشرة لا عبر وسيط.' },
    { icon: 'scales', t: 'سر المهنة', d: 'كل ما تخبرنا به يظل سرًا مهنيًا لا يُفشى، سواء تعاقدنا معك أو لم نتعاقد.' }
  ],

  cta_default: {
    title: 'هل تحتاج رأيًا قانونيًا اليوم؟',
    text: 'لا تترك قرارك للتخمين. تواصل معنا الآن واحصل على توجيه قانوني واضح لموقفك.'
  },

  footer_about: `خبرة ${site.experience} عامًا في خدمة الأفراد والشركات — نُدافع عن حقك بمهنية والتزام.`,

  disclaimer: 'المحتوى المعروض لأغراض التعريف بالمكتب ولا يُعد استشارة قانونية بذاته.'
};

for (const [k, v] of Object.entries(blocks)) {
  const val = typeof v === 'string' ? v : JSON.stringify(v);
  push(`INSERT INTO blocks (key,value) VALUES (${q(k)},${q(val)});`);
}

/* ---------- المجموعات ---------- */
groups.forEach((g, i) => {
  push(
    `INSERT INTO groups (key,title,sub,icon,sort) VALUES (${q(g.key)},${q(g.title)},${q(g.sub)},${q(g.icon)},${i});`
  );
});

/* ---------- مجالات العمل (بترتيب المجموعات) ---------- */
const bySlug = Object.fromEntries(services.map((s) => [s.slug, s]));
let order = 0;
for (const g of groups) {
  for (const slug of g.slugs) {
    const s = bySlug[slug];
    if (!s) throw new Error('مجال غير موجود: ' + slug);
    push(
      `INSERT INTO services (slug,group_key,icon,title,nav_title,short,tagline,intro,offer,when_list,docs,faq,related,sort,published) VALUES (` +
        [
          q(s.slug), q(g.key), q(s.icon), q(s.title), q(s.navTitle), q(s.short), q(s.tagline),
          j(s.intro), j(s.offer), j(s.when), j(s.docs), j(s.faq), j(s.related),
          order++, 1
        ].join(',') +
        `);`
    );
  }
}

/* ---------- المقالات ---------- */
for (const a of articles) {
  push(
    `INSERT INTO articles (slug,title,excerpt,category,service_slug,date,body,published) VALUES (` +
      [q(a.slug), q(a.title), q(a.excerpt), q(a.category), q(a.service || ''), q(a.date), q(a.body), 1].join(',') +
      `);`
  );
}

const sql = out.join('\n') + '\n';
mkdirSync(join(ROOT, 'worker'), { recursive: true });
writeFileSync(join(ROOT, 'worker', 'seed.sql'), sql, 'utf8');

console.log(`تم توليد worker/seed.sql`);
console.log(`  الإعدادات : ${Object.keys(settings).length}`);
console.log(`  الكتل     : ${Object.keys(blocks).length}`);
console.log(`  المجموعات : ${groups.length}`);
console.log(`  المجالات  : ${order}`);
console.log(`  المقالات  : ${articles.length}`);
console.log(`  الحجم     : ${(sql.length / 1024).toFixed(1)} KB`);
