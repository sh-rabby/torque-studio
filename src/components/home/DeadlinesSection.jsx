import { useEffect, useRef, useState } from 'react';
import { DEADLINE_POINTS, QUEUE_BACKLOG_ITEMS, QUEUE_INITIAL_ITEMS } from '../../data/siteData';

function addWorkingDays(days) {
  const d = new Date();
  let left = days;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) left--;
  }
  return d;
}

function formatShortDate(d) {
  try {
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  } catch {
    return d.toDateString().slice(0, 10);
  }
}

export default function DeadlinesSection() {
  const boardRef = useRef(null);
  const listRef = useRef(null);
  const [step, setStep] = useState(0);
  const [autoMode, setAutoMode] = useState(false);
  const [rows, setRows] = useState(() =>
    QUEUE_INITIAL_ITEMS.map((item, i) => ({
      id: i + 1,
      title: item.title,
      due: item.days ? formatShortDate(addWorkingDays(item.days)) : 'today',
      p: item.progress,
      st: item.status,
      leaving: false,
      entering: false,
    }))
  );
  const nextId = useRef(5);
  const backlogIdx = useRef(1);
  const pauseUntil = useRef(0);
  const inView = useRef(false);
  const [rowHeight, setRowHeight] = useState(() => (window.innerWidth <= 880 ? 69 : 74));

  useEffect(() => {
    const onResize = () => setRowHeight(window.innerWidth <= 880 ? 69 : 74);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (rm) return;

    let timer = 0;
    const advance = () => {
      clearTimeout(timer);
      if (!inView.current || document.hidden) return;
      if (Date.now() < pauseUntil.current) {
        timer = setTimeout(advance, 500);
        return;
      }
      setAutoMode(true);
      setStep((prev) => {
        const next = (prev + 1) % 4;
        if (next === 0) {
          setRows((curr) => {
            if (curr.length >= 4) return curr;
            const [title, days] = QUEUE_BACKLOG_ITEMS[backlogIdx.current++ % QUEUE_BACKLOG_ITEMS.length];
            return [
              ...curr,
              {
                id: nextId.current++,
                title,
                due: days ? formatShortDate(addWorkingDays(days)) : 'today',
                p: 0,
                st: 'queue',
                leaving: false,
                entering: true,
              },
            ];
          });
          setTimeout(() => {
            setRows((curr) => curr.map((r) => ({ ...r, entering: false })));
          }, 50);
        } else if (next === 1) {
          setRows((curr) =>
            curr.map((r) => (r.st === 'prog' ? { ...r, p: Math.min(92, r.p + 22) } : r))
          );
        } else if (next === 2) {
          setRows((curr) => {
            if (!curr.length) return curr;
            const firstId = curr[0].id;
            const updated = curr.map((r) => (r.id === firstId ? { ...r, st: 'done', p: 100 } : r));
            setTimeout(() => {
              setRows((c2) => c2.map((r) => (r.id === firstId ? { ...r, leaving: true } : r)));
              setTimeout(() => {
                setRows((c3) => {
                  const filtered = c3.filter((r) => r.id !== firstId);
                  let progCount = filtered.filter((r) => r.st === 'prog').length;
                  return filtered.map((r) => {
                    if (r.st === 'queue' && progCount < 2) {
                      progCount++;
                      return { ...r, st: 'prog', p: 8 };
                    }
                    return r;
                  });
                });
              }, 650);
            }, 1500);
            return updated;
          });
        } else {
          setRows((curr) =>
            curr.map((r) => (r.st === 'prog' ? { ...r, p: Math.min(92, r.p + 10) } : r))
          );
        }
        return next;
      });
      timer = setTimeout(advance, 3800);
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const was = inView.current;
          inView.current = e.isIntersecting;
          if (inView.current && !was) {
            clearTimeout(timer);
            timer = setTimeout(advance, 700);
          } else if (!inView.current) {
            clearTimeout(timer);
          }
        });
      },
      { threshold: 0.25 }
    );
    io.observe(board);

    const onVis = () => {
      if (!document.hidden && inView.current) {
        clearTimeout(timer);
        timer = setTimeout(advance, 600);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      clearTimeout(timer);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const selectPoint = (idx) => {
    pauseUntil.current = Date.now() + 9000;
    setAutoMode(false);
    setStep(idx);
  };

  const progCount = rows.filter((r) => r.st === 'prog').length;
  const queueCount = rows.filter((r) => r.st === 'queue').length;
  const todayLabel = formatShortDate(new Date());

  return (
    <section className="section" id="deadlines">
      <div className="wrap dl-grid">
        <div className="dl-copy">
          <div className="s-head reveal">
            <h2 data-distort>Deadlines are a system, not a promise</h2>
          </div>
          <p className="dl-lead reveal" data-d="1">
            Every request gets a date the moment you send it. You see where it sits in the queue, get a status update
            every morning and a summary every Friday. If anything risks running late, we know before you do.
          </p>
          <ol
            className={`dl-list reveal${autoMode ? ' auto' : ''}`}
            data-d="2"
            id="dlList"
            ref={listRef}
            style={{ '--dl-step': '3800ms' }}
          >
            {DEADLINE_POINTS.map((pt, idx) => (
              <li
                key={pt.num}
                className={`dl-it${step === idx ? ' on' : ''}`}
                tabIndex={0}
                onClick={() => selectPoint(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectPoint(idx);
                  }
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') selectPoint(idx);
                }}
              >
                <span className="dl-n">{pt.num}</span>
                <span className="dl-t">{pt.text}</span>
                <i className="dl-tm" aria-hidden="true" />
              </li>
            ))}
          </ol>
        </div>

        <div className="dl-board glass reveal" data-d="2" id="dlBoard" ref={boardRef} data-s={step} aria-hidden="true">
          <i className="plaque-ring" aria-hidden="true">
            <b />
          </i>
          <div className="dlb-top">
            <span className="dlb-live">
              <i />
              Your queue
            </span>
            <span className="dlb-date" id="dlbDate">
              {todayLabel}
            </span>
          </div>
          <div className="dlb-rows" id="dlbRows">
            {rows.map((row, idx) => (
              <div
                key={row.id}
                className={`dlb-row${row.st === 'done' ? ' done' : ''}${
                  idx === rows.length - 1 && row.st === 'queue' ? ' fresh' : ''
                }${row.leaving ? ' leave' : ''}${row.entering ? ' enter' : ''}`}
                style={{
                  transform: row.leaving
                    ? 'translateY(-24px)'
                    : row.entering
                    ? `translateY(${idx * rowHeight + 18}px)`
                    : `translateY(${idx * rowHeight}px)`,
                }}
              >
                <span className="dlb-pos">{row.st === 'done' ? '✓' : `#${idx + 1}`}</span>
                <span className="dlb-ti">{row.title}</span>
                <span className="dlb-due">Due {row.due}</span>
                <span className="dlb-pr">
                  <i style={{ '--p': `${row.p}%` }} />
                </span>
                <span className="dlb-st">
                  <span className="dlb-stt">
                    {row.st === 'done' ? 'Delivered' : row.st === 'prog' ? 'In progress' : 'In queue'}
                  </span>
                  <img src="/blog-author-anastasiia.webp" alt="" />
                </span>
              </div>
            ))}
          </div>
          <div className="dlb-feed">
            <div className="dlb-msg" data-k="1">
              <span className="dlb-ch">#</span>
              <span>
                <b>09:00 · Morning status</b>
                <span className="dlb-sub" id="dlbMorning">
                  {progCount} in progress, {queueCount} in queue, every date on track
                </span>
              </span>
            </div>
            <div className="dlb-msg" data-k="2">
              <span className="dlb-ch">#</span>
              <span>
                <b>Friday · Weekly report</b>
                <span className="dlb-sub">What shipped this week, what’s next</span>
              </span>
            </div>
          </div>
          <div className="dlb-owner">
            <img src="/blog-author-anastasiia.webp" alt="" width="128" height="128" loading="lazy" decoding="async" />
            <span>
              <b>Anastasiia</b> owns every date in your queue
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
