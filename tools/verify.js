#!/usr/bin/env node
/* Requirements test over the built site (docs/). Never push when it fails. Exit 1 on any failure. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs');
const SITE = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const { loadGuides, loadPosts } = require('../build.js');

const fails = []; let checks = 0;
const ok = (c, m) => { checks++; if (!c) fails.push(m); };
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const html = walk(OUT).filter(f => f.endsWith('.html'));
const rel = f => '/' + path.relative(OUT, f).replace(/\\/g, '/');
const text = s => s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<pre[\s\S]*?<\/pre>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ');
const get = (s, re) => { const m = s.match(re); return m ? m[1] : null; };
const read = p => fs.readFileSync(path.join(OUT, p), 'utf8');

/* 1. keyword alignment from the research (Google Ads Keyword Planner, IL, Nov-2026) */
const home = read('index.html');
ok(/קלוד בעברית/.test(get(home, /<title>([^<]*)/)), 'home title must contain "קלוד בעברית"');
ok(/קלוד בעברית/.test(text(get(home, /<h1[^>]*>([\s\S]*?)<\/h1>/) || '')), 'home H1 must contain "קלוד בעברית"');
ok(home.includes('href="/claude-code/"'), 'home must link the pillar guide /claude-code/');
const cc = fs.existsSync(path.join(OUT, 'claude-code/index.html')) ? read('claude-code/index.html') : '';
ok(cc, 'pillar guide /claude-code/ must exist');
ok(/קלוד קוד/.test(get(cc, /<title>([^<]*)/) || '') && /Claude Code/.test(get(cc, /<title>([^<]*)/) || ''), 'guide title must carry both "קלוד קוד" and "Claude Code"');
ok((text(cc).match(/קלוד קוד/g) || []).length >= 15, 'guide should use "קלוד קוד" naturally ≥15 times');

