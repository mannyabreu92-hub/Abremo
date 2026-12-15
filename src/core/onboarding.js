// Getting a new artist set up: a short checklist built only from what the account already has
// (its role, artist profile, published works and follows), so a step is ticked only when it's
// really done. Nothing here is stored separately and nothing affects rankings.

/**
 * @typedef {{ id: string, done: boolean, title: string, body: string, act?: string, href?: string, cta: string }} Step
 * @param {{ role?: string, artist?: { avatarPath?: string, bio?: string, instagram?: string, website?: string } | null,
 *   works?: number, follows?: number }} o
 * @returns {{ steps: Step[], done: number, total: number, complete: boolean }}
 */
export function artistChecklist({ role = '', artist = null, works = 0, follows = 0 } = {}) {
  const a = artist || {};
  const steps = [
    { id: 'role', done: role === 'artist', title: 'Choose the Artist role', body: 'It opens your Studio, uploads and your artist page.', act: 'set-role-artist', cta: 'Become an artist' },
    { id: 'portrait', done: Boolean(a.avatarPath), title: 'Add a portrait', body: 'A face or studio photo makes collectors trust a name they don’t know yet.', act: 'edit-artist-profile', cta: 'Add a portrait' },
    { id: 'bio', done: (a.bio || '').trim().length >= 20, title: 'Write a short bio', body: 'Two or three sentences: where you work, what you make and why.', act: 'edit-artist-profile', cta: 'Write your bio' },
    { id: 'first-work', done: works >= 1, title: 'Publish your first work', body: 'A clear, well-lit photo with the title, medium, size, year and price.', href: '#profile/upload', cta: 'Upload a work' },
    { id: 'three-works', done: works >= 3, title: 'Show at least three works', body: 'Collectors look for a body of work, not a single piece.', href: '#profile/upload', cta: 'Upload another' },
    { id: 'links', done: Boolean(a.instagram || a.website), title: 'Link your Instagram or website', body: 'So people who find you here can follow you everywhere.', act: 'edit-artist-profile', cta: 'Add a link' },
    { id: 'follow', done: follows >= 3, title: 'Follow three artists', body: 'Artists who follow and comment on others get noticed back.', href: '#community/artists', cta: 'Find artists' },
  ];
  const done = steps.filter((s) => s.done).length;
  return { steps, done, total: steps.length, complete: done === steps.length };
}

/** An invite code from a link (#join/CODE): letters and digits only, as the database issues them. */
export function inviteFromLink(param) {
  const code = String(param || '').trim().toUpperCase();
  return /^[A-Z0-9]{4,10}$/.test(code) ? code : '';
}

// ——— Profile at sign-up (feature switch signup_profile, migration 0029) ———
// A new account is named "Member 1A2B" by the database (0003). Until the member picks a name, they
// are asked once, right after signing in, for their name, country and whether they're a fan or an
// artist. Skipping is remembered on that device.
export const PLACEHOLDER_NAME = /^Member [0-9A-F]{4}$/;

/** Whether to show the "Make your profile" step. */
export function needsProfileSetup({ enabled, signedIn, name, skipped }) {
  return Boolean(enabled && signedIn && !skipped && PLACEHOLDER_NAME.test(String(name || '')));
}

/** The country to suggest: the one saved, unless it's the database default (US) and the browser's
 * language names another country we know (es-DO → DO). */
export function suggestedCountry(saved, languages = [], known = []) {
  if (saved && saved !== 'US') return saved;
  const codes = new Set(known);
  for (const lang of languages) {
    const region = String(lang || '').split(/[-_]/)[1]?.toUpperCase();
    if (region && /^[A-Z]{2}$/.test(region) && codes.has(region)) return region;
  }
  return saved || 'US';
}

/** Problems with the profile form, empty when it can be saved (same rules as the profiles table). */
export function validateProfileSetup({ name, country, role }) {
  const errors = [];
  const n = String(name ?? '').trim();
  if (!n) errors.push('Add your name.');
  else if (n.length > 40) errors.push('Keep your name under 40 characters.');
  else if (PLACEHOLDER_NAME.test(n)) errors.push('Choose a name of your own.');
  if (!/^[A-Z]{2}$/.test(String(country || ''))) errors.push('Choose your country.');
  if (!['fan', 'artist'].includes(role)) errors.push('Choose Fan or Artist.');
  return errors;
}
