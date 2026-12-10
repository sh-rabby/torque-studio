import { useEffect, useRef, useState } from 'react';
import { mountHero3DEngine } from '../../lib/hero3d';

export default function HeroSection({ heroIn, onNavigateSection }) {
  const [hintHidden, setHintHidden] = useState(false);
  const [has3d, setHas3d] = useState(false);
  const composeRef = useRef(null);

  useEffect(() => {
    const el = composeRef.current;
    let mo = null;
    if (el) {
      mo = new MutationObserver(() => {
        if (el.classList.contains('has3d')) {
          setHas3d(true);
        }
      });
      mo.observe(el, { attributes: true, attributeFilter: ['class'] });
    }
    const cleanup = mountHero3DEngine();
    return () => {
      if (mo) mo.disconnect();
      cleanup();
    };
  }, []);

  return (
    <section className="hero" id="top">
      <div className="hero-media" data-depth="14" aria-hidden="true" />
      <div className="wrap">
        <div className="hero-inner">
          <div
            ref={composeRef}
            className={`hero-compose${heroIn ? ' in' : ''}${has3d ? ' has3d' : ''}`}
            id="heroCompose"
          >
            <canvas className="hero-logo3d" id="heroLogo3d" aria-hidden="true" />
            <div className="hero-grab" id="heroGrab" aria-hidden="true" />
            <svg className="hero-logo-fb" viewBox="0 0 1180 1080" aria-hidden="true">
              <defs>
                <linearGradient id="lgfb" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fff1d6" />
                  <stop offset=".45" stopColor="#e8bf7a" />
                  <stop offset="1" stopColor="#8a5a24" />
                </linearGradient>
              </defs>
              <path
                fillRule="evenodd"
                fill="url(#lgfb)"
                d="M 150.0 40.0 L 1140.0 40.0 L 1111.4 300.0 L 791.4 300.0 L 710.0 1040.0 L 400.0 1040.0 L 481.4 300.0 L 121.4 300.0 Z"
              />
            </svg>
            <h1
              className="hero-title hero-title--sub"
              aria-label="Landing Pages, Ads, Promos, Decks for iGaming and SaaS"
              onPointerEnter={() => setHintHidden(true)}
            >
              <span className="w w-design">
                <span className="wt">Landing Pages</span>
              </span>
              <span className="w w-that">
                <span className="wt">Ads</span>
              </span>
              <span className="w w-moves">
                <span className="wt">Promos</span>
              </span>
              <span className="w w-metrics">
                <span className="wt">Decks</span>
              </span>
              <span className="w w-sub">
                <span className="wt">For iGaming and SaaS</span>
              </span>
            </h1>
          </div>
          <div className={`hero-hint${hintHidden ? ' hide' : ''}`} id="heroHint" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20V5" />
              <path d="M5 12l7-7 7 7" />
            </svg>
            <span className="hh-long">Drag the logo to rotate</span>
            <span className="hh-short">Drag to rotate</span>
            <span className="hh-click">
              <i className="hh-sep" />
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 9l5 12 1.8-5.2L21 14 9 9z" />
                <path d="M7.2 2.2 8 5.1" />
                <path d="m5.1 8-2.9-.8" />
                <path d="M14 4.1 12 6" />
                <path d="m6 12-1.9 2" />
              </svg>
              <span>Click to change</span>
            </span>
          </div>
          <div className="hero-foot">
            <p>
              <b>Taste first. Research behind it.</b> Landing pages built and launched, ads, promos, social and decks
              from a senior team that led design production inside a global betting brand and a SaaS company. Simple
              requests back in one working day.
            </p>
            <p className="hero-sub">Design subscription · Barcelona</p>
            <div className="hero-cta">
              <a
                href="#contact"
                className="btn btn-fill"
                data-link
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateSection?.('contact');
                }}
              >
                Book a discovery call <span className="a">↓</span>
              </a>
              <a
                href="#team"
                className="btn btn-line"
                data-link
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateSection?.('team');
                }}
              >
                See how it works <span className="a">↓</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
