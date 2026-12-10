import { useEffect, useRef, useState } from 'react';
import { FOUNDERS } from '../../data/siteData';
import { attachBustChroma } from '../../lib/chromaKey';

function RoleItem({ role }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`xp${open ? ' open' : ''}`}>
      <div className="xp-h">
        <h4>{role.title}</h4>
        <span className="xp-co">{role.company}</span>
      </div>
      <span className="xp-when">{role.when}</span>
      <button
        className="xp-more"
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          if (window.__tick) window.__tick();
        }}
      >
        <span className="xp-more-t">{open ? 'Less' : 'Details'}</span>
        <span className="xp-more-ic" aria-hidden="true" />
      </button>
      <div className="xp-a">
        <div className="xp-in">
          <p className="xp-sum">{role.summary}</p>
        </div>
      </div>
    </div>
  );
}

export default function AboutSection() {
  const plaqueRef = useRef(null);
  const morphRef = useRef(null);
  const handleRef = useRef(null);
  const fillRef = useRef(null);
  const padRef = useRef(null);
  const vid1Ref = useRef(null);
  const canvas1Ref = useRef(null);
  const vid2Ref = useRef(null);
  const canvas2Ref = useRef(null);

  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 880);
  const [mobilePavloOpen, setMobilePavloOpen] = useState(false);
  const [mobileAnastasiiaOpen, setMobileAnastasiiaOpen] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width:880px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const c1 = attachBustChroma(vid1Ref.current, canvas1Ref.current, FOUNDERS.pavlo.mvideo);
    const c2 = attachBustChroma(vid2Ref.current, canvas2Ref.current, FOUNDERS.anastasiia.mvideo);
    return () => {
      c1();
      c2();
    };
  }, []);

  // Draggable slider physics matching SCRIPT 3
  useEffect(() => {
    if (isMobile) return;
    const morph = morphRef.current;
    const handle = handleRef.current;
    const fill = fillRef.current;
    if (!morph || !handle || !fill) return;

    const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm) {
      setOpen(true);
      return;
    }

    let dragging = false;
    let dragged = false;
    let maxTravel = 1;
    let curPos = 0;
    let offset = 0;
    let handleWidth = 60;
    let prevClientX = 0;
    let prevTime = 0;
    let velocity = 0;

    const measure = () => {
      handleWidth = handle.offsetWidth || 60;
      maxTravel = Math.max(1, morph.clientWidth - handleWidth - 18);
    };

    const setRatio = (r) => {
      const cl = Math.max(0, Math.min(1, r));
      handle.style.left = `${9 + cl * maxTravel}px`;
      fill.style.width = `${9 + cl * maxTravel + handleWidth}px`;
    };

    const getX = (e) => (e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX);

    const onDown = (e) => {
      if (open) return;
      dragging = true;
      dragged = false;
      if (window.__slideStart) window.__slideStart();
      measure();
      handle.style.transition = 'none';
      const x = getX(e);
      offset = x - curPos;
      prevClientX = x;
      prevTime = performance.now();
      velocity = 0;
    };

    const onMove = (e) => {
      if (!dragging) return;
      const x = getX(e);
      curPos = Math.max(0, Math.min(maxTravel, x - offset));
      if (curPos > 6) dragged = true;
      setRatio(curPos / maxTravel);
      const now = performance.now();
      const dt = now - prevTime;
      if (dt > 0) velocity = (x - prevClientX) / dt;
      prevClientX = x;
      prevTime = now;
      if (window.__slideMove) window.__slideMove(curPos / maxTravel, velocity);
    };

    const triggerOpen = () => {
      if (window.__chime) window.__chime();
      setOpen(true);
    };

    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      if (window.__slideEnd) window.__slideEnd();
      const ratio = curPos / maxTravel;
      if (ratio >= 0.35 || velocity > 0.4) {
        const ms = Math.max(200, Math.min(650, 760 * (1 - ratio) - 260 * velocity));
        handle.style.transition = `left ${ms.toFixed(0)}ms var(--e)`;
        curPos = maxTravel;
        setRatio(1);
        setTimeout(triggerOpen, ms);
      } else {
        handle.style.transition = 'left .42s var(--e)';
        curPos = 0;
        setRatio(0);
      }
    };

    const onMorphClick = () => {
      if (dragged || open) return;
      measure();
      handle.style.transition = 'left .42s var(--e)';
      curPos = maxTravel;
      setRatio(1);
      setTimeout(triggerOpen, 300);
    };

    const onHandleKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        measure();
        handle.style.transition = 'left .4s var(--e)';
        curPos = maxTravel;
        setRatio(1);
        setTimeout(triggerOpen, 240);
      }
    };

    const onResize = () => {
      if (!open) {
        measure();
        setRatio(curPos / maxTravel);
      }
    };

    measure();
    setRatio(open ? 1 : 0);

    handle.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    handle.addEventListener('touchstart', onDown, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
    handle.addEventListener('keydown', onHandleKey);
    morph.addEventListener('click', onMorphClick);
    window.addEventListener('resize', onResize);

    return () => {
      handle.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      handle.removeEventListener('touchstart', onDown);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
      handle.removeEventListener('keydown', onHandleKey);
      morph.removeEventListener('click', onMorphClick);
      window.removeEventListener('resize', onResize);
    };
  }, [isMobile, open]);

  const handleClose = () => {
    if (window.__chimeClose) window.__chimeClose();
    setOpen(false);
    if (handleRef.current && fillRef.current) {
      handleRef.current.style.transition = 'left .42s var(--e)';
      handleRef.current.style.left = '9px';
      fillRef.current.style.width = `${9 + (handleRef.current.offsetWidth || 60)}px`;
    }
  };

  return (
    <section className="section" id="about">
      <div className="reveal">
      <div className={`about-plaque${open ? ' open' : ''}`} ref={plaqueRef}>
        <i className="plaque-ring" aria-hidden="true">
          <b />
        </i>
        <button
          className="resume-close"
          id="resumeClose"
          type="button"
          aria-label="Collapse résumé"
          onClick={handleClose}
        >
          Close <span className="a">↑</span>
        </button>
        <div className="about-bar">
          <h2 className="about-h" data-distort>
            About us
          </h2>
        </div>

        <div className="duo duo-intro">
          <div className="duo-col duo-me">
            <div className="resume-top">
              <div className="resume-id">
                <h3 className="resume-name">{FOUNDERS.pavlo.name}</h3>
                <p className="resume-role">{FOUNDERS.pavlo.role}</p>
                <p className="resume-lead">{FOUNDERS.pavlo.lead}</p>
              </div>
              <div className="resume-bust" id="resumeBust" aria-hidden="true">
                <video
                  ref={vid1Ref}
                  data-msrc={FOUNDERS.pavlo.mvideo}
                  id={FOUNDERS.pavlo.vidId}
                  src={FOUNDERS.pavlo.video}
                  muted
                  loop
                  playsInline
                  preload="none"
                  crossOrigin="anonymous"
                  onLoadedData={(e) => {
                    e.currentTarget.playbackRate = 1.6;
                  }}
                  aria-hidden="true"
                />
                <canvas ref={canvas1Ref} className="bustkey" id={FOUNDERS.pavlo.canvasId} width="640" height="640" />
              </div>
            </div>
            {isMobile && (
              <>
                <button
                  type="button"
                  className="about-open xp-open"
                  aria-expanded={mobilePavloOpen}
                  onClick={() => {
                    const next = !mobilePavloOpen;
                    setMobilePavloOpen(next);
                    if (next) window.__chime && window.__chime();
                    else window.__chimeClose && window.__chimeClose();
                  }}
                >
                  {mobilePavloOpen ? 'Hide résumé ' : 'Full résumé '}
                  <span className="a">{mobilePavloOpen ? '↑' : '↓'}</span>
                </button>
                <div className={`xp-pad${mobilePavloOpen ? ' open' : ''}`} style={{ height: mobilePavloOpen ? 'auto' : 0 }}>
                  <div className="resume-exp">
                    {FOUNDERS.pavlo.roles.map((r) => (
                      <RoleItem key={r.title + r.when} role={r} />
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="duo-line" aria-hidden="true" />

          <div className="duo-col duo-her">
            <div className="resume-top">
              <div className="resume-id">
                <h3 className="resume-name">{FOUNDERS.anastasiia.name}</h3>
                <p className="resume-role">{FOUNDERS.anastasiia.role}</p>
                <p className="resume-lead">{FOUNDERS.anastasiia.lead}</p>
              </div>
              <div className="resume-bust" id="resumeBust2" aria-hidden="true">
                <video
                  ref={vid2Ref}
                  data-msrc={FOUNDERS.anastasiia.mvideo}
                  id={FOUNDERS.anastasiia.vidId}
                  src={FOUNDERS.anastasiia.video}
                  muted
                  loop
                  playsInline
                  preload="none"
                  crossOrigin="anonymous"
                  onLoadedData={(e) => {
                    e.currentTarget.playbackRate = 1.6;
                  }}
                  aria-hidden="true"
                />
                <canvas ref={canvas2Ref} className="bustkey" id={FOUNDERS.anastasiia.canvasId} width="640" height="640" />
              </div>
            </div>
            {isMobile && (
              <>
                <button
                  type="button"
                  className="about-open xp-open"
                  aria-expanded={mobileAnastasiiaOpen}
                  onClick={() => {
                    const next = !mobileAnastasiiaOpen;
                    setMobileAnastasiiaOpen(next);
                    if (next) window.__chime && window.__chime();
                    else window.__chimeClose && window.__chimeClose();
                  }}
                >
                  {mobileAnastasiiaOpen ? 'Hide résumé ' : 'Full résumé '}
                  <span className="a">{mobileAnastasiiaOpen ? '↑' : '↓'}</span>
                </button>
                <div
                  className={`xp-pad${mobileAnastasiiaOpen ? ' open' : ''}`}
                  style={{ height: mobileAnastasiiaOpen ? 'auto' : 0 }}
                >
                  <div className="resume-exp">
                    {FOUNDERS.anastasiia.roles.map((r) => (
                      <RoleItem key={r.title + r.when} role={r} />
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {!isMobile && (
          <div className="about-bar about-bar--xp">
            <div className="morph" id="morph" ref={morphRef} aria-label="About us" style={open ? { height: 0 } : undefined}>
              <div className="slider-ui" id="sliderUI">
                <div className="slider-fill" id="sFill" ref={fillRef} />
                <span className="slider-label">Tap or slide to open · Full résumés</span>
                <button
                  className="slider-handle"
                  id="sHandle"
                  ref={handleRef}
                  type="button"
                  aria-label="Tap or slide to open the full résumés"
                >
                  →
                </button>
              </div>
            </div>
            <button
              className="about-open"
              id="aboutOpen"
              type="button"
              aria-expanded={open}
              aria-controls="resumePad"
              onClick={() => {
                if (window.__chime) window.__chime();
                setOpen(true);
              }}
            >
              Full résumés <span className="a">↓</span>
            </button>
          </div>
        )}

        <div
          className="resume-pad"
          id="resumePad"
          ref={padRef}
          style={!isMobile ? { height: open ? 'auto' : 0 } : { display: 'none' }}
        >
          <div className="duo">
            <div className="duo-col duo-me">
              <div className="resume-exp">
                {FOUNDERS.pavlo.roles.map((r) => (
                  <RoleItem key={r.title + r.when} role={r} />
                ))}
              </div>
            </div>
            <div className="duo-line" aria-hidden="true" />
            <div className="duo-col duo-her">
              <div className="resume-exp">
                {FOUNDERS.anastasiia.roles.map((r) => (
                  <RoleItem key={r.title + r.when} role={r} />
                ))}
              </div>
            </div>
          </div>
          <div className="duo-why">
            <h4>Why the two of us</h4>
            <p>
              A great designer alone is a freelancer. A great designer with someone running the process is a studio you
              can rely on. Pavlo owns every design decision. Anastasiia makes sure it arrives on time, every time. As we
              grow, every designer works inside the same system – and every piece passes Pavlo’s review.
            </p>
          </div>
        </div>

        {isMobile && (
          <div className="duo-why duo-why--m">
            <h4>Why the two of us</h4>
            <p>
              A great designer alone is a freelancer. A great designer with someone running the process is a studio you
              can rely on. Pavlo owns every design decision. Anastasiia makes sure it arrives on time, every time. As we
              grow, every designer works inside the same system – and every piece passes Pavlo’s review.
            </p>
          </div>
        )}
      </div>
      </div>
    </section>
  );
}
