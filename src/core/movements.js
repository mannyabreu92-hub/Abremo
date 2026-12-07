// Movement pages: the classic styles' addresses and one line of general art history for each.
// Shared by the app (src/ui/views/movements.js) and the share pages (api/share.js). Founded
// movements live in the database (supabase/migrations/0026_movements.sql).
import { STYLES } from './seed.js';

/** 'Pop Art' → 'pop-art': the address of a classic style's page. */
export const styleSlug = (style) => String(style).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The classic styles' addresses; founded movements can't use them (the database checks too). */
export const CLASSIC_SLUGS = Object.freeze(STYLES.map(styleSlug));

/** A classic style's name from its address, or undefined. */
export const classicBySlug = (slug) => STYLES.find((s) => styleSlug(s) === String(slug || '').toLowerCase());

/** One line of general art history for each classic style. */
export const CLASSIC_BLURBS = Object.freeze({
  Impressionism: 'Late 19th century, France. Loose brushwork and the changing effects of light, often painted outdoors.',
  Expressionism: 'Early 20th century. Distorted form and strong color to convey emotion rather than appearance.',
  Abstract: 'Form, color and line for their own sake, without depicting recognisable subjects.',
  Minimalism: '1960s onward. Reduced to essentials: simple geometry, limited palettes and plain materials.',
  'Pop Art': '1950s–60s. Imagery from advertising, comics and everyday consumer culture.',
  Realism: 'Mid 19th century onward. Ordinary subjects depicted truthfully, without idealisation.',
  Surrealism: '1920s onward. Dream imagery, unexpected juxtapositions and the unconscious mind.',
  Cubism: 'Early 20th century. Subjects broken into geometric planes and seen from several viewpoints at once.',
  Futurism: 'Early 20th century, Italy. Speed, machines and the energy of modern life.',
  Vaporwave: '2010s, online. Retro digital imagery, pastel gradients and nostalgia for early internet culture.',
});
