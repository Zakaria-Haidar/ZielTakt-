// "ZielTakt Website-Check": fetches ONE public page and runs simple, explainable checks.
//   POST /api/check        {url} -> checks on the page's HTML
//   POST /api/check/speed  {url} -> mobile speed from Google PageSpeed Insights
//                                   (needs the secret PAGESPEED_KEY, otherwise {available:false})
// Nothing is stored or logged. Analysis functions are pure and tested in test/check/.

const MAX_BYTES = 800_000;
const FETCH_TIMEOUT_MS = 9000;
const MAX_REDIRECTS = 5;
const AGENT = 'ZielTaktCheck/1.0 (+https://www.zieltakt.de/website-check)';

// Only public web addresses: http(s), a real domain name, standard ports, no logins.
export function normalizeUrl(input) {
  if (typeof input !== 'string') return null;
  let text = input.trim();
  if (!text || text.length > 300) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = `https://${text}`;
  let url;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  // IP addresses (v4 ends in digits, v6 is bracketed) and internal names are refused.
  if (!host.includes('.') || host.startsWith('[') || /(^|\.)\d+$/.test(host)) return null;
  if (/(^|\.)(localhost|local|internal|lan|home|test|invalid|example|arpa|onion)$/.test(host)) return null;
  url.hash = '';
  return url;
}

async function readLimited(response) {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const chunks = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  reader.cancel().catch(() => {});
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.length; }
  return new TextDecoder('utf-8').decode(all.subarray(0, MAX_BYTES));
}

// Follows redirects by hand so that every hop passes normalizeUrl.
export async function fetchPage(start, fetcher = fetch) {
  let url = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetcher(url.href, {
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { 'User-Agent': AGENT, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'de,en;q=0.7' },
    });
    if (response.status >= 300 && response.status < 400) {
      const next = normalizeUrl(new URL(response.headers.get('Location') || '', url).href);
      if (!next) throw new CheckError('unreachable');
      url = next;
      continue;
    }
    if ([401, 403, 429, 503].includes(response.status)) throw new CheckError('blocked');
    if (!response.ok) throw new CheckError('unreachable');
    if (!/text\/html|application\/xhtml/i.test(response.headers.get('Content-Type') || '')) throw new CheckError('notHtml');
    return { url, html: await readLimited(response), robotsHeader: response.headers.get('X-Robots-Tag') || '' };
  }
  throw new CheckError('unreachable');
}

export class CheckError extends Error {
  constructor(code) { super(code); this.code = code; }
}

// Removes <tag>…</tag> blocks without a backtracking regex.
function stripBlocks(html, tag) {
  const lower = html.toLowerCase();
  let out = '';
  let from = 0;
  for (;;) {
    const open = lower.indexOf(`<${tag}`, from);
    if (open === -1) return out + html.slice(from);
    out += `${html.slice(from, open)} `;
    const close = lower.indexOf(`</${tag}`, open);
    if (close === -1) return out;
    const end = lower.indexOf('>', close);
    if (end === -1) return out;
    from = end + 1;
  }
}

