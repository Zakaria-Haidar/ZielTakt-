import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gauge } from 'lucide-react';
import { Arrow } from './icons';
import useLang from '@/i18n/useLang';
import { checkPath } from '@/i18n/languages';

// Address field in the hero: hands the address to the Website-Check page (kept in
// router state, not in the URL).
export default function CheckTeaser() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const submit = (e) => {
    e.preventDefault();
    navigate(checkPath(lang), { state: { url: url.trim() } });
  };

  return (
    <form onSubmit={submit} action={checkPath(lang)} className="max-w-lg">
      <label htmlFor="hero-check" className="flex items-center gap-2 text-titanium text-sm font-medium mb-2">
        <Gauge className="w-4 h-4 text-neon-ink" aria-hidden="true" />
        {t('check.teaser')}
      </label>
      <div className="flex gap-2 glass rounded-full p-1.5 focus-within:border-neon/60 max-[379px]:flex-col max-[379px]:rounded-3xl">
        <input
          id="hero-check"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck="false"
          dir="ltr"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={t('check.placeholder')}
          className="flex-1 min-w-0 bg-transparent px-4 max-[379px]:py-2.5 text-titanium placeholder:text-datagrey outline-none rtl:text-right"
        />
        <button type="submit" className="shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-neon text-on-neon font-semibold text-sm px-4 sm:px-5 py-3 hover:bg-neon-dark transition-colors">
          {t('check.button')}
          <span className="max-sm:hidden"><Arrow /></span>
        </button>
      </div>
    </form>
  );
}
