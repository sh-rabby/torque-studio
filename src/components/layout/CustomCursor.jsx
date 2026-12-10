import { useEffect, useRef } from 'react';

export default function CustomCursor() {
  const starRef = useRef(null);

  useEffect(() => {
    const fine = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    if (!fine || window.innerWidth <= 880 || 'ontouchstart' in window) return;

    const star = starRef.current;
    if (!star) return;

    document.body.classList.add('cstar-on');
    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let cx = tx;
    let cy = ty;
    let raf = 0;

    const onMove = (e) => {
      tx = e.clientX;
      ty = e.clientY;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    const ease = rm ? 1 : 0.5;

    const tick = () => {
      cx += (tx - cx) * ease;
      cy += (ty - cy) * ease;
      star.style.transform = `translate(${cx}px,${cy}px)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      document.body.classList.remove('cstar-on');
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="cstar" id="cstar" ref={starRef} aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path
          d="M12 0C13.1 8 16 10.9 24 12C16 13.1 13.1 16 12 24C10.9 16 8 13.1 0 12C8 10.9 10.9 8 12 0Z"
          fill="#ffe7c9"
        />
      </svg>
    </div>
  );
}
