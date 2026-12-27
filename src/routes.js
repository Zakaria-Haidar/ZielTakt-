// Single source of truth for per-route <head> data. Read by usePageMeta (client)
// and by scripts/prerender.js (build), so both always produce the same tags.
import { staedte, townPath } from '@/data/staedte';
import { CONTACT_EMAIL, GOOGLE_PROFILE_URL, INSTAGRAM_URL, PHONE_DISPLAY } from '@/lib/contact';
import de from '@/locales/de.json';
import en from '@/locales/en.json';
import ar from '@/locales/ar.json';
import { LANGUAGES, checkPath } from '@/i18n/languages';

export const SITE_URL = 'https://www.zieltakt.de';
export const OG_IMAGE = `${SITE_URL}/og-image.jpg`;
const LOGO = `${SITE_URL}/zieltakt-logo.png`;

const COUNTRY_NAMES = { DE: 'Deutschland', CH: 'Schweiz' };

const absolute = (path) => `${SITE_URL}${path}`;

// hreflang set for the home page: one entry per language plus x-default (German).
// Adding a language in src/i18n/languages.js adds it here automatically.
const HOME_ALTERNATES = [
  ...Object.values(LANGUAGES).map((l) => ({ hreflang: l.hreflang, href: absolute(l.path) })),
  { hreflang: 'x-default', href: absolute(LANGUAGES.de.path) },
];

const CHECK_ALTERNATES = [
  ...Object.values(LANGUAGES).map((l) => ({ hreflang: l.hreflang, href: absolute(checkPath(l.code)) })),
  { hreflang: 'x-default', href: absolute(checkPath('de')) },
];

const checkRoute = (code, extra) => ({
  path: checkPath(code),
  alternates: CHECK_ALTERNATES,
  sitemap: { changefreq: 'monthly', priority: '0.8' },
  ...extra,
});

// Service-area business: LocalBusiness with the city only (no street address shown).
const homeJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  '@id': `${SITE_URL}/#business`,
  name: 'ZielTakt',
  url: `${SITE_URL}/`,
  logo: LOGO,
  image: OG_IMAGE,
  telephone: PHONE_DISPLAY,
  email: CONTACT_EMAIL,
  priceRange: '€€',
  address: { '@type': 'PostalAddress', addressLocality: 'Konstanz', addressRegion: 'Baden-Württemberg', addressCountry: 'DE' },
  areaServed: staedte.map((stadt) => ({ '@type': 'City', name: stadt.stadt })),
  knowsLanguage: ['de', 'ar', 'en'],
  description: 'Webdesign, Local SEO und Automatisierung für Betriebe am Bodensee und in der Schweiz.',
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Leistungen',
    itemListElement: ['Webdesign', 'Local SEO & Google-Unternehmensprofil', 'Online-Terminbuchung', 'Automatisierung & AI-Assistenten', 'Individuelle Entwicklung']
      .map((name) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })),
  },
  sameAs: [GOOGLE_PROFILE_URL, INSTAGRAM_URL],
};

// FAQPage from the same FAQ texts the page shows, per language.
const faqJsonLd = (locale) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  inLanguage: locale === de ? 'de' : locale === en ? 'en' : 'ar',
  mainEntity: locale.faq.items.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
});

function townJsonLd(stadt) {
  const url = `${SITE_URL}${townPath(stadt)}`;
  const city = {
    '@type': 'City',
    name: stadt.stadt,
    containedInPlace: { '@type': 'Country', name: COUNTRY_NAMES[stadt.land] },
  };
  return [
    {
      // The business, scoped to this town (same @id as the home page entity).
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      '@id': `${SITE_URL}/#business`,
      name: 'ZielTakt',
      url: `${SITE_URL}/`,
      logo: LOGO,
      image: OG_IMAGE,
      telephone: PHONE_DISPLAY,
      email: CONTACT_EMAIL,
      priceRange: '€€',
      address: { '@type': 'PostalAddress', addressLocality: 'Konstanz', addressRegion: 'Baden-Württemberg', addressCountry: 'DE' },
      areaServed: city,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      serviceType: 'Webdesign & Local SEO',
      name: stadt.h1,
      description: stadt.metaDescription,
      url,
      provider: { '@id': `${SITE_URL}/#business` },
      areaServed: city,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Start', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: `Webdesign ${stadt.stadt}`, item: url },
      ],
    },
  ];
}

