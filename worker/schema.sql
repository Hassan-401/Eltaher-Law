-- قاعدة بيانات موقع مكتب الطاهر للمحاماة
-- كل محتوى الموقع يُخزَّن هنا ويُعدَّل من لوحة التحكم

DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS admin_users;
DROP TABLE IF EXISTS articles;
DROP TABLE IF EXISTS services;
DROP TABLE IF EXISTS groups;
DROP TABLE IF EXISTS blocks;
DROP TABLE IF EXISTS settings;

-- الإعدادات العامة (اسم المكتب، التليفونات، العنوان، المواعيد...)
CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

-- كتل المحتوى القابلة للتعديل (نصوص الصفحات، القوائم المتكررة) — JSON أو نص
CREATE TABLE blocks (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

-- مجموعات مجالات العمل
CREATE TABLE groups (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  key   TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  sub   TEXT NOT NULL DEFAULT '',
  icon  TEXT NOT NULL DEFAULT 'scales',
  sort  INTEGER NOT NULL DEFAULT 0
);

-- مجالات العمل
CREATE TABLE services (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  slug      TEXT UNIQUE NOT NULL,
  group_key TEXT NOT NULL DEFAULT '',
  icon      TEXT NOT NULL DEFAULT 'scales',
  title     TEXT NOT NULL,
  nav_title TEXT NOT NULL,
  short     TEXT NOT NULL DEFAULT '',
  tagline   TEXT NOT NULL DEFAULT '',
  intro     TEXT NOT NULL DEFAULT '[]',   -- JSON: ["فقرة", "فقرة"]
  offer     TEXT NOT NULL DEFAULT '[]',   -- JSON: [{"t":"","d":""}]
  when_list TEXT NOT NULL DEFAULT '[]',   -- JSON: ["بند"]
  docs      TEXT NOT NULL DEFAULT '[]',   -- JSON: ["مستند"]
  faq       TEXT NOT NULL DEFAULT '[]',   -- JSON: [{"q":"","a":""}]
  related   TEXT NOT NULL DEFAULT '[]',   -- JSON: ["slug"]
  sort      INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX idx_services_group ON services(group_key, sort);

-- المقالات
CREATE TABLE articles (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  slug         TEXT UNIQUE NOT NULL,
  title        TEXT NOT NULL,
  excerpt      TEXT NOT NULL DEFAULT '',
  category     TEXT NOT NULL DEFAULT '',
  service_slug TEXT NOT NULL DEFAULT '',
  date         TEXT NOT NULL DEFAULT '',
  body         TEXT NOT NULL DEFAULT '',
  published    INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX idx_articles_date ON articles(date DESC);

-- مستخدمو لوحة التحكم
CREATE TABLE admin_users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT ''
);

-- جلسات الدخول
CREATE TABLE sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX idx_sessions_exp ON sessions(expires_at);
