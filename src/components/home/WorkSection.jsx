import { useEffect, useRef, useState } from 'react';
import { PROJECTS } from '../../data/siteData';

export default function WorkSection({ onOpenProject, onNavigateSection }) {
  const wrapRef = useRef(null);
  const feedRef = useRef(null);
  const [hoveredIdx, setHoveredIdx] = useState(-1);

  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    const fine = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    if (!fine) return;

    const rows = [...feed.querySelectorAll('.sl')];
    rows.forEach((row, idx) => {
      const meta = row.querySelector('.sl-meta');
      const ti = row.querySelector('.ti');
      if (!meta || !ti) return;
      if (idx === hoveredIdx) {
        const tiR = ti.getBoundingClientRect();
        const mR = meta.getBoundingClientRect();
        const shift = mR.left - (tiR.right + 36);
        meta.style.transform = `translateX(${(-Math.max(0, shift)).toFixed(1)}px)`;
      } else {
        meta.style.transform = '';
      }
    });
  }, [hoveredIdx]);

  return (
    <section className="section" id="work">
      <div className="wrap sl-wrap" id="slWrap" ref={wrapRef}>
        <div className="s-head reveal">
          <h2 data-distort>Selected work</h2>
        </div>
        <p className="work-note reveal" data-d="1">
          Concept projects – self-initiated work that shows how we think and build.
        </p>
        <div
          className="feed reveal sl-feed"
          id="feed"
          ref={feedRef}
          onPointerLeave={() => setHoveredIdx(-1)}
        >
          {PROJECTS.map((proj, idx) => (
            <a
              key={proj.slug}
              className={`crow sl${hoveredIdx === idx ? ' on' : ''}`}
              href={proj.site}
              data-link
              data-c={proj.rowColor}
              style={{ '--fy': proj.fy }}
              onPointerEnter={() => {
                setHoveredIdx(idx);
                if (window.__tick) window.__tick();
              }}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={(e) => {
                if (!feedRef.current?.contains(e.relatedTarget)) setHoveredIdx(-1);
              }}
              onClick={(e) => {
                e.preventDefault();
                onOpenProject?.(idx);
              }}
            >
              <span className="sl-frame">
                <i className="sl-img" style={{ backgroundImage: `url('${proj.rowBg}')` }} />
                <span className="sl-sh" />
              </span>
              <span className="sl-glass">
                <span className="ti">{proj.rowTitle}</span>
                <span className="sl-meta">
                  <span className="ca">
                    <span className="cp">Concept</span>
                    {proj.tag}
                  </span>
                  <span className="ar arw" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M7.5 16.5 16.5 7.5M16.5 7.5H9.6M16.5 7.5v6.9" />
                    </svg>
                    <svg viewBox="0 0 24 24">
                      <path d="M7.5 16.5 16.5 7.5M16.5 7.5H9.6M16.5 7.5v6.9" />
                    </svg>
                  </span>
                </span>
                <span className="sl-open">
                  Open project <span className="cta-ar" aria-hidden="true">↗</span>
                </span>
              </span>
            </a>
          ))}
        </div>
        <div className="cta-row reveal">
          <a
            className="cta-pill glass"
            href="#contact"
            data-link
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection?.('contact');
            }}
          >
            <span>Need work like this every month?</span>
            <span className="cta-ar" aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
