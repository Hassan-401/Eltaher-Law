/* مكتب الطاهر للمحاماة — Cloudflare Worker
   يقدّم الموقع العام من قاعدة بيانات D1، ولوحة التحكم على /admin */

import { loadData, getRev } from './db.js';
import { homePage, aboutPage, servicesPage, servicePage, articlesPage, articlePage, contactPage, notFoundPage } from './render/pages.js';
import { handleAdmin } from './admin/router.js';

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'SAMEORIGIN'
};

const htmlResponse = (body, { status = 200, cache = 'public, max-age=0, s-maxage=3600' } = {}) =>
  new Response(body, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': cache, ...SECURITY_HEADERS }
  });

/* روابط الموقع القديمة (.html) تُحوَّل للروابط الجديدة حفاظًا على ترتيب جوجل */
function legacyRedirect(pathname) {
  if (!pathname.endsWith('.html')) return null;
  const clean = pathname.slice(0, -5);
  if (clean === '/index') return '/';
  return clean;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    let pathname = decodeURIComponent(url.pathname);

    /* توحيد النطاق: www تُحوَّل إلى النطاق الأساسي حتى لا يرى جوجل محتوى مكررًا */
    if (url.hostname.startsWith('www.')) {
      const apex = url.hostname.slice(4);
      return Response.redirect(`${url.protocol}//${apex}${url.pathname}${url.search}`, 301);
    }

    /* شطب الشرطة الأخيرة */
    if (pathname.length > 1 && pathname.endsWith('/')) {
      return Response.redirect(url.origin + pathname.replace(/\/+$/, '') + url.search, 301);
    }

    /* تحويل الروابط القديمة */
    const legacy = legacyRedirect(pathname);
    if (legacy) return Response.redirect(url.origin + legacy + url.search, 301);

    /* ---------- لوحة التحكم ---------- */
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      try {
        const data = await loadData(env);
        const res = await handleAdmin(request, env, url, data);
        const headers = new Headers(res.headers);
        headers.set('x-robots-tag', 'noindex, nofollow');
        for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
        return new Response(res.body, { status: res.status, headers });
      } catch (err) {
        return new Response('خطأ في لوحة التحكم: ' + err.message, {
          status: 500,
          headers: { 'content-type': 'text/plain; charset=utf-8' }
        });
      }
    }

    /* ---------- الصور المرفوعة من لوحة التحكم (R2) ---------- */
    if (pathname.startsWith('/media/')) {
      const key = pathname.slice('/media/'.length);
      if (!key || !env.MEDIA) return new Response('Not found', { status: 404 });
      const obj = await env.MEDIA.get(key);
      if (!obj) return new Response('Not found', { status: 404 });
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set('etag', obj.httpEtag);
      headers.set('cache-control', 'public, max-age=31536000, immutable');
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
      return new Response(obj.body, { headers });
    }

    /* ---------- robots / sitemap ---------- */
    if (pathname === '/robots.txt') {
      return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${url.origin}/sitemap.xml\n`, {
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' }
      });
    }

    if (pathname === '/sitemap.xml') {
      const data = await loadData(env);
      const today = new Date().toISOString().slice(0, 10);
      const urls = ['/', '/about', '/services', '/articles', '/contact']
        .concat(data.services.map((s) => `/services/${s.slug}`))
        .concat(data.articles.map((a) => `/articles/${a.slug}`));
      const xml =
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        urls.map((u) => `  <url><loc>${url.origin}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
        `\n</urlset>`;
      return new Response(xml, {
        headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' }
      });
    }

    /* ---------- الصفحات العامة (مع كاش) ---------- */
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    const cache = caches.default;
    let rev = '0';
    let cacheKey = null;
    try {
      rev = await getRev(env);
      cacheKey = new Request(`${url.origin}${pathname}?__v=${rev}`, { method: 'GET' });
      const hit = await cache.match(cacheKey);
      if (hit) return hit;
    } catch {
      /* لو فشل الكاش نكمل عادي */
    }

    let data;
    try {
      data = await loadData(env);
    } catch (err) {
      return new Response('تعذّر تحميل المحتوى: ' + err.message, {
        status: 500,
        headers: { 'content-type': 'text/plain; charset=utf-8' }
      });
    }

    let body = null;
    let status = 200;

    if (pathname === '/') body = homePage(data);
    else if (pathname === '/about') body = aboutPage(data);
    else if (pathname === '/services') body = servicesPage(data);
    else if (pathname === '/articles') body = articlesPage(data);
    else if (pathname === '/contact') body = contactPage(data);
    else if (pathname.startsWith('/services/')) {
      const slug = pathname.slice('/services/'.length);
      const s = data.services.find((x) => x.slug === slug);
      if (s) body = servicePage(data, s);
    } else if (pathname.startsWith('/articles/')) {
      const slug = pathname.slice('/articles/'.length);
      const a = data.articles.find((x) => x.slug === slug);
      if (a) body = articlePage(data, a);
    }

    if (body === null) {
      body = notFoundPage(data);
      status = 404;
    }

    const res = htmlResponse(body, { status, cache: status === 200 ? 'public, max-age=0, s-maxage=3600' : 'no-store' });

    if (status === 200 && cacheKey) {
      try {
        ctx.waitUntil(cache.put(cacheKey, res.clone()));
      } catch {
        /* تجاهل */
      }
    }

    return res;
  }
};
