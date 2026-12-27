import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarCheck, Check, HelpCircle, Loader2, X } from 'lucide-react';
import usePageMeta from '@/hooks/usePageMeta';
import useLang from '@/i18n/useLang';
import { checkPath } from '@/i18n/languages';
import { CAL_URL, CONTACT_EMAIL } from '@/lib/contact';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import FloatingContact from '@/components/landing/FloatingContact';

const post = async (path, body) => {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return response.json();
};

const tone = (n) => (n === null ? 'text-datagrey' : n >= 80 ? 'text-neon-ink' : n >= 50 ? 'text-amber-400' : 'text-ember');

function ScoreRing({ score }) {
  const value = score ?? 0;
  return (
    <div className={`relative w-36 h-36 shrink-0 ${tone(score)}`}>
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" fill="none" aria-hidden="true">
        <circle cx="50" cy="50" r="44" stroke="currentColor" strokeOpacity="0.15" strokeWidth="7" />
        <motion.circle cx="50" cy="50" r="44" stroke="currentColor" strokeWidth="7" strokeLinecap="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: value / 100 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading font-bold text-4xl tabular-nums">{score ?? '–'}</span>
        <span className="text-datagrey text-xs">/ 100</span>
      </div>
    </div>
  );
}

const STATE_ICON = { ok: [Check, 'text-neon-ink'], fail: [X, 'text-ember'], unknown: [HelpCircle, 'text-datagrey'] };
const stateOf = (ok) => (ok === null ? 'unknown' : ok ? 'ok' : 'fail');
const inputClass = 'w-full bg-transparent border-0 border-b border-border pb-2 text-titanium placeholder:text-datagrey outline-none focus:border-neon';

