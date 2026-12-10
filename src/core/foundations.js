// Foundations: the masters of Dominican art, as presented in the book "Top 100 Artists: ART GABANGI 2026".
// - Each critique is the book's text, used with the author's permission and credited on every page.
//   It is kept in the original English (translating it would change the author's words).
// - Each fact is checked against an outside source, linked next to it. Where sources disagree, the
//   page says so. Nothing here is invented, and dates follow the sources where the book differs.
// - These artists are not Abremi members: they are never ranked, never priced, never in the Shop, and
//   never counted as members. No artwork images are shown until the rights holders agree.

/** The book. `author` is the credit line the author asked for; empty until confirmed. */
export const BOOK = Object.freeze({
  title: 'Top 100 Artists: ART GABANGI 2026',
  author: 'Oscar Abreu',
});

/** The book's introduction to its Foundations section (pages 8–9), quoted. */
export const INTRO = Object.freeze([
  'Contemporary Dominican art cannot be understood as an isolated phenomenon, nor as a recent emergence within the international landscape. Its existence and more importantly, its projection is sustained by a historical structure developed across generations of artists who, in the absence of an established system, succeeded in constructing a language of their own.',
  'Each, from a distinct position, introduced a rupture whether through the construction of national imagery, abstraction as an autonomous language, material experimentation, symbolic systems, or psychological tension. What unites them is not style, but attitude: the refusal to operate within inherited frameworks and the insistence on constructing new ways of seeing.',
]);

const src = (label, url) => Object.freeze({ label, url });
const WIKI = (page) => src('Wikipedia', `https://en.wikipedia.org/wiki/${page}`);

/**
 * @typedef {{ text: string, source: { label: string, url: string } }} Fact
 * @typedef {{ slug: string, name: string, born: number, died: number, place?: string, heading: string,
 *   critique: readonly string[], closing: readonly string[], work?: string, dates_note?: string, facts: readonly Fact[] }} Master
 */

