import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import PageNotFound from './lib/PageNotFound';
import Home from './pages/Home';
import { staedte, townPath } from './data/staedte';
import { LANGUAGES, checkPath } from './i18n/languages';

const WebsiteCheck = lazy(() => import('./pages/WebsiteCheck'));
const Impressum = lazy(() => import('./pages/Impressum'));
const Datenschutz = lazy(() => import('./pages/Datenschutz'));
const TownPage = lazy(() => import('./pages/TownPage'));

// The router itself is supplied by the entry: BrowserRouter in main.jsx,
// StaticRouter in entry-server.jsx (prerendering). The language is set by the
// entry too (from the URL), so "/", "/en" and "/ar" render the same Home in different languages.
function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/en" element={<Home />} />
          <Route path="/ar" element={<Home />} />
          {Object.keys(LANGUAGES).map((lang) => (
            <Route key={lang} path={checkPath(lang)} element={<WebsiteCheck />} />
          ))}
          <Route path="/impressum" element={<Impressum />} />
          <Route path="/datenschutz" element={<Datenschutz />} />
          {staedte.map((stadt) => (
            <Route key={stadt.slug} path={townPath(stadt)} element={<TownPage stadt={stadt} />} />
          ))}
          <Route path="*" element={<PageNotFound />} />
        </Routes>
      </Suspense>
    </MotionConfig>
  )
}

export default App
