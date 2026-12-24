-- إضافة: أكواد التتبع، عناوين SEO لكل صفحة، الفرع الثاني، صور المقالات
-- مطبّقة بالفعل على قاعدة بيانات الإنتاج — هذا الملف للتوثيق وللنسخ المحلية

ALTER TABLE services ADD COLUMN seo_title       TEXT NOT NULL DEFAULT '';
ALTER TABLE services ADD COLUMN seo_description TEXT NOT NULL DEFAULT '';

ALTER TABLE articles ADD COLUMN seo_title       TEXT NOT NULL DEFAULT '';
ALTER TABLE articles ADD COLUMN seo_description TEXT NOT NULL DEFAULT '';
ALTER TABLE articles ADD COLUMN cover           TEXT NOT NULL DEFAULT '';

-- سجل الصور المرفوعة إلى R2
CREATE TABLE IF NOT EXISTS media (
  key        TEXT PRIMARY KEY,
  filename   TEXT NOT NULL DEFAULT '',
  mime       TEXT NOT NULL DEFAULT '',
  size       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ''
);

-- أكواد التتبع والفرع الثاني
INSERT OR IGNORE INTO settings (key,value) VALUES
  ('gtm_id',''), ('ga4_id',''), ('ads_id',''), ('head_code',''), ('body_code',''),
  ('branch2_enabled','0'), ('branch2_name','الفرع الثاني'), ('branch2_address',''),
  ('branch2_phone',''), ('branch2_hours',''), ('branch2_map_url',''), ('branch2_map_embed','');

-- عناوين SEO للصفحات الثابتة
INSERT OR IGNORE INTO blocks (key,value) VALUES
  ('seo_pages','{"home":{"t":"","d":""},"about":{"t":"","d":""},"services":{"t":"","d":""},"articles":{"t":"","d":""},"contact":{"t":"","d":""}}');
