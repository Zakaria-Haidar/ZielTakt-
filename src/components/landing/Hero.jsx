import { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import GlassButton from './GlassButton';
import HeroLoop from './HeroLoop';
import CheckTeaser from './CheckTeaser';
import ParticleCanvas from './ParticleCanvas';
import { WhatsAppIcon } from './icons';
import useLang from '@/i18n/useLang';
import { CAL_URL, whatsappHref } from '@/lib/contact';
import hasWebGL from '@/lib/webgl';

// WebGL particle field (desktop). If the chunk fails to load we fall back to the
// canvas-2D field instead of crashing the hero.
const HeroScene = lazy(() => import('./HeroScene').catch(() => ({ default: () => <ParticleCanvas variant="hero" /> })));
const SCENE_MQ = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
// Phones (also held sideways) get a still picture of the field: it is there with the
// first paint and costs no script, battery or frames. See .zt-stars in index.css.
const PHONE_MQ = '(max-width: 767px), (pointer: coarse) and (max-height: 500px)';


// The particle field is the only background, so a reload never shows a different
// animation first: capable desktops get the WebGL field, no-WebGL and reduced-motion
// desktops the canvas-2D one, phones the still picture.
function HeroBackground() {
  const [mode, setMode] = useState(null); // null until we know the screen

  useEffect(() => {
    const desktop = window.matchMedia(SCENE_MQ);
    const phone = window.matchMedia(PHONE_MQ);
    const pick = () => setMode(phone.matches ? null : desktop.matches && hasWebGL() ? 'webgl' : 'canvas');
    pick();
    desktop.addEventListener('change', pick);
    phone.addEventListener('change', pick);
    return () => {
      desktop.removeEventListener('change', pick);
      phone.removeEventListener('change', pick);
    };
  }, []);

  if (mode === 'canvas') return <ParticleCanvas variant="hero" />;
  if (mode === 'webgl') {
    return (
      <Suspense fallback={null}>
        <HeroScene />
      </Suspense>
    );
  }
  return null;
}

export default function Hero() {
  const { t, href } = useLang();
  const stats = t('hero.stats', { returnObjects: true });
  return (
    <section
      className="relative min-h-screen flex items-center overflow-hidden bg-void"
    >
      {/* Ambient background glow — desktop only. A large `filter: blur()`
          radius is expensive on mobile GPUs and, unlike our backdrop-filter
          and gem-spin rules, nothing was turning this off on phones. */}
      <div className="zt-stars absolute inset-0 pointer-events-none" aria-hidden="true" />
      <HeroBackground />
      <div className="hidden md:block absolute top-1/4 right-1/4 w-[600px] h-[600px] rounded-full bg-neon/3 blur-[200px] pointer-events-none" />
      <div className="hidden md:block absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-neon-dark/5 blur-[150px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 w-full pt-32 max-[359px]:pt-24 pb-20 md:pt-40 md:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-8 items-center">
          {/* Text column (start side: left in German, right in Arabic) */}
          <div className="lg:col-span-3 space-y-6 max-[359px]:space-y-4">
            <div
              className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-neon animate-pulse-glow" />
              <span className="text-datagrey text-xs font-medium tracking-widest uppercase">
                {t('hero.badge')}
              </span>
            </div>

            <h1
              className="font-heading font-bold text-titanium leading-[0.95] tracking-[-0.04em] [text-wrap:balance] max-[359px]:!text-[2.1rem]"
              style={{ fontSize: 'clamp(2.5rem, min(5.4vw, 10vh), 4.6rem)' }}
            >
              {t('hero.titleStart')}{' '}
              <span className="text-gradient-blue lg:block rtl:pb-2">{t('hero.titleHighlight')}</span>
            </h1>

            <p
              className="text-datagrey text-lg max-[359px]:text-base md:text-xl max-w-lg leading-relaxed"
              style={{ lineHeight: '1.6' }}
            >
              {t('hero.text')}
            </p>

            <div className="flex flex-wrap gap-4">
              {/* Books the Cal.com call once CAL_URL is set; until then scrolls to the contact form. */}
              <GlassButton href={CAL_URL ?? href('contact')} external={Boolean(CAL_URL)} variant="cta" className="max-sm:w-full max-sm:text-center max-sm:!px-4 max-sm:!text-[15px]">
                {t('hero.ctaPrimary')}
              </GlassButton>
              <GlassButton href={whatsappHref(t('whatsapp.message'))} variant="secondary" className="max-md:hidden" external>
                <WhatsAppIcon className="w-4 h-4" />
                {t('hero.ctaWhatsApp')}
              </GlassButton>
            </div>

            <div>
              <CheckTeaser />
            </div>

            <p className="text-datagrey text-xs tracking-wide">
              {t('hero.trustLine')}
            </p>

            {/* Trust elements */}
            <motion.div
              transition={{ duration: 1, delay: 1 }}
              className="grid grid-cols-3 gap-4 sm:flex sm:gap-12 pt-8 border-t border-border"
            >
              {stats.map((stat) => (
                <div key={stat.label}>
                  <div className="font-heading font-bold text-lg sm:text-2xl text-titanium">{stat.value}</div>
                  <div className="text-datagrey text-[10px] sm:text-xs tracking-wider sm:tracking-widest uppercase mt-1">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right visual: the growth system as a live loop; projects follow below. */}
          <div className="lg:col-span-2 relative pb-4 lg:self-start lg:mt-4">
            <HeroLoop />
          </div>
        </div>
      </div>
    </section>
  );
}
