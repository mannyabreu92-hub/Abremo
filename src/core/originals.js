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
    artworks: works.map((w) => ({
      ...w,
      variant: (seen[w.style] = (seen[w.style] ?? -1) + 1),
      artistId: STUDIO_ID,
      medium: STUDIO_MEDIUM,
      mood: moodOf(w.style),
      price: null,
      availability: 'on_request',
      original: true,
    })),
  };
}

/** Artist ids from the old starter catalog ("a0"…"a239") now point at the studio. */
export const isRetiredSampleArtist = (id) => /^a\d+$/.test(String(id || ''));