const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^<>]*>`, 'gi')) ?? [];

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i'));
  return m ? (m[1] ?? m[2] ?? m[3] ?? '').trim() : null;
}

function between(html, tag) {
  const lower = html.toLowerCase();
  const open = lower.indexOf(`<${tag}`);
  if (open === -1) return '';
  const start = lower.indexOf('>', open);
  const end = lower.indexOf(`</${tag}`, start);
  return start === -1 || end === -1 ? '' : html.slice(start + 1, end).replace(/<[^<>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

// Points per check and the group it counts towards.
export const CHECKS = {
  indexable: { group: 'found', weight: 14 },
  title: { group: 'found', weight: 10 },
  description: { group: 'found', weight: 8 },
  heading: { group: 'found', weight: 6 },
  localData: { group: 'found', weight: 6 },
  https: { group: 'trust', weight: 10 },
  mobile: { group: 'trust', weight: 12 },
  legal: { group: 'trust', weight: 6 },
  altText: { group: 'trust', weight: 4 },
  sharing: { group: 'trust', weight: 3 },
  tapContact: { group: 'enquiry', weight: 12 },
  enquiry: { group: 'enquiry', weight: 12 },
};

// These read the visible page. On a page built by JavaScript a miss proves nothing.
const NEEDS_CONTENT = ['heading', 'legal', 'altText', 'tapContact', 'enquiry'];

const BUSINESS_TYPES = /"@type"\s*:\s*(\[[^\]]*)?"[A-Za-z]*(LocalBusiness|Store|Salon|Restaurant|Dentist|Physician|AutoRepair|AutoWash|ProfessionalService|HomeAndConstructionBusiness|MedicalBusiness|AutomotiveBusiness|FoodEstablishment|HealthAndBeautyBusiness|LegalService|FinancialService)"/;
const BOOKING = /(cal\.com|calendly\.com|treatwell\.|doctolib\.|shore\.com|fresha\.com|booksy\.com|timify\.com|etermin\.net|terminland\.|samedi\.|jameda\.|planity\.com|onedoc\.ch|localsearch\.ch\/[^"']*book)/i;

export function analyze(html, finalUrl, robotsHeader = '') {
  const clean = stripBlocks(stripBlocks(stripBlocks(html.replace(/<!--[\s\S]*?-->/g, ' '), 'style'), 'noscript'), 'svg');
  const markup = stripBlocks(clean, 'script');
  const metas = tags(markup, 'meta');
  const metaBy = (key, value) => metas.find((t) => (attr(t, key) || '').toLowerCase() === value);
  const content = (t) => (t ? attr(t, 'content') || '' : '');
  const links = tags(markup, 'a').map((t) => attr(t, 'href') || '');
  const images = tags(markup, 'img');
  const text = between(markup, 'body').length;
  const limited = text < 300 && tags(clean, 'script').length > 0;

  const title = between(markup, 'title');
  const description = content(metaBy('name', 'description'));
  const robots = `${content(metaBy('name', 'robots'))} ${robotsHeader}`.toLowerCase();
  const ldJson = (html.match(/<script[^<>]*application\/ld\+json[^<>]*>[^<]*/gi) ?? []).join(' ');
  const forms = tags(markup, 'textarea').length > 0 || tags(markup, 'input').some((t) => /^(email|tel)$/i.test(attr(t, 'type') || ''));
  const legalHrefs = links.join(' ').toLowerCase();
  const legalWords = markup.toLowerCase();

  const passed = {
    indexable: !robots.includes('noindex'),
    title: title.length >= 10 && title.length <= 70,
    description: description.length >= 50 && description.length <= 180,
    heading: tags(markup, 'h1').length >= 1,
    localData: BUSINESS_TYPES.test(ldJson),
    https: finalUrl.protocol === 'https:',
    mobile: /width\s*=\s*device-width/i.test(content(metaBy('name', 'viewport'))),
    legal: /impressum|imprint/.test(legalHrefs + legalWords) && /datenschutz|privacy|confidentialit/.test(legalHrefs + legalWords),
    altText: images.length === 0 || images.filter((t) => /\salt(\s*=|[\s/>])/i.test(t)).length / images.length >= 0.8,
    sharing: metas.some((t) => (attr(t, 'property') || '').toLowerCase() === 'og:image'),
    tapContact: links.some((h) => /^tel:|wa\.me\/|api\.whatsapp\.com|^whatsapp:/i.test(h)),
    enquiry: forms || links.some((h) => BOOKING.test(h)) || tags(clean, 'iframe').some((t) => BOOKING.test(attr(t, 'src') || '')),
  };

  const items = Object.entries(CHECKS).map(([id, c]) => ({
    id,
    group: c.group,
    weight: c.weight,
    // null = could not be judged
    ok: !passed[id] && limited && NEEDS_CONTENT.includes(id) ? null : passed[id],
  }));
  const percent = (list) => {
    const known = list.filter((x) => x.ok !== null);
    const max = known.reduce((s, x) => s + x.weight, 0);
    return max ? Math.round((known.reduce((s, x) => s + (x.ok ? x.weight : 0), 0) / max) * 100) : null;
  };
  // A page hidden from Google cannot score well, whatever else it does right.
  const cap = (n) => (passed.indexable || n === null ? n : Math.min(n, 30));

  return {
    host: finalUrl.hostname,
    limited,
    score: cap(percent(items)),
    groups: Object.fromEntries(['found', 'trust', 'enquiry'].map((g) => [g, percent(items.filter((x) => x.group === g))])),
    items: items.map(({ id, ok, weight }) => ({ id, ok, weight })),
  };
}

export async function pageSpeed(url, key, fetcher = fetch) {
  const api = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  api.search = new URLSearchParams({ url: url.href, strategy: 'mobile', category: 'performance', key }).toString();
  const response = await fetcher(api.href, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) return { available: false };
  const data = await response.json();
  const score = data?.lighthouseResult?.categories?.performance?.score;
  const lcp = data?.lighthouseResult?.audits?.['largest-contentful-paint']?.numericValue;
  if (typeof score !== 'number') return { available: false };
  return { available: true, score: Math.round(score * 100), lcp: typeof lcp === 'number' ? Math.round(lcp / 100) / 10 : null };
}

const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

export async function handleCheck(request, env) {
  if (request.method !== 'POST') return reply({ ok: false, error: 'method' }, 405);
  const own = new URL(request.url);
  // Only our own pages may use the endpoint from a browser.
  if (request.headers.get('Origin') !== own.origin) return reply({ ok: false, error: 'origin' }, 403);
  if (env.CHECK_LIMIT) {
    const { success } = await env.CHECK_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
    if (!success) return reply({ ok: false, error: 'rate' }, 429);
  }

  let url = null;
  try {
    const raw = await request.text();
    if (raw.length <= 2000) url = normalizeUrl(JSON.parse(raw)?.url);
  } catch {
    url = null;
  }
  if (!url) return reply({ ok: false, error: 'invalid' }, 400);

  try {
    if (own.pathname === '/api/check/speed') {
      if (!env.PAGESPEED_KEY) return reply({ ok: true, available: false });
      return reply({ ok: true, ...(await pageSpeed(url, env.PAGESPEED_KEY)) });
    }
    let page;
    try {
      page = await fetchPage(url);
    } catch (err) {
      // Typed without a scheme and https fails: try plain http, so "no HTTPS" shows up as a finding.
      if (url.protocol !== 'https:' || err instanceof CheckError) throw err;
      url.protocol = 'http:';
      page = await fetchPage(url);
    }
    return reply({ ok: true, ...analyze(page.html, page.url, page.robotsHeader) });
  } catch (err) {
    return reply({ ok: false, error: err instanceof CheckError ? err.code : 'unreachable' }, 200);
  }
}
