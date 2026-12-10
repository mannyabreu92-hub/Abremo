// The museum's own translation of the book's Foundations text into Spanish and French (Museo Abreu,
// museo-abreu.vercel.app, masters-tr.js), used with the author's permission. The book is written in English;
// pages in Spanish or French show this translation, say it is the museum's, and keep the original one tap away.
// Per master slug: [heading, critique paragraphs, closing lines]. Dates and facts are not translated here: they
// come from src/core/foundations.js, which follows the sources where the book differs.

/** @typedef {readonly [string, readonly string[], readonly string[]]} MasterText */

/** @type {Record<string, Record<string, MasterText>>} */
const TR = {
  es: {
    'alejandro-bonilla': ['La pintura como construcción de nación', [
      'Alejandro Bonilla transformó la pintura en un instrumento de conciencia nacional. Sus composiciones surgen de un momento en que la representación funcionaba no solo como estética, sino como la construcción visual de la identidad misma. En su obra, la figura deja de existir como sujeto aislado y pasa a formar parte de una narrativa colectiva ligada a la formación de la nación dominicana.',
      'Sus pinturas se organizan mediante claridad, jerarquía y afirmación simbólica. Cada gesto sirve a la necesidad de definir una imagen cultural capaz de sostener un proyecto histórico.'],
    ['No representa una nación.', 'La formula.']],
    'abelardo-rodriguez-urdaneta': ['El arte como sistema', [
      'Abelardo Rodríguez Urdaneta amplió el papel del artista más allá de la producción, hacia la construcción de un campo artístico. Su práctica integró escultura, fotografía, pedagogía y desarrollo institucional en una visión unificada en la que el arte funcionaba no solo como objeto, sino como estructura.',
      'Su importancia no reside solo en lo que creó, sino en las condiciones que ayudó a establecer para las generaciones futuras. A través de la educación y la formación cultural, convirtió la práctica artística en un sistema capaz de sostener continuidad y crecimiento.'],
    ['No solo crea imágenes.', 'Crea condiciones.']],
    'celeste-woss-y-gil': ['La modernidad como acto pedagógico', [
      'Celeste Woss y Gil introdujo la modernidad en el arte dominicano no solo como estilo, sino como transformación intelectual. Su obra y su enseñanza establecieron una ruptura mediante la cual la pintura se vinculó con nuevas formas de pensamiento visual y conceptual.',
      'Su influencia va más allá de su propia producción. Al formar artistas capaces de cuestionar las convenciones heredadas, contribuyó al surgimiento de un lenguaje artístico más abierto y crítico en el contexto dominicano.'],
    ['No enseña a pintar.', 'Enseña a ver.']],
    'jaime-colson': ['La forma como disciplina', [
      'Jaime Colson introdujo rigor, orden y conciencia estructural en el modernismo dominicano. Su obra estableció un diálogo entre las tradiciones de la vanguardia europea y la necesidad de construir un lenguaje visual propio, arraigado en la identidad local.',
      'En sus pinturas, la forma nunca es decorativa. Cada elemento responde a una lógica interna que organiza la composición con disciplina y precisión, convirtiendo la pintura en un ejercicio de coherencia formal.'],
    ['No expresa.', 'Organiza.']],
    'gaspar-mario-cruz': ['La forma como memoria estructural', [
      'Gaspar Mario Cruz transformó la escultura en una estructura de memoria. Su obra no se apoya en la descripción, la anécdota ni la representación, sino en la construcción de formas simbólicas capaces de condensar la identidad en un lenguaje visual esencial. Mediante la reducción, la repetición y la claridad estructural, estableció uno de los vocabularios escultóricos más coherentes del arte dominicano.',
      'Sus figuras no narran la historia.\nLa preservan.',
      'La fuerza de su obra reside en su capacidad de transformar la materia en permanencia. Cada volumen está despojado de lo superfluo, cada gesto reducido a lo necesario. Lo que queda no es la imagen de una cultura, sino la arquitectura mediante la cual esa cultura puede seguir siendo recordada, reinterpretada y sostenida.'],
    ['No esculpe figuras.', 'Construye memoria.']],
    'dario-suro': ['La ruptura como conciencia', [
      'Darío Suro desplazó la pintura hacia un campo crítico y experimental. Su obra rechaza la estabilidad e introduce la tensión como condición esencial del lenguaje artístico, llevando la imagen más allá de la comodidad y la convención.',
      'En sus pinturas, la representación se vuelve inestable y abre espacio al cuestionamiento, la fragmentación y el desplazamiento conceptual. La pintura deja de afirmar certezas y se convierte en una forma activa de interrogación.'],
    ['No representa.', 'Interroga.']],
    'clara-ledesma': ['La imagen como expansión poética', [
      'Clara Ledesma abrió la pintura dominicana hacia lo simbólico y lo poético. Su obra abandona la representación literal en favor de imágenes que operan en un espacio de imaginación, memoria y resonancia emocional.',
      'El color y la forma se transforman en elementos de un lenguaje que no busca describir la realidad directamente, sino sugerir dimensiones invisibles más allá del mundo visible.'],
    ['No define.', 'Evoca.']],
    'paul-giudicelli': ['La materia como lenguaje', [
      'Paul Giudicelli convirtió la condición material de la pintura en un componente central del significado. La superficie dejó de funcionar como soporte pasivo y se convirtió en un campo activo de experimentación y construcción.',
      'Mediante la textura, el ensamblaje y la intervención material, su obra amplió las posibilidades del modernismo dominicano más allá de la representación, hacia la estructura física de la obra misma.'],
    ['No pinta formas.', 'Construye superficies activas.']],
    'eligio-pichardo': ['La figura como intensidad', [
      'Eligio Pichardo cargó la pintura de fuerza emocional y psicológica. Sus figuras nunca son estáticas ni decorativas; surgen, en cambio, como tensiones suspendidas entre el gesto, la distorsión y la confrontación.',
      'Mediante la intensidad expresiva, su obra transforma la figura humana en un lugar de energía e inestabilidad donde la pintura se vuelve inseparable del impacto emocional.'],
    ['No representa cuerpos.', 'Activa presencias.']],
    'ramon-oviedo': ['La pintura como conciencia histórica', [
      'Ramón Oviedo elevó la pintura a una reflexión monumental sobre la historia, la política y la humanidad colectiva. Su obra articula la memoria mediante composiciones poderosas, cargadas de fuerza emocional y simbólica.',
      'En sus pinturas, la imagen se convierte en un acto de conciencia histórica donde el sufrimiento, la resistencia y la dignidad adquieren permanencia visual a través de la escala y la intensidad.'],
    ['No ilustra la historia.', 'La encarna.']],
    'ivan-tovar': ['El inconsciente como sistema', [
      'Iván Tovar transformó el surrealismo en un lenguaje profundamente personal y autónomo. Su obra no reproduce la lógica de un movimiento; reconstruye la realidad mediante sistemas regidos por el inconsciente, el desplazamiento y la metamorfosis.',
      'Las formas flotan, se disuelven y se reorganizan en composiciones donde el orden racional pierde estabilidad y lo invisible se vuelve estructuralmente presente.'],
    ['No describe la realidad.', 'Construye lo invisible.']],
    'gilberto-hernandez-ortega': ['La imagen como conflicto interior', [
      'Gilberto Hernández Ortega introdujo la tensión psicológica como eje central de la pintura dominicana. Sus figuras se fragmentan, se distorsionan y se desestabilizan en composiciones marcadas por el conflicto emocional y la inquietud existencial.',
      'La imagen ya no busca armonía ni resolución. En cambio, la pintura se convierte en un espacio donde la inestabilidad interior adquiere forma visible e intensidad simbólica.'],
    ['No representa sujetos.', 'Expone estados.']],
    'candido-bido': ['El color como identidad', [
      'Cándido Bidó construyó un lenguaje visual en el que el color no funciona como decoración, sino como identidad misma. Mediante sistemas cromáticos altamente codificados, su obra redefinió la percepción del imaginario caribeño en el arte dominicano.',
      'Sus pinturas transforman la vida cotidiana en estructura simbólica, permitiendo que el color se convierta en vehículo de afirmación cultural y reconocimiento colectivo.'],
    ['No ilustra lo dominicano.', 'Lo codifica.']],
    'ada-balcacer': ['El símbolo como activación cultural', [
      'Ada Balcácer integró la espiritualidad, el ritual y la identidad afrocaribeña en un lenguaje visual simbólico arraigado en la conciencia cultural. Sus figuras funcionan no solo como representaciones, sino como signos activos dentro de un sistema más amplio de significado.',
      'Mediante el gesto, el color y el simbolismo, su obra transforma la memoria cultural en una presencia visual perdurable.'],
    ['No representa la cultura afrocaribeña.', 'La activa.']],
    'fernando-pena-defillo': ['La pintura como introspección', [
      'Fernando Peña Defilló transformó la pintura en un espacio de reflexión e indagación filosófica. Su obra aleja la figura de la certeza narrativa y la lleva hacia estados de contemplación, ambigüedad y conciencia.',
      'En sus composiciones, la forma no opera como descripción, sino como vehículo del pensamiento, permitiendo que la imagen funcione como una estructura introspectiva.'],
    ['No muestra.', 'Reflexiona.']],
  },
  fr: {
    'alejandro-bonilla': ['La peinture comme construction de la nation', [
      'Alejandro Bonilla a fait de la peinture un instrument de conscience nationale. Ses compositions naissent d’un moment où la représentation ne relevait pas seulement de l’esthétique, mais de la construction visuelle de l’identité elle-même. Dans son œuvre, la figure cesse d’exister comme sujet isolé et s’inscrit dans un récit collectif lié à la formation de la nation dominicaine.',
      'Ses tableaux s’organisent par la clarté, la hiérarchie et l’affirmation symbolique. Chaque geste sert la nécessité de définir une image culturelle capable de soutenir un projet historique.'],
    ['Il ne dépeint pas une nation.', 'Il la formule.']],
    'abelardo-rodriguez-urdaneta': ['L’art comme système', [
      'Abelardo Rodríguez Urdaneta a étendu le rôle de l’artiste au-delà de la production, vers la construction d’un champ artistique. Sa pratique a réuni sculpture, photographie, pédagogie et développement institutionnel dans une vision unifiée où l’art fonctionnait non seulement comme objet, mais comme structure.',
      'Son importance tient non seulement à ce qu’il a créé, mais aux conditions qu’il a contribué à établir pour les générations futures. Par l’éducation et la formation culturelle, il a fait de la pratique artistique un système capable d’assurer continuité et croissance.'],
    ['Il ne crée pas seulement des images.', 'Il crée des conditions.']],
    'celeste-woss-y-gil': ['La modernité comme acte pédagogique', [
      'Celeste Woss y Gil a introduit la modernité dans l’art dominicain non seulement comme style, mais comme transformation intellectuelle. Son œuvre et son enseignement ont ouvert une rupture par laquelle la peinture s’est liée à de nouvelles formes de pensée visuelle et conceptuelle.',
      'Son influence dépasse sa propre production. En formant des artistes capables de questionner les conventions héritées, elle a contribué à l’émergence d’un langage artistique plus ouvert et plus critique dans le contexte dominicain.'],
    ['Elle n’enseigne pas à peindre.', 'Elle enseigne à voir.']],
    'jaime-colson': ['La forme comme discipline', [
      'Jaime Colson a introduit la rigueur, l’ordre et la conscience structurelle dans le modernisme dominicain. Son œuvre a établi un dialogue entre les traditions de l’avant-garde européenne et la nécessité de construire un langage visuel propre, enraciné dans l’identité locale.',
      'Dans ses tableaux, la forme n’est jamais décorative. Chaque élément répond à une logique interne qui organise la composition avec discipline et précision, faisant de la peinture un exercice de cohérence formelle.'],
    ['Il n’exprime pas.', 'Il organise.']],
    'gaspar-mario-cruz': ['La forme comme mémoire structurelle', [
      'Gaspar Mario Cruz a fait de la sculpture une structure de mémoire. Son œuvre ne repose ni sur la description, ni sur l’anecdote, ni sur la représentation, mais sur la construction de formes symboliques capables de condenser l’identité en un langage visuel essentiel. Par la réduction, la répétition et la clarté structurelle, il a établi l’un des vocabulaires sculpturaux les plus cohérents de l’art dominicain.',
      'Ses figures ne racontent pas l’histoire.\nElles la préservent.',
      'La force de son œuvre réside dans sa capacité à transformer la matière en permanence. Chaque volume est dépouillé de l’excès, chaque geste réduit à la nécessité. Ce qui reste n’est pas l’image d’une culture, mais l’architecture par laquelle cette culture peut continuer d’être remémorée, réinterprétée et soutenue.'],
    ['Il ne sculpte pas des figures.', 'Il construit la mémoire.']],
    'dario-suro': ['La rupture comme conscience', [
      'Darío Suro a déplacé la peinture vers un champ critique et expérimental. Son œuvre rejette la stabilité et introduit la tension comme condition essentielle du langage artistique, poussant l’image au-delà du confort et de la convention.',
      'Dans ses tableaux, la représentation devient instable et ouvre un espace au questionnement, à la fragmentation et au déplacement conceptuel. La peinture cesse d’affirmer des certitudes et devient une forme active d’interrogation.'],
    ['Il ne représente pas.', 'Il interroge.']],
    'clara-ledesma': ['L’image comme expansion poétique', [
      'Clara Ledesma a ouvert la peinture dominicaine au symbolique et au poétique. Son œuvre abandonne la représentation littérale au profit d’images qui opèrent dans un espace d’imagination, de mémoire et de résonance émotionnelle.',
      'La couleur et la forme deviennent les éléments d’un langage qui ne cherche pas à décrire directement la réalité, mais à suggérer des dimensions invisibles au-delà du monde visible.'],
    ['Elle ne définit pas.', 'Elle évoque.']],
    'paul-giudicelli': ['La matière comme langage', [
      'Paul Giudicelli a fait de la condition matérielle de la peinture une composante centrale du sens. La surface a cessé de fonctionner comme support passif pour devenir un champ actif d’expérimentation et de construction.',
      'Par la texture, l’assemblage et l’intervention matérielle, son œuvre a étendu les possibilités du modernisme dominicain au-delà de la représentation, jusqu’à la structure physique de l’œuvre elle-même.'],
    ['Il ne peint pas des formes.', 'Il construit des surfaces actives.']],
    'eligio-pichardo': ['La figure comme intensité', [
      'Eligio Pichardo a chargé la peinture d’une force émotionnelle et psychologique. Ses figures ne sont jamais statiques ni décoratives ; elles surgissent plutôt comme des tensions suspendues entre le geste, la distorsion et la confrontation.',
      'Par l’intensité expressive, son œuvre fait de la figure humaine un lieu d’énergie et d’instabilité où la peinture devient inséparable de l’impact émotionnel.'],
    ['Il ne représente pas des corps.', 'Il active une présence.']],
    'ramon-oviedo': ['La peinture comme conscience historique', [
      'Ramón Oviedo a élevé la peinture au rang de réflexion monumentale sur l’histoire, la politique et l’humanité collective. Son œuvre articule la mémoire par des compositions puissantes, chargées de force émotionnelle et symbolique.',
      'Dans ses tableaux, l’image devient un acte de conscience historique où la souffrance, la résistance et la dignité acquièrent une permanence visuelle par l’échelle et l’intensité.'],
    ['Il n’illustre pas l’histoire.', 'Il l’incarne.']],
    'ivan-tovar': ['L’inconscient comme système', [
      'Iván Tovar a transformé le surréalisme en un langage profondément personnel et autonome. Son œuvre ne reproduit pas la logique d’un mouvement ; elle reconstruit la réalité à travers des systèmes régis par l’inconscient, le déplacement et la métamorphose.',
      'Les formes flottent, se dissolvent et se réorganisent dans des compositions où l’ordre rationnel perd sa stabilité et où l’invisible devient structurellement présent.'],
    ['Il ne décrit pas la réalité.', 'Il construit l’invisible.']],
    'gilberto-hernandez-ortega': ['L’image comme conflit intérieur', [
      'Gilberto Hernández Ortega a introduit la tension psychologique comme axe central de la peinture dominicaine. Ses figures se fragmentent, se déforment et se déstabilisent dans des compositions marquées par le conflit émotionnel et l’inquiétude existentielle.',
      'L’image ne cherche plus l’harmonie ni la résolution. La peinture devient au contraire un espace où l’instabilité intérieure prend une forme visible et une intensité symbolique.'],
    ['Il ne représente pas des sujets.', 'Il expose des états.']],
    'candido-bido': ['La couleur comme identité', [
      'Cándido Bidó a construit un langage visuel où la couleur fonctionne non comme décoration, mais comme identité même. Par des systèmes chromatiques hautement codifiés, son œuvre a redéfini la perception de l’imaginaire caribéen dans l’art dominicain.',
      'Ses tableaux transforment la vie quotidienne en structure symbolique, faisant de la couleur un vecteur d’affirmation culturelle et de reconnaissance collective.'],
    ['Il n’illustre pas le Dominicain.', 'Il le code.']],
    'ada-balcacer': ['Le symbole comme activation culturelle', [
      'Ada Balcácer a intégré la spiritualité, le rituel et l’identité afro-caribéenne dans un langage visuel symbolique enraciné dans la conscience culturelle. Ses figures fonctionnent non seulement comme des représentations, mais comme des signes actifs au sein d’un système de sens plus large.',
      'Par le geste, la couleur et le symbolisme, son œuvre transforme la mémoire culturelle en une présence visuelle durable.'],
    ['Elle ne représente pas la culture afro-caribéenne.', 'Elle l’active.']],
    'fernando-pena-defillo': ['La peinture comme introspection', [
      'Fernando Peña Defilló a fait de la peinture un espace de réflexion et d’interrogation philosophique. Son œuvre éloigne la figure de la certitude narrative pour l’amener vers des états de contemplation, d’ambiguïté et de conscience.',
      'Dans ses compositions, la forme n’opère pas comme description, mais comme véhicule de la pensée, permettant à l’image de fonctionner comme une structure introspective.'],
    ['Il ne montre pas.', 'Il réfléchit.']],
  },
};

