// Page de détail rendue côté serveur (indexable par Google) : /realisations/<id>, /actualites/<id>, /en/..., /nl/...
import { SEC, getDb, getItems } from './util.js';
const BASE = 'https://netedia.be';
const LABELS = {
  fr: { video: 'Vidéo', social: 'Social Media', web: 'Web', graphisme: 'Graphisme', discord: 'Discord' },
  en: { video: 'Video', social: 'Social media', web: 'Web', graphisme: 'Graphic design', discord: 'Discord' },
  nl: { video: 'Video', social: 'Sociale media', web: 'Web', graphisme: 'Grafisch ontwerp', discord: 'Discord' }
};
const NF = { fr: 'Contenu introuvable.', en: 'Content not found.', nl: 'Inhoud niet gevonden.' };
const e = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const path = (l, t, id) => (l === 'fr' ? '' : '/' + l) + '/' + t + '/' + id;
const lit = s => s.replace(/\$/g, '$$$$');

export async function renderPage({ request, env, params }, type, lang) {
  const u = new URL(request.url), id = String(params.id || '');
  const tpl = await env.ASSETS.fetch(new URL((lang === 'fr' ? '' : '/' + lang) + '/detail', u.origin));
  let html = await tpl.text(), items = [];
  try { items = await getItems(await getDb(env), type); } catch (err) { /* base indisponible : page « introuvable » */ }
  const it = items.find(x => x.id === id);

  let status = 200, title, desc, inner, ld = '', canonical = BASE + path(lang, type, id), alts = '';
  if (!it) {
    status = 404; title = NF[lang] + ' — Netedia'; desc = NF[lang];
    inner = '<p class="lede">' + e(NF[lang]) + '</p>';
  } else {
    const L = it.i18n?.[lang] || {};
    const pick = k => L[k] || it[k] || '';
    if (!(lang === 'fr' || L.title)) canonical = BASE + path('fr', type, id);
    title = pick('title') + ' — Netedia';
    desc = (pick('summary') || pick('body')).replace(/\s+/g, ' ').slice(0, 155);
    const cat = type === 'realisations' ? (LABELS[lang][it.category] || it.category) : it.category;
    inner = '<p class="eyebrow">' + e(cat) + '</p><h1 class="display-2">' + e(pick('title')) + '</h1>'
      + (pick('client') ? '<p class="lede">' + e(pick('client')) + '</p>' : '')
      + (it.image ? '<img src="' + e(it.image) + '" alt="' + e(pick('title')) + '" style="max-width:100%;margin:24px 0">' : '')
      + pick('body').split(/\n\s*\n/).filter(p => p.trim()).map(p => '<p>' + e(p.trim()) + '</p>').join('');
    for (const l of ['fr', 'nl', 'en']) if (l === 'fr' || it.i18n?.[l]?.title) alts += '<link rel="alternate" hreflang="' + l + '" href="' + BASE + path(l, type, id) + '">\n';
    alts += '<link rel="alternate" hreflang="x-default" href="' + BASE + path('fr', type, id) + '">\n';
    ld = '<script type="application/ld+json">' + JSON.stringify({
      '@context': 'https://schema.org', '@type': type === 'actualites' ? 'Article' : 'CreativeWork',
      headline: pick('title'), description: desc, datePublished: it.date, inLanguage: lang,
      image: it.image ? (it.image.startsWith('/') ? BASE + it.image : it.image) : undefined,
      publisher: { '@type': 'Organization', name: 'Netedia', url: BASE }
    }).replace(/</g, '\\u003c') + '</script>';
  }
  const head = '<base href="' + (lang === 'fr' ? '/' : '/' + lang + '/') + '">\n'
    + '<meta name="description" content="' + e(desc) + '">\n<link rel="canonical" href="' + canonical + '">\n' + alts
    + '<meta property="og:title" content="' + e(title) + '">\n<meta property="og:description" content="' + e(desc) + '">\n<meta property="og:url" content="' + canonical + '">\n'
    + (it ? '' : '<meta name="robots" content="noindex">\n')
    + (it?.image ? '<meta property="og:image" content="' + e(it.image.startsWith('/') ? BASE + it.image : it.image) + '">\n' : '') + ld + '\n';

  html = html
    .replace(/<meta name="(?:description|robots)"[^>]*>\s*/g, '')
    .replace(/<meta property="og:(?:title|description|url)"[^>]*>\s*/g, '')
    .replace(/<link rel="(?:canonical|alternate)"[^>]*>\s*/g, '')
    .replace(/<title>.*?<\/title>/s, () => '<title>' + e(title) + '</title>')
    .replace(/(<meta charset[^>]*>)/i, (m, a) => a + '\n' + head)
    .replace(/<div id="detail"><\/div>/, () => '<div id="detail" data-ssr="1">' + inner + '</div>')
    .replace('href="#main"', 'href="' + u.pathname + '#main"');
  if (it) {
    const sw = '<div class="lang-switch" role="group" aria-label="Langue / Language / Taal">' + ['fr', 'nl', 'en'].map(l => '<a href="' + path(l, type, id) + '" hreflang="' + l + '"' + (l === lang ? ' aria-current="true"' : '') + '>' + l.toUpperCase() + '</a>').join('') + '</div>';
    html = html.replace(/<div class="lang-switch".*?<\/div>/gs, () => sw);
  }
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60', ...SEC } });
}