export const routes = [
  {
    path: '/',
    lang: 'de-DE',
    title: 'Webdesign Konstanz: Websites für Betriebe am Bodensee | ZielTakt',
    description:
      'Webdesign aus Konstanz: Websites, Google-Sichtbarkeit und Automatisierung für Betriebe am Bodensee und in der Schweiz. Erstgespräch kostenlos.',
    ogTitle: 'ZielTakt – Webdesign für mehr Anfragen am Bodensee',
    ogDescription:
      'Website, Google-Sichtbarkeit und Automatisierung aus einer Hand. Für Betriebe am Bodensee und in der Schweiz.',
    alternates: HOME_ALTERNATES,
    jsonLd: [homeJsonLd, faqJsonLd(de)],
    sitemap: { changefreq: 'monthly', priority: '1.0' },
  },
  {
    path: '/en',
    lang: 'en',
    ogLocale: 'en_GB',
    title: 'Web Design Konstanz: Websites & Google Visibility | ZielTakt',
    description:
      'Web design from Konstanz: websites, Google visibility and automation for local businesses at Lake Constance. Free first call in English, German or Arabic.',
    ogTitle: 'ZielTakt – Web design for more enquiries at Lake Constance',
    ogDescription:
      'Websites for businesses around Lake Constance: modern design, local Google visibility and online booking from one source.',
    alternates: HOME_ALTERNATES,
    jsonLd: [homeJsonLd, faqJsonLd(en)],
    sitemap: { changefreq: 'monthly', priority: '0.9' },
  },
  {
    path: '/ar',
    lang: 'ar',
    dir: 'rtl',
    ogLocale: 'ar_AR',
    title: 'تصميم مواقع في كونستانس وظهور على Google | ZielTakt',
    description:
      'تصميم مواقع وظهور على Google وأتمتة للمشاريع المحلية حول بحيرة كونستانس وفي سويسرا. استشارة أولى مجانية بالعربية أو الألمانية.',
    ogTitle: 'ZielTakt – عملاء جدد لمشروعك عبر Google',
    ogDescription:
      'مواقع عصرية، وظهور محلي على Google، وتقييمات، وواتساب وحجز مواعيد، من مصدر واحد. استشارة مجانية بالعربية.',
    alternates: HOME_ALTERNATES,
    jsonLd: [homeJsonLd, faqJsonLd(ar)],
    sitemap: { changefreq: 'monthly', priority: '0.9' },
  },
  checkRoute('de', {
    lang: 'de-DE',
    title: 'Kostenloser Website-Check: Wo verlieren Sie Anfragen? | ZielTakt',
    description: 'Prüfen Sie Ihre Website kostenlos: Google-Sichtbarkeit, Handy-Tauglichkeit und Kontaktwege. Ergebnis in Sekunden, ohne Anmeldung.',
  }),
  checkRoute('en', {
    lang: 'en',
    ogLocale: 'en_GB',
    title: 'Free Website Check: where do you lose enquiries? | ZielTakt',
    description: 'Check your website for free: Google visibility, phone readiness and contact options. Result in seconds, no sign-up.',
  }),
  checkRoute('ar', {
    lang: 'ar',
    dir: 'rtl',
    ogLocale: 'ar_AR',
    title: 'فحص مجاني لموقعك: أين تخسر الزبائن؟ | ZielTakt',
    description: 'افحص موقعك مجانًا: الظهور على Google، التوافق مع الهاتف وطرق التواصل. النتيجة خلال ثوانٍ ودون تسجيل.',
  }),
  {
    path: '/impressum',
    lang: 'de-DE',
    title: 'Impressum – ZielTakt',
    description: 'Impressum und Anbieterkennzeichnung von ZielTakt, Webdesign Studio in Konstanz.',
    sitemap: { changefreq: 'yearly', priority: '0.3' },
  },
  {
    path: '/datenschutz',
    lang: 'de-DE',
    title: 'Datenschutzerklärung – ZielTakt',
    description: 'Datenschutzerklärung von ZielTakt: welche Daten wir erheben, wofür und welche Rechte Sie haben.',
    sitemap: { changefreq: 'yearly', priority: '0.3' },
  },
  ...staedte.map((stadt) => ({
    path: townPath(stadt),
    lang: stadt.lang,
    title: stadt.title,
    description: stadt.metaDescription,
    jsonLd: townJsonLd(stadt),
    sitemap: { changefreq: 'monthly', priority: '0.8' },
  })),
];

// Not a real route: rendered to dist/404.html, served by Cloudflare with status 404.
export const notFoundRoute = {
  path: '/404',
  lang: 'de-DE',
  title: 'Seite nicht gefunden – ZielTakt',
  description: 'Diese Seite existiert nicht.',
  noindex: true,
};

export function getRoute(path) {
  const clean = path.length > 1 ? path.replace(/\/+$/, '') : path;
  return routes.find((r) => r.path === clean) ?? notFoundRoute;
}

// Everything usePageMeta and the prerender script need, as flat values.
export function getHead(route) {
  const url = route.noindex ? null : `${SITE_URL}${route.path === '/' ? '/' : route.path}`;
  return {
    lang: route.lang,
    dir: route.dir ?? 'ltr',
    title: route.title,
    description: route.description,
    canonical: url,
    ogTitle: route.ogTitle ?? route.title,
    ogDescription: route.ogDescription ?? route.description,
    ogUrl: url,
    ogLocale: route.ogLocale ?? route.lang.replace('-', '_'),
    robots: route.noindex ? 'noindex' : null,
    alternates: route.alternates ?? [],
    jsonLd: route.jsonLd ?? [],
  };
}