/** @type {Master[]} */
const LIST = [
  {
    slug: 'alejandro-bonilla', name: 'Alejandro Bonilla', born: 1820, died: 1901, place: 'Santo Domingo',
    heading: 'Painting as the construction of nation',
    critique: [
      'Alejandro Bonilla transformed painting into an instrument of national consciousness. His compositions emerge from a moment in which representation functioned not only as aesthetics, but as the visual construction of identity itself. Within his work, the figure ceases to exist as an isolated subject and becomes part of a collective narrative tied to the formation of the Dominican nation.',
      'His paintings are organized through clarity, hierarchy, and symbolic affirmation. Every gesture serves the necessity of defining a cultural image capable of sustaining a historical project.',
    ],
    closing: ['He does not depict a nation.', 'He formulates it.'],
    work: 'Port of Santo Domingo (attributed to Alejandro Bonilla)',
    facts: [
      { text: 'Born in Santo Domingo; often named among the founders of Dominican painting.', source: WIKI('Alejandro_Bonilla') },
      { text: 'Painted a portrait of Juan Pablo Duarte, finished in 1887.', source: WIKI('Alejandro_Bonilla') },
      { text: 'Studied portrait technique in Caracas with an Italian master (recorded there in 1868).', source: src('Academia Dominicana de la Historia', 'https://italianlegacyrden.academiadominicanahistoria.org.do/files/assets/basic-html/page-331.html') },
    ],
  },
  {
    slug: 'abelardo-rodriguez-urdaneta', name: 'Abelardo Rodríguez Urdaneta', born: 1870, died: 1933, place: 'Santo Domingo',
    heading: 'Art as system',
    critique: [
      'Abelardo Rodríguez Urdaneta expanded the role of the artist beyond production and into the construction of an artistic field. His practice integrated sculpture, photography, pedagogy, and institutional development within a unified vision in which art functioned not as object alone, but as structure.',
      'His significance lies not only in what he created, but in the conditions he helped establish for future generations. Through education and cultural formation, he transformed artistic practice into a system capable of sustaining continuity and growth.',
    ],
    closing: ['He does not simply create images.', 'He creates conditions.'],
    facts: [
      { text: 'Sculptor, painter, photographer and teacher, born in Santo Domingo on 24 June 1870.', source: WIKI('Abelardo_Rodr%C3%ADguez_Urdaneta') },
      { text: 'Worked as a professional photographer from 1894, one of the most sought-after of his time.', source: WIKI('Abelardo_Rodr%C3%ADguez_Urdaneta') },
      { text: 'A national photography competition has carried his name since 1981.', source: WIKI('Abelardo_Rodr%C3%ADguez_Urdaneta') },
      { text: 'Celeste Woss y Gil was among his students.', source: WIKI('Celeste_Woss_y_Gil') },
    ],
  },
  {
    slug: 'celeste-woss-y-gil', name: 'Celeste Woss y Gil', born: 1890, died: 1985, place: 'Santo Domingo',
    dates_note: 'Sources give 1890 or 1891 as her birth year.',
    heading: 'Modernity as pedagogical act',
    critique: [
      'Celeste Woss y Gil introduced modernity into Dominican art not merely as style, but as intellectual transformation. Her work and teaching established a rupture through which painting became connected to new forms of visual and conceptual thinking.',
      'Her influence extends beyond her own production. By forming artists capable of questioning inherited conventions, she contributed to the emergence of a more open and critical artistic language within the Dominican context.',
    ],
    closing: ['She does not teach how to paint.', 'She teaches how to see.'],
    work: 'My Mother, oil on canvas, 1930–1940',
    facts: [
      { text: 'Daughter of President Alejandro Woss y Gil; trained in Santo Domingo and at the Academia de Bellas Artes in Santiago de Cuba.', source: WIKI('Celeste_Woss_y_Gil') },
      { text: 'Founded the Academia de Pintura y Dibujo in Santo Domingo in 1931, the country’s leading art school through the 1930s.', source: WIKI('Celeste_Woss_y_Gil') },
      { text: 'Her work was shown at the Venice Biennale in 2024.', source: src('La Biennale di Venezia', 'https://www.labiennale.org/en/art/2024/portraits/celeste-woss-y-gil') },
    ],
  },
  {
    slug: 'jaime-colson', name: 'Jaime Colson', born: 1901, died: 1975, place: 'Puerto Plata',
    heading: 'Form as discipline',
    critique: [
      'Jaime Colson introduced rigor, order, and structural consciousness into Dominican modernism. His work established a dialogue between European avant-garde traditions and the necessity of constructing a distinct visual language rooted in local identity.',
      'Within his paintings, form is never decorative. Every element responds to an internal logic that organizes the composition with discipline and precision, transforming painting into an exercise of formal coherence.',
    ],
    closing: ['He does not express.', 'He organizes.'],
    work: 'Metaphysical Figures, 1930, oil on cardboard (31½ × 25 in)',
    facts: [
      { text: 'Born in Puerto Plata on 13 January 1901; studied in Barcelona from 1918 and lived in Madrid, Paris, Mexico and Havana.', source: WIKI('Jaime_Colson') },
      { text: 'Regarded as one of the founders of modernism in 20th-century Dominican art.', source: src('Routledge Encyclopedia of Modernism', 'https://rem.routledge.com/articles/colson-jaime-1901-1975') },
      { text: 'His memoir, Memorias de un pintor trashumante, was published in 1978.', source: WIKI('Jaime_Colson') },
    ],
  },
  {
    slug: 'gaspar-mario-cruz', name: 'Gaspar Mario Cruz', born: 1925, died: 2006, place: 'San Francisco de Macorís',
    dates_note: 'Some sources give 1929 as his birth year.',
    heading: 'Form as structural memory',
    critique: [
      'Gaspar Mario Cruz transformed sculpture into a structure of memory. His work does not rely on description, anecdote, or representation, but on the construction of symbolic forms capable of condensing identity into essential visual language. Through reduction, repetition, and structural clarity, he established one of the most coherent sculptural vocabularies in Dominican art.',
      'His figures do not narrate history.\nThey preserve it.',
      'The strength of his work resides in its capacity to transform matter into permanence. Every volume is stripped of excess, every gesture reduced to necessity. What remains is not the image of a culture, but the architecture through which that culture can continue to be remembered, reinterpreted, and sustained.',
    ],
    closing: ['He does not sculpt figures.', 'He builds memory.'],
    facts: [
      { text: 'Born in San Francisco de Macorís, where as a child he carved saints inspired by the town’s church.', source: src('El Día', 'https://eldia.com.do/gaspar-mario-cruz-regresa-con-su-exposicion-misticismo-e-ingenuidad/') },
      { text: 'Won prizes at the national Bienales of 1956, 1958 and 1960, and took part in the São Paulo Biennial in 1967.', source: src('El Día', 'https://eldia.com.do/gaspar-mario-cruz-regresa-con-su-exposicion-misticismo-e-ingenuidad/') },
      { text: 'Worked mainly in wood, especially mahogany.', source: src('El Caribe', 'https://www.elcaribe.com.do/sin-categoria/clasicos-escultura-dominicana/') },
    ],
  },
  {
    slug: 'dario-suro', name: 'Darío Suro', born: 1917, died: 1997, place: 'La Vega',
    heading: 'Rupture as consciousness',
    critique: [
      'Darío Suro displaced painting into a critical and experimental field. His work rejects stability and introduces tension as an essential condition of artistic language, forcing the image beyond comfort and convention.',
      'Within his paintings, representation becomes unstable, opening space for questioning, fragmentation, and conceptual displacement. Painting ceases to affirm certainty and instead becomes an active form of interrogation.',
    ],
    closing: ['He does not represent.', 'He interrogates.'],
    work: 'Abstracción, c. 1960–1975, mixed media on canvas',
    facts: [
      { text: 'Born in La Vega on 13 June 1917; painter, art critic and diplomat. His first teacher was his uncle, the painter Enrique García Godoy.', source: WIKI('Dar%C3%ADo_Suro') },
      { text: 'Cultural attaché at the Dominican embassy in Mexico City, 1943–1947.', source: WIKI('Dar%C3%ADo_Suro') },
      { text: 'Considered, with Yoryi Morel and Jaime Colson, a founder of modernism in Dominican painting.', source: WIKI('Dar%C3%ADo_Suro') },
    ],
  },
  {
    slug: 'clara-ledesma', name: 'Clara Ledesma', born: 1924, died: 1999, place: 'Santiago de los Caballeros',
    heading: 'The image as poetic expansion',
    critique: [
      'Clara Ledesma opened Dominican painting toward the symbolic and the poetic. Her work abandons literal representation in favor of images that operate within a space of imagination, memory, and emotional resonance.',
      'Color and form are transformed into elements of a language that does not seek to describe reality directly, but to suggest invisible dimensions beyond the visible world.',
    ],
    closing: ['She does not define.', 'She evokes.'],
    work: 'Untitled, oil on canvas, c. 1970–1990',
    facts: [
      { text: 'One of the first women to graduate from the Escuela Nacional de Bellas Artes in Santo Domingo.', source: WIKI('Clara_Ledesma') },
      { text: 'Won first prize for painting at the 7th National Biennial in 1956.', source: WIKI('Clara_Ledesma') },
      { text: 'Moved to New York in 1961, where she lived and worked until her death.', source: WIKI('Clara_Ledesma') },
      { text: 'Awarded the Premio Nacional de Artes Plásticas posthumously, in 2010.', source: WIKI('Clara_Ledesma') },
    ],
  },
  {
    slug: 'paul-giudicelli', name: 'Paul Giudicelli', born: 1921, died: 1965, place: 'San Pedro de Macorís',
    heading: 'Material as language',
    critique: [
      'Paul Giudicelli transformed the material condition of painting into a central component of meaning. The surface ceased to function as passive support and became an active field of experimentation and construction.',
      'Through texture, assemblage, and material intervention, his work expanded the possibilities of Dominican modernism beyond representation and into the physical structure of the artwork itself.',
    ],
    closing: ['He does not paint forms.', 'He constructs active surfaces.'],
    work: 'Meditation on a Soldier’s Armor, 1962, mixed media on canvas, 156 × 95 cm',
    facts: [
      { text: 'Born on 13 November 1921 at the Porvenir sugar mill, San Pedro de Macorís, to Corsican parents.', source: src('Diario Libre', 'https://diariolibre.com/revista/cultura/consideran-a-paul-giudicelli-como-padre-de-la-pintura-abstracta-y-en-ceramica-artistica-en-rd-OD27248240') },
      { text: 'Studied at the Escuela Nacional de Bellas Artes; first solo exhibition in 1952. Painter, ceramist and muralist.', source: WIKI('Paul_Giudicelli') },
      { text: 'Considered a father of abstract painting and of artistic ceramics in the Dominican Republic.', source: src('Diario Libre', 'https://diariolibre.com/revista/cultura/consideran-a-paul-giudicelli-como-padre-de-la-pintura-abstracta-y-en-ceramica-artistica-en-rd-OD27248240') },
    ],
  },
  {
    slug: 'eligio-pichardo', name: 'Eligio Pichardo', born: 1929, died: 1984, place: 'Salcedo',
    heading: 'The figure as intensity',
    critique: [
      'Eligio Pichardo charged painting with emotional and psychological force. His figures are never static or decorative; they emerge instead as tensions suspended between gesture, distortion, and confrontation.',
      'Through expressive intensity, his work transforms the human figure into a site of energy and instability where painting becomes inseparable from emotional impact.',
    ],
    closing: ['He does not represent bodies.', 'He activates presence.'],
    work: 'Bull’s Head, 1977, oil on canvas',
    facts: [
      { text: 'Born in Salcedo and raised in San Francisco de Macorís.', source: WIKI('Eligio_Pichardo') },
      { text: 'His early work was strongly influenced by Vela Zanetti, Jaime Colson and Darío Suro; his painting moved from expressionism to abstract expressionism.', source: WIKI('Eligio_Pichardo') },
      { text: 'Lived and worked in New York City until 1978, when he returned to Santo Domingo.', source: WIKI('Eligio_Pichardo') },
    ],
  },
  {
    slug: 'ramon-oviedo', name: 'Ramón Oviedo', born: 1924, died: 2015, place: 'Barahona',
    dates_note: 'A Senate resolution gives 1927 as his birth year; most sources give 1924.',
    heading: 'Painting as historical consciousness',
    critique: [
      'Ramón Oviedo elevated painting into a monumental reflection on history, politics, and collective humanity. His work articulates memory through powerful compositions charged with emotional and symbolic force.',
      'Within his paintings, the image becomes an act of historical consciousness where suffering, resistance, and dignity acquire visual permanence through scale and intensity.',
    ],
    closing: ['He does not illustrate history.', 'He embodies it.'],
    work: 'Untitled, mixed media on canvas',
    facts: [
      { text: 'Self-taught: he studied and absorbed the great figures of Western painting to build his own language.', source: src('Museo Bellapart', 'https://museobellapart.com/images/images/brochure/ST-RO-CATALOGO-Ramon-Oviedo-con-portada_compressed.pdf') },
      { text: 'First solo exhibition in 1966.', source: src('La Razón', 'https://www.razon.com.mx/cultura/ramon-oviedo-maestro-de-la-pintura/') },
      { text: 'Declared “Maestro Ilustre de la Pintura Dominicana” by the National Congress.', source: src('El Día', 'https://eldia.com.do/ramon-oviedo-adios-al-maestro-ilustre-de-la-pintura/') },
    ],
  },
  {
    slug: 'ivan-tovar', name: 'Iván Tovar', born: 1942, died: 2020, place: 'San Francisco de Macorís',
    dates_note: 'Sources give different days for his birth (28 March or 12 April 1942) and his death (28 March or 14 April 2020).',
    heading: 'The unconscious as system',
    critique: [
      'Iván Tovar transformed surrealism into a deeply personal and autonomous language. His work does not reproduce the logic of a movement; it reconstructs reality through systems governed by the unconscious, displacement, and metamorphosis.',
      'Forms float, dissolve, and reorganize themselves within compositions where rational order loses stability and the invisible becomes structurally present.',
    ],
    closing: ['He does not describe reality.', 'He constructs the invisible.'],
    work: 'The Hermaphrodite Chair, 1971, oil on canvas',
    facts: [
      { text: 'Born in San Francisco de Macorís, Duarte province, to a Dominican mother and a Spanish father.', source: src('El Caribe', 'https://www.elcaribe.com.do/gente/cultura/critica-arte/tovarsurrealismo-vivo/') },
      { text: 'Received the Premio Nacional de Artes Visuales 2018.', source: src('Diario Libre', 'https://www.diariolibre.com/revista/cultura/ivan-tovar-premio-nacional-de-artes-visuales-2018-MJ10919243') },
      { text: 'Remembered as the most important surrealist artist of the Dominican Republic.', source: src('El Día', 'https://eldia.com.do/ivan-tovar-un-adios-al-artista-surrealista-mas-trascendental-de-rd/') },
    ],
  },
  {
    slug: 'gilberto-hernandez-ortega', name: 'Gilberto Hernández Ortega', born: 1923, died: 1979, place: 'Santo Domingo',
    dates_note: 'The book gives 1926. Born 21 December 1923 according to Acento; one museum record gives 1924–1978.',
    heading: 'The image as internal conflict',
    critique: [
      'Gilberto Hernández Ortega introduced psychological tension as a central axis of Dominican painting. His figures fragment, distort, and destabilize themselves within compositions marked by emotional conflict and existential unease.',
      'The image no longer seeks harmony or resolution. Instead, painting becomes a space where inner instability acquires visible form and symbolic intensity.',
    ],
    closing: ['He does not represent subjects.', 'He exposes states.'],
    work: 'Girl with Flowers, c. 1970, oil on canvas',
    facts: [
      { text: 'Born in Santo Domingo on 21 December 1923.', source: src('Acento', 'https://acento.com.do/cultura/centenario-de-gilberto-hernandez-ortega-cumbre-y-gloria-del-arte-dominicano-i-9228983.html') },
      { text: 'A student of José Gausachs and Celeste Woss y Gil.', source: WIKI('Gilberto_Hern%C3%A1ndez_Ortega') },
      { text: 'Composición en Azul (1958) won second prize for painting at the 9th National Biennial.', source: WIKI('Gilberto_Hern%C3%A1ndez_Ortega') },
    ],
  },
  {
    slug: 'candido-bido', name: 'Cándido Bidó', born: 1936, died: 2011, place: 'Bonao',
    heading: 'Color as identity',
    critique: [
      'Cándido Bidó constructed a visual language in which color functions not as decoration, but as identity itself. Through highly codified chromatic systems, his work redefined the perception of Caribbean imagery within Dominican art.',
      'His paintings transform everyday life into symbolic structure, allowing color to become a vehicle for cultural affirmation and collective recognition.',
    ],
    closing: ['He does not illustrate the Dominican.', 'He encodes it.'],
    work: 'Still Life, 1969, oil on canvas, 22 × 28 in',
    facts: [
      { text: 'Born in Bonao on 20 May 1936; died in Santo Domingo on 7 March 2011.', source: WIKI('C%C3%A1ndido_Bid%C3%B3') },
      { text: 'Founded the Cándido Bidó Art Center in Santo Domingo in 1976.', source: WIKI('C%C3%A1ndido_Bid%C3%B3') },
      { text: 'A museum in his name in Bonao keeps a permanent collection of his work.', source: src('El Caribe', 'https://www.elcaribe.com.do/gente/cultura/museo-candido-bido-2/') },
    ],
  },
  {
    slug: 'ada-balcacer', name: 'Ada Balcácer', born: 1930, died: 2025, place: 'Santo Domingo',
    dates_note: 'The book lists her as living; she died in Miami on 25 December 2025. One source gives San Juan de la Maguana and 1928.',
    heading: 'Symbol as cultural activation',
    critique: [
      'Ada Balcácer integrated spirituality, ritual, and Afro-Caribbean identity into a symbolic visual language rooted in cultural consciousness. Her figures function not merely as representations, but as active signs within a broader system of meaning.',
      'Through gesture, color, and symbolism, her work transforms cultural memory into an enduring visual presence.',
    ],
    closing: ['She does not represent Afro-Caribbean culture.', 'She activates it.'],
    work: 'Mixed media on canvas, 25 × 30 in',
    facts: [
      { text: 'Born on 16 June 1930; died in Miami on 25 December 2025, aged 95.', source: src('Diario Libre', 'https://diariolibre.com/revista/cultura/2025/12/25/fallece-ada-balcacer-artista-plastica-dominicana-a-los-95-anos/3387031') },
      { text: 'Her work spans painting, textile design, murals and printmaking, around Caribbean mysticism and nature.', source: WIKI('Ada_Balc%C3%A1cer') },
      { text: 'Received the Premio Nacional de Artes Plásticas (2011 award).', source: src('Acento', 'https://acento.com.do/sociales/cultura-entrega-premio-nacional-de-artes-plasticas-a-ada-balcacer-10431.html') },
    ],
  },
  {
    slug: 'fernando-pena-defillo', name: 'Fernando Peña Defilló', born: 1926, died: 2016, place: 'Santo Domingo',
    dates_note: 'The book gives no dates. Most sources give 1926 as his birth year; one gives 1928.',
    heading: 'Painting as introspection',
    critique: [
      'Fernando Peña Defilló transformed painting into a space of reflection and philosophical inquiry. His work displaces the figure away from narrative certainty and toward states of contemplation, ambiguity, and consciousness.',
      'Within his compositions, form operates not as description, but as a vehicle for thought, allowing the image to function as an introspective structure.',
    ],
    closing: ['He does not show.', 'He reflects.'],
    work: 'The Good and the Evil, 1980, oil on canvas, 122 × 194 cm',
    facts: [
      { text: 'Born in Santo Domingo; died in Jarabacoa on 18 May 2016.', source: WIKI('Fernando_Pe%C3%B1a_Defill%C3%B3') },
      { text: 'His death was mourned as “the farewell of a master” of Dominican painting.', source: src('Diario Libre', 'https://www.diariolibre.com/revista/cultura/fernando-pena-defillo-el-adios-de-un-maestro-NA3741780') },
      { text: 'A museum in his honor opened in Santo Domingo’s Colonial City in 2015, a year before his death.', source: src('El Caribe', 'https://www.elcaribe.com.do/gente/cultura/un-museo-en-honor-fernando-pena-defillo/') },
    ],
  },
];

