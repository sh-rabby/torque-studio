import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SPAIN_CONTENT } from '../data/spainData';
import CustomCursor from '../components/layout/CustomCursor';

export default function SpainLandingPage({ lang = 'en' }) {
  const c = SPAIN_CONTENT[lang] || SPAIN_CONTENT.en;
  const [openIdx, setOpenIdx] = useState(-1);

  useEffect(() => {
    document.title =
      lang === 'es'
        ? 'Suscripción de diseño en España | Torque Studio, Barcelona'
        : 'Design subscription in Spain | Torque Studio, Barcelona';
    window.scrollTo(0, 0);
  }, [lang]);

  return (
    <>
      <div className="ap-bg" aria-hidden="true">
        <i className="g1" />
        <i className="g2" />
      </div>
      <div className="ap">
        <div className="pv-bar">
          <Link className="pv-back" to="/" aria-label={c.backLabel}>
            <span className="pv-back-ar" aria-hidden="true">
              ←
            </span>
            <span className="pv-back-t">{c.backLabel}</span>
          </Link>
          <div className="sp-bar-r">
            <Link className="sp-lang" to={c.switchHref} hrefLang={lang === 'es' ? 'en' : 'es'}>
              {c.switchLabel}
            </Link>
            <Link className="pv-cta glass" to="/#contact">
              {c.ctaLabel}
            </Link>
          </div>
        </div>

        <main className="sp">
          <span className="sp-eye">{c.eyebrow}</span>
          <h1>{c.h1}</h1>
          <p className="sp-lead">{c.lead}</p>
          <div className="sp-cta">
            <Link className="sp-b sp-b1" to="/#contact">
              {c.ctaLabel} <span aria-hidden="true">↗</span>
            </Link>
            <Link className="sp-b sp-b2" to="/#pricing">
              {c.pricingCta} <span aria-hidden="true">→</span>
            </Link>
          </div>

          <h2>{c.howHeading}</h2>
          <ol className="sp-steps">
            {c.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>

          <div className="sp-facts">
            {c.facts.map((f) => (
              <div key={f.label} className="sp-fact">
                <b>{f.label}</b>
                <span>{f.value}</span>
              </div>
            ))}
          </div>

          <h2>{c.faqHeading}</h2>
          <div className="faq">
            {c.faqs.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q} className={`faq-item glass${isOpen ? ' open' : ''}`}>
                  <button
                    className="faq-q"
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <span className="faq-ic" aria-hidden="true" />
                  </button>
                  <div className="faq-a">
                    <div className="faq-in">
                      <p>{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="sp-cta">
            <Link className="sp-b sp-b1" to="/#contact">
              {c.ctaLabel} <span aria-hidden="true">↗</span>
            </Link>
          </div>

          <footer className="sp-foot">
            <span>{c.footerCopy}</span>
            <Link to="/">torquestudio.es</Link>
            <Link to="/blog/">Blog</Link>
            <a href="mailto:hello@torquestudio.es">hello@torquestudio.es</a>
            <Link to="/legal">Legal</Link>
            <Link to="/privacy">Privacy</Link>
          </footer>
        </main>
      </div>
      <CustomCursor />
    </>
  );
}
