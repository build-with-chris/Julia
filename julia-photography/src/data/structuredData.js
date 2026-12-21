/**
 * Strukturierte Daten (schema.org, JSON-LD) fuer Suchmaschinen und KI-Agenten.
 *
 * Alles hier steht so auch auf der Website: Impressum (Ort), FAQ der
 * Hochzeitsseite (Anfahrt), Footer (Instagram), Pakete der Leistungsseiten
 * (Preise). Bitte nichts eintragen, was nicht auf der Seite belegt ist.
 *
 * Die Strasse aus dem Impressum fehlt bewusst: Julia kommt zu den Kunden,
 * nicht umgekehrt, und die Wohnadresse muss nicht in jedem Datensatz stehen.
 */

export const SITE_URL = 'https://www.juliamayr-photo.com';
export const SITE_NAME = 'Julia Mayr Photography';

const BUSINESS_ID = `${SITE_URL}/#business`;
const PERSON_ID = `${SITE_URL}/#julia`;

const city = (name) => ({ '@type': 'City', name });

export const business = {
  '@type': 'ProfessionalService',
  '@id': BUSINESS_ID,
  name: SITE_NAME,
  description:
    'Fotografin in München und Umgebung für Portrait-, Paar-, Familien- und Hochzeitsshootings. Natürliches Licht, echte Momente statt gestellter Posen.',
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/Logo%20Julia.avif`,
  image: `${SITE_URL}/LP_Paar.JPG.webp`,
  email: 'juliamayr.photo@gmail.com',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Finsing',
    postalCode: '85464',
    addressRegion: 'Bayern',
    addressCountry: 'DE',
  },
  areaServed: [city('München'), city('Augsburg'), city('Landshut')],
  founder: { '@id': PERSON_ID },
  sameAs: ['https://instagram.com/moanayulia'],
};

const siteGraph = [
  {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: SITE_NAME,
    inLanguage: 'de-DE',
    publisher: { '@id': BUSINESS_ID },
  },
  business,
  {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: 'Julia Mayr',
    jobTitle: 'Fotografin',
    worksFor: { '@id': BUSINESS_ID },
    url: `${SITE_URL}/about`,
    image: `${SITE_URL}/About.webp`,
  },
];

/** "Ab 1.800€" -> 1800, "Auf Anfrage" -> null */
export function minPrice(label) {
  const match = String(label).replace(/\./g, '').match(/(\d+)/);
  return match ? Number(match[1]) : null;
}

/**
 * Leistung mit den Paketen der Seite als Angebote.
 * `packages` ist genau das Array, das die Seite auch als Preiskarten zeigt.
 */
export function serviceSchema({ path, name, serviceType, alternateName, description, packages, areaServed }) {
  const url = `${SITE_URL}${path}`;
  return {
    '@type': 'Service',
    '@id': `${url}#service`,
    name,
    serviceType,
    ...(alternateName ? { alternateName } : {}),
    description,
    url,
    provider: { '@id': BUSINESS_ID },
    areaServed: (areaServed || ['München']).map(city),
    offers: packages.map((pkg) => {
      const price = minPrice(pkg.price);
      return {
        '@type': 'Offer',
        name: `${name} ${pkg.title}`,
        description: `${pkg.duration}: ${pkg.features.join(', ')}`,
        url: `${url}#angebot`,
        ...(price
          ? { priceSpecification: { '@type': 'PriceSpecification', minPrice: price, priceCurrency: 'EUR' } }
          : {}),
      };
    }),
  };
}

/** FAQ einer Seite, aus denselben Fragen und Antworten, die sie anzeigt. */
export function faqSchema(faqs) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

/** Ganzer Graph einer Seite: Website, Unternehmen, Person und Seiteninhalt. */
export function pageGraph(jsonLd) {
  const extra = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
  return { '@context': 'https://schema.org', '@graph': [...siteGraph, ...extra] };
}
