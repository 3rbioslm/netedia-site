// /sitemap.xml = pages statiques (sitemap-static.xml) + réalisations et actualités créées depuis l'admin.
import { getDb, getItems } from '../lib/util.js';
const BASE = 'https://netedia.be';
export async function onRequestGet({ request, env }) {
  let xml = await (await env.ASSETS.fetch(new URL('/sitemap-static.xml', request.url))).text();
  let add = '';
  try {
    const db = await getDb(env);
    for (const type of ['realisations', 'actualites'])
      for (const it of await getItems(db, type))
        for (const l of ['fr', 'nl', 'en']) {
          if (l !== 'fr' && !it.i18n?.[l]?.title) continue;
          add += '\n  <url><loc>' + BASE + (l === 'fr' ? '' : '/' + l) + '/' + type + '/' + it.id + '</loc><lastmod>' + it.date + '</lastmod></url>';
        }
  } catch (e) { /* base absente : sitemap statique seul */ }
  return new Response(xml.replace('</urlset>', add + '\n</urlset>'), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}
