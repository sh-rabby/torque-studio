import { useCallback, useEffect, useRef, useState } from 'react';
import { PROJECTS, SHARE_PATHS } from '../data/siteData';
import { initLiquidGlass } from '../lib/liquidGlass';
import Preloader from '../components/layout/Preloader';
import BackgroundMesh from '../components/layout/BackgroundMesh';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import CustomCursor from '../components/layout/CustomCursor';
import SoundToggle from '../components/layout/SoundToggle';
import ConsentNotice from '../components/layout/ConsentNotice';
import HeroSection from '../components/home/HeroSection';
import TrustSection from '../components/home/TrustSection';
import WhyUsSection from '../components/home/WhyUsSection';
import HowItWorksSection from '../components/home/HowItWorksSection';
import DeadlinesSection from '../components/home/DeadlinesSection';
import WorkSection from '../components/home/WorkSection';
import ServicesSection from '../components/home/ServicesSection';
import AboutSection from '../components/home/AboutSection';
import ReviewsSection from '../components/home/ReviewsSection';
import PricingSection from '../components/home/PricingSection';
import BlogSection from '../components/home/BlogSection';
import FaqSection from '../components/home/FaqSection';
import ContactSection from '../components/home/ContactSection';
import ProjectDrawer from '../components/overlays/ProjectDrawer';
import ArticleReaderModal from '../components/overlays/ArticleReaderModal';

