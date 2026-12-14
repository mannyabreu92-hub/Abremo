// Abremi checkout (Stripe Connect Express). Inactive until SALES_ENABLED=true in Vercel AND
// app_settings.sales_enabled in the database. Abremi never holds artists' money: buyers pay through
// Stripe Checkout, Stripe sends the artist's share to their own Stripe account, and Abremi keeps a
// 20% application fee. Orders are created by the database (begin_purchase), as the buyer.
//
// POST { action: 'buy', artworkId }      → { url }  Stripe Checkout
// POST { action: 'onboard', country? }   → { url }  Stripe's payout setup for the artist
// POST { action: 'dashboard' }           → { url }  the artist's Stripe Express dashboard
import { billingConfig, formEncode, rpc } from './_billing.js';

// Where artists can ship to at launch (a common set; extend as needed).
export const SHIP_TO = ['US', 'CA', 'MX', 'PR', 'DO', 'JM', 'TT', 'BS', 'BB', 'GB', 'IE', 'FR', 'DE', 'ES', 'PT', 'IT', 'NL', 'BE', 'AT', 'CH',
  'SE', 'NO', 'DK', 'FI', 'PL', 'CZ', 'GR', 'AU', 'NZ', 'JP', 'KR', 'SG', 'HK', 'BR', 'AR', 'CL', 'CO', 'PE', 'ZA', 'AE'];

const json = (status, body) => ({ status, body });

// Shown above Stripe's Pay button. Same rules as "Buying and refunds" in the Terms (src/ui/views/legal.js).
export const SALE_NOTICE = {
  en: 'Final sale: no returns for a change of mind. If the work arrives damaged or not as described, report it within 14 days of delivery for a full refund. Import duties and customs fees are not included.',
  es: 'Venta final: no hay devoluciones por cambio de opinión. Si la obra llega dañada o no es como se describe, avísanos en los 14 días siguientes a la entrega para un reembolso completo. Los aranceles e impuestos de aduana no están incluidos.',
  fr: 'Vente définitive : pas de retour pour simple changement d’avis. Si l’œuvre arrive abîmée ou non conforme à sa description, signalez-le dans les 14 jours suivant la livraison pour un remboursement intégral. Les droits de douane ne sont pas inclus.',
  pt: 'Venda final: não há devoluções por mudança de ideia. Se a obra chegar danificada ou diferente da descrição, avise-nos até 14 dias após a entrega para um reembolso total. Impostos de importação e taxas alfandegárias não estão incluídos.',
  zh: '最终销售：不接受因改变主意的退货。如作品送达时损坏或与描述不符，请在送达后 14 天内告知我们，即可全额退款。价格不含进口关税和海关费用。',
};
export const saleNotice = (lang) => SALE_NOTICE[String(lang || '').slice(0, 2).toLowerCase()] || SALE_NOTICE.en;

/** deps: { fetchImpl, env } */

