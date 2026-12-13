#!/usr/bin/env node
/* Pulls GA4 visitor numbers for the morning report → stats/latest.json.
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
  const body = b64u(JSON.stringify({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/analytics.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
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

(async () => {
  const tok = await token();
  const y = ilDate(-1), d2 = ilDate(-2);
  const ranges = { yesterday: [y, y], dayBefore: [d2, d2], last7: [ilDate(-7), y], prev7: [ilDate(-14), ilDate(-8)], last28: [ilDate(-28), y] };
  const out = { generatedAt: new Date().toISOString(), property: PROP, dates: ranges, totals: {} };
  for (const [k, [s, e]] of Object.entries(ranges)) out.totals[k] = totals(await report(tok, { dateRanges: [{ startDate: s, endDate: e }], metrics: METRICS }));
  const yr = [{ startDate: y, endDate: y }];
  out.topPagesYesterday = rows(await report(tok, { dateRanges: yr, dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }], limit: 10, orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }] })).map(([page, views, users]) => ({ page, views, users }));
  out.sourcesYesterday = rows(await report(tok, { dateRanges: yr, dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'sessions' }], limit: 10, orderBys: [{ metric: { metricName: 'sessions' }, desc: true }] })).map(([channel, sessions]) => ({ channel, sessions }));
  out.eventsYesterday = Object.fromEntries(rows(await report(tok, { dateRanges: yr, dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { filter: { fieldName: 'eventName', inListFilter: { values: ['generate_lead', 'click', 'file_download'] } } } })));
  out.daily28 = rows(await report(tok, { dateRanges: [{ startDate: ilDate(-28), endDate: y }], dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }], orderBys: [{ dimension: { dimensionName: 'date' } }] })).map(([date, users, views]) => ({ date, users, views }));
  fs.mkdirSync(path.join(__dirname, '..', 'stats'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'stats', 'latest.json'), JSON.stringify(out, null, 1));
  console.log('yesterday', y, out.totals.yesterday);
})().catch(e => { console.error(e.message); process.exit(1); });
