import { useRef, useState } from 'react';
import { FAQ_ITEMS } from '../../data/siteData';

export default function FaqSection({ onNavigateSection }) {
  const [openIdx, setOpenIdx] = useState(-1);
  const [showAll, setShowAll] = useState(false);
  const btnRefs = useRef([]);

  const toggle = (idx) => {
    const next = openIdx === idx ? -1 : idx;
    setOpenIdx(next);
    if (next >= 0) window.__faqOpen && window.__faqOpen();
    else window.__faqClose && window.__faqClose();
  };

  return (
    <section id="faq">
      <div className="svc-plaque reveal">
        <div className="s-head">
          <h2 data-distort>FAQ</h2>
        </div>
        <div className={`faq${showAll ? ' all' : ''}`} id="faqList">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className={`faq-item glass${isOpen ? ' open' : ''}`}
                style={idx >= 5 && showAll ? { animationDelay: `${0.05 * (idx - 5)}s` } : undefined}
              >
                <button
                  ref={(el) => (btnRefs.current[idx] = el)}
                  className="faq-q"
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggle(idx)}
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
        {!showAll && (
          <button
            type="button"
            className="btn btn-line faq-more"
            id="faqMore"
            aria-expanded="false"
            aria-controls="faqList"
            onClick={() => {
              setShowAll(true);
              setTimeout(() => btnRefs.current[5]?.focus({ preventScroll: true }), 40);
            }}
          >
            See more questions <span className="a" aria-hidden="true">↓</span>
          </button>
        )}
        <div className="cta-row">
          <a
            className="cta-pill glass"
            href="#contact"
            data-link
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection?.('contact');
            }}
          >
            <span>Still have a question? Ask us directly</span>
            <span className="cta-ar" aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
