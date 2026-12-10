import { useEffect, useMemo, useRef, useState } from 'react';
import articles from '../../data/articles.json';

export function attachMagneticOrb(rootEl) {
  if (!rootEl) return () => {};
  const orbWrap = rootEl.querySelector('.rd-orbw');
  if (!orbWrap) return () => {};

  const dial = orbWrap.querySelector('.rd-dial');
  const numEl = orbWrap.querySelector('.rd-orb-glass b');
  const cta = orbWrap.closest('.rd-cta');
  if (!dial || !numEl) return () => {};

  dial.innerHTML = '';
  const ticks = [];
  for (let i = 0; i < 60; i++) {
    const ang = ((6 * i - 90) * Math.PI) / 180;
    const r0 = i % 5 ? 93 : 89;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', (100 + r0 * Math.cos(ang)).toFixed(2));
    line.setAttribute('y1', (100 + r0 * Math.sin(ang)).toFixed(2));
    line.setAttribute('x2', (100 + 98 * Math.cos(ang)).toFixed(2));
    line.setAttribute('y2', (100 + 98 * Math.sin(ang)).toFixed(2));
    dial.appendChild(line);
    ticks.push(line);
  }

  let curNum = -1;
  const setVal = (v) => {
    const rounded = Math.round(v);
    if (rounded === curNum) return;
    curNum = rounded;
    numEl.textContent = String(rounded);
    ticks.forEach((line, idx) => line.classList.toggle('on', idx < rounded));
  };
  setVal(0);

  const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  let counted = false;
  const scrollRoot = rootEl.classList.contains('rd') ? rootEl : null;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || counted) return;
        counted = true;
        if (rm) {
          setVal(20);
        } else {
          const t0 = performance.now();
          const anim = (now) => {
            const p = Math.min(1, (now - t0) / 1300);
            setVal(20 * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(anim);
          };
          requestAnimationFrame(anim);
        }
        io.disconnect();
      });
    },
    { root: scrollRoot, threshold: 0.5 }
  );
  io.observe(orbWrap);

  if (!fine || rm || !cta) return () => io.disconnect();

  const clamp = (v, lim) => Math.max(-lim, Math.min(lim, v));
  let tgt = { mx: 0, my: 0, rx: 0, ry: 0, bx: 0, by: 0, hx: 35, hy: 25, heat: 0 };
  const cur = { ...tgt };
  let hotIdx = -1;
  let raf = 0;

  const tick = () => {
    raf = 0;
    let dirty = false;
    for (const k in tgt) {
      cur[k] += 0.12 * (tgt[k] - cur[k]);
      if (Math.abs(tgt[k] - cur[k]) > 0.01) dirty = true;
    }
    orbWrap.style.setProperty('--mx', `${cur.mx.toFixed(2)}px`);
    orbWrap.style.setProperty('--my', `${cur.my.toFixed(2)}px`);
    orbWrap.style.setProperty('--rx', `${cur.rx.toFixed(2)}deg`);
    orbWrap.style.setProperty('--ry', `${cur.ry.toFixed(2)}deg`);
    orbWrap.style.setProperty('--bx', `${cur.bx.toFixed(2)}px`);
    orbWrap.style.setProperty('--by', `${cur.by.toFixed(2)}px`);
    orbWrap.style.setProperty('--hx', `${cur.hx.toFixed(1)}%`);
    orbWrap.style.setProperty('--hy', `${cur.hy.toFixed(1)}%`);
    orbWrap.style.setProperty('--heat', cur.heat.toFixed(3));
    if (dirty) raf = requestAnimationFrame(tick);
  };

  const onMove = (e) => {
    const r = orbWrap.getBoundingClientRect();
    const cx = r.left + r.width / 2 - cur.mx;
    const cy = r.top + r.height / 2 - cur.my;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const rad = r.width / 2;
    const dist = Math.hypot(dx, dy);
    const heat = Math.max(0, 1 - dist / (3.2 * rad));
    tgt = {
      mx: clamp(0.1 * dx, 18) * heat,
      my: clamp(0.1 * dy, 18) * heat,
      ry: clamp((dx / rad) * 12, 14),
      rx: clamp((-dy / rad) * 12, 14),
      bx: clamp(0.08 * dx, 16),
      by: clamp(0.08 * dy, 16),
      hx: 50 + clamp((dx / rad) * 34, 40),
      hy: 50 + clamp((dy / rad) * 34, 40),
      heat,
    };
    const deg = ((180 * Math.atan2(dy, dx)) / Math.PI + 90 + 360) % 360;
    const idx = Math.round(deg / 6) % 60;
    if (idx !== hotIdx) {
      if (hotIdx >= 0) [hotIdx - 1, hotIdx, hotIdx + 1].forEach((n) => ticks[(n + 60) % 60].classList.remove('hot'));
      hotIdx = idx;
      [hotIdx - 1, hotIdx, hotIdx + 1].forEach((n) => ticks[(n + 60) % 60].classList.add('hot'));
    }
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const onLeave = () => {
    tgt = { mx: 0, my: 0, rx: 0, ry: 0, bx: 0, by: 0, hx: 35, hy: 25, heat: 0 };
    if (hotIdx >= 0) {
      [hotIdx - 1, hotIdx, hotIdx + 1].forEach((n) => ticks[(n + 60) % 60].classList.remove('hot'));
      hotIdx = -1;
    }
    if (!raf) raf = requestAnimationFrame(tick);
  };

  cta.addEventListener('pointermove', onMove);
  cta.addEventListener('pointerleave', onLeave);
  return () => {
    io.disconnect();
    cancelAnimationFrame(raf);
    cta.removeEventListener('pointermove', onMove);
    cta.removeEventListener('pointerleave', onLeave);
  };
}

