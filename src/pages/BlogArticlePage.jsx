import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import articles from '../data/articles.json';
import { attachMagneticOrb } from '../components/overlays/ArticleReaderModal';
import CustomCursor from '../components/layout/CustomCursor';

export default function BlogArticlePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const pageRef = useRef(null);
  const [pct, setPct] = useState(0);
  const [activeToc, setActiveToc] = useState(null);

  const article = articles[slug];

  const tocItems = useMemo(() => {
    if (!article) return [];
    const div = document.createElement('div');
    div.innerHTML = article.body;
    return [...div.querySelectorAll('h2[id]')].map((h) => ({
      id: h.id,
      text: h.textContent,
    }));
  }, [article]);

  useEffect(() => {
    if (!article) {
      navigate('/blog', { replace: true });
      return;
    }
    document.title = `${article.title} · Torque Studio`;
    window.scrollTo(0, 0);

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      setPct(Math.round(100 * p));
      const headings = [...document.querySelectorAll('.rd-body h2[id]')];
      let current = null;
      for (const h of headings) {
        if (h.getBoundingClientRect().top < 0.35 * window.innerHeight) current = h.id;
      }
      setActiveToc(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const cleanupOrb = attachMagneticOrb(pageRef.current);

    if (window.location.hash) {
      const id = window.location.hash.slice(1);
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      cleanupOrb();
    };
  }, [article, navigate]);

  if (!article) return null;

  return (
    <>
      <div className="ap-bg" aria-hidden="true">
        <i className="g1" />
        <i className="g2" />
      </div>
      <div
        className="ap"
        ref={pageRef}
        onClick={(e) => {
          if (e.target.closest('[data-ar-cta]')) {
            e.preventDefault();
            navigate('/#contact');
            return;
          }
          const a = e.target.closest('a[href^="/"]');
          if (a) {
            e.preventDefault();
            navigate(a.getAttribute('href'));
          }
        }}
      >
        <div className="pv-bar">
          <Link className="pv-back rd-back" to="/blog" aria-label="Back to blog">
            <span className="pv-back-ar" aria-hidden="true">
              ←
            </span>
            <span className="pv-back-t">Back to blog</span>
          </Link>
          <div className="rd-r">
            <span className="rd-ring" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <defs>
                  <linearGradient id="rdg" x1="0" x2="1">
                    <stop offset="0" stopColor="#ffc46a" />
                    <stop offset="1" stopColor="#ff7a1f" />
                  </linearGradient>
                </defs>
                <circle
                  className="p"
                  cx="24"
                  cy="24"
                  r="22"
                  style={{ strokeDashoffset: (138.2 * (1 - pct / 100)).toFixed(1) }}
                />
              </svg>
              <span>{pct}%</span>
            </span>
            <Link className="pv-cta glass" to="/#contact">
              Get in touch
            </Link>
          </div>
        </div>

        <article className="rd-in">
          <div className="rd-hero">
            <header className="rd-head">
              <div className="pv-eye">
                <span className="bl-badge">{article.kicker}</span>
                <span>{article.time} min read</span>
                <span>{article.date}</span>
              </div>
              <h1>{article.title}</h1>
              <p className="rd-dek">{article.dek}</p>
              <div className="rd-by">
                <span className="rd-av">
                  <img
                    src={article.av || '/blog-author-pavlo.webp'}
                    alt=""
                    width="128"
                    height="128"
                    decoding="async"
                  />
                </span>
                <span>
                  <b>{article.author}</b>
                  <span className="bl-meta">{article.role}</span>
                </span>
              </div>
            </header>
            <figure className="rd-cover">
              <img src={article.cover} alt={article.coverAlt} width="1600" height="905" />
            </figure>
          </div>

          <div className="rd-grid">
            <nav className="rd-toc" aria-label="On this page">
              <span className="rd-eye">On this page</span>
              <ol>
                {tocItems.map((item) => (
                  <li key={item.id} className={activeToc === item.id ? 'on' : ''}>
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        const target = document.getElementById(item.id);
                        if (target) {
                          window.scrollTo({
                            top: target.getBoundingClientRect().top + window.scrollY - 120,
                            behavior: 'smooth',
                          });
                        }
                      }}
                    >
                      {item.text}
                    </a>
                  </li>
                ))}
              </ol>
              <Link className="btn btn-fill" to="/#contact">
                Book a discovery call <span className="a">↗</span>
              </Link>
            </nav>

            <div className="rd-paper">
              <div className="rd-body" dangerouslySetInnerHTML={{ __html: article.body }} />
            </div>
          </div>
        </article>
      </div>
      <CustomCursor />
    </>
  );
}