export function createCheckout({ fetchImpl, env }) {
  // Abremi's Stripe account is in the US; set STRIPE_PLATFORM_COUNTRY if that ever changes.
  const PLATFORM_COUNTRY = String(env.STRIPE_PLATFORM_COUNTRY || 'US').toUpperCase();
  const cfg = billingConfig(env);
  const stripe = async (path, params) => {
    const res = await fetchImpl(`https://api.stripe.com/v1/${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.secretKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formEncode(params),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Stripe's own message (never a secret) goes to the server log, and helps the person when it's about their input.
      const message = String(data?.error?.message || `Stripe error ${res.status}`);
      throw Object.assign(new Error(message), { status: 502, stripe: true, path, code: data?.error?.code || '' });
    }
    return data;
  };
  const service = (name, args) => rpc(fetchImpl, { supabaseUrl: cfg.supabaseUrl, key: cfg.serviceKey }, name, args);

  return async function checkout({ method, token, body }) {
    if (method !== 'POST') return json(405, { error: 'Use POST' });
    if (!token) return json(401, { error: 'Sign in first' });
    if (!cfg.salesEnabled || !cfg.supabaseUrl || !cfg.anonKey || !cfg.serviceKey) return json(503, { error: 'Buying isn’t switched on yet.' });
    const asMember = { supabaseUrl: cfg.supabaseUrl, key: cfg.anonKey, token };
    try {
      const flags = await rpc(fetchImpl, asMember, 'app_flags');
      if (!flags?.sales_enabled) return json(503, { error: 'Buying isn’t switched on yet.' });

      if (body?.action === 'buy') {
        let order;
        try {
          order = await rpc(fetchImpl, asMember, 'begin_purchase', { p_artwork: String(body.artworkId || '') });
        } catch (e) {
          return json(e.status === 401 ? 401 : 400, { error: e.message });
        }
        const target = await service('order_payout_target', { p_order: order.order_id });
        if (!target) return json(400, { error: 'This artist can’t take payments yet.' });
        // Stripe Tax is off unless STRIPE_AUTOMATIC_TAX=true (after the accountant registers Abremi where it must
        // collect). With tax on, the artist's share is a fixed transfer (price minus the 20% fee), so the tax stays
        // with Abremi to remit, instead of an application fee that would hand the tax to the artist.
        const tax = env.STRIPE_AUTOMATIC_TAX === 'true';
        const session = await stripe('checkout/sessions', {
          mode: 'payment',
          client_reference_id: order.order_id,
          metadata: { order_id: order.order_id },
          line_items: [{ quantity: 1, price_data: { currency: order.currency, unit_amount: order.amount_cents, product_data: { name: order.title },
            ...(tax ? { tax_behavior: 'exclusive' } : {}) } }],
          payment_intent_data: {
            ...(tax ? { transfer_data: { destination: target, amount: order.amount_cents - order.fee_cents } }
              : { application_fee_amount: order.fee_cents, transfer_data: { destination: target } }),
            metadata: { order_id: order.order_id },
          },
          ...(tax ? { automatic_tax: { enabled: 'true' }, billing_address_collection: 'required' } : {}),
          custom_text: { submit: { message: saleNotice(body.lang) } },
          shipping_address_collection: { allowed_countries: SHIP_TO },
          success_url: `${cfg.siteUrl}/#orders?paid=1`,
          cancel_url: `${cfg.siteUrl}/#art/${encodeURIComponent(String(body.artworkId))}`,
        });
        await service('attach_checkout_session', { p_order: order.order_id, p_session: session.id });
        return json(200, { url: session.url });
      }

      const userRes = await fetchImpl(`${cfg.supabaseUrl}/auth/v1/user`, { headers: { apikey: cfg.anonKey, Authorization: `Bearer ${token}` } });
      if (!userRes.ok) return json(401, { error: 'Sign in again' });
      const user = await userRes.json();
      let account = await service('payout_account_for', { p_user: user.id });

      if (body?.action === 'onboard') {
        if (!account) {
          const country = /^[A-Z]{2}$/.test(String(body.country || '').toUpperCase()) ? String(body.country).toUpperCase() : PLATFORM_COUNTRY;
          // Artists in the platform's country get a full account. Elsewhere Stripe pays them with
          // cross-border payouts, which need a "recipient" account that only receives transfers.
          // Abremi's checkout (a destination charge without on_behalf_of) works with both.
          const crossBorder = country !== PLATFORM_COUNTRY;
          const created = await stripe('accounts', {
            type: 'express', country, email: user.email,
            capabilities: crossBorder ? { transfers: { requested: 'true' } } : { card_payments: { requested: 'true' }, transfers: { requested: 'true' } },
            ...(crossBorder ? { tos_acceptance: { service_agreement: 'recipient' } } : {}),
            metadata: { user_id: user.id },
          });
          account = created.id;
          await service('set_payout_account', { p_user: user.id, p_account: account, p_charges: false, p_payouts: false, p_details: false });
        }
        const link = await stripe('account_links', {
          account, type: 'account_onboarding',
          refresh_url: `${cfg.siteUrl}/#orders?payouts=retry`, return_url: `${cfg.siteUrl}/#orders?payouts=done`,
        });
        return json(200, { url: link.url });
      }
      if (body?.action === 'dashboard') {
        if (!account) return json(404, { error: 'Set up payouts first' });
        const link = await stripe(`accounts/${encodeURIComponent(account)}/login_links`, {});
        return json(200, { url: link.url });
      }
      return json(400, { error: 'Unknown action' });
    } catch (e) {
      console.error('checkout failed', JSON.stringify({ action: body?.action || 'buy', path: e?.path || null, code: e?.code || null, message: String(e?.message || e).slice(0, 300) }));
      if (e?.stripe && body?.action === 'onboard' && /countr|capabilit|not supported|cannot be created|platform profile|Connect/i.test(e.message)) {
        return json(400, { error: `Stripe couldn’t open a payout account: ${e.message}` });
      }
      return json(502, { error: 'Payments are unavailable right now. Please try again.' });
    }
  };
}

let checkout = null;
/** Vercel entry point. */
export default async function handler(req, res) {
  checkout ||= createCheckout({ fetchImpl: fetch, env: process.env });
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '') || null;
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  const { status, body: out } = await checkout({ method: req.method, token, body });
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(out);
}