export default function HomePage({ initialSection = null, initialProjectSlug = null }) {
  const [heroIn, setHeroIn] = useState(false);
  const [activeSection, setActiveSection] = useState('top');
  const [projectIdx, setProjectIdx] = useState(() => {
    if (!initialProjectSlug) return null;
    const i = PROJECTS.findIndex((p) => p.slug === initialProjectSlug);
    return i >= 0 ? i : null;
  });
  const [articleState, setArticleState] = useState({ slug: null, section: null });
  const userInteracted = useRef(false);

  const goToSection = useCallback((id, instant = false) => {
    const el = document.getElementById(id);
    if (!el) return false;
    let targetTop = 0;
    if (id !== 'top') {
      const plaque = el.querySelector(':scope > .about-plaque, :scope > .svc-plaque, :scope > .wrap');
      if (plaque) {
        let node = plaque;
        let offset = 0;
        while (node) {
          offset += node.offsetTop || 0;
          node = node.offsetParent;
        }
        targetTop = offset;
      } else {
        targetTop = el.getBoundingClientRect().top + (window.pageYOffset || 0);
      }
      targetTop = Math.max(0, targetTop - 104);
    }
    window.scrollTo({ top: targetTop, behavior: instant ? 'auto' : 'smooth' });
    return true;
  }, []);

  useEffect(() => {
    window.__goTo = goToSection;
    window.__covered = () => {
      const cl = document.body.classList;
      return document.hidden || cl.contains('pv-open') || cl.contains('pvf-open');
    };
    window.__screenCovered = () => {
      const cl = document.body.classList;
      return document.hidden || cl.contains('pvf-open') || cl.contains('loading');
    };

    const cleanupLgx = initLiquidGlass();

    // Mark user interaction before replacing URL via scroll-spy
    const markUser = () => {
      userInteracted.current = true;
    };
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((ev) =>
      window.addEventListener(ev, markUser, { passive: true, once: true })
    );

    // Section scroll-spy
    const sectionIds = ['top', 'why', 'team', 'work', 'runs', 'about', 'pricing', 'blog', 'faq', 'contact'];
    const spyIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          setActiveSection(id);
          if (userInteracted.current) {
            const cl = document.body.classList;
            if (!cl.contains('pv-open') && !cl.contains('rd-open') && !cl.contains('rd-closing')) {
              const path = SHARE_PATHS[id] || `#${id}`;
              if (window.location.pathname + window.location.hash !== path) {
                try {
                  window.history.replaceState(window.history.state, '', path);
                } catch {}
              }
            }
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) spyIo.observe(el);
    });

    // Reveal animations
    const revIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            entry.target.setAttribute('data-rev', '1');
            revIo.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: '0px 0px -10% 0px' }
    );
    document.querySelectorAll('.reveal').forEach((el) => revIo.observe(el));

    // Liquify text distort on [data-distort]
    const fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    const rm = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    let distortRaf = 0;
    const distortGroups = [];
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
    };

    if (fine && !rm) {
      window.addEventListener('mousemove', onMove, { passive: true });
      document.querySelectorAll('[data-distort]').forEach((el) => {
        if (el.__distorted) return;
        el.__distorted = true;
        const txt = el.textContent;
        el.textContent = '';
        const spans = [];
        txt.split(/(\s+)/).forEach((tok) => {
          if (/^\s+$/.test(tok)) {
            el.appendChild(document.createTextNode(tok));
          } else if (tok) {
            const word = document.createElement('span');
            word.className = 'dw';
            for (const ch of tok) {
              const s = document.createElement('span');
              s.textContent = ch;
              word.appendChild(s);
              spans.push({ el: s, cx: 0, cy: 0, y: 0, sc: 1, on: false });
            }
            el.appendChild(word);
          }
        });
        const grp = { el, spans, hover: false };
        const measure = () => {
          spans.forEach((sp) => {
            const r = sp.el.getBoundingClientRect();
            sp.cx = r.left + r.width / 2 + window.scrollX;
            sp.cy = r.top + r.height / 2 + window.scrollY;
          });
        };
        el.addEventListener('pointerenter', () => {
          measure();
          grp.hover = true;
        });
        el.addEventListener('pointerleave', () => {
          grp.hover = false;
        });
        distortGroups.push(grp);
      });

      const tickDistort = () => {
        distortRaf = requestAnimationFrame(tickDistort);
        if (window.__covered && window.__covered()) return;
        for (const grp of distortGroups) {
          for (const sp of grp.spans) {
            let on = false;
            let v = 0;
            if (grp.hover) {
              const dist = Math.hypot(mx - (sp.cx - window.scrollX), my - (sp.cy - window.scrollY));
              if (dist < 66) {
                on = true;
                v = 1 - dist / 66;
              }
            }
            if (on !== sp.on) {
              sp.on = on;
              sp.el.style.filter = on ? 'url(#liquify)' : 'none';
              sp.el.style.webkitFilter = sp.el.style.filter;
            }
            sp.y += 0.2 * (-9 * v - sp.y);
            sp.sc += 0.2 * (1 + 0.07 * v - sp.sc);
            sp.el.style.transform =
              Math.abs(sp.y) > 0.04 || Math.abs(sp.sc - 1) > 0.003
                ? `translateY(${sp.y.toFixed(2)}px) scale(${sp.sc.toFixed(3)})`
                : '';
          }
        }
      };
      distortRaf = requestAnimationFrame(tickDistort);
    }

    return () => {
      cleanupLgx();
      spyIo.disconnect();
      revIo.disconnect();
      cancelAnimationFrame(distortRaf);
      window.removeEventListener('mousemove', onMove);
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((ev) =>
        window.removeEventListener(ev, markUser)
      );
    };
  }, []);

  const handleLoaderReady = useCallback(() => {
    setTimeout(() => setHeroIn(true), 220);
    setTimeout(() => {
      const hash = (window.location.hash || '').slice(1);
      const sec = initialSection || (hash && document.getElementById(hash) ? hash : null);
      if (sec) goToSection(sec, true);
    }, 80);
  }, [initialSection, goToSection]);

  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Preloader onReady={handleLoaderReady} />
      <BackgroundMesh />
      <main id="main" tabIndex={-1}>
        <Navbar
          activeSection={activeSection}
          onNavigateSection={(id) => {
            if (projectIdx != null) {
              setProjectIdx(null);
              setTimeout(() => goToSection(id), 80);
            } else {
              goToSection(id);
            }
          }}
        />
        <HeroSection heroIn={heroIn} onNavigateSection={goToSection} />
        <TrustSection />
        <WhyUsSection />
        <HowItWorksSection />
        <DeadlinesSection />
        <WorkSection
          onOpenProject={(idx) => setProjectIdx(idx)}
          onNavigateSection={goToSection}
        />
        <ServicesSection />
        <AboutSection />
        <ReviewsSection />
        <PricingSection onNavigateSection={goToSection} />
        <BlogSection
          onOpenArticle={(slug, section) => setArticleState({ slug, section })}
        />
        <FaqSection onNavigateSection={goToSection} />
        <ContactSection />
        <Footer onTop={() => goToSection('top')} />
      </main>

      <ProjectDrawer
        projectIdx={projectIdx}
        onSelectProject={(idx) => setProjectIdx(idx)}
        onClose={(targetSection) => {
          setProjectIdx(null);
          if (targetSection) setTimeout(() => goToSection(targetSection), 80);
        }}
      />

      <ArticleReaderModal
        slug={articleState.slug}
        initialSection={articleState.section}
        onClose={(toContact) => {
          setArticleState({ slug: null, section: null });
          if (toContact) setTimeout(() => goToSection('contact'), 80);
        }}
      />

      <SoundToggle />
      <CustomCursor />
      <ConsentNotice />
    </>
  );
}
