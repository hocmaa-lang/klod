#!/usr/bin/env node
/* Static builder for "קלוד בקליק" (klod.ez-commerce.net). No dependencies.
   src/pages/*.html   -> pages, first line <!--{json meta}-->
   content/guides/*.md -> pillar guides at /<slug>/
   content/posts/*.md  -> daily blog at /blog/<slug>/
   Output: docs/ (GitHub Pages serves main:/docs). */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'docs');
const SITE = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const BASE = SITE.url.replace(/\/$/, '');
const BUILD_ID = Date.now().toString(36);

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mkdirp = p => fs.mkdirSync(p, { recursive: true });
const write = (rel, data) => { const f = path.join(OUT, rel); mkdirp(path.dirname(f)); fs.writeFileSync(f, data); };
const copyDir = (src, dst) => { mkdirp(dst); for (const e of fs.readdirSync(src, { withFileTypes: true })) { const s = path.join(src, e.name), d = path.join(dst, e.name); e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d); } };
const HEB_MONTHS = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const hebDate = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} ב${HEB_MONTHS[m - 1]} ${y}`; };
function todayIL() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date()); }

/* ---------- markdown subset ---------- */
function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => {
    const ext = /^https?:/.test(u) && !u.startsWith(BASE);
    return `<a href="${u}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
  });
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code dir="ltr">${esc(codes[+i])}</code>`);
}
function md(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [], toc = []; let i = 0;
  const isBlock = l => /^(##|###|>|\||-\s|\d+\.\s|```)/.test(l);
  while (i < lines.length) {
    const l = lines[i]; let m;
    if (!l.trim()) { i++; continue; }
    if ((m = l.match(/^```(\S*)\s*(.*)$/))) {
      const label = m[2] || (m[1] && m[1] !== 'text' ? m[1] : ''); const buf = []; i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) { buf.push(lines[i]); i++; }
      i++;
      out.push(`<div class="code">${label ? `<span class="lbl">${esc(label)}</span>` : ''}<button class="copy" type="button">העתקה</button><pre dir="${/^(bash|powershell|sh|json)$/.test(m[1]) || !/[\u0590-\u05FF]/.test(buf.join('')) ? 'ltr' : 'rtl'}"><code>${esc(buf.join('\n'))}</code></pre></div>`);
      continue;
    }
    if ((m = l.match(/^(##|###)\s+(.*)$/))) {
      const t = m[2].trim();
      if (m[1] === '##') { const id = 'h-' + (toc.length + 1); toc.push({ id, t }); out.push(`<h2 id="${id}">${inline(t)}</h2>`); }
      else out.push(`<h3>${inline(t)}</h3>`);
      i++; continue;
    }
    if (/^>\s?/.test(l)) {
      const buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, '')); i++; }
      out.push(`<aside class="answer"><p>${inline(buf.join(' '))}</p></aside>`); continue;
    }
    if (/^\|/.test(l)) {
      const rows = []; while (i < lines.length && /^\|/.test(lines[i])) { rows.push(lines[i]); i++; }
      const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(rows[0]), body = rows.slice(2).map(cells);
      out.push(`<div class="tbl"><table class="stack"><thead><tr>${head.map(h => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map((c, k) => `<td data-l="${esc(head[k] || '')}">${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^-\s+/.test(l)) {
      const buf = []; while (i < lines.length && /^-\s+/.test(lines[i])) { buf.push(lines[i].replace(/^-\s+/, '')); i++; }
      out.push(`<ul>${buf.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`); continue;
    }
    if (/^\d+\.\s+/.test(l)) {
      const buf = []; while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { buf.push(lines[i].replace(/^\d+\.\s+/, '')); i++; }
      out.push(`<ol>${buf.map(x => `<li>${inline(x)}</li>`).join('')}</ol>`); continue;
    }
    const buf = []; while (i < lines.length && lines[i].trim() && !isBlock(lines[i])) { buf.push(lines[i]); i++; }
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return { html: out.join('\n'), toc };
}

/* ---------- content ---------- */
function loadDir(sub, prefix) {
  const dir = path.join(ROOT, 'content', sub);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, '');
    const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    if (!m) throw new Error(`${sub}/${f}: missing front matter`);
    let meta; try { meta = JSON.parse(m[1]); } catch (e) { throw new Error(`${sub}/${f}: front matter is not valid JSON: ${e.message}`); }
    meta.file = f; meta.body = m[2]; meta.kind = sub;
    meta.path = `${prefix}${meta.slug}/`;
    meta.words = m[2].replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length;
    meta.readMinutes = meta.readMinutes || Math.max(3, Math.round(meta.words / 200));
    return meta;
  }).filter(p => !p.draft && p.date <= todayIL())
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'he'));
}
const loadGuides = () => loadDir('guides', '/').sort((a, b) => (a.order || 99) - (b.order || 99));
const loadPosts = () => loadDir('posts', '/blog/');
function loadPages() {
  const dir = path.join(ROOT, 'src', 'pages');
  return fs.readdirSync(dir).filter(f => f.endsWith('.html')).map(f => {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, '');
    const m = raw.match(/^<!--([\s\S]*?)-->\r?\n([\s\S]*)$/);
    if (!m) throw new Error(`${f}: missing meta comment`);
    const meta = JSON.parse(m[1]); meta.body = m[2]; meta.file = f; return meta;
  });
}

/* ---------- schema ---------- */
const PERSON = { '@type': 'Person', '@id': BASE + '/#dvir', name: SITE.person.name, alternateName: SITE.person.nameEn, jobTitle: SITE.person.jobTitle,
  image: BASE + '/assets/img/dvir-sm.jpg', url: BASE + '/about/', worksFor: { '@type': 'Organization', name: 'EZ-Commerce', url: 'https://ez-commerce.net' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'אוניברסיטת בן-גוריון בנגב' }, knowsAbout: ['Claude', 'Claude Code', 'בינה מלאכותית לעסקים', 'איקומרס', 'Amazon', 'Shopify'], sameAs: SITE.person.sameAs };
const WEBSITE = { '@type': 'WebSite', '@id': BASE + '/#site', url: BASE + '/', name: SITE.name, inLanguage: 'he-IL', publisher: { '@id': BASE + '/#dvir' } };
const crumbs = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: BASE + c.path })) });
const faqSchema = faq => faq && faq.length ? { '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) } : null;
const ld = items => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': items.filter(Boolean) }).replace(/</g, '\\u003c')}</script>`;

/* ---------- layout ---------- */
const NAV = [
  { name: 'מדריכים', path: '/guides/' },
  { name: 'קלוד קוד', path: '/claude-code/' },
  { name: 'בלוג', path: '/blog/' },
  { name: 'סדנאות לצוותים', path: '/workshops/' },
  { name: 'מי אני', path: '/about/' },
];
const logo = `<a class="logo" href="/" aria-label="${SITE.name}, לעמוד הבית">קלוד <i>בקליק</i></a>`;
function header(cur) {
  return `<a class="skip" href="#main">דילוג לתוכן</a>
<nav class="top" aria-label="ראשי"><div class="in">
  ${logo}
  <div class="links">${NAV.map(n => `<a href="${n.path}"${cur.startsWith(n.path) ? ' aria-current="page"' : ''}>${n.name}</a>`).join('')}</div>
  <a class="btn p sm" href="${SITE.courseUrl}" target="_blank" rel="noopener">לקורס</a>
</div></nav>`;
}
function footer() {
  return `<footer class="band ftr"><div class="wrap">
  <div>${logo}<p>${esc(SITE.disclaimer)}</p></div>
  <div><b>האתר</b><ul><li><a href="/guides/">כל המדריכים</a></li><li><a href="/blog/">בלוג</a></li><li><a href="/workshops/">סדנאות והטמעה</a></li><li><a href="/about/">מי אני</a></li><li><a href="/accessibility/">הצהרת נגישות</a></li></ul></div>
  <div><b>יצירת קשר</b><ul><li>${SITE.email}</li><li><a href="https://wa.me/${SITE.whatsapp}" target="_blank" rel="noopener">וואטסאפ 052-678-9982</a></li><li><a href="https://ez-commerce.net" target="_blank" rel="noopener">EZ-Commerce</a></li></ul></div>
</div><p class="copy">© ${new Date().getFullYear()} דביר כהן · EZ-Commerce</p></footer>`;
}
function layout({ title, description, path: p, body, schema = [], ogType = 'website', noindex = false }) {
  const canonical = BASE + p;
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
<meta property="og:type" content="${ogType}">
<meta property="og:locale" content="he_IL">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${BASE}/assets/img/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#2323ff">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="${esc(SITE.name)}" href="${BASE}/rss.xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;900&family=Karantina:wght@700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/site.css?v=${BUILD_ID}">
${SITE.ga4 ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${SITE.ga4}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","${SITE.ga4}");</script>` : ""}
${ld(schema)}
</head>
<body>
${header(p)}
<main id="main">
${body}
</main>
${footer()}
<script>window.SITE=${JSON.stringify({ email: SITE.email, whatsapp: SITE.whatsapp, form: SITE.formEndpoint })};</script>
<script src="/assets/js/site.js?v=${BUILD_ID}" defer></script>
</body>
</html>
`;
}

/* ---------- partials ---------- */
const card = p => `<a class="g" href="${p.path}"><span class="k">${esc(p.label || p.category || 'מדריך')}</span><h3>${esc(p.cardTitle || p.title)}</h3><p>${esc(p.description)}</p><span class="v">${p.kind === 'posts' ? `<time datetime="${p.date}">${hebDate(p.date)}</time> · ` : ''}${p.readMinutes} דק׳ קריאה</span></a>`;
function signup(topic = '') {
  return `<section class="band sign" id="signup"><div class="wrap sign-in">
  <div><h2>10 משימות איקומרס שקלוד עושה בשבילך</h2>
    <ul><li>הפרומפטים המדויקים, מוכנים להעתקה</li><li>מותאם לאמזון, שופיפיי ואתרים בעברית</li><li>טיפ חדש פעם בשבוע, בלי ספאם</li></ul></div>
  <div><form class="lead" novalidate data-topic="${esc(topic)}">
    <label class="vh" for="em-${esc(topic) || 'x'}">כתובת מייל</label>
    <input id="em-${esc(topic) || 'x'}" name="email" type="email" placeholder="המייל שלך" autocomplete="email" required>
    <input class="hp" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button class="btn p" type="submit">שלחו לי</button>
  </form><p class="form-msg" role="status" aria-live="polite"></p>
  <p class="fine">המייל משמש רק לשליחת הרשימה והטיפים. אפשר להסיר בכל רגע.</p></div>
</div></section>`;
}
function endCta() {
  return `<section class="end-cta"><h2>רוצים ללמוד את זה איתי, בזמן אמת?</h2>
  <div class="ec-grid">
    <a class="ec" href="${SITE.courseUrl}" target="_blank" rel="noopener"><span class="k">קורס אונליין</span><b>קורס פרומפטים לעסקים</b><span>שני מפגשי זום חיים וקבוצת וואטסאפ, עם פרק סיום על קלוד ו-Claude Code.</span><span class="go">לפרטי הקורס ←</span></a>
    <a class="ec" href="/workshops/"><span class="k">לצוותים ולעסקים</span><b>סדנה או הטמעה בעסק</b><span>סדנה פרקטית לצוות, או שאני בונה לכם את הסוכנים, הדשבורדים והאוטומציות.</span><span class="go">לפרטים ←</span></a>
  </div></section>`;
}
const faqHtml = faq => `<div class="faq">${faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>`;

/* ---------- article ---------- */
function article(p, all) {
  const { html, toc } = md(p.body);
  const sectionName = p.kind === 'posts' ? 'בלוג' : 'מדריכים', sectionPath = p.kind === 'posts' ? '/blog/' : '/guides/';
  const related = all.filter(x => x !== p).slice(0, 3);
  const body = `<article class="post">
<header class="post-hero band"><div class="wrap narrow">
  <nav class="crumbs" aria-label="פירורי לחם"><a href="/">קלוד בקליק</a><span>›</span><a href="${sectionPath}">${sectionName}</a></nav>
  <h1>${esc(p.title)}</h1>
  <p class="lede">${esc(p.description)}</p>
  <div class="byline"><img src="/assets/img/dvir-sm.jpg" alt="" width="44" height="44"><span><b>${esc(SITE.person.name)}</b> · מייסד EZ-Commerce<br>${p.updated ? `עודכן <time datetime="${p.updated}">${hebDate(p.updated)}</time>` : `<time datetime="${p.date}">${hebDate(p.date)}</time>`} · ${p.readMinutes} דקות קריאה</span></div>
</div></header>
<div class="wrap post-grid">
  <aside class="toc" aria-label="תוכן העניינים"><b>במדריך הזה</b><ol>${toc.map(t => `<li><a href="#${t.id}">${esc(t.t)}</a></li>`).join('')}</ol></aside>
  <div class="prose">${html}
  ${p.faq && p.faq.length ? `<h2 id="faq">שאלות נפוצות</h2>${faqHtml(p.faq)}` : ''}
  ${endCta()}
  <div class="author-box"><img src="/assets/img/dvir-sm.jpg" alt="דביר כהן" width="88" height="88" loading="lazy"><div><b>על הכותב: ${esc(SITE.person.name)}</b><p>${esc(SITE.authorBio)}</p><a href="/about/">עוד עליי ←</a></div></div>
  </div>
</div>
</article>
${related.length ? `<section class="band"><div class="wrap"><h2 class="sec">כדאי לקרוא גם</h2><div class="grid">${related.map(card).join('')}</div></div></section>` : ''}
${signup(p.keyword)}`;
  const schema = [
    crumbs([{ name: SITE.name, path: '/' }, { name: sectionName, path: sectionPath }, { name: p.title, path: p.path }]),
    { '@type': p.kind === 'posts' ? 'BlogPosting' : 'TechArticle', headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated || p.date, inLanguage: 'he-IL',
      mainEntityOfPage: BASE + p.path, image: BASE + '/assets/img/og.jpg', keywords: p.keyword, wordCount: p.words, about: p.about || undefined,
      author: { '@id': BASE + '/#dvir', '@type': 'Person', name: SITE.person.name, url: BASE + '/about/' }, publisher: { '@id': BASE + '/#dvir' } },
    PERSON, faqSchema(p.faq)
  ];
  return layout({ title: p.seoTitle || `${p.title} | ${SITE.name}`, description: p.description, path: p.path, body, schema, ogType: 'article' });
}

/* ---------- build ---------- */
function build() {
  mkdirp(OUT); for (const e of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, e), { recursive: true, force: true });
  copyDir(path.join(ROOT, 'assets'), path.join(OUT, 'assets'));
  const guides = loadGuides(), posts = loadPosts(), pages = loadPages();
  const urls = [];
  for (const pg of pages) {
    let body = pg.body
      .replace(/\{\{GUIDES\}\}/g, guides.map(card).join('\n'))
      .replace(/\{\{SOON\}\}/g, soonCards(guides))
      .replace(/\{\{LATEST_POSTS(?::(\d+))?\}\}/g, (m, n) => posts.slice(0, +(n || 3)).map(card).join('\n') || '<p class="muted">הפוסט הראשון בדרך.</p>')
      .replace(/\{\{ALL_POSTS\}\}/g, posts.map(card).join('\n') || '<p class="muted">הפוסט הראשון בדרך.</p>')
      .replace(/\{\{SIGNUP\}\}/g, signup(pg.path))
      .replace(/\{\{END_CTA\}\}/g, endCta())
      .replace(/\{\{COURSE\}\}/g, SITE.courseUrl)
      .replace(/\{\{YEAR\}\}/g, String(new Date().getFullYear()));
    if (pg.faq) body = body.replace('{{FAQ}}', faqHtml(pg.faq));
    const schema = pg.path === '/' ? [WEBSITE, PERSON] : [crumbs([{ name: SITE.name, path: '/' }, { name: pg.crumb || pg.title, path: pg.path }])];
    if (pg.path === '/about/') schema.push(PERSON, { '@type': 'ProfilePage', mainEntity: { '@id': BASE + '/#dvir' } });
    if (pg.faq) schema.push(faqSchema(pg.faq));
    const out = pg.path === '/404/' ? '404.html' : pg.path.replace(/^\//, '') + 'index.html';
    write(out, layout({ title: pg.title, description: pg.description, path: pg.path, body, schema, noindex: !!pg.noindex }));
    if (!pg.noindex) urls.push({ loc: pg.path, pri: pg.path === '/' ? '1.0' : '0.8', lastmod: todayIL() });
  }
  for (const p of guides) { write(p.path.slice(1) + 'index.html', article(p, guides)); urls.push({ loc: p.path, pri: '0.9', lastmod: p.updated || p.date }); }
  for (const p of posts) { write(p.path.slice(1) + 'index.html', article(p, posts)); urls.push({ loc: p.path, pri: '0.7', lastmod: p.updated || p.date }); }
  const all = [...guides, ...posts];
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${BASE}${u.loc}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.pri}</priority></url>`).join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Claude-SearchBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
  write('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(SITE.name)}</title><link>${BASE}/</link><atom:link href="${BASE}/rss.xml" rel="self" type="application/rss+xml"/><description>${esc(SITE.description)}</description><language>he</language>\n${all.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(p => `<item><title>${esc(p.title)}</title><link>${BASE}${p.path}</link><guid>${BASE}${p.path}</guid><pubDate>${new Date(p.date + 'T06:00:00+02:00').toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`).join('\n')}\n</channel></rss>\n`);
  write('llms.txt', `# ${SITE.name}\n\n> ${SITE.llmsSummary}\n\n## מדריכים\n${guides.map(p => `- [${p.title}](${BASE}${p.path}): ${p.description}`).join('\n')}\n\n## בלוג\n${posts.map(p => `- [${p.title}](${BASE}${p.path}): ${p.description}`).join('\n')}\n\n## עמודים\n${pages.filter(p => !p.noindex).map(p => `- [${p.crumb || p.title}](${BASE}${p.path}): ${p.description}`).join('\n')}\n`);
  if (SITE.cname) write('CNAME', SITE.cname + '\n');
  write('.nojekyll', '');
  console.log(`built ${pages.length} pages + ${guides.length} guides + ${posts.length} posts -> docs/ (${BASE})`);
}

function soonCards(guides) {
  const f = path.join(__dirname, 'content', 'guides-queue.json'); if (!fs.existsSync(f)) return '';
  const have = new Set(guides.map(g => g.slug));
  return JSON.parse(fs.readFileSync(f, 'utf8')).guides.filter(g => !have.has(g.slug)).slice(0, 4)
    .map(g => `    <div class="g soon"><span class="k">בקרוב</span><h3>${esc(g.title)}</h3><p>${esc(g.blurb)}</p></div>`).join('\n');
}
module.exports = { md, loadGuides, loadPosts, loadPages, SITE };
if (require.main === module) build();
