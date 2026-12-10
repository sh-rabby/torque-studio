import { useEffect, useRef, useState } from 'react';
import { WHY_SLIDES } from '../../data/siteData';
import { attachServiceVideo } from '../../lib/chromaKey';

export default function WhyUsSection() {
  const secRef = useRef(null);
  const stageRef = useRef(null);
  const vidRefs = useRef([]);
  const canvasRefs = useRef([]);
  const [activeDot, setActiveDot] = useState(0);

  useEffect(() => {
    const cleanups = WHY_SLIDES.map((s, idx) =>
      attachServiceVideo(vidRefs.current[idx], canvasRefs.current[idx], {
        chroma: true,
        msrc: s.msrc,
      })
    );
    return () => cleanups.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    const sec = secRef.current;
    const stage = stageRef.current;
    if (!sec || !stage) return;

    const slides = [...stage.querySelectorAll('.why-slide')];
    const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    const count = slides.length;
    let cur = -1;
    let pos = 0;
    let target = 0;
    let raf = 0;

    const layout = (val) => {
      if (window.matchMedia('(min-width:901px)').matches && !rm) {
        for (let i = 0; i < count; i++) {
          const sl = slides[i];
          const d = i - val;
          const ad = Math.abs(d);
          const cd = Math.min(ad, 3);
          const tx = 86 * d;
          const ry = Math.max(-26, Math.min(26, -19 * d));
          const tz = -260 * cd;
          const sc = 1 - 0.13 * cd;
          const op = Math.max(0, 1 - 0.5 * cd);
          sl.style.transform = `translate3d(-50%,-50%,0) translateX(${tx.toFixed(2)}%) translateZ(${tz.toFixed(
            1
          )}px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
          sl.style.opacity = op.toFixed(3);
          sl.style.zIndex = String(200 - Math.round(10 * ad));
          sl.style.setProperty('--dim', Math.min(0.5, 0.24 * cd).toFixed(3));
          sl.classList.toggle('on', ad < 0.5);
          sl.classList.toggle('back', ad >= 0.5);
        }
        const rounded = Math.max(0, Math.min(count - 1, Math.round(val)));
        if (rounded !== cur) {
          const moved = cur >= 0 && rounded !== cur;
          cur = rounded;
          setActiveDot(rounded);
          if (moved && window.__whyStep) window.__whyStep();
        }
      } else {
        slides.forEach((sl) => {
          sl.style.transform = '';
          sl.style.opacity = '';
          sl.style.filter = '';
          sl.style.removeProperty('--dim');
          sl.classList.add('on');
          sl.classList.remove('back');
        });
      }
    };

    const tick = () => {
      raf = 0;
      pos += 0.3 * (target - pos);
      if (Math.abs(target - pos) < 0.002) pos = target;
      layout(pos);
      if (Math.abs(target - pos) > 0.001) raf = requestAnimationFrame(tick);
    };

    const updateTarget = () => {
      const r = sec.getBoundingClientRect();
      const span = sec.offsetHeight - window.innerHeight;
      const scrolled = Math.min(Math.max(-r.top, 0), span);
      target = (span > 0 ? scrolled / span : 0) * (count - 1);
      if (!raf) raf = requestAnimationFrame(tick);
    };

    layout(0);
    updateTarget();
    window.addEventListener('scroll', updateTarget, { passive: true });
    window.addEventListener('resize', updateTarget);

    const onKey = (e) => {
      const dir =
        e.key === 'ArrowRight' || e.key === 'ArrowDown'
          ? 1
          : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? -1
          : 0;
      if (dir) {
        e.preventDefault();
        window.scrollTo({
          top: (window.pageYOffset || 0) + dir * window.innerHeight * 0.26,
          behavior: rm ? 'auto' : 'smooth',
        });
      }
    };
    stage.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', updateTarget);
      window.removeEventListener('resize', updateTarget);
      stage.removeEventListener('keydown', onKey);
    };
  }, []);

  const jumpToSlide = (idx) => {
    const sec = secRef.current;
    if (!sec) return;
    const span = sec.offsetHeight - window.innerHeight;
    const top = sec.getBoundingClientRect().top + (window.pageYOffset || 0);
    window.scrollTo({
      top: Math.round(top + span * (idx / (WHY_SLIDES.length - 1 || 1))),
      behavior: 'smooth',
    });
  };

  return (
    <section id="why" ref={secRef}>
      <div className="why-sticky">
        <div className="wrap">
          <div className="why-grid">
            <div className="why-copy">
              <div className="s-head reveal">
                <h2 data-distort>You need design every week. Not a hiring process.</h2>
              </div>
              <p className="why-line reveal" data-d="1">
                One subscription instead: a senior designer, a production engine and an operations lead who keeps every
                deadline.
              </p>
            </div>
            <div className="why-right reveal" data-d="2">
              <div
                className="why-stage"
                id="whyStage"
                ref={stageRef}
                tabIndex={0}
                role="group"
                aria-label="Why not the usual options, arrow keys to browse"
              >
                {WHY_SLIDES.map((s, idx) => (
                  <article key={s.id} className="why-slide glass">
                    <div className="svc-ic why-ic">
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
                    <div className="why-body">
                      <h3>{s.title}</h3>
                      <p>
                        <b>{s.boldLead}</b> {s.text}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
              <div className="pvc-dots" id="whyDots">
                {WHY_SLIDES.map((_, idx) => (
                  <b
                    key={idx}
                    className={activeDot === idx ? 'on' : ''}
                    role="button"
                    tabIndex={0}
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => jumpToSlide(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        jumpToSlide(idx);
                      }
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
