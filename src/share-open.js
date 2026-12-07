// Share pages (/art/ID, /artist/ID) open the same page in the app for people. Search engines and
// link-preview robots read the page itself, so they are left on it.
const me = document.currentScript;
const to = me?.dataset.to || '/';
if (/^\/#(art|artist)\/[A-Za-z0-9_@.%-]{1,240}$/.test(to) && !/bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram/i.test(navigator.userAgent)) {
  location.replace(to);
}
