import { useEffect, useRef, useState } from 'react';
import { SERVICES } from '../../data/siteData';
import { attachServiceVideo } from '../../lib/chromaKey';

export default function ServicesSection() {
  const outerRef = useRef(null);
  const ringRef = useRef(null);
  const vidRefs = useRef([]);
  const canvasRefs = useRef([]);
  const ringVidRefs = useRef([]);
  const ringCanvasRefs = useRef([]);
  const [hasRing, setHasRing] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(min-width:881px) and (hover:hover) and (pointer:fine)').matches
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [captionOut, setCaptionOut] = useState(false);
  const [displayIdx, setDisplayIdx] = useState(0);
  const activeIdxRef = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia('(min-width:881px) and (hover:hover) and (pointer:fine)');
    const update = () => setHasRing(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (hasRing) {
      const cleanups = SERVICES.map((svc, idx) =>
        attachServiceVideo(ringVidRefs.current[idx], ringCanvasRefs.current[idx], {
          chroma: false,
          alphaSrc: svc.alpha,
          msrc: svc.msrc,
          isFrozen: () => activeIdxRef.current !== idx,
        })
      );
      return () => cleanups.forEach((fn) => fn());
    } else {
      const cleanups = SERVICES.map((svc, idx) =>
        attachServiceVideo(vidRefs.current[idx], canvasRefs.current[idx], {
          chroma: false,
          alphaSrc: svc.alpha,
          msrc: svc.msrc,
        })
      );
      return () => cleanups.forEach((fn) => fn());
    }
  }, [hasRing]);

  useEffect(() => {
    if (!hasRing) return;
    const outer = outerRef.current;
    const ringEl = ringRef.current;
    if (!outer || !ringEl) return;

    const count = SERVICES.length;
    const stepDeg = 360 / count;
    let radius = Math.min(0.32 * ringEl.parentElement.clientWidth, 400);
    let angle = 0;
    let cur = -1;
    let raf = 0;
    let lastTime = 0;
    let inView = false;
    let swapTimer = 0;

    const items = [...ringEl.querySelectorAll('.rg-it')];

    const measure = () => {
      radius = Math.min(0.32 * ringEl.parentElement.clientWidth, 400);
    };

    const getTargetAngle = () => {
      const r = outer.getBoundingClientRect();
      const span = outer.offsetHeight - window.innerHeight;
      const t = span <= 0 ? 0 : Math.max(0, Math.min(1, -r.top / span));
      return -t * (count - 1) * stepDeg;
    };

    const layout = () => {
      let bestIdx = -1;
      let bestZ = -1e9;
      items.forEach((item, idx) => {
        const rad = ((angle + idx * stepDeg) * Math.PI) / 180;
        const x = Math.sin(rad) * radius;
        const z = Math.cos(rad) * radius;
        const sc = 0.62 + ((z / radius + 1) / 2) * 0.6;
        const op = 0.3 + ((z / radius + 1) / 2) * 0.7;
        item.style.transform = `translate3d(${x.toFixed(1)}px,${((z / radius) * 14).toFixed(1)}px,${z.toFixed(
          1
        )}px) scale(${sc.toFixed(3)})`;
        item.style.opacity = op.toFixed(2);
        item.style.zIndex = String(Math.round(z + 1000));
        item.style.filter = z < 0 ? `brightness(.55) saturate(.75) blur(${((-z / radius) * 2).toFixed(1)}px)` : '';
        if (z > bestZ) {
          bestZ = z;
          bestIdx = idx;
        }
      });

      if (bestIdx !== cur && bestIdx >= 0) {
        cur = bestIdx;
        activeIdxRef.current = bestIdx;
        setActiveIdx(bestIdx);
        setCaptionOut(true);
        clearTimeout(swapTimer);
        swapTimer = setTimeout(() => {
          setDisplayIdx(bestIdx);
          setCaptionOut(false);
        }, 230);
      }
    };

    const step = (now) => {
      raf = 0;
      const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
      lastTime = now;
      const tgt = getTargetAngle();
      const diff = tgt - angle;
      if (Math.abs(diff) < 0.02) angle = tgt;
      else angle += diff * Math.min(1, 7 * dt);
      layout();
      if (inView && Math.abs(tgt - angle) >= 0.02) raf = requestAnimationFrame(step);
      else lastTime = 0;
    };

    const kick = () => {
      if (inView && !raf) raf = requestAnimationFrame(step);
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0].isIntersecting;
        kick();
      },
      { rootMargin: '300px 0px' }
    );
    io.observe(outer);

    const onResize = () => {
      measure();
      layout();
    };
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', onResize);

    angle = getTargetAngle();
    layout();

    return () => {
      clearTimeout(swapTimer);
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', onResize);
    };
  }, [hasRing]);

  const jumpToService = (idx) => {
    const outer = outerRef.current;
    if (!outer) return;
    const top = outer.getBoundingClientRect().top + window.scrollY;
    const span = outer.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: top + (idx / (SERVICES.length - 1)) * span,
      behavior: 'smooth',
    });
  };

  return (
    <section id="runs" className={hasRing ? 'has-ring' : ''}>
      <div className="rg-outer" id="rgOuter" ref={outerRef}>
        <div className="rg-stick">
          <div className="svc-plaque reveal" id="rgPlaque">
            <div className="s-head">
              <h2 data-distort>Everything your marketing runs on</h2>
              <p className="runs-note">Which of these run in parallel depends on your plan.</p>
            </div>

            {!hasRing && (
              <div className="svc-grid run-grid">
                {SERVICES.map((svc, idx) => (
                  <article
                    key={svc.id}
                    className={`svc-card${svc.big ? ' svc-card--big' : ''}`}
                    data-svc
                    onMouseEnter={() => window.__svcTouch && window.__svcTouch(idx)}
                  >
                    <div className="svc-ic">
                      <video
                        ref={(el) => (vidRefs.current[idx] = el)}
                        data-msrc={svc.msrc}
                        className="svc-vid"
                        id={svc.id}
                        src={svc.src}
                        data-alpha={svc.alpha}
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
                        id={svc.canvasId}
                        width="720"
                        height="720"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="svc-body">
                      <h3>{svc.title}</h3>
                      <p>{svc.text}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {hasRing && (
              <div className="rg">
                <div className="rg-glow" />
                <div className="rg-ring" ref={ringRef}>
                  {SERVICES.map((svc, idx) => (
                    <div
                      key={svc.id}
                      className="rg-it"
                      style={{ '--w': `${svc.ringWidth}px` }}
                      onClick={() => jumpToService(idx)}
                      onMouseEnter={() => window.__svcTouch && window.__svcTouch(idx)}
                    >
                      <div className="svc-ic">
                        <video
                          ref={(el) => (ringVidRefs.current[idx] = el)}
                          data-msrc={svc.msrc}
                          className="svc-vid"
                          id={`${svc.id}-ring`}
                          src={svc.src}
                          data-alpha={svc.alpha}
                          muted
                          loop
                          playsInline
                          preload="none"
                          crossOrigin="anonymous"
                          aria-hidden="true"
                        />
                        <canvas
                          ref={(el) => (ringCanvasRefs.current[idx] = el)}
                          className="svc-key"
                          id={`${svc.canvasId}-ring`}
                          width="720"
                          height="720"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="rg-cap">
                  <div className={`sw${captionOut ? ' out' : ''}`}>
                    <h3>{SERVICES[displayIdx]?.title}</h3>
                    <p>{SERVICES[displayIdx]?.text}</p>
                  </div>
                  <div className="rg-dots">
                    {SERVICES.map((_, idx) => (
                      <i key={idx} className={activeIdx === idx ? 'on' : ''} />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
