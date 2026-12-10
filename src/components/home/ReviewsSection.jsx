import { useEffect, useRef, useState } from 'react';
import { REVIEWS_COLUMNS } from '../../data/siteData';

export default function ReviewsSection() {
  const rootRef = useRef(null);
  const deckRefs = useRef([]);
  const [cursors, setCursors] = useState([0, 0]);

  useEffect(() => {
    const fit = () => {
      const decks = deckRefs.current.filter(Boolean);
      if (!decks.length) return;
      const wide = window.innerWidth > 880;
      const heights = decks.map((d) => {
        let h = 0;
        d.querySelectorAll('.rv-sl').forEach((card) => {
          const prev = card.style.cssText;
          card.style.position = 'relative';
          card.style.inset = 'auto';
          h = Math.max(h, card.offsetHeight);
          card.style.cssText = prev;
        });
        return h;
      });
      const maxH = Math.max(...heights, 300);
      decks.forEach((d, idx) => {
        d.style.height = `${Math.max(300, wide ? maxH : heights[idx])}px`;
      });
    };

    fit();
    window.addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const go = (colIdx, targetIdx, len) => {
    setCursors((prev) => {
      const next = [...prev];
      next[colIdx] = ((targetIdx % len) + len) % len;
      return next;
    });
    if (window.__swipe) window.__swipe();
  };

  return (
    <section className="section" id="reviews" aria-labelledby="rvH" ref={rootRef}>
      <div className="wrap rv rv-s">
        <div className="s-head reveal">
          <h2 id="rvH" data-distort>
            What people say about us
          </h2>
        </div>
        <div className="rv-stacks reveal" data-d="1">
          {REVIEWS_COLUMNS.map((col, colIdx) => {
            const cur = cursors[colIdx];
            const len = col.items.length;
            return (
              <section key={col.id} className="rv-st" aria-label={col.ariaLabel}>
                <div className="rv-st-h">
                  <img src={col.avatar} alt="" width="128" height="128" loading="lazy" decoding="async" />
                  <span>
                    <b>{col.headerBold}</b>
                    {col.headerRest}
                  </span>
                </div>
                <div
                  className="rv-deck"
                  ref={(el) => (deckRefs.current[colIdx] = el)}
                  tabIndex={0}
                  role="group"
                  aria-roledescription="carousel"
                  aria-label={col.deckLabel}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                      e.preventDefault();
                      go(colIdx, cur + 1, len);
                    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                      e.preventDefault();
                      go(colIdx, cur - 1, len);
                    }
                  }}
                >
                  {col.items.map((item, idx) => {
                    const d = (idx - cur + len) % len;
                    return (
                      <figure
                        key={item.author}
                        className={`rv-sl glass${item.long ? ' rv-long' : ''}`}
                        data-i={idx}
                        data-d={d}
                        aria-hidden={d !== 0}
                        onClick={() => go(colIdx, d === 0 ? cur + 1 : idx, len)}
                      >
                        <span className="rv-mk" aria-hidden="true">
                          “
                        </span>
                        <blockquote>
                          {item.quotes.map((q, qi) => (
                            <p key={qi} className="rv-q">
                              {q}
                            </p>
                          ))}
                        </blockquote>
                        <figcaption className="rv-by">
                          <span className="rv-av" aria-hidden="true">
                            {item.initials}
                          </span>
                          <span>
                            <b>{item.author}</b>
                            {item.role}
                          </span>
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
                <div className="pvc-dots">
                  {col.items.map((_, idx) => (
                    <b
                      key={idx}
                      role="button"
                      tabIndex={0}
                      className={cur === idx ? 'on' : ''}
                      aria-pressed={cur === idx}
                      aria-label={`Review ${idx + 1} of ${len}`}
                      data-i={idx}
                      onClick={() => go(colIdx, idx, len)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          go(colIdx, idx, len);
                        }
                      }}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </section>
  );
}
