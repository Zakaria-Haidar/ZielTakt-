import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import ParticleCanvas from './ParticleCanvas';
import hasWebGL from '@/lib/webgl';

// Particle-field backdrop for content sections (same wave as the hero, quieter).
// Desktops with WebGL get the shader version, other desktops the canvas-2D one (both
// only while the section is within ~400px of the viewport). Phones get a still picture.
const SectionScene = lazy(() => import('./HeroScene')
  .then((m) => ({ default: m.SectionScene }))
  .catch(() => ({ default: () => <ParticleCanvas variant="section" /> })));
const SCENE_MQ = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
const PHONE_MQ = '(max-width: 767px), (pointer: coarse) and (max-height: 500px)';

export default function SectionParticles() {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  const [webgl, setWebgl] = useState(false);

  useEffect(() => {
    if (window.matchMedia(PHONE_MQ).matches) return undefined; // still picture, CSS only
    setWebgl(window.matchMedia(SCENE_MQ).matches && hasWebGL());
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '400px 0px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
      <div className="zt-stars zt-stars-section absolute inset-0" />
      {near && (webgl ? (
        <Suspense fallback={null}>
          <SectionScene />
        </Suspense>
      ) : (
        <ParticleCanvas variant="section" />
      ))}
    </div>
  );
}
