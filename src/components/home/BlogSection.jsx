import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import articles from '../../data/articles.json';

export default function BlogSection({ onOpenArticle }) {
  const bkRef = useRef(null);
  const featured = articles['ai-product-visuals-restaurants'];
  const secondary = articles['design-subscription-for-igaming'];

  useEffect(() => {
    const el = bkRef.current;
    if (!el) return;
    const fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || rm) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let tLit = 0;
    let cLit = 0;
    let raf = 0;
    const lis = [...el.querySelectorAll('.bk-in li')];

    const loop = () => {
      raf = 0;
      cx += 0.12 * (tx - cx);
      cy += 0.12 * (ty - cy);
      cLit += 0.14 * (tLit - cLit);
      el.style.transform = `perspective(1400px) rotateX(${(-5 * cy).toFixed(2)}deg) rotateY(${(6 * cx).toFixed(
        2
      )}deg) translateY(${(-6 * cLit).toFixed(2)}px)`;
      el.style.setProperty('--lit', cLit.toFixed(3));
      if (Math.abs(tx - cx) + Math.abs(ty - cy) + Math.abs(tLit - cLit) > 0.002) {
        raf = requestAnimationFrame(loop);
      } else if (!tLit) {
        el.style.transform = '';
      }
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      tx = px - 0.5;
      ty = py - 0.5;
      tLit = 1;
      el.style.setProperty('--mx', `${(100 * px).toFixed(1)}%`);
      el.style.setProperty('--my', `${(100 * py).toFixed(1)}%`);
      lis.forEach((li) => {
        const lr = li.getBoundingClientRect();
        const dx = e.clientX - (lr.left + 14);
        const dy = e.clientY - (lr.top + lr.height / 2);
        const dist = Math.sqrt(dx * dx * 0.35 + dy * dy);
        li.style.setProperty('--p', Math.max(0, 1 - dist / 150).toFixed(3));
      });
      kick();
    };

    const onLeave = () => {
      tx = 0;
      ty = 0;
      tLit = 0;
      lis.forEach((li) => li.style.setProperty('--p', '0'));
      kick();
    };

    const onDown = () => {
      el.style.transition = 'transform .15s';
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerdown', onDown);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerdown', onDown);
    };
  }, []);

  const insideLinks = [
    { id: 'delivery-apps', text: 'Are AI product visuals for restaurants good enough for delivery apps?' },
    { id: 'goes-wrong', text: 'Where does AI go wrong with food visuals?' },
    { id: 'eu-rules', text: 'Do EU rules require labelling AI food images?' },
    { id: 'workflow', text: 'What does a good AI food visual workflow look like?' },
  ];

  return (
    <section id="blog">
      <div className="svc-plaque reveal">
        <div className="s-head">
          <h2 data-distort>Blog</h2>
          <p>Straight answers on what design costs and how to run it well.</p>
        </div>
        <article
          ref={bkRef}
          className="bk"
          data-article="ai-product-visuals-restaurants"
          tabIndex={0}
          aria-label={`Read article: ${featured.title}`}
          onClick={(e) => {
            const sec = e.target.closest('[data-section]')?.getAttribute('data-section') || null;
            e.preventDefault();
            onOpenArticle?.('ai-product-visuals-restaurants', sec);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenArticle?.('ai-product-visuals-restaurants', null);
            }
          }}
        >
          <i className="plaque-ring" aria-hidden="true">
            <b />
          </i>
          <div className="bk-media">
            <img src={featured.cover} alt="" width="1600" height="1100" loading="lazy" decoding="async" />
          </div>
          <div className="bk-txt">
            <div className="bl-kick">
              <span className="bl-badge">{featured.kicker}</span>
              <span className="bl-meta">
                <span>{featured.time} min read</span>
                <span>{featured.date}</span>
              </span>
            </div>
            <h3>
              <Link
                to="/blog/ai-product-visuals-restaurants"
                data-article="ai-product-visuals-restaurants"
                tabIndex={-1}
              >
                <span>{featured.title}</span>
              </Link>
            </h3>
            <p className="bk-dek">{featured.dek}</p>
            <div className="bk-in">
              <b>Inside</b>
              <ol>
                {insideLinks.map((item) => (
                  <li key={item.id}>
                    <Link
                      to="/blog/ai-product-visuals-restaurants"
                      data-article="ai-product-visuals-restaurants"
                      data-section={item.id}
                      tabIndex={-1}
                    >
                      {item.text}
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
            <div className="bk-go">
              <span className="btn btn-fill">
                Read the article <span className="a">↗</span>
              </span>
            </div>
          </div>
        </article>

        <div className="bk-more">
          <span className="rd-eye">More articles</span>
          <article
            className="bk-row"
            data-article="design-subscription-for-igaming"
            tabIndex={0}
            aria-label={`Read article: ${secondary.title}`}
            onClick={(e) => {
              e.preventDefault();
              onOpenArticle?.('design-subscription-for-igaming', null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenArticle?.('design-subscription-for-igaming', null);
              }
            }}
          >
            <span className="bk-row-img">
              <img src={secondary.cover} alt="" width="1600" height="1100" loading="lazy" decoding="async" />
            </span>
            <span className="bk-row-txt">
              <span className="bl-kick">
                <span className="bl-badge">{secondary.kicker}</span>
                <span className="bl-meta">
                  <span>{secondary.time} min read</span>
                  <span>{secondary.date}</span>
                </span>
              </span>
              <Link to="/blog/design-subscription-for-igaming" data-article="design-subscription-for-igaming" tabIndex={-1}>
                {secondary.title}
              </Link>
            </span>
            <span className="bk-row-go" aria-hidden="true">
              ↗
            </span>
          </article>
          <Link className="btn btn-line bk-all" to="/blog/">
            Open the blog · 7 articles <span className="a">↗</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