/** Languages the museum has translated the masters' text into. */
export const TR_LANGS = Object.freeze(Object.keys(TR));

/** A master's text in a language: { heading, critique, closing }, or null when there is no translation. */
export function masterText(slug, lang) {
  const x = TR[lang]?.[slug];
  return x ? { heading: x[0], critique: x[1], closing: x[2] } : null;
}

/** The note under a translated text, in that language. */
export const TR_NOTE = Object.freeze({
  es: 'Traducción del Museo Abreu. El libro está escrito en inglés.',
  fr: 'Traduction du Museo Abreu. Le livre est écrit en anglais.',
});

/** The notes on uncertain dates, in Spanish and French (Abremi's translation of its own notes). */
const DATES_NOTE_TR = Object.freeze({
  es: {
    'celeste-woss-y-gil': 'Las fuentes dan 1890 o 1891 como su año de nacimiento.',
    'gaspar-mario-cruz': 'Algunas fuentes dan 1929 como su año de nacimiento.',
    'ramon-oviedo': 'Una resolución del Senado da 1927 como su año de nacimiento; la mayoría de las fuentes dan 1924.',
    'ivan-tovar': 'Las fuentes dan días distintos para su nacimiento (28 de marzo o 12 de abril de 1942) y su muerte (28 de marzo o 14 de abril de 2020).',
    'gilberto-hernandez-ortega': 'El libro da 1926. Nació el 21 de diciembre de 1923 según Acento; un registro de museo da 1924–1978.',
    'ada-balcacer': 'El libro la presenta como viva; murió en Miami el 25 de diciembre de 2025. Una fuente da San Juan de la Maguana y 1928.',
    'fernando-pena-defillo': 'El libro no da fechas. La mayoría de las fuentes dan 1926 como su año de nacimiento; una da 1928.',
  },
  fr: {
    'celeste-woss-y-gil': 'Les sources donnent 1890 ou 1891 comme année de naissance.',
    'gaspar-mario-cruz': 'Certaines sources donnent 1929 comme année de naissance.',
    'ramon-oviedo': 'Une résolution du Sénat donne 1927 comme année de naissance ; la plupart des sources donnent 1924.',
    'ivan-tovar': 'Les sources donnent des jours différents pour sa naissance (28 mars ou 12 avril 1942) et sa mort (28 mars ou 14 avril 2020).',
    'gilberto-hernandez-ortega': 'Le livre donne 1926. Né le 21 décembre 1923 selon Acento ; un registre de musée donne 1924–1978.',
    'ada-balcacer': 'Le livre la présente comme vivante ; elle est morte à Miami le 25 décembre 2025. Une source donne San Juan de la Maguana et 1928.',
    'fernando-pena-defillo': 'Le livre ne donne pas de dates. La plupart des sources donnent 1926 comme année de naissance ; une donne 1928.',
  },
});
/** A master's note on the dates in the reader's language, else in English. */
export const datesNote = (/** @type {{slug: string, dates_note?: string}} */ m, lang) => DATES_NOTE_TR[lang]?.[m.slug] || m.dates_note || '';
