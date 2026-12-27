import { lazy, Suspense } from 'react';
import usePageMeta from '@/hooks/usePageMeta';
import useLang from '@/i18n/useLang';
import { homePath } from '@/i18n/languages';
import Navbar from '../components/landing/Navbar';
import Hero from '../components/landing/Hero';
import ErrorBoundary from '../components/landing/ErrorBoundary';

// Below-the-fold sections: not needed for first paint, so they load in the
// background after the hero is already visible instead of blocking it.
import MobileFold from '../components/landing/MobileFold';
const GoalPicker = lazy(() => import('../components/landing/GoalPicker'));
const WhyZielTakt = lazy(() => import('../components/landing/WhyZielTakt'));
const Problems = lazy(() => import('../components/landing/Problems'));
const Services = lazy(() => import('../components/landing/Services'));
const Preise = lazy(() => import('../components/landing/Preise'));
const Projekt = lazy(() => import('../components/landing/Projekt'));
const Ablauf = lazy(() => import('../components/landing/Ablauf'));
const PartnerProgramm = lazy(() => import('../components/landing/PartnerProgramm'));
const ServiceArea = lazy(() => import('../components/landing/ServiceArea'));
const RegionLinks = lazy(() => import('../components/landing/RegionLinks'));
const FAQ = lazy(() => import('../components/landing/FAQ'));
const Contact = lazy(() => import('../components/landing/Contact'));
const Footer = lazy(() => import('../components/landing/Footer'));
const FloatingContact = lazy(() => import('../components/landing/FloatingContact'));
const CursorAura = lazy(() => import('../components/landing/CursorAura'));

// Same page for "/" (German), "/en" (English) and "/ar" (Arabic); all text comes from src/locales/*.json.
export default function Home() {
  const { lang } = useLang();
  usePageMeta(homePath(lang));

  return (
    <div className="bg-void min-h-screen pb-16 md:pb-0 overflow-x-clip">
      <Navbar />
      <main>
        <Hero />
        <Suspense fallback={null}>
          {/* Phones: long sections fold to their opening with a "show more" button
              (MobileFold); hero, goal picker, partner and contact stay open. */}
          {/* Each section gets its own boundary: if one section has a bug on
              some user's device, it disappears quietly instead of taking
              every other section (and the whole page) down with it. */}
          {/* Order: proof, problem, offer, price, questions, contact. */}
          <ErrorBoundary><Projekt /></ErrorBoundary>
          <MobileFold id="probleme"><ErrorBoundary><Problems /></ErrorBoundary></MobileFold>
          <MobileFold id="services"><ErrorBoundary><Services /></ErrorBoundary></MobileFold>
          <ErrorBoundary><GoalPicker /></ErrorBoundary>
          <ErrorBoundary><Preise /></ErrorBoundary>
          <MobileFold id="ablauf"><ErrorBoundary><Ablauf /></ErrorBoundary></MobileFold>
          <MobileFold id="warum"><ErrorBoundary><WhyZielTakt /></ErrorBoundary></MobileFold>
          <MobileFold id="area"><ErrorBoundary><ServiceArea /></ErrorBoundary></MobileFold>
          <ErrorBoundary><RegionLinks /></ErrorBoundary>
          <MobileFold id="faq"><ErrorBoundary><FAQ /></ErrorBoundary></MobileFold>
          <ErrorBoundary><PartnerProgramm /></ErrorBoundary>
          <ErrorBoundary><Contact /></ErrorBoundary>
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <ErrorBoundary><Footer /></ErrorBoundary>
        <ErrorBoundary><FloatingContact /></ErrorBoundary>
        <ErrorBoundary><CursorAura /></ErrorBoundary>
      </Suspense>
    </div>
  );
}
