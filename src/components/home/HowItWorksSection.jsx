import { useEffect, useRef, useState } from 'react';
import { FLOW_STEPS } from '../../data/siteData';
import { attachServiceVideo } from '../../lib/chromaKey';

export default function HowItWorksSection() {
  const stepsRef = useRef(null);
  const stepEls = useRef([]);
  const vidRefs = useRef([]);
  const canvasRefs = useRef([]);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const cleanups = FLOW_STEPS.map((s, idx) =>
      attachServiceVideo(vidRefs.current[idx], canvasRefs.current[idx], {
        chroma: true,
        msrc: s.msrc,
      })
    );
    return () => cleanups.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    const container = stepsRef.current;
    if (!container) return;

    let current = -1;
    let hovered = -1;
    let hoverTimer = 0;
    let raf = 0;

    const activate = (idx) => {
      if (idx === current || idx < 0) return;
      current = idx;
      setActiveIdx(idx);
      const el = stepEls.current[idx];
      if (el) {
        container.style.setProperty('--ty', `${el.offsetTop}px`);
        container.style.setProperty('--th', `${el.offsetHeight}px`);
      }
      if (window.__flowStep) window.__flowStep();
    };

    const syncScroll = () => {
      raf = 0;
      if (hovered >= 0) return;
      const r = container.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const targetY = 0.42 * window.innerHeight;
      let best = -1;
      let bestDist = 1e9;
      stepEls.current.forEach((el, idx) => {
        if (!el) return;
        const sr = el.getBoundingClientRect();
        const dist = Math.abs((sr.top + sr.bottom) / 2 - targetY);
        if (dist < bestDist) {
          bestDist = dist;
          best = idx;
        }
      });
      if (best >= 0) activate(best);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(syncScroll);
    };
    const onResize = () => {
      const idx = current;
      current = -1;
      if (idx >= 0) activate(idx);
    };

    const cleanups = stepEls.current.map((el, idx) => {
      if (!el) return () => {};
      const onEnter = () => {
        hovered = idx;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
          if (hovered === idx) activate(idx);
        }, 110);
      };
      const onFocus = () => {
        hovered = idx;
        activate(idx);
      };
      const onBlur = () => {
        hovered = -1;
        onScroll();
      };
      el.addEventListener('pointerenter', onEnter);
      el.addEventListener('focus', onFocus);
      el.addEventListener('blur', onBlur);
      return () => {
        el.removeEventListener('pointerenter', onEnter);
        el.removeEventListener('focus', onFocus);
        el.removeEventListener('blur', onBlur);
      };
    });

    const onLeave = () => {
      hovered = -1;
      clearTimeout(hoverTimer);
      onScroll();
    };
    container.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    activate(0);
    syncScroll();

    return () => {
      clearTimeout(hoverTimer);
      cancelAnimationFrame(raf);
      cleanups.forEach((fn) => fn());
      container.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <section className="section" id="team">
      <div className="wrap ret-grid">
        <div className="ret-copy">
          <div className="s-head reveal">
            <h2 data-distort>How it works</h2>
          </div>
          <p className="ret-lead reveal" data-d="1">
            From first call to a steady weekly flow of design.
          </p>
        </div>
        <div className="ret-steps reveal" data-d="2" id="retSteps" ref={stepsRef}>
          {FLOW_STEPS.map((s, idx) => (
            <article
              key={s.id}
              ref={(el) => (stepEls.current[idx] = el)}
              className={`ret-step glass${activeIdx === idx ? ' on' : ''}`}
              tabIndex={0}
            >
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <div className="svc-ic ret-ic">
                <video
                  ref={(el) => (vidRefs.current[idx] = el)}
                  data-msrc={s.msrc}
                  className="svc-vid"
                  id={s.id}
                  src={s.src}
                  muted
                  loop
                  playsInline
                  preload="none"
                  crossOrigin="anonymous"
                  aria-hidden="true"
                />
                <canvas
                  ref={(el) => (canvasRefs.current[idx] = el)}
                  className="svc-key"
                  id={s.canvasId}
                  data-chroma
                  width="720"
                  height="720"
                  aria-hidden="true"
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
