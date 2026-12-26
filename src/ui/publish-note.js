// What to tell an artist right after publishing, so they know where the work went.
//
// Only "Sell it" with a listed price puts a work in the Shop. Price on request and "Just show it"
// keep it on Discover and the artist's page, and the note says how to list it in the Shop.
// Auctions keep their own message: the auction set-up opens straight after.
import { t } from './i18n.js';

/** Returns { text, action?, act? }, already translated. `money` formats a price (e.g. 650 -> "$650"). */
export function publishedNote({ intent, availability, price }, money = (n) => `$${n}`) {
  if (intent === 'auction') return { text: t('Published. Your work is live for everyone.') };
  if (availability === 'available' && price > 0) {
    return { text: t('Published and live for everyone. It’s in the Shop at {price}.', { price: money(price) }), action: t('See it in the Shop'), act: 'see-in-shop' };
  }
  if (availability === 'on_request') {
    return { text: t('Published and live for everyone. Works with Price on request don’t appear in the Shop: edit the work and add a price to list it there.') };
  }
  return { text: t('Published and live for everyone. It’s on Discover and your page. To list it in the Shop, edit the work and add a price.') };
}