/* 2. brand safety: independent site, not impersonating Anthropic */
for (const f of html) {
  const s = fs.readFileSync(f, 'utf8'), r = rel(f), tx = text(s);
  ok(tx.includes('לא קשור ל-Anthropic') || tx.includes('אינו קשור ל-Anthropic'), `${r}: independence disclaimer missing`);
  ok(!/anthropic\.com\/(?:images|_next)|claude-logo|logo-anthropic/i.test(s), `${r}: must not embed Anthropic/Claude logos`);
  /* technical SEO */
  const t = get(s, /<title>([^<]*)<\/title>/), d = get(s, /<meta name="description" content="([^"]*)"/);
  ok(t && t.length >= 15 && t.length <= 80, `${r}: title length ${t && t.length} (15-80)`);
  ok(d && d.length >= 70 && d.length <= 175, `${r}: description length ${d && d.length} (70-175)`);
  ok((s.match(/<h1[\s>]/g) || []).length === 1, `${r}: exactly one H1`);
  ok(/<link rel="canonical" href="https:\/\/klod\.ez-commerce\.net\/[^"]*">/.test(s), `${r}: canonical`);
  ok(/<html lang="he" dir="rtl">/.test(s), `${r}: lang/dir`);
  ok(!/\{\{[A-Z_]+/.test(s), `${r}: unreplaced placeholder`);
  for (const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch (e) { ok(false, `${r}: invalid JSON-LD`); } }
  for (const m of s.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) { const u = m[1]; ok(fs.existsSync(u.endsWith('/') ? path.join(OUT, u, 'index.html') : path.join(OUT, u)), `${r}: broken internal link ${u}`); }
  for (const m of s.matchAll(/<img\b[^>]*>/g)) ok(/\balt="/.test(m[0]), `${r}: <img> without alt`);
  ok(!/\d\+\s+[֐-׿]/.test(text(s.replace(/<b>[^<]*<\/b>/g, ''))), `${r}: "N+ word" flips in RTL — write "יותר מ-N"`);
  for (const bad of ['LATI', 'M19', 'Ruthie', 'מובטח', 'הכי טוב בעולם', 'רשמי של Anthropic']) ok(!tx.includes(bad), `${r}: banned phrase "${bad}"`);
  ok(!/\bTODO\b|lorem/i.test(tx), `${r}: leftover placeholder text`);
}

/* 3. articles: GEO structure, facts discipline, funnel CTA at the end */
const arts = [...loadGuides(), ...loadPosts()];
const slugs = new Set();
for (const p of arts) {
  const id = `${p.kind}/${p.slug}`, body = p.body.replace(/\r/g, '');
  ok(!slugs.has(p.slug), `${id}: duplicate slug`); slugs.add(p.slug);
  ok(/^[a-z0-9-]+$/.test(p.slug), `${id}: slug latin-lowercase-hyphen`);
  ok(p.title && p.description && p.keyword, `${id}: missing meta`);
  ok(p.description.length <= 165, `${id}: description too long`);
  ok(/^\s*>\s?\S/.test(body), `${id}: must open with an answer callout`);
  ok(p.title.includes(p.keyword), `${id}: keyword not in title`);
  ok(body.split(/\n\s*\n/).slice(0, 2).join(' ').includes(p.keyword), `${id}: keyword not in opening`);
  ok(body.split('\n').some(l => /^##\s/.test(l) && l.includes(p.keyword)), `${id}: keyword not in any H2`);
  ok(p.words >= (p.kind === 'guides' ? 2500 : 900), `${id}: ${p.words} words — too short (quality bar: guides 2500, posts 900)`);
  const official = (body.match(/\]\(https:\/\/(?:code|docs|support)\.claude\.com[^)]*\)|\]\(https:\/\/(?:www\.)?(?:anthropic|claude)\.com[^)]*\)/g) || []).length;
  ok(official >= (p.kind === 'guides' ? 3 : 1), `${id}: ${official} links to official sources — guides need 3, posts 1`);
  ok((body.match(/^```/gm) || []).length >= 2, `${id}: needs at least one copyable code block (prompt or command)`);
  ok(body.split('\n').filter(l => /^##\s/.test(l)).length >= 4, `${id}: needs at least 4 H2 sections`);
  ok(/\]\(\/[a-z]/.test(body), `${id}: needs at least one internal link`);
  ok(Array.isArray(p.faq) && p.faq.length >= 3, `${id}: needs ≥3 FAQ`);
  ok(!/^#\s/m.test(body.replace(/```[\s\S]*?```/g, '')) && !/<[a-z]/i.test(body.replace(/```[\s\S]*?```/g, '')), `${id}: markdown outside the subset`);
  ok(!/₪\s?\d|\d\s?₪|\$\d+\s*(?:לחודש|בחודש)|per month/.test(body), `${id}: prices are not stated in articles (they change) — link to the official site instead`);
  const built = path.join(OUT, p.path, 'index.html');
  ok(fs.existsSync(built), `${id}: not built`);
  if (fs.existsSync(built)) {
    const s = fs.readFileSync(built, 'utf8');
    ok(s.includes('"FAQPage"') && /"(TechArticle|BlogPosting)"/.test(s), `${id}: schema missing`);
    ok(s.includes(SITE.courseUrl) && s.indexOf('class="end-cta"') > s.indexOf('class="prose"'), `${id}: course CTA must sit at the END of the article`);
  }
}

/* 4. pillar guide: verified facts present (checked against code.claude.com/docs, 13-Dec-2026) */
const g = (loadGuides().find(x => x.slug === 'claude-code') || {}).body || '';
for (const must of ['curl -fsSL https://claude.ai/install.sh | bash', 'irm https://claude.ai/install.ps1 | iex', 'claude --version', '/init', '/rewind', 'Shift+Tab', 'CLAUDE.md', 'החינמי']) ok(g.includes(must), `guide missing verified fact: ${must}`);
ok(!/npm install -g @anthropic-ai\/claude-code(?!@latest)/.test(g) && !/sudo npm/.test(g), 'guide must not recommend old/sudo npm install');

/* 5. crawl & GEO files */
const sm = read('sitemap.xml');
for (const p of arts) ok(sm.includes(SITE.url + p.path), `sitemap missing ${p.path}`);
for (const p of ['/', '/guides/', '/blog/', '/workshops/', '/about/']) ok(sm.includes(`${SITE.url}${p}<`), `sitemap missing ${p}`);
ok(read('robots.txt').includes('Sitemap:') && read('robots.txt').includes('ClaudeBot'), 'robots.txt');
ok(read('llms.txt').includes('קלוד'), 'llms.txt');
ok(read('CNAME').trim() === SITE.cname, 'CNAME');
ok(fs.existsSync(path.join(OUT, '404.html')), '404.html');

console.log(`${checks} checks, ${fails.length} failed`);
if (fails.length) { console.log(fails.map(f => ' ✗ ' + f).join('\n')); process.exit(1); }
console.log('ALL PASS');
