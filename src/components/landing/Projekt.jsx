import { motion } from 'framer-motion';
import SectionDivider from './SectionDivider';
import { Arrow } from './icons';
import useLang from '@/i18n/useLang';

// Case studies: real screenshots of the live client sites (public/work/<id>-d|m.webp,
// 1200x750 desktop, 720w/1200w desktop, 240w phone). Retake them when a client site changes.
// Descriptions come from projects.items.<id> in the translation files.
const projects = [
  { id: 'swissline', title: 'Auto Kosmetik Swissline', url: 'https://autokosmetik-swissline.de', domain: 'autokosmetik-swissline.de', glow: 'rgb(220 20 20 / 0.35)' },
  { id: 'abeer', title: 'Abeer Beauty Center', url: 'https://abeerbeauty-center.de', domain: 'abeerbeauty-center.de', glow: 'rgb(214 130 150 / 0.35)' },
];

// Browser window plus phone, tilted in perspective; flattens when hovered.
function ProjectVisual({ project, alt, reverse }) {
  return (
    <a
      href={project.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${project.domain} – ${project.title}`}
      className={`group relative block pb-8 [perspective:1400px] ${reverse ? 'lg:order-2' : ''}`}
    >
      <div aria-hidden="true" className="absolute inset-6 rounded-full blur-[90px]" style={{ background: project.glow }} />
      <div
        className={`relative rounded-2xl overflow-hidden border border-white/10 bg-charcoal shadow-2xl shadow-black/60 transition-transform duration-700 ease-out motion-reduce:!transform-none ${
          reverse ? 'lg:[transform:rotateY(-9deg)]' : 'lg:[transform:rotateY(9deg)]'
        } group-hover:[transform:rotateY(0deg)]`}
      >
        <div dir="ltr" className="flex items-center gap-1.5 px-4 py-2.5 border-b border-white/10">
          {[0, 1, 2].map((i) => <span key={i} className="w-2.5 h-2.5 rounded-full bg-white/15" />)}
          <span className="mx-auto text-[11px] text-datagrey">{project.domain}</span>
        </div>
        <img src={`/work/${project.id}-d.webp`} srcSet={`/work/${project.id}-d-720.webp 720w, /work/${project.id}-d.webp 1200w`} sizes="(min-width: 1024px) 560px, 340px" alt={alt} width="1200" height="750" loading="lazy" className="block w-full h-auto" />
      </div>
      <div className="absolute bottom-0 end-3 lg:-end-4 w-[24%] rounded-[18px] border-[5px] border-[#1c1d21] bg-void overflow-hidden shadow-2xl shadow-black/70 transition-transform duration-700 group-hover:-translate-y-3">
        <img src={`/work/${project.id}-m-240.webp`} alt="" width="240" height="518" loading="lazy" className="block w-full h-auto" />
      </div>
    </a>
  );
}

export default function Projekt() {
  const { t } = useLang();

  return (
    <section id="projekt" className="relative bg-void py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <SectionDivider />

        <div className="relative pt-12 pb-12 space-y-4">
          <motion.span
            viewport={{ once: true }}
            className="text-neon-ink text-xs font-medium tracking-[0.3em] uppercase"
          >
            {t('projects.eyebrow')}
          </motion.span>
          <motion.h2
            initial={{ y: 20 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="font-heading font-bold text-titanium tracking-[-0.04em]"
            style={{ fontSize: 'clamp(2rem, 4vw, 3.5rem)' }}
          >
            {t('projects.title')}
          </motion.h2>
        </div>

        <div className="space-y-20">
          {projects.map((project, idx) => {
            const reverse = idx % 2 === 1;
            const text = t(`projects.items.${project.id}`, { returnObjects: true });
            return (
              <div
                key={project.id}
                className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center"
              >
                <ProjectVisual project={project} alt={text.shotAlt} reverse={reverse} />

                {/* Text */}
                <motion.div
                  initial={{ x: reverse ? -30 : 30 }}
                  whileInView={{ x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: 0.2 }}
                  className={`space-y-6 ${reverse ? 'lg:order-1' : ''}`}
                >
                  <span className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 text-datagrey text-xs tracking-widest uppercase">
                    {text.tag}
                  </span>
                  <h3 className="font-heading font-bold text-titanium text-2xl tracking-tight">
                    <bdi>{project.title}</bdi>
                  </h3>
                  <p className="text-datagrey text-lg leading-relaxed" style={{ lineHeight: '1.6' }}>
                    {text.description}
                  </p>
                  <ul className="flex flex-wrap gap-2 pt-2">
                    {text.facts.map((f) => (
                      <li
                        key={f}
                        className="px-3 py-1.5 rounded-full text-xs font-medium glass text-titanium/80 border-border"
                      >
                        {f}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 py-2 -my-2 text-neon-ink text-sm font-medium hover:underline group"
                  >
                    {t('projects.viewSite')}
                    <Arrow />
                  </a>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