export default function ArticleReaderModal({ slug, initialSection, onClose }) {
  const rdRef = useRef(null);
  const paperRef = useRef(null);
  const [pct, setPct] = useState(0);
  const [activeToc, setActiveToc] = useState(null);

  const article = slug ? articles[slug] : null;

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
    if (article) {
      document.body.classList.add('rd-open');
    } else {
      document.body.classList.remove('rd-open');
    }
    return () => document.body.classList.remove('rd-open');
  }, [article]);

  useEffect(() => {
    if (!article || !rdRef.current) return;
    const el = rdRef.current;
    el.scrollTop = 0;

    if (initialSection) {
      requestAnimationFrame(() => {
        const target = el.querySelector(`#${initialSection}`);
        if (target) {
          el.scrollTo({
            top: target.getBoundingClientRect().top + el.scrollTop - 120,
            behavior: 'auto',
          });
        }
      });
    }

    const onScroll = () => {
      const max = el.scrollHeight - el.clientHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0;
      setPct(Math.round(100 * p));
      const headings = [...el.querySelectorAll('.rd-body h2[id]')];
      let current = null;
      for (const h of headings) {
        if (h.getBoundingClientRect().top < 0.35 * window.innerHeight) current = h.id;
      }
      setActiveToc(current);
    };

    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    const cleanupOrb = attachMagneticOrb(el);

    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.(false);
    };
    window.addEventListener('keydown', onKey);

    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      cleanupOrb();
    };
  }, [article, initialSection, onClose]);

  if (!article) return null;

  const scrollToHeading = (id) => {
    const el = rdRef.current;
    const target = el?.querySelector(`#${id}`);
    if (target && el) {
      el.scrollTo({
        top: target.getBoundingClientRect().top + el.scrollTop - 120,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div
      className="rd"
      ref={rdRef}
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
      aria-hidden="false"
      onClick={(e) => {
        if (e.target.closest('[data-ar-cta]')) {
          e.preventDefault();
          onClose?.(true);
        }
      }}
    >
      <div className="pv-anim rd-a">
        <div className="pv-bar">
          <button
            type="button"
            className="pv-back rd-back"
            aria-label="Back to site"
            onClick={() => onClose?.(false)}
          >
            <span className="pv-back-ar" aria-hidden="true">
              ←
            </span>
            <span className="pv-back-t">Back to site</span>
          </button>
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
            <a className="pv-cta glass" href="#contact" data-ar-cta>
              Get in touch
            </a>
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
                        scrollToHeading(item.id);
                      }}
                    >
                      {item.text}
                    </a>
                  </li>
                ))}
              </ol>
              <a className="btn btn-fill" href="#contact" data-ar-cta>
                Book a discovery call <span className="a">↗</span>
              </a>
            </nav>

            <div className="rd-paper" ref={paperRef}>
              <div className="rd-body" dangerouslySetInnerHTML={{ __html: article.body }} />
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
