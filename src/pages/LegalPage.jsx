import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLockup from '../components/layout/BrandLockup';
import CustomCursor from '../components/layout/CustomCursor';
import { LEGAL_HTML } from '../data/legalData';

export default function LegalPage() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Legal notice · Aviso legal · Torque Studio';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="lg-page">
      <header className="lg-nav">
        <Link className="nav-name" to="/" aria-label="Torque Studio">
          <BrandLockup className="nav-lock" idPrefix="tql" />
        </Link>
        <Link className="lg-back" to="/">
          ← Back to site
        </Link>
      </header>
      <main
        className="lg-main"
        dangerouslySetInnerHTML={{ __html: LEGAL_HTML }}
        onClick={(e) => {
          const a = e.target.closest('a[href^="/"]');
          if (a) {
            e.preventDefault();
            navigate(a.getAttribute('href'));
          }
        }}
      />
      <footer className="lg-foot">
        <span>© {new Date().getFullYear()} Torque Studio · Barcelona, Spain</span>
        <span>
          <Link to="/privacy">Privacy policy</Link> · <Link to="/">Home</Link>
        </span>
      </footer>
      <CustomCursor />
    </div>
  );
}