/** @type {readonly Master[]} In the book's order. */
export const MASTERS = Object.freeze(LIST.map((m) => Object.freeze({ ...m, critique: Object.freeze([...m.critique]), closing: Object.freeze([...m.closing]), facts: Object.freeze(m.facts.map((f) => Object.freeze(f))) })));

/**
 * Museo Abreu, the museum founded by the book's author. Facts are sourced like the masters'.
 * `holdings` lists works by the masters that the museum has confirmed it holds, by master slug:
 * { title, year?, medium?, size? }. Empty until the museum sends its list; nothing is shown for a master without one.
 */
export const MUSEUM = Object.freeze({
  slug: 'museo-abreu', name: 'Museo Abreu', place: 'Bávaro, Punta Cana, Dominican Republic', founder: 'Oscar Abreu',
  website: 'https://museo-abreu.vercel.app/',
  facts: Object.freeze([
    { text: 'A museum of contemporary art in Bávaro, Punta Cana, founded by the Dominican artist Oscar Abreu. Its first phase opened in November 2021.', source: src('El Caribe', 'https://www.elcaribe.com.do/gente/cultura/critica-arte/museo-abreu-en-bavaro-punta-cana/') },
    { text: 'It shows Dominican and Latin American art, with the aim of strengthening art and culture in the country’s eastern region.', source: src('El Caribe', 'https://www.elcaribe.com.do/gente/cultura/el-museo-abreu-una-plataforma-que-promueve-el-arte-dominicano/') },
    { text: 'Its first anniversary, in November 2022, opened “Tabaco y Ron: Historia de la Cultura Dominicana”, large paintings and sculptures by Oscar Abreu.', source: src('El Día', 'https://eldia.com.do/exposicion-tabaco-y-ron-historia-de-la-cultura-dominicana/') },
    { text: 'At its third anniversary it opened the Sala Freddy Javier, in tribute to the painter Freddy Javier.', source: src('El Día', 'https://eldia.com.do/freddy-javier-sera-inmortalizado-en-el-museo-abreu-arte-contemporaneo/') },
  ].map((f) => Object.freeze(f))),
  /** About the founder, sourced the same way. */
  founderFacts: Object.freeze([
    { text: 'He created Psycho-Expressionism, which he dates to 1994 in Chicago, after reading Sigmund Freud.', source: src('EcuRed', 'https://www.ecured.cu/%C3%93scar_Abreu') },
    { text: 'In 2016 the Galería Nacional de Bellas Artes in Santo Domingo honored his career with the exhibition “Mi Psico-Expresionismo”.', source: WIKI('Oscar_Abreu') },
    { text: 'In June 2025 he painted live in Hamburg, Germany, during the Second Dominican Week in Germany.', source: src('El Día', 'https://eldia.com.do/oscar-abreu-deslumbra-en-alemania-con-un-performance/') },
  ].map((f) => Object.freeze(f))),
  /** Pages on the museum's own website. */
  links: Object.freeze([
    { label: 'Oscar Abreu', url: 'https://museo-abreu.vercel.app/oscar-abreu' },
    { label: 'Psycho-Expressionism', url: 'https://museo-abreu.vercel.app/psycho-expressionism' },
    { label: 'Exhibitions', url: 'https://museo-abreu.vercel.app/exhibitions' },
    { label: 'Bibliography & Press', url: 'https://museo-abreu.vercel.app/press' },
    { label: 'Visit & VIP Tour', url: 'https://museo-abreu.vercel.app/visit' },
  ].map((l) => Object.freeze(l))),
  /** @type {Readonly<Record<string, readonly { title: string, year?: string, medium?: string, size?: string }[]>>} */
  holdings: Object.freeze({}),
});

/** Works by a master that Museo Abreu has confirmed it holds (empty when none are confirmed). */
export const heldWorks = (slug) => MUSEUM.holdings[slug] || [];

/** Masters the book names in its Foundations section whose pages are still to come (none: all 15 are published). */
/** @type {readonly string[]} */
export const COMING = Object.freeze([]);

export const masterBySlug = (slug) => MASTERS.find((m) => m.slug === String(slug || '').toLowerCase());

/** The credit line under every critique. */
export const credit = () => `From ${BOOK.title}${BOOK.author ? `, by ${BOOK.author}` : ''}.`;
