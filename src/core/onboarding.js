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
