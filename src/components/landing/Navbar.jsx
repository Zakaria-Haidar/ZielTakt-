import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import useLang from '@/i18n/useLang';
import { homePath } from '@/i18n/languages';
import LanguageSwitcher from './LanguageSwitcher';

export default function Navbar() {
  const { t, lang, href } = useLang();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navLinks = t('nav.links', { returnObjects: true });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 px-6 max-[379px]:px-3 md:px-12 transition-all duration-300 ${
          scrolled
            ? 'py-3 bg-void/90 backdrop-blur-xl border-b border-ink/5 shadow-lg shadow-black/40'
            : 'py-5 bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 max-[379px]:gap-2">
          <a href={homePath(lang)} className="flex shrink-0 items-center gap-2 py-2 group">
            <img src="/zieltakt-logo.webp" alt="ZielTakt" width="420" height="89" className="zt-logo h-7 max-[379px]:h-6 md:h-8 w-auto group-hover:opacity-90 transition-opacity duration-300" />
          </a>

          <div className="hidden lg:flex items-center gap-5 xl:gap-8">
            {navLinks.map((link) => (
              <a
                key={link.id}
                href={href(link.id)}
                className="whitespace-nowrap text-datagrey text-sm font-medium tracking-wide hover:text-titanium transition-colors duration-300 relative group"
              >
                {link.label}
                <span className="absolute -bottom-1 start-0 w-0 h-px bg-neon group-hover:w-full transition-all duration-300" />
              </a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-4">
            <LanguageSwitcher />
            <a
              href={href('contact')}
              className="whitespace-nowrap lg:max-xl:hidden glass rounded-full px-6 py-2.5 text-sm font-medium text-neon-ink hover:glow-blue transition-all duration-500 border border-neon/20 hover:border-neon/50"
            >
              {t('nav.cta')}
            </a>
          </div>

          {/* Mobile: language switch stays visible next to the menu button */}
          {/* The theme toggle sits in the menu on mobile: the bar has no room left. */}
          <div className="lg:hidden flex items-center gap-1">
            <LanguageSwitcher className="md:hidden" />
            <button
              onClick={() => setOpen(true)}
              aria-label={t('nav.openMenu')}
              className="text-titanium p-2 min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-void/95 backdrop-blur-xl"
          >
            <button
              onClick={() => setOpen(false)}
              aria-label={t('nav.closeMenu')}
              className="absolute top-4 end-4 z-10 text-titanium min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="h-full overflow-y-auto overscroll-contain">
            <div className="min-h-full flex flex-col items-center justify-center gap-8 py-20 [@media(max-height:600px)]:gap-5 [@media(max-height:500px)]:grid [@media(max-height:500px)]:grid-cols-2 [@media(max-height:500px)]:content-center [@media(max-height:500px)]:justify-items-center [@media(max-height:500px)]:gap-x-8 [@media(max-height:500px)]:py-14">
              {navLinks.map((link, i) => (
                <motion.a
                  key={link.id}
                  href={href(link.id)}
                  onClick={() => setOpen(false)}
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: i * 0.1, duration: 0.5 }}
                  className="font-heading font-bold text-3xl [@media(max-height:600px)]:text-2xl text-titanium hover:text-neon-ink transition-colors"
                >
                  {link.label}
                </motion.a>
              ))}
              <motion.a
                href={href('contact')}
                onClick={() => setOpen(false)}
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="mt-4 [@media(max-height:500px)]:col-span-2 [@media(max-height:500px)]:mt-1 glass rounded-full px-8 py-3 text-neon-ink font-medium glow-blue"
              >
                {t('nav.cta')}
              </motion.a>
            </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
