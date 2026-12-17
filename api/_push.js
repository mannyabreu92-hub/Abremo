// Push notifications to the iPhone app (0045). abremi.app/api/push takes the alerts waiting in
// the database (claim_push_batch, server key only) and hands each one to Apple's push service with
// the Apple push key kept in Vercel. Apple says which phones no longer take pushes; those are removed.
// Without the Apple key (or the switch off in the database) it does nothing.
import { createPrivateKey, sign } from 'node:crypto';
import { connect } from 'node:http2';
import { rpc } from './_billing.js';

/** @param {Record<string, string | undefined>} env */
export function pushConfig(env) {
  // Vercel keeps the .p8 file's text as is; a value pasted on one line with \n is accepted too.
  const key = (env.APNS_KEY || '').replace(/\\n/g, '\n').trim();
  const keyId = (env.APNS_KEY_ID || '').trim();
  const supabaseUrl = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || '';
  return {
    configured: Boolean(key && keyId && supabaseUrl && serviceKey),
    key, keyId,
    teamId: (env.APNS_TEAM_ID || '98UN68ZLF5').trim(),
    topic: (env.APNS_TOPIC || 'app.abremi').trim(),
    // TestFlight and App Store builds use Apple's production service; APNS_SANDBOX=true for Xcode builds.
    host: env.APNS_SANDBOX === 'true' ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com',
    supabaseUrl, serviceKey,
  };
}

const b64url = (/** @type {Buffer | string} */ b) => Buffer.from(b).toString('base64url');

/**
 * Apple's sign-in token for pushes: ES256 over {iss: team, iat}. The time is rounded to the half hour,
 * so every server makes the same token for 30 minutes (Apple refuses tokens changed too often and
 * tokens older than an hour).
 */
export function apnsToken({ key, keyId, teamId }, now = Date.now()) {
  const iat = Math.floor(now / 1000 / 1800) * 1800;
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: keyId }));
  const body = b64url(JSON.stringify({ iss: teamId, iat }));
  const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key: createPrivateKey(key), dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${b64url(sig)}`;
}

/** An alert's link as stored ("art/w1", "#profile"), or '' for anything that isn't a page in the app. */
export const appLink = (/** @type {string} */ link) => { const l = String(link || '').replace(/^#\/?/, ''); return /^[\w\-/?=&%.]{0,200}$/.test(l) && !l.includes('..') ? l : ''; };

/** What the phone shows: the alert's own short title, and the link it opens when tapped. */
export function pushPayload({ title, link }) {
  return {
    aps: { alert: { title: 'Abremi', body: String(title || '').slice(0, 240) }, sound: 'default' },
    link: appLink(link),
  };
}

/** Apple's answers that mean the phone no longer takes pushes for this app. */
export const goneToken = (status, reason) => status === 410 || ['BadDeviceToken', 'Unregistered', 'DeviceTokenNotForTopic'].includes(reason);

/** Sends over one HTTP/2 connection to Apple: send(token, payload) → {status, reason}. */
export function apnsSender(cfg) {
  const client = connect(cfg.host);
  client.on('error', () => {});
  const auth = `bearer ${apnsToken(cfg)}`;
  /** @param {string} token @param {object} payload */
  const send = (token, payload) => new Promise((resolve) => {
    const req = client.request({
      ':method': 'POST', ':path': `/3/device/${token}`, authorization: auth,
      'apns-topic': cfg.topic, 'apns-push-type': 'alert', 'apns-priority': '10', 'content-type': 'application/json',
    });
    let status = 0, text = '';
    req.setTimeout(10000, () => { req.close(); resolve({ status: 0, reason: 'Timeout' }); });
    req.on('response', (h) => { status = Number(h[':status']); });
    req.on('data', (c) => { text += c; });
    req.on('end', () => { let reason = ''; try { reason = text ? JSON.parse(text).reason : ''; } catch { /* empty */ } resolve({ status, reason }); });
    req.on('error', () => resolve({ status: 0, reason: 'NetworkError' }));
    req.end(JSON.stringify(payload));
  });
  return { send, close: () => client.close() };
}

/**
 * One drain of the queue. Returns {configured, sent, failed, dropped}.
 * @param {{fetchImpl: typeof fetch, env: Record<string, string | undefined>, sender?: (cfg: any) => {send: Function, close: Function}}} deps
 */
export async function drainPush({ fetchImpl, env, sender = apnsSender }) {
  const cfg = pushConfig(env);
  if (!cfg.configured) return { configured: false, sent: 0, failed: 0, dropped: 0 };
  const db = { supabaseUrl: cfg.supabaseUrl, key: cfg.serviceKey };
  const batch = /** @type {{title: string, link: string, tokens: string[]}[]} */ (await rpc(fetchImpl, db, 'claim_push_batch', { p_limit: 200 }) || []);
  let sent = 0, failed = 0;
  const gone = new Set();
  if (batch.length) {
    const apns = sender(cfg);
    try {
      for (const item of batch) {
        const payload = pushPayload(item);
        const results = await Promise.all((item.tokens || []).map(async (t) => ({ t, r: await apns.send(t, payload) })));
        for (const { t, r } of results) {
          if (r.status === 200) sent += 1;
          else { failed += 1; if (goneToken(r.status, r.reason)) gone.add(t); }
        }
      }
    } finally { apns.close(); }
  }
  if (gone.size) await rpc(fetchImpl, db, 'drop_push_devices', { p_tokens: [...gone] });
  return { configured: true, sent, failed, dropped: gone.size };
}
