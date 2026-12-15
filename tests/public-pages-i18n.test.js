// The public pages linked from the footer (Index, Plans, Opportunities) show in the chosen language.
import test from 'node:test';
import assert from 'node:assert/strict';
import { useDictionary } from '../src/ui/i18n.js';
import { plansPage } from '../src/ui/views/membership.js';
import { indexPage } from '../src/ui/views/index.js';
import { opportunitiesPage } from '../src/ui/views/careers.js';
import { PLANS, planBenefits } from '../src/core/plans.js';
import es from '../src/i18n/es.js';

const plans = () => plansPage({ community: true, signedIn: false, mine: null, payments: false, gallery: null });
const week = { week: '2026-12-14', covers_from: '2026-12-07', weeks: ['2026-12-14'], charts: ['overall'], chart: 'overall', artworks: [], artists: [] };
const opp = { id: 'o1', kind: 'residency', title: 'Sea Studio', organizer: 'Casa', location: 'Lisbon', deadline: new Date(Date.now() + 5 * 864e5).toISOString(), fee: 0, link: 'https://example.org' };

test('English stays as written, with the right article and plural in plan benefits', () => {
  useDictionary('en', {});
  const html = plans();
  assert.match(html, /<h1 class="display-lg">Plans<\/h1>/);
  assert.match(html, /An Elite badge on your artist page/);
  assert.match(html, /A Pro badge on your artist page/);
  assert.match(html, /1 upcoming drop at a time/);
  assert.match(html, /3 upcoming drops at a time/);
  assert.match(indexPage(week, { thumb: () => '' }), /The Abremi Index/);
  assert.match(opportunitiesPage([opp]), /Closes in \d+ days/);
  for (const p of PLANS) for (const [k] of planBenefits(p)) assert.equal(typeof k, 'string');
});

test('Spanish visitors see the Plans, Index and Opportunities pages in Spanish', () => {
  useDictionary('es', es);
  try {
    const html = plans();
    assert.match(html, /<h1 class="display-lg">Planes<\/h1>/);
    assert.match(html, /Los planes de pago aún no están a la venta/);
    assert.match(html, /30 mensajes de la Guía Abremi al día/);
    assert.doesNotMatch(html, /Every plan sees/);
    const idx = indexPage(week, { thumb: () => '' });
    assert.match(idx, /El Índice Abremi/);
    assert.match(idx, /General/);
    assert.doesNotMatch(idx, /Published weekly|Score: each/);
    const o = opportunitiesPage([opp]);
    assert.match(o, /<h1 class="display-lg">Oportunidades<\/h1>/);
    assert.match(o, /Residencia/);
    assert.match(o, /Inscripción gratuita/);
  } finally { useDictionary('en', {}); }
});

test('Members’ own screens (Studio, artist profile, edit work, gallery, feedback) follow the language', async () => {
  const { studioPage } = await import('../src/ui/views/studio.js');
  const { artistProfileForm, artworkEditForm } = await import('../src/ui/views/forms.js');
  const { galleryForm, feedbackSheet, membershipCardHTML } = await import('../src/ui/views/membership.js');
  const day = { day: '2026-12-01', views: 1, likes: 0, followers: 0 };
  const s = { days: 30, current: {}, previous: {}, daily: [day, { ...day, day: '2026-12-02' }], works: [], roles: {}, countries: [], followers_total: 0 };
  const work = { id: 'w1', title: 'Tide', category: 'oil', style: 'Impressionism', availability: 'available' };
  useDictionary('en', {});
  assert.match(studioPage(s, []), /Your audience/);
  assert.match(artistProfileForm({ name: 'Member 1A2B' }), /id="profile-name"[^>]*value=""/, 'a placeholder name is not shown as the name');
  useDictionary('es', es);
  try {
    const studio = studioPage(s, []);
    assert.match(studio, /Tu público/);
    assert.match(studio, /Visualizaciones de obras por día/);
    assert.doesNotMatch(studio, /Your audience|Show as table/);
    assert.match(artistProfileForm({ name: 'Ana' }), /Cómo te conocen los coleccionistas/);
    assert.match(artworkEditForm(work), /Editar obra/);
    assert.match(galleryForm(null), /Solicitar como galería/);
    assert.match(feedbackSheet(), /Algo no funciona/);
    assert.match(membershipCardHTML(null, { community: true }), /Los planes nunca cambian las clasificaciones/);
  } finally { useDictionary('en', {}); }
});
