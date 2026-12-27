import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, fetchPage, handleCheck, normalizeUrl } from '../../worker/check.js';

const good = `<!doctype html><html><head><title>Kosmetikstudio in Konstanz | Muster</title>
<meta name="description" content="Gesichtsbehandlungen und Maniküre in Konstanz. Termin online buchen oder anrufen.">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta property="og:image" content="/a.jpg">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"BeautySalon","name":"M"}</script></head>
<body><h1>Kosmetik in Konstanz</h1><p>${'Text '.repeat(100)}</p><img src="a" alt="Studio">
<a href="tel:+490000">Anrufen</a><a href="https://cal.com/x/y">Termin</a>
<a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a></body></html>`;

test('normalizeUrl accepts domains, refuses everything internal', () => {
  assert.equal(normalizeUrl('zieltakt.de').href, 'https://zieltakt.de/');
  assert.equal(normalizeUrl('http://www.muster.ch/kontakt#x').href, 'http://www.muster.ch/kontakt');
  for (const bad of ['', 'localhost', '127.0.0.1', 'http://10.0.0.1', 'http://2130706433', 'http://0x7f.1', 'http://[::1]',
    'ftp://a.de', 'javascript://a.de', 'https://u:p@a.de', 'a.de:8080', 'x.internal', 'metadata.google.internal', 'intranet', null, 5]) {
    assert.equal(normalizeUrl(bad), null, String(bad));
  }
});

test('a complete page scores 100', () => {
  const r = analyze(good, new URL('https://muster.de/'));
  assert.deepEqual(r.items.filter((i) => i.ok !== true), []);
  assert.equal(r.score, 100);
  assert.equal(r.limited, false);
});

test('a bare page fails the checks it should', () => {
  const r = analyze(`<html><head><title>Home</title></head><body><p>${'x '.repeat(400)}</p><img src="a"></body></html>`, new URL('http://muster.de/'));
  assert.deepEqual(r.items.filter((i) => i.ok).map((i) => i.id), ['indexable']);
  assert.ok(r.score < 20);
});

test('noindex caps the score, comments and scripts are ignored', () => {
  assert.equal(analyze(good.replace('<head>', '<head><meta name="robots" content="noindex">'), new URL('https://muster.de/')).score, 30);
  const hidden = analyze(good.replace('<a href="tel:+490000">Anrufen</a>', '<!-- <a href="tel:1">x</a> --><script>var a=\'<a href="tel:1">\'</script>'), new URL('https://muster.de/'));
  assert.equal(hidden.items.find((i) => i.id === 'tapContact').ok, false);
});

test('a JavaScript-only page is marked limited instead of failed', () => {
  const r = analyze('<html><head><title>Muster Betrieb Konstanz</title></head><body><div id="root"></div><script src="a.js"></script></body></html>', new URL('https://muster.de/'));
  assert.equal(r.limited, true);
  assert.equal(r.items.find((i) => i.id === 'enquiry').ok, null);
});

test('large broken markup is handled quickly', () => {
  const t = Date.now();
  analyze(`<body>${'<script><a href="'.repeat(20000)}${'<'.repeat(100000)}`, new URL('https://muster.de/'));
  assert.ok(Date.now() - t < 2000, `${Date.now() - t} ms`);
});

test('redirects to internal addresses are refused', async () => {
  const fetcher = async () => new Response(null, { status: 302, headers: { Location: 'http://127.0.0.1/' } });
  await assert.rejects(fetchPage(new URL('https://muster.de/'), fetcher), { code: 'unreachable' });
});

const call = (body, env = {}, origin = 'https://www.zieltakt.de', path = '/api/check') =>
  handleCheck(new Request(`https://www.zieltakt.de${path}`, { method: 'POST', headers: { Origin: origin }, body: JSON.stringify(body) }), env);

test('endpoint: origin, limit, input and speed without a key', async () => {
  assert.equal((await call({ url: 'a.de' }, {}, 'https://evil.de')).status, 403);
  assert.equal((await call({ url: 'a.de' }, { CHECK_LIMIT: { limit: async () => ({ success: false }) } })).status, 429);
  assert.equal((await call({ url: 'localhost' })).status, 400);
  assert.deepEqual(await (await call({ url: 'muster.de' }, {}, undefined, '/api/check/speed')).json(), { ok: true, available: false });
});
