// abremi.app/api/unsubscribe?t=TOKEN: the link at the bottom of every weekly email
// (and ?t=TOKEN&k=instant: the link in every instant email alert, 0037).
// Opening the link shows a button (so email scanners that open links don't unsubscribe anyone);
// pressing it, or a mail app's one-click unsubscribe (a POST to the same address), turns the weekly
// email off. The private token is all it needs; it never reveals who the member is. Uses the
// public key only: the database function digest_unsubscribe() does the rest.
import { resolveConfig } from '../scripts/write-config.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const INSTANT = {
  ask: (token) => `<h1>Stop instant email alerts?</h1><p>You’ll stop getting emails about drops and treasured works as they happen. The same alerts stay in the app, under the bell.</p>
<form method="post" action="/api/unsubscribe?t=${esc(token)}&amp;k=instant"><button type="submit">Unsubscribe</button></form>`,
  done: '<h1>You’re unsubscribed</h1><p>You won’t get instant email alerts any more. You can turn them back on any time in Profile → Alerts.</p>',
};

export function unsubscribePageHTML({ state, token = '', kind = 'weekly' }) {
  if (kind === 'instant' && state === 'ask') return page(INSTANT.ask(token), 'Instant alerts');
  if (kind === 'instant' && state === 'done') return page(INSTANT.done, 'Instant alerts');
  const body = {
    ask: `<h1>Stop the weekly email?</h1><p>You’ll stop getting Abremi’s Sunday summary. Your other alerts in the app stay as they are.</p>
<form method="post" action="/api/unsubscribe?t=${esc(token)}"><button type="submit">Unsubscribe</button></form>`,
    done: '<h1>You’re unsubscribed</h1><p>You won’t get the weekly email any more. You can turn it back on any time in Profile → Alerts.</p>',
    invalid: '<h1>This link doesn’t work</h1><p>It may be incomplete. You can turn the weekly email off in Profile → Alerts.</p>',
    error: '<h1>Something went wrong</h1><p>Please try again in a minute, or turn the weekly email off in Profile → Alerts.</p>',
  }[state];
  return page(body, 'Weekly email');
}

function page(body, title) {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title} · Abremi</title>
<style>
@font-face{font-family:Fraunces;font-weight:100 900;font-display:swap;src:url(/fonts/fraunces-latin.woff2) format('woff2')}
body{margin:0;background:#060505;color:#F5F0E6;font:16px/1.6 Inter,Helvetica,Arial,sans-serif}
main{max-width:480px;margin:0 auto;padding:40px 20px 56px;display:grid;gap:14px;text-align:center;justify-items:center}
.mark img{display:block;width:200px;height:120px}
h1{font:300 32px/1.15 Fraunces,Georgia,'Times New Roman',serif;margin:18px 0 0}
p{margin:0;color:#B5AEA2}
form{margin:0}
button,a.btn{margin-top:14px;padding:15px 28px;border:0;border-radius:0;background:#F2EDE4;color:#060505;font:600 12px Inter,Helvetica,Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;cursor:pointer;text-decoration:none}
a.link{color:#B5AEA2;font-size:13px;text-decoration:underline;text-decoration-color:rgba(198,161,91,.5);text-underline-offset:3px}
</style></head>
<body><main><a class="mark" href="/"><img src="/brand/email-header.png" alt="ABREMI" width="200" height="120"></a>${body}
<p><a class="link" href="/#profile/alerts">Alert settings</a></p></main></body></html>`;
}

/** deps: { fetchImpl, supabaseUrl, supabaseKey } → async (method, token) → { status, html } */
export function createUnsubscribe({ fetchImpl, supabaseUrl, supabaseKey }) {
  const base = (supabaseUrl || '').replace(/\/+$/, '');
  return async function unsubscribe(method, token, kind = 'weekly') {
    kind = kind === 'instant' ? 'instant' : 'weekly';
    if (!UUID_RE.test(token || '')) return { status: 400, html: unsubscribePageHTML({ state: 'invalid' }) };
    if (method !== 'POST') return { status: 200, html: unsubscribePageHTML({ state: 'ask', token, kind }) };
    if (!base || !supabaseKey) return { status: 503, html: unsubscribePageHTML({ state: 'error' }) };
    try {
      const res = await fetchImpl(`${base}/rest/v1/rpc/${kind === 'instant' ? 'instant_unsubscribe' : 'digest_unsubscribe'}`, {
        method: 'POST',
        headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ p_token: token }),
      });
      if (!res.ok) throw new Error(`unsubscribe ${res.status}`);
      // An unknown token also shows "unsubscribed": the link never tells anyone whether an address is on the list.
      return { status: 200, html: unsubscribePageHTML({ state: 'done', kind }) };
    } catch {
      return { status: 502, html: unsubscribePageHTML({ state: 'error' }) };
    }
  };
}

let unsubscribe = null;
export default async function handler(req, res) {
  let cfg = { url: '', key: '' };
  try { cfg = resolveConfig(process.env); } catch { /* a secret key is never used here */ }
  unsubscribe ||= createUnsubscribe({ fetchImpl: fetch, supabaseUrl: cfg.url, supabaseKey: cfg.key });
  const token = String(req.query?.t || '');
  const { status, html } = await unsubscribe(req.method, token, String(req.query?.k || ''));
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.status(status).send(html);
}