// Sends the request through the normal contact form endpoint, with the findings attached.
function LeadForm({ url, result }) {
  const { t, lang } = useLang();
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [state, setState] = useState('idle');
  const trap = useRef(null);

  const submit = async (e) => {
    e.preventDefault();
    if (state === 'sending') return;
    setState('sending');
    const failed = result?.items.filter((i) => i.ok === false).map((i) => i.id) ?? [];
    const message = [
      `[${lang.toUpperCase()}] Website-Check: Bericht angefordert`,
      `Seite: ${url.slice(0, 300)}`,
      result ? `Ergebnis: ${result.score ?? '–'}/100` : 'Ergebnis: Prüfung nicht möglich',
      failed.length ? `Offene Punkte: ${failed.join(', ')}` : '',
    ].filter(Boolean).join('\n');
    try {
      const answer = await post('/api/contact', { ...form, message, website: trap.current?.value ?? '' });
      setState(answer.ok ? 'sent' : 'error');
    } catch {
      setState('error');
    }
  };

  return (
    <section className="glass-strong rounded-3xl p-6 md:p-8 border border-ember/30">
      <h2 className="font-heading font-bold text-titanium text-2xl">{t('check.lead.title')}</h2>
      <p className="text-datagrey mt-2 leading-relaxed">{t('check.lead.text')}</p>
      {state === 'sent' ? (
        <p role="status" className="mt-6 text-neon-ink font-medium">{t('check.lead.sent')}</p>
      ) : (
        <form onSubmit={submit} className="mt-6 grid sm:grid-cols-2 gap-5">
          {[['name', 'text', 'name', true], ['email', 'email', 'email', true], ['phone', 'tel', 'tel', false]].map(([name, type, auto, required]) => (
            <label key={name} className={`text-datagrey text-xs tracking-widest uppercase ${name === 'phone' ? 'sm:col-span-2' : ''}`}>
              <span className="block mb-2">{t(`check.lead.${name}`)}</span>
              <input type={type} autoComplete={auto} required={required} value={form[name]} dir={name === 'name' ? undefined : 'ltr'}
                onChange={(e) => setForm({ ...form, [name]: e.target.value })} className={`${inputClass} text-base normal-case tracking-normal rtl:text-right`} />
            </label>
          ))}
          <input ref={trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" defaultValue="" className="absolute -left-[10000px] w-px h-px" />
          <div className="sm:col-span-2">
            <button type="submit" disabled={state === 'sending'} className="zt-ember relative overflow-hidden rounded-full font-semibold px-7 py-3.5 disabled:opacity-60">
              {state === 'sending' ? t('check.lead.sending') : t('check.lead.send')}
            </button>
            <p className="mt-3 text-datagrey text-xs leading-relaxed">
              {t('contact.consent')} <a href="/datenschutz" hrefLang="de" className="text-neon-ink underline underline-offset-2">{t('contact.consentLink')}</a>.
            </p>
            {state === 'error' && (
              <p role="alert" className="mt-2 text-sm text-ember">{t('check.lead.error')} <a className="underline" href={`mailto:${CONTACT_EMAIL}`}><bdi dir="ltr">{CONTACT_EMAIL}</bdi></a>.</p>
            )}
          </div>
        </form>
      )}
      {CAL_URL && (
        <a href={CAL_URL} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 text-neon-ink text-sm font-medium hover:underline">
          <CalendarCheck className="w-4 h-4" aria-hidden="true" /> {t('check.lead.book')}
        </a>
      )}
    </section>
  );
}

function Speed({ speed }) {
  const { t, lang } = useLang();
  if (!speed || (speed !== 'loading' && !speed.available)) return null;
  return (
    <div className="glass rounded-2xl p-5" aria-live="polite">
      <h3 className="font-heading font-bold text-titanium">{t('check.speed.title')}</h3>
      {speed === 'loading' ? (
        <p className="mt-2 text-datagrey text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />{t('check.speed.running')}</p>
      ) : (
        <>
          <p className="mt-2 text-titanium">
            <span className={`font-heading font-bold text-3xl ${tone(speed.score)}`}>{speed.score}</span> {t('check.speed.score')}
            {speed.lcp !== null && <span className="text-datagrey"> · {t('check.speed.lcp', { lcp: speed.lcp.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US') })}</span>}
          </p>
          <p className="mt-1 text-datagrey text-xs">{t('check.speed.source')}</p>
        </>
      )}
    </div>
  );
}

function Results({ result, speed }) {
  const { t } = useLang();
  const top = result.items.filter((i) => i.ok === false).sort((a, b) => b.weight - a.weight).slice(0, 3);
  const verdict = result.score >= 80 ? 'good' : result.score >= 50 ? 'mid' : 'low';
  return (
    <div className="space-y-6">
      <div className="glass-strong rounded-3xl p-6 md:p-8 flex flex-col sm:flex-row items-center gap-6 md:gap-10">
        <ScoreRing score={result.score} />
        <div className="flex-1 w-full text-center sm:text-start">
          <p className="text-datagrey text-sm">{t('check.scoreTitle')} <bdi dir="ltr" className="text-titanium">{result.host}</bdi></p>
          <p className="font-heading font-bold text-titanium text-2xl mt-1">{t(`check.verdict.${verdict}`)}</p>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            {Object.entries(result.groups).map(([group, n]) => (
              <div key={group} className="rounded-xl bg-ink/5 px-2 py-3">
                <div className={`font-heading font-bold text-xl tabular-nums ${tone(n)}`}>{n ?? '–'}</div>
                <div className="text-datagrey text-[11px] mt-1 leading-tight">{t(`check.groups.${group}`)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {result.limited && <p className="text-amber-400 text-sm">{t('check.limited')}</p>}
      <Speed speed={speed} />

      {top.length > 0 ? (
        <section>
          <h2 className="font-heading font-bold text-titanium text-2xl mb-4">{t('check.topTitle')}</h2>
          <ol className="grid gap-3">
            {top.map((item, n) => (
              <li key={item.id} className="glass rounded-2xl p-5 flex gap-4">
                <span className="w-8 h-8 shrink-0 rounded-full bg-[#9c0f1b] text-white font-bold flex items-center justify-center">{n + 1}</span>
                <span>
                  <span className="block text-titanium font-semibold">{t(`check.items.${item.id}.name`)}</span>
                  <span className="block text-datagrey text-sm mt-1 leading-relaxed">{t(`check.items.${item.id}.why`)}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        !result.limited && <p className="text-titanium">{t('check.allGood')}</p>
      )}

      <details className="glass rounded-2xl p-5">
        <summary className="cursor-pointer text-titanium font-semibold">{t('check.allTitle')}</summary>
        <ul className="mt-4 grid sm:grid-cols-2 gap-x-6 gap-y-3">
          {result.items.map((item) => {
            const [Icon, color] = STATE_ICON[stateOf(item.ok)];
            return (
              <li key={item.id} className="flex items-start gap-2 text-sm text-titanium">
                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${color}`} aria-hidden="true" />
                <span>{t(`check.items.${item.id}.name`)} <span className="sr-only">{t(`check.state.${stateOf(item.ok)}`)}</span></span>
              </li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}

export default function WebsiteCheck() {
  const { t, lang } = useLang();
  usePageMeta(checkPath(lang));
  const handedOver = useLocation().state?.url ?? '';
  const [url, setUrl] = useState(handedOver);
  const [checked, setChecked] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [speed, setSpeed] = useState(null);
  const [error, setError] = useState(null);
  const run = useRef(0);

  const check = useCallback(async (address) => {
    const id = ++run.current;
    setLoading(true); setError(null); setResult(null); setSpeed(null); setChecked(address);
    try {
      const answer = await post('/api/check', { url: address });
      if (id !== run.current) return;
      if (!answer.ok) { setError(answer.error); return; }
      setResult(answer);
      setSpeed('loading');
      post('/api/check/speed', { url: address })
        .then((s) => { if (id === run.current) setSpeed(s.ok ? s : null); })
        .catch(() => { if (id === run.current) setSpeed(null); });
    } catch {
      if (id === run.current) setError('generic');
    } finally {
      if (id === run.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (handedOver) check(handedOver);
  }, [handedOver, check]);

  const submit = (e) => {
    e.preventDefault();
    if (url.trim()) check(url.trim());
  };

  return (
    <div className="bg-void min-h-screen pb-16 md:pb-0 overflow-x-clip">
      <Navbar />
      <main className="relative max-w-3xl mx-auto px-6 pt-32 pb-24 md:pt-40">
        <div aria-hidden="true" className="absolute -top-10 inset-x-0 h-80 bg-neon/10 blur-[120px] rounded-full pointer-events-none" />
        <div className="relative text-center">
          <p className="text-neon-ink text-xs font-medium tracking-[0.3em] uppercase">{t('check.eyebrow')}</p>
          <h1 className="mt-4 font-heading font-bold text-titanium tracking-[-0.04em] leading-tight" style={{ fontSize: 'clamp(2.1rem, 5vw, 3.6rem)' }}>{t('check.title')}</h1>
          <p className="mt-4 text-datagrey text-lg max-w-xl mx-auto">{t('check.sub')}</p>
        </div>

        <form onSubmit={submit} className="relative mt-8 flex flex-col sm:flex-row gap-2 glass-strong rounded-3xl sm:rounded-full p-2">
          <label htmlFor="check-url" className="sr-only">{t('check.inputLabel')}</label>
          <input id="check-url" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck="false" dir="ltr" required maxLength={300}
            value={url} onChange={(e) => setUrl(e.target.value)} placeholder={t('check.placeholder')}
            className="flex-1 min-w-0 bg-transparent px-5 py-3 text-lg text-titanium placeholder:text-datagrey outline-none rtl:text-right" />
          <button type="submit" disabled={loading} className="zt-ember relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-full font-semibold px-7 py-3.5 disabled:opacity-70">
            {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {loading ? t('check.running') : t('check.button')}
          </button>
        </form>
        <p className="mt-3 text-center text-datagrey text-xs">
          {t('check.privacy')} <a href="/datenschutz" hrefLang="de" className="text-neon-ink underline underline-offset-2">{t('contact.consentLink')}</a>
        </p>

        <div className="relative mt-10 space-y-8" aria-live="polite">
          {error && <p role="alert" className="text-center text-ember">{t(`check.errors.${error}`, t('check.errors.generic'))}</p>}
          {result && <Results result={result} speed={speed} />}
          {(result || error === 'blocked') && <LeadForm key={checked} url={checked} result={result} />}
          {result && <p className="text-center text-datagrey text-xs">{t('check.disclaimer')}</p>}
        </div>
      </main>
      <Footer />
      <FloatingContact />
    </div>
  );
}
