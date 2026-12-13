#!/usr/bin/env node
/* Pulls GA4 visitors + Search Console organic status for the morning report → stats/latest.json.
   Runs in GitHub Actions (secrets GA4_SA_KEY = service-account JSON, GA4_PROPERTY = numeric id).
   The service account has Viewer on the property only. No dependencies. */
const crypto = require('crypto'), fs = require('fs'), path = require('path');

const key = JSON.parse((process.env.GA4_SA_KEY || '{}').replace(/^\uFEFF/, '').trim());
const PROP = process.env.GA4_PROPERTY;
if (!key.client_email || !PROP) { console.error('missing GA4_SA_KEY / GA4_PROPERTY'); process.exit(1); }

const b64u = b => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
async function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = b64u(crypto.createSign('RSA-SHA256').update(`${head}.${body}`).sign(key.private_key));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${head}.${body}.${sig}` });
  const j = await r.json(); if (!j.access_token) throw new Error('token: ' + JSON.stringify(j)); return j.access_token;
}

async function report(tok, req) {
  const r = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${PROP}:runReport`, { method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, body: JSON.stringify(req) });
  const j = await r.json(); if (j.error) throw new Error(JSON.stringify(j.error)); return j;
}
const rows = j => (j.rows || []).map(r => [...(r.dimensionValues || []).map(v => v.value), ...(r.metricValues || []).map(v => +v.value)]);

const ilDate = (offset = 0) => new Date(Date.now() + offset * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
const METRICS = [{ name: 'activeUsers' }, { name: 'newUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }, { name: 'averageSessionDuration' }];
const names = ['users', 'newUsers', 'sessions', 'pageviews', 'avgSessionSec'];
const totals = j => { const m = (j.rows && j.rows[0] ? j.rows[0].metricValues : []).map(v => +v.value); return Object.fromEntries(names.map((n, i) => [n, n === 'avgSessionSec' ? Math.round(m[i] || 0) : (m[i] || 0)])); };

async function ga(tok) {
  const y = ilDate(-1), d2 = ilDate(-2);
  const ranges = { yesterday: [y, y], dayBefore: [d2, d2], last7: [ilDate(-7), y], prev7: [ilDate(-14), ilDate(-8)], last28: [ilDate(-28), y] };
  const out = { dates: ranges, totals: {} };
  for (const [k, [s, e]] of Object.entries(ranges)) out.totals[k] = totals(await report(tok, { dateRanges: [{ startDate: s, endDate: e }], metrics: METRICS }));
  const yr = [{ startDate: y, endDate: y }];
  out.topPagesYesterday = rows(await report(tok, { dateRanges: yr, dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }], limit: 10, orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }] })).map(([page, views, users]) => ({ page, views, users }));
  out.sourcesYesterday = rows(await report(tok, { dateRanges: yr, dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'sessions' }], limit: 10, orderBys: [{ metric: { metricName: 'sessions' }, desc: true }] })).map(([channel, sessions]) => ({ channel, sessions }));
  out.eventsYesterday = Object.fromEntries(rows(await report(tok, { dateRanges: yr, dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { filter: { fieldName: 'eventName', inListFilter: { values: ['generate_lead', 'click', 'file_download'] } } } })));
  out.daily28 = rows(await report(tok, { dateRanges: [{ startDate: ilDate(-28), endDate: y }], dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }], orderBys: [{ dimension: { dimensionName: 'date' } }] })).map(([date, users, views]) => ({ date, users, views }));
  return out;
}

const SITE = 'https://klod.ez-commerce.net/';
async function gsc(tok, pathPart, body, method = 'POST') {
  const r = await fetch('https://searchconsole.googleapis.com' + pathPart, { method, headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json(); if (j.error) throw new Error(JSON.stringify(j.error)); return j;
}
const siteEnc = encodeURIComponent(SITE);
async function organic(tok) {
  const sa = b => gsc(tok, `/webmasters/v3/sites/${siteEnc}/searchAnalytics/query`, b);
  // GSC data lags ~2-3 days: windows end 3 days ago
  const end = ilDate(-3), r7 = { startDate: ilDate(-9), endDate: end }, p7 = { startDate: ilDate(-16), endDate: ilDate(-10) }, r28 = { startDate: ilDate(-30), endDate: end };
  const tot = async rg => { const j = await sa({ ...rg, dimensions: [] }); const r = (j.rows || [])[0] || {}; return { clicks: r.clicks || 0, impressions: r.impressions || 0, ctr: +(r.ctr || 0).toFixed(4), position: +(r.position || 0).toFixed(1) }; };
  const o = { windows: { last7: r7, prev7: p7, last28: r28 }, last7: await tot(r7), prev7: await tot(p7), last28: await tot(r28) };
  const map = j => (j.rows || []).map(r => ({ key: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: +r.position.toFixed(1) }));
  o.topQueries28 = map(await sa({ ...r28, dimensions: ['query'], rowLimit: 15 }));
  o.topPages28 = map(await sa({ ...r28, dimensions: ['page'], rowLimit: 15 }));
  try { const sm = await gsc(tok, `/webmasters/v3/sites/${siteEnc}/sitemaps/${encodeURIComponent(SITE + 'sitemap.xml')}`, null, 'GET'); o.sitemap = { lastSubmitted: sm.lastSubmitted, lastDownloaded: sm.lastDownloaded, isPending: sm.isPending, errors: sm.errors, warnings: sm.warnings, contents: sm.contents }; } catch (e) { o.sitemapError = e.message.slice(0, 300); }
  // indexing status per URL in our sitemap
  const smFile = path.join(__dirname, '..', 'docs', 'sitemap.xml');
  const urls = fs.existsSync(smFile) ? [...fs.readFileSync(smFile, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).slice(0, 80) : [];
  o.index = { total: urls.length, indexed: 0, pages: [] };
  for (const u of urls) {
    try { const j = await gsc(tok, '/v1/urlInspection/index:inspect', { inspectionUrl: u, siteUrl: SITE }); const st = j.inspectionResult.indexStatusResult || {}; const ok = st.verdict === 'PASS'; if (ok) o.index.indexed++; o.index.pages.push({ url: u, verdict: st.verdict, coverage: st.coverageState, lastCrawl: st.lastCrawlTime || null }); }
    catch (e) { o.index.pages.push({ url: u, error: e.message.slice(0, 160) }); }
  }
  return o;
}

(async () => {
  const tok = await token();
  const out = { generatedAt: new Date().toISOString(), property: PROP };
  try { Object.assign(out, await ga(tok)); } catch (e) { out.gaError = e.message.slice(0, 400); }
  try { out.organic = await organic(tok); } catch (e) { out.organicError = e.message.slice(0, 400); }
  fs.mkdirSync(path.join(__dirname, '..', 'stats'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'stats', 'latest.json'), JSON.stringify(out, null, 1));
  console.log('ga:', out.gaError ? 'ERROR ' + out.gaError.slice(0, 120) : JSON.stringify(out.totals.yesterday));
  console.log('gsc:', out.organicError ? 'ERROR ' + out.organicError.slice(0, 120) : JSON.stringify(out.organic.last7) + ' indexed ' + out.organic.index.indexed + '/' + out.organic.index.total);
})().catch(e => { console.error(e.message); process.exit(1); });
