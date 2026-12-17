// abremi.app/api/push: sends the alerts waiting for iPhones (see api/_push.js and migration 0045).
// The database calls it about once a minute when something is waiting. Anyone calling it can only
// make it send what is already queued, so it needs no password; the Apple key never leaves the server.
import { drainPush } from './_push.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  try {
    res.status(200).json(await drainPush({ fetchImpl: fetch, env: process.env }));
  } catch (e) {
    res.status(500).json({ error: 'Push failed', detail: String(e?.message || e).slice(0, 200) });
  }
}
