import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import articles from '../data/articles.json';
import CustomCursor from '../components/layout/CustomCursor';

export default function BlogIndexPage() {
  const navigate = useNavigate();
  const keys = Object.keys(articles);
  const featuredKey = keys[0];
  const featured = articles[featuredKey];
  const restKeys = keys.slice(1);

  useEffect(() => {
    document.title = 'Blog · Torque Studio';
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <div className="ap-bg" aria-hidden="true">
        <i className="g1" />
        <i className="g2" />
      </div>
      <div className="ap">
        <div className="pv-bar">
          <Link className="pv-back" to="/#blog" aria-label="Back to the site">
            <span className="pv-back-ar" aria-hidden="true">
              ←
            </span>
            <span className="pv-back-t">Back to the site</span>
          </Link>
          <Link className="pv-cta glass" to="/#contact">
            Get in touch
          </Link>
        </div>

        <main className="bl-page">
          <h1>Blog</h1>
          <p className="bl-sub">Straight answers on what design costs and how to run it well.</p>

          <article
            className="bk"
            tabIndex={0}
            aria-label={`Read article: ${featured.title}`}
            onClick={() => navigate(`/blog/${featuredKey}`)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate(`/blog/${featuredKey}`);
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
                <Link to={`/blog/${featuredKey}`} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
                  <span>{featured.title}</span>
                </Link>
              </h3>
              <p className="bk-dek">{featured.dek}</p>
              <div className="bk-in">
                <b>Inside</b>
                <ol>
                  <li>
                    <Link
                      to={`/blog/${featuredKey}#delivery-apps`}
                      tabIndex={-1}
                      onClick={(e) => e.stopPropagation()}
                    >
                      Are AI product visuals for restaurants good enough for delivery apps?
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={`/blog/${featuredKey}#goes-wrong`}
                      tabIndex={-1}
                      onClick={(e) => e.stopPropagation()}
                    >
                      Where does AI go wrong with food visuals?
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={`/blog/${featuredKey}#eu-rules`}
                      tabIndex={-1}
                      onClick={(e) => e.stopPropagation()}
                    >
                      Do EU rules require labelling AI food images?
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={`/blog/${featuredKey}#workflow`}
                      tabIndex={-1}
                      onClick={(e) => e.stopPropagation()}
                    >
                      What does a good AI food visual workflow look like?
                    </Link>
                  </li>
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
            {restKeys.map((slug) => {
              const art = articles[slug];
              return (
                <article
                  key={slug}
                  className="bk-row"
                  tabIndex={0}
                  aria-label={`Read article: ${art.title}`}
                  onClick={() => navigate(`/blog/${slug}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/blog/${slug}`);
                    }
                  }}
                >
                  <span className="bk-row-img">
                    <img src={art.cover} alt="" width="1600" height="1100" loading="lazy" decoding="async" />
                  </span>
                  <span className="bk-row-txt">
                    <span className="bl-kick">
                      <span className="bl-badge">{art.kicker}</span>
                      <span className="bl-meta">
                        <span>{art.time} min read</span>
                        <span>{art.date}</span>
                      </span>
                    </span>
                    <Link to={`/blog/${slug}`} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
                      {art.title}
                    </Link>
                  </span>
                  <span className="bk-row-go" aria-hidden="true">
                    ↗
                  </span>
                </article>
              );
            })}
          </div>
        </main>
      </div>
      <CustomCursor />
    </>
  );
}
