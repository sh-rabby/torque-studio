import { useEffect, useRef, useState } from 'react';
import { PROJECTS } from '../../data/siteData';

export default function ProjectDrawer({ projectIdx, onSelectProject, onClose }) {
  const pvRef = useRef(null);
  const pvcRef = useRef(null);
  const pvcStageRef = useRef(null);
  const pvdPinRef = useRef(null);
  const pvdRef = useRef(null);
  const pvdStripRef = useRef(null);
  const liveViewRef = useRef(null);
  const liveFrameRef = useRef(null);

  const [fullOpen, setFullOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(-1);
  const [pvcDot, setPvcDot] = useState(0);
  const [pvdDot, setPvdDot] = useState(0);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const project = projectIdx != null ? PROJECTS[projectIdx] : null;
  const nextIdx = projectIdx != null ? (projectIdx + 1) % PROJECTS.length : 0;
  const nextProject = PROJECTS[nextIdx];

  useEffect(() => {
    if (project) {
      document.body.classList.add('pv-open');
      setIframeLoaded(false);
      setFullOpen(false);
      setLightboxIdx(-1);
      if (pvRef.current) pvRef.current.scrollTop = 0;
    } else {
      document.body.classList.remove('pv-open');
    }
    return () => {
      document.body.classList.remove('pv-open', 'pvf-open', 'pvl-open');
    };
  }, [project]);

  useEffect(() => {
    document.body.classList.toggle('pvf-open', fullOpen);
  }, [fullOpen]);

  useEffect(() => {
    document.body.classList.toggle('pvl-open', lightboxIdx >= 0);
  }, [lightboxIdx]);

  // Escape key handling
  useEffect(() => {
    if (!project) return;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (lightboxIdx >= 0) {
        setLightboxIdx(-1);
      } else if (fullOpen) {
        setFullOpen(false);
      } else {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, fullOpen, lightboxIdx, onClose]);

  // Scale iframe preview on desktop
  useEffect(() => {
    if (!project) return;
    const fit = () => {
      const view = liveViewRef.current;
      const frame = liveFrameRef.current;
      if (!view || !frame || window.innerWidth <= 700) return;
      const w = view.clientWidth;
      if (!w) return;
      const targetW = Math.round(Math.max(1280, Math.min(1600, w / 0.62)));
      frame.style.width = `${targetW}px`;
      frame.style.height = `${Math.round((9 * targetW) / 16)}px`;
      view.style.setProperty('--k', (w / targetW).toFixed(5));
    };
    fit();
    const t = setTimeout(fit, 300);
    window.addEventListener('resize', fit);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', fit);
    };
  }, [project]);

  // 3D Poster Carousel (#pvc) scroll-driven or mobile swipe
  useEffect(() => {
    if (!project || !project.carousel?.length) return;
    const pv = pvRef.current;
    const pvc = pvcRef.current;
    const stage = pvcStageRef.current;
    if (!pv || !pvc || !stage) return;

    const slides = [...stage.querySelectorAll('.pvc-slide')];
    const count = slides.length;
    const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let pos = 0;
    let target = 0;
    let raf = 0;
    let curDot = -1;

    const mobile = window.innerWidth <= 880;
    if (mobile) {
      pvc.classList.add('pvc--swipe');
      pvc.style.height = '';
      slides.forEach((s) => {
        s.style.transform = '';
        s.style.opacity = '';
        s.style.filter = '';
        s.style.zIndex = '';
        s.classList.add('on');
        s.classList.remove('back');
      });
      const onStageScroll = () => {
        const cx = stage.scrollLeft + stage.clientWidth / 2;
        let best = 0;
        let bestD = 1e9;
        slides.forEach((s, i) => {
          const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - cx);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        });
        if (best !== curDot) {
          curDot = best;
          setPvcDot(best);
        }
      };
      stage.addEventListener('scroll', onStageScroll, { passive: true });
      return () => stage.removeEventListener('scroll', onStageScroll);
    }

    pvc.classList.remove('pvc--swipe');
    pvc.style.height = `${100 + count * 62}vh`;

    const layout = (v) => {
      for (let i = 0; i < count; i++) {
        const sl = slides[i];
        const d = i - v;
        const ad = Math.abs(d);
        const cd = Math.min(ad, 3);
        const tx = 84 * d;
        const ry = Math.max(-28, Math.min(28, -20 * d));
        const tz = -260 * cd;
        const sc = 1 - 0.14 * cd;
        const op = Math.max(0, 1 - 0.45 * cd);
        sl.style.transform = `translate3d(-50%,-50%,0) translateX(${tx.toFixed(2)}%) translateZ(${tz.toFixed(
          1
        )}px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        sl.style.opacity = op.toFixed(3);
        sl.style.zIndex = String(200 - Math.round(10 * ad));
        sl.classList.toggle('on', ad < 0.5);
        sl.classList.toggle('back', ad >= 0.5);
      }
      const rounded = Math.max(0, Math.min(count - 1, Math.round(v)));
      if (rounded !== curDot) {
        const moved = curDot >= 0 && rounded !== curDot;
        curDot = rounded;
        setPvcDot(rounded);
        if (moved && window.__swipe) window.__swipe();
      }
    };

    const step = () => {
      raf = 0;
      pos += 0.3 * (target - pos);
      if (Math.abs(target - pos) < 0.002) pos = target;
      layout(pos);
      if (Math.abs(target - pos) > 0.001) raf = requestAnimationFrame(step);
    };

    const onScroll = () => {
      const r = pvc.getBoundingClientRect();
      const span = pvc.offsetHeight - window.innerHeight;
      const scrolled = Math.min(Math.max(-r.top, 0), span);
      target = (span > 0 ? scrolled / span : 0) * (count - 1);
      if (rm) {
        pos = target;
        layout(pos);
      } else if (!raf) {
        raf = requestAnimationFrame(step);
      }
    };

    layout(0);
    onScroll();
    pv.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      pv.removeEventListener('scroll', onScroll);
    };
  }, [project]);

  // Deck Strip (#pvd) horizontal scroll
  useEffect(() => {
    if (!project || !project.deck?.length) return;
    const pv = pvRef.current;
    const pin = pvdPinRef.current;
    const strip = pvdStripRef.current;
    if (!pv || !pin || !strip) return;

    const items = [...strip.querySelectorAll('.pvd-item')];
    const count = items.length;
    const mobile = window.innerWidth <= 880;
    if (mobile) {
      pin.style.height = '';
      strip.style.transform = '';
      return;
    }

    const computeScroll = () => {
      const maxX = Math.max(0, strip.scrollWidth - strip.parentElement.clientWidth);
      pin.style.height = `${Math.max(window.innerHeight * 1.4, window.innerHeight + maxX * 1.1)}px`;
      const r = pin.getBoundingClientRect();
      const span = pin.offsetHeight - window.innerHeight;
      const t = span > 0 ? Math.min(Math.max(-r.top, 0), span) / span : 0;
      strip.style.transform = `translate3d(${(-t * maxX).toFixed(1)}px,0,0)`;
      setPvdDot(Math.min(count - 1, Math.round(t * (count - 1))));
    };

    computeScroll();
    pv.addEventListener('scroll', computeScroll, { passive: true });
    window.addEventListener('resize', computeScroll);
    return () => {
      pv.removeEventListener('scroll', computeScroll);
      window.removeEventListener('resize', computeScroll);
    };
  }, [project]);

  if (!project) {
    return <div id="project" className="pv" aria-hidden="true" />;
  }

  return (
    <>
      <div
        id="project"
        ref={pvRef}
        className="pv"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={project.title}
        aria-hidden="false"
      >
        <div className="pv-anim">
          <div className="pv-bar">
            <a
              className="pv-back"
              id="pvBack"
              href="#work"
              data-link
              aria-label="Back to work"
              onClick={(e) => {
                e.preventDefault();
                onClose?.();
              }}
            >
              <span className="pv-back-ar" aria-hidden="true">
                ←
              </span>
              <span className="pv-back-t">Back to work</span>
            </a>
            <a
              className="pv-cta glass"
              id="pvContact"
              href="#contact"
              data-link
              onClick={(e) => {
                e.preventDefault();
                onClose?.('contact');
              }}
            >
              Get in touch
            </a>
          </div>

          <div className="pv-wrap">
            <h2 className="pv-title" data-distort>
              {project.title}
            </h2>
            <div className="pv-tag">{project.tag}</div>
            {project.scope && <div className="pv-scope">{project.scope}</div>}

            <div className="pv-live-pin">
              <div className="pv-live-sticky">
                <div className="pv-live-head">
                  <span className="pv-live-hint">
                    <i />
                    <span className="a">Interactive preview · explore below</span>
                  </span>
                  <button
                    className="pv-live-skip"
                    id="pvSkip"
                    type="button"
                    onClick={() => {
                      const body = pvRef.current?.querySelector('.pv-body');
                      if (body && pvRef.current) {
                        pvRef.current.scrollTo({
                          top: body.getBoundingClientRect().top + pvRef.current.scrollTop - 28,
                          behavior: 'smooth',
                        });
                      }
                    }}
                  >
                    Continue below<span aria-hidden="true">↓</span>
                  </button>
                </div>

                <div className={`pv-live${window.innerWidth > 700 ? ' scaled' : ''}`}>
                  <div className="pv-live-bar">
                    <span className="pv-live-dots">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="pv-live-url">{project.siteUrl || `${project.slug}.com`}</span>
                  </div>
                  <div className="pv-live-view" ref={liveViewRef}>
                    {project.poster && !iframeLoaded && (
                      <img className="pv-live-poster" src={project.poster} alt="" draggable="false" />
                    )}
                    <iframe
                      ref={liveFrameRef}
                      className="pv-live-frame"
                      id="pvLiveFrame"
                      src={project.site}
                      title={`${project.name} live site`}
                      onLoad={() => setIframeLoaded(true)}
                    />
                  </div>
                </div>

                <div className="pv-live-foot">
                  <button
                    className="pv-live-full glass"
                    id="pvOpenFull"
                    type="button"
                    onClick={() => setFullOpen(true)}
                  >
                    <svg viewBox="0 0 20 20">
                      <path d="M3 8V3h5M17 12v5h-5M3 12v5h5M17 8V3h-5" />
                    </svg>
                    Open full screen
                  </button>
                </div>
              </div>
            </div>

            <div className="pv-body">
              <div className="pv-prose">
                {project.desc.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>

            {project.carousel && (
              <section className="pvc" id="pvc" ref={pvcRef}>
                <div className="pvc-sticky glass">
                  <div className="pvc-head">
                    <span className="pvc-eye">{project.carouselEye || 'Poster series'}</span>
                  </div>
                  <div
                    className="pvc-stage"
                    id="pvcStage"
                    ref={pvcStageRef}
                    tabIndex={0}
                    role="group"
                    aria-label={`${project.carouselEye || 'Posters'}, arrow keys to browse`}
                  >
                    {project.carousel.map((item) => (
                      <figure key={item.src} className="pvc-slide">
                        <img src={item.src} alt={item.name} draggable="false" />
                      </figure>
                    ))}
                  </div>
                  <div className="pvc-dots" id="pvcDots">
                    {project.carousel.map((_, i) => (
                      <b key={i} className={pvcDot === i ? 'on' : ''} />
                    ))}
                  </div>
                  <div className="pvc-hint">
                    {window.innerWidth <= 880 ? 'Swipe to browse' : 'Scroll to browse'}
                  </div>
                </div>
              </section>
            )}

            {project.deck && (
              <div className="pvd-pin" id="pvdPin" ref={pvdPinRef}>
                <section className="pvd glass" id="pvd" ref={pvdRef}>
                  <div className="pvd-head">
                    <span className="pvd-eye">{project.deckEye || 'Deck'}</span>
                    <span className="pvd-hint">
                      <i />
                      Scroll to browse · click to open
                    </span>
                  </div>
                  <div className="pvd-strip" id="pvdStrip" ref={pvdStripRef}>
                    {project.deck.map((slide, idx) => (
                      <figure
                        key={slide.src}
                        className="pvd-item"
                        tabIndex={0}
                        role="button"
                        aria-label={slide.name}
                        onClick={() => setLightboxIdx(idx)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setLightboxIdx(idx);
                          }
                        }}
                      >
                        <div className="pvd-ph">
                          <img src={slide.src} alt={slide.name} draggable="false" />
                          <span className="pvd-zoom glass">
                            <svg viewBox="0 0 20 20">
                              <path d="M3 8V3h5M17 12v5h-5" />
                            </svg>
                          </span>
                        </div>
                      </figure>
                    ))}
                  </div>
                  <div className="pvc-dots pvd-dots" id="pvdDots">
                    {project.deck.map((_, i) => (
                      <b key={i} className={pvdDot === i ? 'on' : ''} />
                    ))}
                  </div>
                </section>
              </div>
            )}

            <a
              className="pv-next"
              id="pvNext"
              href={`#${nextProject.slug}`}
              data-link
              onClick={(e) => {
                e.preventDefault();
                if (window.__chime) window.__chime();
                onSelectProject?.(nextIdx);
              }}
            >
              <span className="pv-next-lab">Next project</span>
              <span className="pv-next-pill glass">
                <span className="pv-next-nm">{nextProject.name}</span>
                <span className="pv-next-ar" aria-hidden="true">
                  →
                </span>
              </span>
            </a>
          </div>
        </div>
      </div>

      {/* Fullscreen concept site modal */}
      {fullOpen && (
        <div className="pvf open" id="pvf" role="dialog" aria-modal="true" aria-label={`${project.name} full screen`}>
          <div className="pvf-bar">
            <span className="pvf-url">{project.siteUrl}</span>
            <button type="button" className="pvf-close glass" onClick={() => setFullOpen(false)}>
              Close ✕
            </button>
          </div>
          <iframe className="pvf-frame" src={project.site} title={`${project.name} full screen`} />
        </div>
      )}

      {/* Deck Lightbox modal */}
      {lightboxIdx >= 0 && project.deck && (
        <div className="pvl open" id="pvl" role="dialog" aria-modal="true" aria-label="Deck slide">
          <div className="pvl-top">
            <span>
              {project.deck[lightboxIdx]?.name} ({lightboxIdx + 1} / {project.deck.length})
            </span>
            <button type="button" className="pvl-btn glass" onClick={() => setLightboxIdx(-1)}>
              Close ✕
            </button>
          </div>
          <div className="pvl-stage" onClick={() => setLightboxIdx(-1)}>
            <img
              src={project.deck[lightboxIdx]?.src}
              alt={project.deck[lightboxIdx]?.name}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          <div className="pvl-nav">
            <button
              type="button"
              className="pvl-btn glass"
              onClick={() => setLightboxIdx((lightboxIdx - 1 + project.deck.length) % project.deck.length)}
            >
              ← Prev
            </button>
            <button
              type="button"
              className="pvl-btn glass"
              onClick={() => setLightboxIdx((lightboxIdx + 1) % project.deck.length)}
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </>
  );
}
