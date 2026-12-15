// Abremi Originals (feature switch studio_originals, migration 0035).
// With the switch on, the starter catalog stops being "sample works by sample artists": every one of its
// generative works is credited to a single, real studio, Abremi Originals, which is Abremi's own and
// sells them directly. The made-up artist names are dropped. Nothing here takes payment: a work's
// price and format (a digital file or a print) are arranged with the buyer, and there is no commission.
// They keep `sample` internally, so everything else treats them exactly as before: never in the sitemap or
// the Index, never reportable, and ranked only by real members' activity. The rankings math is unchanged.

import { emptyRoleCounts } from './scoring.js';

export const STUDIO_ID = 'studio';
export const STUDIO_NAME = 'Abremi Originals';
export const STUDIO_MEDIUM = 'Generative digital work';

/** The feeling each movement is painted for; shown as "Mood" on an Original. */
export const MOODS = Object.freeze({
  Impressionism: 'Reverie',
  Expressionism: 'Longing',
  Abstract: 'Awe',
  Minimalism: 'Stillness',
  'Pop Art': 'Joy',
  Realism: 'Nostalgia',
  Surrealism: 'Wonder',
  Cubism: 'Revelation',
  Futurism: 'Exhilaration',
  Vaporwave: 'Melancholy',
});
export const moodOf = (style) => MOODS[style] || 'Wonder';

/**
 * A life in pictures: a series of Originals drawn from the founder's own story (growing up in
 * Santo Domingo, young fatherhood, service in the U.S. Army, and the Caribbean that stays with you).
 * Each has its own scene in the painter (`scene`), a time of day (`light`) and a short wall text
 * (`story`, English; translated in src/i18n). No names are used. They take the place of the first
 * works of their movement in the catalog, so they open each movement's row.
 */
export const LIFE_SERIES = Object.freeze([
  { scene: 'colonial', title: 'Chichigua over the Zona Colonial', style: 'Impressionism', category: 'oil', light: 'day',
    story: 'A boy flies a chichigua above the painted houses of old Santo Domingo, the string in one hand and the whole sky in the other.' },
  { scene: 'malecon', title: 'Malecón, Six in the Evening', style: 'Impressionism', category: 'oil', light: 'dusk',
    story: 'Evening on the Malecón. A grown-up and a small boy sit on the seawall while the Caribbean turns gold, the way so many Dominican days end.' },
  { scene: 'abuela', title: 'La Greca de Abuela', style: 'Realism', category: 'oil', light: 'golden',
    story: 'The stovetop coffee pot every Dominican kitchen knows. Mornings began with its hiss, a little cup of café and the sea breeze through the shutters.' },
  { scene: 'farewell', title: 'Last Look at the Island', style: 'Realism', category: 'digital', light: 'golden',
    story: 'A plane climbs out over the coast. Below, the palms and the water a boy knew by heart; ahead, a new country and everything still to come.' },
  { scene: 'firstnight', title: 'Three in the Morning', style: 'Expressionism', category: 'oil', light: 'day',
    story: 'A young father walks the floor with his newborn while the crib waits in the lamplight. Nobody teaches you this part; you learn it one night at a time.' },
  { scene: 'twoshadows', title: 'Two Shadows on the Way to School', style: 'Impressionism', category: 'digital', light: 'golden',
    story: 'A father and his child walk the morning road hand in hand. One shadow long, one short, both going the same way.' },
  { scene: 'formation', title: 'Formation, 0500', style: 'Realism', category: 'oil', light: 'dawn',
    story: 'Before dawn, soldiers stand in ranks beneath the flag. Discipline, distance from home and the people you serve beside: the U.S. Army years, held in one cold morning.' },
  { scene: 'dogtags', title: 'Two Kinds of Identification', style: 'Minimalism', category: 'photography', light: 'day',
    story: 'Dog tags beside the hospital bracelet from the day a child was born. One says who you serve; the other says who you live for.' },
  { scene: 'boots', title: 'Boots by the Door', style: 'Pop Art', category: 'digital', light: 'day',
    story: 'Combat boots home after a long day, and the small red sneakers that ran to meet them.' },
  { scene: 'homecoming', title: 'Homecoming', style: 'Expressionism', category: 'oil', light: 'golden',
    story: 'A soldier comes up the path with a duffel on one shoulder, and a small child runs out with both arms raised. Some arrivals are the whole story.' },
  { scene: 'twoflags', title: 'Dos Banderas', style: 'Cubism', category: 'mixed', light: 'day',
    story: 'Two flags folded into one picture: the island where it all began and the country served in uniform. Neither one cancels the other.' },
  { scene: 'sundaybeach', title: 'Domingo en Boca Chica', style: 'Pop Art', category: 'digital', light: 'day',
    story: 'Sunday at Boca Chica: striped umbrellas, warm water and the whole family under the palms. The island always calls you back.' },
]);

/** Which catalog work each life-series entry replaces: the first unused painted work of its movement. */
function lifeSlots(works) {
  const slots = new Map(), used = new Set();
  for (const entry of LIFE_SERIES) {
    const i = works.findIndex((w, k) => !used.has(k) && w.style === entry.style && w.category !== 'street' && w.category !== 'sculpture');
    if (i < 0) continue;
    used.add(i);
    slots.set(i, entry);
  }
  return slots;
}

/**
 * The catalog as Abremi Originals: one studio artist, every work credited to it, labelled honestly
 * as generative digital work, price on request. `catalog` is sampleCatalog(buildSeedWorld()).
 */
export function originalsCatalog(catalog) {
  const works = catalog.artworks;
  const tally = (key) => {
    const n = {};
    for (const w of works) n[w[key]] = (n[w[key]] || 0) + 1;
    return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  };
  const seen = {};
  const slots = lifeSlots(works);
  const studio = {
    id: STUDIO_ID,
    name: STUDIO_NAME,
    country: '',
    category: 'digital',
    styles: tally('style').slice(0, 2),
    talent: 0.5,
    debutYear: 2026,
    followers: emptyRoleCounts(),
    palette: 0,
    sample: true, // unranked and unreportable, like the catalog it replaces
    original: true,
  };
  return {
    ...catalog,
    artists: [studio],
    // variant: the work's turn within its movement, so the painter deals scenes in order and
    // neighbouring works never share one.
    artworks: works.map((w0, i) => {
      const life = slots.get(i);
      const w = life ? { ...w0, title: life.title, style: life.style, category: life.category, scene: life.scene, light: life.light, story: life.story, series: 'life' } : w0;
      return {
      ...w,
      variant: (seen[w.style] = (seen[w.style] ?? -1) + 1),
      artistId: STUDIO_ID,
      medium: STUDIO_MEDIUM,
      mood: moodOf(w.style),
      price: null,
      availability: 'on_request',
      original: true,
      };
    }),
  };
}

/** Artist ids from the old starter catalog ("a0"…"a239") now point at the studio. */
export const isRetiredSampleArtist = (id) => /^a\d+$/.test(String(id || ''));
