import { useEffect, useRef, useState } from 'react';
import { PRICING_INCLUDED, PRICING_PLANS } from '../../data/siteData';

export default function PricingSection({ onNavigateSection }) {
  const [billing, setBilling] = useState('q');
  const [displayBilling, setDisplayBilling] = useState('q');
  const [fadingOut, setFadingOut] = useState(false);

  const toggleRef = useRef(null);
  const knobRef = useRef(null);
  const btnMRef = useRef(null);
  const btnQRef = useRef(null);
  const cardRefs = useRef([]);
  const everyRef = useRef(null);
  const siteRef = useRef(null);

  // Position billing toggle knob
  useEffect(() => {
    const syncKnob = () => {
      const btn = billing === 'q' ? btnQRef.current : btnMRef.current;
      const knob = knobRef.current;
      if (!btn || !knob) return;
      knob.style.width = `${btn.offsetWidth}px`;
      knob.style.transform = `translateX(${btn.offsetLeft - 5}px)`;
    };
    syncKnob();
    window.addEventListener('resize', syncKnob);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncKnob);
    return () => window.removeEventListener('resize', syncKnob);
  }, [billing]);

  const switchBilling = (next) => {
    if (next === billing) return;
    setBilling(next);
    setFadingOut(true);
    setTimeout(() => {
      setDisplayBilling(next);
      setFadingOut(false);
    }, 230);
    if (window.__tick) window.__tick();
  };

  // 3D tilt + radial spotlight on cards, every-plan card, and website card
  useEffect(() => {
    const fine = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || rm) return;

    const targets = [...cardRefs.current, everyRef.current, siteRef.current].filter(Boolean);
    const cleanups = targets.map((el) => {
      let tx = 0;
      let ty = 0;
      let cx = 0;
      let cy = 0;
      let targetLit = 0;
      let curLit = 0;
      let raf = 0;
      const weight = el.classList.contains('pr-every') ? 0.35 : el.classList.contains('pr-site') ? 0.8 : 1;
      const lis = [...el.querySelectorAll('.pr-every li')];

      const frame = () => {
        raf = 0;
        cx += 0.12 * (tx - cx);
        cy += 0.12 * (ty - cy);
        curLit += 0.14 * (targetLit - curLit);
        el.style.transform = `perspective(1100px) rotateX(${(-9 * cy * weight).toFixed(2)}deg) rotateY(${(
          11 *
          cx *
          weight
        ).toFixed(2)}deg) translateY(${(-6 * curLit).toFixed(2)}px)`;
        el.style.setProperty('--lit', curLit.toFixed(3));
        if (Math.abs(tx - cx) + Math.abs(ty - cy) + Math.abs(targetLit - curLit) > 0.002) {
          raf = requestAnimationFrame(frame);
        } else if (!targetLit) {
          el.style.transform = '';
        }
      };

      const kick = () => {
        if (!raf) raf = requestAnimationFrame(frame);
      };

      const onMove = (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        tx = px - 0.5;
        ty = py - 0.5;
        targetLit = 1;
        el.style.setProperty('--mx', `${(100 * px).toFixed(1)}%`);
        el.style.setProperty('--my', `${(100 * py).toFixed(1)}%`);
        if (lis.length) {
          lis.forEach((li) => {
            const lr = li.getBoundingClientRect();
            const dx = e.clientX - (lr.left + 14);
            const dy = e.clientY - (lr.top + lr.height / 2);
            const dist = Math.sqrt(dx * dx * 0.35 + dy * dy);
            li.style.setProperty('--p', Math.max(0, 1 - dist / 170).toFixed(3));
          });
        }
        kick();
      };

      const onEnter = () => el.classList.add('hot');
      const onLeave = () => {
        tx = 0;
        ty = 0;
        targetLit = 0;
        el.classList.remove('hot');
        lis.forEach((li) => li.style.setProperty('--p', '0'));
        kick();
      };

      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerenter', onEnter);
      el.addEventListener('pointerleave', onLeave);

      return () => {
        cancelAnimationFrame(raf);
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerenter', onEnter);
        el.removeEventListener('pointerleave', onLeave);
      };
    });

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return (
    <section id="pricing" className="pr-sec">
      <div className="svc-plaque reveal">
        <div className="s-head pr-head">
          <div>
            <h2>Pricing</h2>
            <p className="pr-sub">One flat monthly fee. Add requests to your queue anytime, month to month.</p>
          </div>
          <div className="pr-toggle" ref={toggleRef} role="group" aria-label="Billing period">
            <span className="pr-knob" ref={knobRef} aria-hidden="true" />
            <button
              ref={btnMRef}
              type="button"
              data-b="m"
              className={billing === 'm' ? 'on' : ''}
              aria-pressed={billing === 'm'}
              onClick={() => switchBilling('m')}
            >
              Monthly
            </button>
            <button
              ref={btnQRef}
              type="button"
              data-b="q"
              className={billing === 'q' ? 'on' : ''}
              aria-pressed={billing === 'q'}
              onClick={() => switchBilling('q')}
            >
              Quarterly <em>−10%</em>
            </button>
          </div>
        </div>

        <div className="pr-grid">
          {PRICING_PLANS.map((plan, idx) => (
            <article
              key={plan.id}
              ref={(el) => (cardRefs.current[idx] = el)}
              className={`pr-card${plan.popular ? ' pr-card--pop' : ''}`}
              data-plan={plan.id}
            >
              {plan.popular && (
                <i className="plaque-ring" aria-hidden="true">
                  <b />
                </i>
              )}
              <div className="pr-top">
                <h3>{plan.name}</h3>
                {plan.badge && <span className="pr-badge">{plan.badge}</span>}
              </div>
              <p className="pr-tag">{plan.tag}</p>
              <div className="pr-price">
                <span className={`pr-cur${fadingOut ? ' out' : ''}`}>
                  {displayBilling === 'q' ? plan.priceQ : plan.priceM}
                </span>
                <span className="pr-per">/ month</span>
              </div>
              <p className={`pr-bill${fadingOut ? ' out' : ''}`}>
                {displayBilling === 'q' ? plan.billQ : plan.billM}
              </p>
              <div className="pr-lanes" aria-label={plan.lanesText}>
                <span className="pr-lane-bars">
                  {[0, 1, 2].map((i) => (
                    <i key={i} className={i < plan.lanes ? 'on' : ''} />
                  ))}
                </span>
                <span>{plan.lanesText}</span>
              </div>
              <p className="pr-note">{plan.note}</p>
              {plan.lead && <p className="pr-lead">{plan.lead}</p>}
              <ul className="pr-list">
                {plan.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {plan.upNote && <p className="pr-up">{plan.upNote}</p>}
              <p className="pr-best">
                <span>Best for</span>
                {plan.bestFor}
              </p>
              <a
                className={`btn ${plan.btnClass} pr-btn`}
                href="#contact"
                data-link
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateSection?.('contact');
                }}
              >
                Book a discovery call <span className="a">↗</span>
              </a>
            </article>
          ))}
        </div>

        <div className="pr-row">
          <div className="pr-every" ref={everyRef}>
            <h3>What’s included in every plan</h3>
            <ul>
              {PRICING_INCLUDED.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="pr-not">
              <span>Not included</span>Logos, full rebrands, print and running your ad accounts. Full company websites
              aren’t part of the subscription – we build them as a separate project.
            </p>
          </div>
          <div className="pr-site" ref={siteRef}>
            <span className="pr-eye">One-off project</span>
            <h3>Website development</h3>
            <div className="pr-range">
              <div>
                <span>from</span> €3,000
              </div>
            </div>
            <p>
              A full company website. Designed, built, launched and hosted, no developer needed. The price depends on
              the number of pages, functionality (CMS, languages, forms, integrations) and content. Search basics and
              AI-search readiness included, and we audit your current site before we rebuild it.
            </p>
            <a
              className="btn btn-line pr-btn"
              href="#contact"
              data-link
              onClick={(e) => {
                e.preventDefault();
                onNavigateSection?.('contact');
              }}
            >
              Tell us about the site <span className="a">↗</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
