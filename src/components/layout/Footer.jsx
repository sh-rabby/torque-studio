import { Link } from 'react-router-dom';

export default function Footer({ onTop }) {
  const year = new Date().getFullYear();

  return (
    <footer>
      <div className="wrap foot">
        <span>
          © <span id="yr">{year}</span> Torque Studio ·{' '}
          <Link to="/design-subscription-spain" hrefLang="en">
            Barcelona, Spain
          </Link>{' '}
          · working with EU, UK &amp; US
        </span>
        <span className="soc">
          <a
            href="https://www.linkedin.com/company/torque-design-studio"
            target="_blank"
            rel="noopener noreferrer"
            data-link
          >
            LinkedIn
          </a>
          <a href="mailto:hello@torquestudio.es" data-link>
            Email
          </a>
          <Link to="/legal" data-link>
            Legal notice
          </Link>
          <Link to="/privacy" data-link>
            Privacy policy
          </Link>
          <a
            href="#cookies"
            data-ck-open
            onClick={(e) => {
              e.preventDefault();
              window.dispatchEvent(new CustomEvent('tq:open-cookies'));
            }}
          >
            Cookie settings
          </a>
          <a
            href="#top"
            data-link
            onClick={(e) => {
              e.preventDefault();
              if (onTop) onTop();
              else window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            Top ↑
          </a>
        </span>
      </div>
    </footer>
  );
}
