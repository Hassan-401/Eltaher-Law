/* قراءة المحتوى من قاعدة بيانات D1 */

const JSON_FIELDS = ['intro', 'offer', 'when_list', 'docs', 'faq', 'related'];

function safeParse(v, fallback) {
  try {
    const p = JSON.parse(v);
    return p ?? fallback;
  } catch {
    return fallback;
  }
}

/* القيم الافتراضية لكتل المحتوى — تحمي الصفحات لو حُذفت كتلة من قاعدة البيانات */
const BLOCK_DEFAULTS = {
  hero: { pill: '', line1: '', line2: '', line3: '', text: '' },
  stats: [],
  home_about: { eyebrow: 'عن المكتب', title: '', lead: '', checks: [] },
  why_items: [],
  process_steps: [],
  about_page: { title: '', sub: '', heading: '', paragraphs: [] },
  about_values: [],
  cta_default: { title: '', text: '' },
  footer_about: '',
  disclaimer: ''
};

/* نص عادي وليس JSON */
const TEXT_BLOCKS = new Set(['footer_about', 'disclaimer']);

export async function loadData(env) {
  const [settingsRes, blocksRes, groupsRes, servicesRes, articlesRes] = await env.DB.batch([
    env.DB.prepare('SELECT key, value FROM settings'),
    env.DB.prepare('SELECT key, value FROM blocks'),
    env.DB.prepare('SELECT * FROM groups ORDER BY sort ASC, id ASC'),
    env.DB.prepare('SELECT * FROM services WHERE published = 1 ORDER BY sort ASC, id ASC'),
    env.DB.prepare('SELECT * FROM articles WHERE published = 1 ORDER BY date DESC, id DESC')
  ]);

  /* الإعدادات */
  const site = {};
  for (const r of settingsRes.results) site[r.key] = r.value;

  /* الكتل */
  const blocks = { ...BLOCK_DEFAULTS };
  for (const r of blocksRes.results) {
    blocks[r.key] = TEXT_BLOCKS.has(r.key) ? r.value : safeParse(r.value, BLOCK_DEFAULTS[r.key] ?? null);
  }
  for (const [k, v] of Object.entries(BLOCK_DEFAULTS)) {
    if (blocks[k] == null) blocks[k] = v;
  }

  /* المجالات */
  const services = servicesRes.results.map((s) => {
    const out = { ...s };
    for (const f of JSON_FIELDS) out[f] = safeParse(s[f], []);
    return out;
  });

  /* المجموعات + المجالات التابعة لكل مجموعة بالترتيب */
  const groups = groupsRes.results.map((g) => ({
    ...g,
    slugs: services.filter((s) => s.group_key === g.key).map((s) => s.slug)
  }));

  const articles = articlesRes.results;

  return { site, blocks, groups, services, articles };
}

/* رقم إصدار المحتوى — يتغيّر مع كل حفظ فيُبطل الكاش فورًا */
export async function getRev(env) {
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'rev'").first();
  return row?.value || '0';
}

export async function bumpRev(env) {
  await env.DB.prepare(
    `INSERT INTO settings (key, value) VALUES ('rev', '1')
     ON CONFLICT(key) DO UPDATE SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT)`
  ).run();
}
