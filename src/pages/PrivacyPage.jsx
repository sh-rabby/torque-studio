import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLockup from '../components/layout/BrandLockup';
import CustomCursor from '../components/layout/CustomCursor';
import ConsentNotice from '../components/layout/ConsentNotice';
import { PRIVACY_HTML } from '../data/legalData';

export default function PrivacyPage() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Privacy policy · Política de privacidad · Torque Studio';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="lg-page">
      <header className="lg-nav">
        <Link className="nav-name" to="/" aria-label="Torque Studio">
          <BrandLockup className="nav-lock" idPrefix="tqp" />
        </Link>
        <Link className="lg-back" to="/">
          ← Back to site
        </Link>
      </header>
      <main
        className="lg-main"
        dangerouslySetInnerHTML={{ __html: PRIVACY_HTML }}
        onClick={(e) => {
          if (e.target.closest('[data-ck-open]')) {
            e.preventDefault();
            window.dispatchEvent(new CustomEvent('tq:open-cookies'));
            return;
          }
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
          <Link to="/legal">Legal notice</Link> ·{' '}
          <a
            href="#cookies"
            onClick={(e) => {
              e.preventDefault();
              window.dispatchEvent(new CustomEvent('tq:open-cookies'));
            }}
          >
            Cookie settings
          </a>{' '}
          · <Link to="/">Home</Link>
        </span>
      </footer>
      <ConsentNotice />
      <CustomCursor />
    </div>
  );
}
