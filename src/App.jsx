import { BrowserRouter, Route, Routes } from 'react-router-dom';
import SvgFilters from './components/layout/SvgFilters';
import HomePage from './pages/HomePage';
import BlogIndexPage from './pages/BlogIndexPage';
import BlogArticlePage from './pages/BlogArticlePage';
import SpainLandingPage from './pages/SpainLandingPage';
import LegalPage from './pages/LegalPage';
import PrivacyPage from './pages/PrivacyPage';
import ConceptPage from './pages/ConceptPage';

export default function App() {
  return (
    <BrowserRouter>
      <SvgFilters />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/why" element={<HomePage initialSection="why" />} />
        <Route path="/flow" element={<HomePage initialSection="team" />} />
        <Route path="/work" element={<HomePage initialSection="work" />} />
        <Route path="/services" element={<HomePage initialSection="runs" />} />
        <Route path="/about" element={<HomePage initialSection="about" />} />
        <Route path="/pricing" element={<HomePage initialSection="pricing" />} />
        <Route path="/faq" element={<HomePage initialSection="faq" />} />
        <Route path="/contact" element={<HomePage initialSection="contact" />} />

        <Route path="/betting-igaming" element={<HomePage initialProjectSlug="betting-igaming" />} />
        <Route path="/it-company" element={<HomePage initialProjectSlug="it-company" />} />
        <Route path="/running-shoes" element={<HomePage initialProjectSlug="running-shoes" />} />
        <Route path="/architecture-firm" element={<HomePage initialProjectSlug="architecture-firm" />} />
        <Route path="/urban-sunglasses" element={<HomePage initialProjectSlug="urban-sunglasses" />} />
        <Route path="/beverage" element={<HomePage initialProjectSlug="beverage" />} />

        <Route path="/design-subscription-spain" element={<SpainLandingPage lang="en" />} />
        <Route path="/es/suscripcion-diseno-espana" element={<SpainLandingPage lang="es" />} />

        <Route path="/blog" element={<BlogIndexPage />} />
        <Route path="/blog/" element={<BlogIndexPage />} />
        <Route path="/blog/:slug" element={<BlogArticlePage />} />

        <Route path="/legal" element={<LegalPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />

        <Route path="/lamplight" element={<ConceptPage src="/lamplight/index.html" title="Lamplight Gaming" />} />
        <Route path="/sonde" element={<ConceptPage src="/sonde/index.html" title="Sonde" />} />
        <Route path="/umbra" element={<ConceptPage src="/umbra.html" title="Umbra Athletics" />} />
        <Route path="/obra-gris" element={<ConceptPage src="/obra-gris.html" title="Obra Gris" />} />
        <Route path="/obskura" element={<ConceptPage src="/obskura.html" title="Obskura" />} />
        <Route path="/undergrove" element={<ConceptPage src="/undergrove.html" title="Undergrove" />} />

        <Route path="*" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}
