import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import useReducedMotionSafe from '@/hooks/useReducedMotionSafe';
import { CalendarCheck, Globe, MessageSquare, Search, Star } from 'lucide-react';
import useLang from '@/i18n/useLang';

// The visual beside the headline: the system ZielTakt builds, as one loop.
// Google → website → enquiry → booking → review → Google. The card in the middle
// shows what happens at each step. Everything in it is an illustration (labelled
// as an example), never a real customer.
const ICONS = [Search, Globe, MessageSquare, CalendarCheck, Star];
const ENQUIRY = 2;
const HOLD_MS = 2600;
const R = 37.5; // ring radius in % of the square
// The colours tell the story: blue = people find you, red = customers come to you.
const BLUE = { rgb: '0 224 255', hex: '#00E0FF', node: 'border-neon text-neon-ink', idle: 'border-neon/30 text-neon-ink/60 hover:border-neon/70', icon: 'text-neon-ink', card: '!border-neon/45' };
const RED = { rgb: '240 74 78', hex: '#F04A4E', node: 'border-ember text-ember', idle: 'border-ember/30 text-ember/70 hover:border-ember/70', icon: 'text-ember', card: '!border-ember/55' };
const TONES = [BLUE, BLUE, RED, RED, RED];
// Point on the ring for step i (viewBox 0–100), used to draw one arc per step.
const at = (i) => {
  const a = ((-90 + i * 72) * Math.PI) / 180;
  return [50 + Math.cos(a) * R, 50 + Math.sin(a) * R];
};
const ARCS = TONES.map((tone, i) => ({ from: at(i), to: at(i + 1), c1: tone.hex, c2: TONES[(i + 1) % TONES.length].hex }));
const pos = (i, mirror) => {
  const a = ((-90 + i * 72) * Math.PI) / 180;
  const x = Math.cos(a) * R;
  return { left: `${50 + (mirror ? -x : x)}%`, top: `${50 + Math.sin(a) * R}%` };
};

export default function HeroLoop() {
  const { t, isRtl } = useLang();
  const reduce = useReducedMotionSafe();
  const steps = t('loop.steps', { returnObjects: true });
  const ref = useRef(null);
  // `turn` only grows, so the travelling light always moves forward.
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const i = turn % steps.length;
  const tone = TONES[i];

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  // Visitors who switch motion off see the enquiry step, standing still.
  useEffect(() => { if (reduce) setTurn(ENQUIRY); }, [reduce]);

  useEffect(() => {
    if (reduce || paused || !visible) return undefined;
    const id = setTimeout(() => { if (!document.hidden) setTurn((v) => v + 1); }, HOLD_MS);
    return () => clearTimeout(id);
  }, [reduce, paused, visible, turn]);

  const jump = (k) => setTurn((v) => v + ((k - (v % steps.length) + steps.length) % steps.length));
  const Icon = ICONS[i];

  return (
    <div
      ref={ref}
      role="group"
      aria-label={t('loop.label')}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative mx-auto w-full max-w-[460px] aspect-square select-none"
    >
      <div aria-hidden="true" className="absolute inset-[18%] rounded-full blur-[70px] transition-colors duration-700" style={{ backgroundColor: `rgb(${tone.rgb} / 0.2)` }} />

      {/* Ring and the light travelling along it */}
      <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" fill="none">
        <g transform={isRtl ? 'matrix(-1 0 0 1 100 0)' : undefined}>
          {ARCS.map(({ from, to, c1, c2 }, k) => {
            const d = `M ${from[0]} ${from[1]} A ${R} ${R} 0 0 1 ${to[0]} ${to[1]}`;
            return (
              <g key={k}>
                <linearGradient id={`zt-arc-${k}`} gradientUnits="userSpaceOnUse" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}>
                  <stop offset="0.15" stopColor={c1} />
                  <stop offset="0.85" stopColor={c2} />
                </linearGradient>
                <path d={d} stroke={`url(#zt-arc-${k})`} strokeWidth="0.35" opacity="0.28" />
                <path d={d} stroke={`url(#zt-arc-${k})`} strokeWidth="0.45" opacity="0.6" strokeDasharray="0.6 3" className={reduce ? undefined : 'zt-ring-flow'} />
              </g>
            );
          })}
        </g>
      </svg>
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        initial={false}
        animate={{ rotate: (isRtl ? -1 : 1) * turn * 72 }}
        transition={reduce ? { duration: 0 } : { duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
      >
        <span
          className="absolute left-1/2 w-3 h-3 -ms-1.5 -mt-1.5 rounded-full transition-[background-color,box-shadow] duration-700"
          style={{ top: `${50 - R}%`, backgroundColor: tone.hex, boxShadow: `0 0 18px 6px rgb(${tone.rgb} / 0.55)` }}
        />
      </motion.div>

      {/* Steps: tap one to jump to it */}
      {steps.map((s, k) => {
        const StepIcon = ICONS[k];
        const on = k === i;
        const step = TONES[k];
        return (
          <button
            key={s.name}
            type="button"
            onClick={() => jump(k)}
            aria-pressed={on}
            className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 w-12 h-12 sm:w-14 sm:h-14 rounded-full border flex items-center justify-center bg-charcoal transition-all duration-500 ${
              on ? step.node : step.idle
            }`}
            style={{ ...pos(k, isRtl), boxShadow: on ? `0 0 26px rgb(${step.rgb} / 0.45)` : 'none' }}
          >
            {on && k === ENQUIRY && !reduce && <span aria-hidden="true" className="absolute inset-0 rounded-full border border-ember animate-ping" />}
            <StepIcon className="w-5 h-5" aria-hidden="true" />
            <span className={`absolute top-full mt-1 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] sm:text-xs font-medium ${on ? 'text-titanium' : 'text-datagrey'}`}>
              {s.name}
            </span>
          </button>
        );
      })}

      {/* What happens at this step */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: reduce ? 0 : 0.28 }}
            className={`w-[47%] glass-strong rounded-2xl px-3 py-3 sm:px-4 sm:py-4 text-center shadow-xl shadow-black/40 ${tone.card}`}
          >
            <Icon className={`w-4 h-4 mx-auto ${tone.icon}`} aria-hidden="true" />
            <div className="mt-1.5 font-heading font-bold text-titanium text-[13px] sm:text-base leading-tight">{steps[i].title}</div>
            <div className="mt-1 text-datagrey text-[11px] sm:text-xs leading-snug">{steps[i].detail}</div>
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="absolute -bottom-2 inset-x-0 text-center text-[10px] tracking-widest uppercase text-datagrey">{t('loop.example')}</p>
    </div>
  );
}
