import { useEffect, useRef, useState } from 'react';
import { NAV_LINKS } from '../../data/siteData';
import BrandLockup from './BrandLockup';

export default function Navbar({ activeSection, onNavigateSection }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navMidRef = useRef(null);
  const dropRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Spring-physics liquid droplet indicator in #navMid
  useEffect(() => {
    const navMid = navMidRef.current;
    const drop = dropRef.current;
    if (!navMid || !drop || window.innerWidth <= 880) return;

    const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    let curX = 0;
    let curW = 0;
    let tgtX = 0;
    let tgtW = 0;
    let vx = 0;
    let vw = 0;
    let raf = 0;
    let shown = false;
    let lastT = 0;

    const render = (vel) => {
      const stretch = Math.min(0.35, Math.abs(vel) / 1600);
      drop.style.transform = `translate3d(${curX.toFixed(1)}px,-50%,0) scale(${1 + stretch},${1 - 0.6 * stretch})`;
      drop.style.width = `${curW.toFixed(1)}px`;
    };

    const step = (now) => {
      const dt = Math.min(0.032, lastT ? (now - lastT) / 1000 : 0.016);
      lastT = now;
      vx += (260 * (tgtX - curX) - 22 * vx) * dt;
      curX += vx * dt;
      vw += (260 * (tgtW - curW) - 22 * vw) * dt;
      curW += vw * dt;
      render(vx);
      if (Math.abs(tgtX - curX) < 0.3 && Math.abs(vx) < 4 && Math.abs(tgtW - curW) < 0.3) {
        curX = tgtX;
        curW = tgtW;
        render(0);
        raf = 0;
        lastT = 0;
        return;
      }
      raf = requestAnimationFrame(step);
    };

    const pointTo = (anchor) => {
      if (!anchor) {
        drop.style.opacity = '0';
        shown = false;
        return;
      }
      const rNav = navMid.getBoundingClientRect();
      const rA = anchor.getBoundingClientRect();
      tgtX = rA.left - rNav.left - 14;
      tgtW = rA.width + 28;
      if (!shown || rm) {
        curX = tgtX;
        curW = tgtW;
        vx = vw = 0;
        shown = true;
        drop.style.opacity = '1';
        render(0);
      } else if (!raf) {
        raf = requestAnimationFrame(step);
      }
    };

    const activeAnchor = () => navMid.querySelector('a.active');
    const onOver = (e) => {
      const a = e.target.closest('a');
      if (a && navMid.contains(a)) pointTo(a);
    };
    const onLeave = () => pointTo(activeAnchor());
    const onResize = () => {
      shown = false;
      pointTo(navMid.matches(':hover') ? null : activeAnchor());
    };

    navMid.addEventListener('pointerover', onOver);
    navMid.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', onResize);

    const timer = setTimeout(() => {
      if (!navMid.matches(':hover')) pointTo(activeAnchor());
    }, 60);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      navMid.removeEventListener('pointerover', onOver);
      navMid.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', onResize);
    };
  }, [activeSection]);

  const handleLink = (e, id) => {
    e.preventDefault();
    setMenuOpen(false);
    onNavigateSection?.(id);
  };

  return (
    <>
      <header className={`nav${scrolled ? ' scrolled pill' : ''}`} id="nav">
        <div className="wrap nav-in">
          <a
            href="#top"
            className="nav-name"
            data-link
            aria-label="Torque Studio"
            onClick={(e) => handleLink(e, 'top')}
          >
            <BrandLockup className="nav-lock" idPrefix="tq" />
          </a>
          <nav className="nav-mid" id="navMid" ref={navMidRef} style={{ position: 'relative' }}>
            <span className="lq-drop" ref={dropRef} aria-hidden="true" />
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                data-link
                className={activeSection === item.id ? 'active' : ''}
                onClick={(e) => handleLink(e, item.id)}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <a
            href="#contact"
            className="nav-cta glass"
            data-link
            onClick={(e) => handleLink(e, 'contact')}
          >
            Get in touch
          </a>
          <button
            className={`burger${menuOpen ? ' open' : ''}`}
            id="burger"
            aria-label="Menu"
            aria-controls="mobile"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>
      <nav className={`mobile${menuOpen ? ' open' : ''}`} id="mobile">
        {NAV_LINKS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            data-mlink
            onClick={(e) => handleLink(e, item.id)}
          >
            {item.label}
          </a>
        ))}
        <a href="#contact" data-mlink onClick={(e) => handleLink(e, 'contact')}>
          Contact
        </a>
      </nav>
    </>
  );
}
