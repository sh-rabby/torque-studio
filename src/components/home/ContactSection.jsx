import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const CAL_USER = 'torque-studio';
const CAL_SLUG = '15min';
const CAL_API = 'https://api.cal.com/v2';
const CAL_PAGE = `https://cal.com/${CAL_USER}/${CAL_SLUG}`;

function ymKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function ymdKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function ContactSection() {
  const formBoxRef = useRef(null);
  const tz = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid';
    } catch {
      return 'Europe/Madrid';
    }
  }, []);

  const todayYmd = useMemo(
    () =>
      new Intl.DateTimeFormat('en-CA', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: tz,
      }).format(new Date()),
    [tz]
  );

  const [viewMonth, setViewMonth] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [slotsCache, setSlotsCache] = useState({});
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [selectedDay, setSelectedDay] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [step, setStep] = useState('pick'); // pick | form | done
  const [noteHtml, setNoteHtml] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [site, setSite] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [siteFieldSlug, setSiteFieldSlug] = useState(null);
  const [doneWhen, setDoneWhen] = useState('');
  const bootedRef = useRef(false);
  const inflightRef = useRef({});

  const monthFmt = useMemo(() => new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: tz }), [tz]);
  const timeFmt = useMemo(() => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz }), [tz]);
  const fullFmt = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: tz,
      }),
    [tz]
  );
  const dayHeadingFmt = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: tz,
      }),
    [tz]
  );

  const loadMonthSlots = useCallback(
    async (monthDate) => {
      const key = ymKey(monthDate);
      if (slotsCache[key]) return slotsCache[key];
      if (inflightRef.current[key]) return inflightRef.current[key];
      const start = ymdKey(new Date(monthDate.getFullYear(), monthDate.getMonth(), 1));
      const end = ymdKey(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0));
      setLoadingMonth(true);
      const p = fetch(
        `${CAL_API}/slots?username=${CAL_USER}&eventTypeSlug=${CAL_SLUG}&start=${start}&end=${end}&timeZone=${encodeURIComponent(
          tz
        )}`,
        { headers: { 'cal-api-version': '2024-09-04' } }
      )
        .then((res) => {
          if (!res.ok) throw new Error(`slots ${res.status}`);
          return res.json();
        })
        .then((json) => {
          const data = json.data || {};
          setSlotsCache((prev) => ({ ...prev, [key]: data }));
          delete inflightRef.current[key];
          setLoadingMonth(false);
          return data;
        })
        .catch((err) => {
          delete inflightRef.current[key];
          setLoadingMonth(false);
          throw err;
        });
      inflightRef.current[key] = p;
      return p;
    },
    [slotsCache, tz]
  );

  const loadEventType = useCallback(async () => {
    try {
      const res = await fetch(`${CAL_API}/event-types?username=${CAL_USER}`, {
        headers: { 'cal-api-version': '2024-06-14' },
      });
      const json = await res.json();
      const ev = (json.data || []).find((x) => x.slug === CAL_SLUG);
      const f = (ev?.bookingFields || []).find(
        (x) => !x.isDefault && /web|site|insta|url|link/i.test(`${x.slug || ''} ${x.label || ''}`)
      );
      if (f) setSiteFieldSlug(f.slug);
    } catch {}
  }, []);

  const bootCalendar = useCallback(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;
    loadEventType();
    loadMonthSlots(viewMonth)
      .then((data) => {
        // Auto-select first available day in current month
        const days = Object.keys(data)
          .filter((d) => d >= todayYmd && (data[d] || []).length > 0)
          .sort();
        if (days.length && ymKey(viewMonth) === ymKey(new Date())) {
          setSelectedDay(days[0]);
        }
        // Preload next 2 months
        const m1 = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1);
        const m2 = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 2, 1);
        loadMonthSlots(m1).catch(() => {});
        loadMonthSlots(m2).catch(() => {});
      })
      .catch(() => {
        setNoteHtml(
          `Could not load the calendar. <a href="${CAL_PAGE}" target="_blank" rel="noopener">Open the booking page</a> or write to <a href="mailto:hello@torquestudio.es">hello@torquestudio.es</a>.`
        );
      });
  }, [loadEventType, loadMonthSlots, todayYmd, viewMonth]);

  useEffect(() => {
    const el = formBoxRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          bootCalendar();
        }
      },
      { rootMargin: '900px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [bootCalendar]);

  const curMonthKey = ymKey(viewMonth);
  const monthSlots = slotsCache[curMonthKey] || {};
  const nowMonth = new Date();
  nowMonth.setDate(1);
  const prevDisabled =
    viewMonth.getFullYear() === nowMonth.getFullYear() && viewMonth.getMonth() === nowMonth.getMonth();

  const firstDayOffset = (new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate();
  const dayCells = [];
  for (let i = 0; i < firstDayOffset; i++) dayCells.push({ pad: true, key: `p${i}` });
  for (let d = 1; d <= daysInMonth; d++) {
    const key = ymdKey(new Date(viewMonth.getFullYear(), viewMonth.getMonth(), d));
    const hasSlots = (monthSlots[key] || []).length > 0 && key >= todayYmd;
    dayCells.push({ pad: false, day: d, key, hasSlots });
  }

  const daySlots = selectedDay ? monthSlots[selectedDay] || [] : [];
  const dayLabel = selectedDay
    ? dayHeadingFmt.format(new Date(daySlots.length ? daySlots[0].start : `${selectedDay}T12:00:00`))
    : 'Pick a day';

  const changeMonth = (delta) => {
    const next = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + delta, 1);
    setViewMonth(next);
    setSelectedDay('');
    setSelectedSlot(null);
    setNoteHtml('');
    loadMonthSlots(next).catch(() => {
      setNoteHtml(
        `Could not load the calendar. <a href="${CAL_PAGE}" target="_blank" rel="noopener">Open the booking page</a> or write to <a href="mailto:hello@torquestudio.es">hello@torquestudio.es</a>.`
      );
    });
    if (window.__tick) window.__tick();
  };

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Add your name';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = 'Check the email address';
    if (!site.trim()) errs.site = 'A link to your website or Instagram';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleConfirm = async () => {
    if (!validate() || !selectedSlot) return;
    setSubmitting(true);
    setNoteHtml('');
    try {
      const lang = (navigator.language || 'en').toLowerCase().slice(0, 2);
      const validLang = /^(en|es|de|fr|it|pt|nl|pl|uk|ru|tr|sv|da|fi|cs|ro|hu|el|ja|ko|ca|eu)$/.test(lang) ? lang : 'en';
      const payload = {
        start: new Date(selectedSlot).toISOString(),
        eventTypeSlug: CAL_SLUG,
        username: CAL_USER,
        attendee: {
          name: name.trim(),
          email: email.trim(),
          timeZone: tz,
          language: validLang,
        },
        bookingFieldsResponses: {},
        metadata: {
          source: 'torquestudio.es',
          site: site.trim().slice(0, 480),
        },
      };
      if (siteFieldSlug) payload.bookingFieldsResponses[siteFieldSlug] = site.trim();
      else payload.bookingFieldsResponses.notes = `Website / Instagram: ${site.trim()}`;

      const res = await fetch(`${CAL_API}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'cal-api-version': '2024-08-13' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json?.error?.message || 'booking failed');
      }
      const bookedStart = json.data?.start || selectedSlot;
      setDoneWhen(`${fullFmt.format(new Date(bookedStart))} · ${tz.replace(/_/g, ' ')}`);
      setStep('done');
      window.__faqOpen && window.__faqOpen();
    } catch (err) {
      const conflict = /no longer available|already|unavailable|conflict/i.test(err.message || '');
      const dateStr = selectedSlot ? selectedSlot.slice(0, 10) : '';
      const fallbackUrl = `${CAL_PAGE}?date=${dateStr}&slot=${encodeURIComponent(selectedSlot || '')}&month=${dateStr.slice(
        0,
        7
      )}${name.trim() ? `&name=${encodeURIComponent(name.trim())}` : ''}${
        email.trim() ? `&email=${encodeURIComponent(email.trim())}` : ''
      }`;
      setNoteHtml(
        `${
          conflict ? 'That time was just taken. Pick another one, or ' : 'Could not complete the booking here. '
        }<a href="${fallbackUrl}" target="_blank" rel="noopener">finish on the booking page</a>${
          conflict ? '.' : ' with the same time, or write to <a href="mailto:hello@torquestudio.es">hello@torquestudio.es</a>.'
        }`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section" id="contact">
      <div className="wrap">
        <div className="c-grid">
          <div className="reveal">
            <p className="c-loc">Barcelona, Spain · working with EU, UK &amp; US</p>
            <h2 data-distort style={{ marginTop: 16 }}>
              Tell us what’s on your design list.
            </h2>
            <p className="c-lead">20 minutes. We’ll tell you honestly whether we’re the right fit.</p>
            <div className="c-links">
              <a className="cl glass" href="mailto:hello@torquestudio.es" data-link>
                <span className="cl-ic" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
                    <path d="M3.5 7l7.3 5.4a2 2 0 0 0 2.4 0L20.5 7" />
                  </svg>
                </span>
                <span className="cl-t">
                  <span className="k">Email</span>
                  <span className="v">hello@torquestudio.es</span>
                </span>
                <span className="cl-ar arw" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M7.5 16.5 16.5 7.5M16.5 7.5H9.6M16.5 7.5v6.9" />
                  </svg>
                  <svg viewBox="0 0 24 24">
                    <path d="M7.5 16.5 16.5 7.5M16.5 7.5H9.6M16.5 7.5v6.9" />
                  </svg>
                </span>
              </a>
              <a
                className="cl glass"
                href="https://www.linkedin.com/company/torque-design-studio"
                target="_blank"
                rel="noopener noreferrer"
                data-link
              >
                <span className="cl-ic" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <circle cx="12" cy="7.5" r="3.5" />
                    <path d="M4.5 20v-1.2A5.3 5.3 0 0 1 9.8 13.5h4.4a5.3 5.3 0 0 1 5.3 5.3V20" />
                  </svg>
                </span>
                <span className="cl-t">
                  <span className="k">LinkedIn</span>
                  <span className="v">/company/torque-design-studio</span>
                </span>
                <span className="cl-ar arw" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M7.5 16.5 16.5 7.5M16.5 7.5H9.6M16.5 7.5v6.9" />
                  </svg>
                  <svg viewBox="0 0 24 24">
                    <path d="M7.5 16.5 16.5 7.5M16.5 7.5H9.6M16.5 7.5v6.9" />
                  </svg>
                </span>
              </a>
            </div>
          </div>

          <div className="form glass reveal book" data-d="1" id="contactForm" ref={formBoxRef}>
            <div className="bk-head">
              <span className="bk-k">Discovery call · 20 min</span>
              <span className="bk-tz" id="bkTz">
                Times in {tz.replace(/_/g, ' ')}
              </span>
            </div>

            {step === 'pick' && (
              <div className="bk-step" id="bkPick">
                <div className="bk-cal">
                  <div className="bk-month">
                    <button
                      type="button"
                      className="bk-nav"
                      id="bkPrev"
                      aria-label="Previous month"
                      disabled={prevDisabled}
                      onClick={() => changeMonth(-1)}
                    >
                      ←
                    </button>
                    <strong id="bkMonth" aria-live="polite">
                      {monthFmt.format(new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 15))}
                    </strong>
                    <button
                      type="button"
                      className="bk-nav"
                      id="bkNext"
                      aria-label="Next month"
                      onClick={() => changeMonth(1)}
                    >
                      →
                    </button>
                  </div>
                  <div className="bk-dow" aria-hidden="true">
                    <span>Mo</span>
                    <span>Tu</span>
                    <span>We</span>
                    <span>Th</span>
                    <span>Fr</span>
                    <span>Sa</span>
                    <span>Su</span>
                  </div>
                  <div className={`bk-days${loadingMonth ? ' wait' : ''}`} id="bkDays" role="grid" aria-label="Pick a day">
                    {dayCells.map((c) =>
                      c.pad ? (
                        <span key={c.key} className="bk-day pad" />
                      ) : (
                        <button
                          key={c.key}
                          type="button"
                          className={`bk-day${c.key === todayYmd ? ' today' : ''}${c.key === selectedDay ? ' sel' : ''}${
                            c.hasSlots ? ' on' : ''
                          }`}
                          data-d={c.key}
                          disabled={!c.hasSlots}
                          aria-label={`${c.hasSlots ? '' : 'No times on '}${c.key}`}
                          onClick={() => {
                            setSelectedDay(c.key);
                            setSelectedSlot(null);
                            if (window.__tick) window.__tick();
                          }}
                        >
                          {c.day}
                        </button>
                      )
                    )}
                  </div>
                </div>
                <div className="bk-times">
                  <p className="bk-hint" id="bkHint">
                    {dayLabel}
                  </p>
                  <div className={`bk-slots${daySlots.length <= 8 ? ' short' : ''}`} id="bkSlots" role="list">
                    {loadingMonth && !selectedDay ? (
                      <div className="bk-wait" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </div>
                    ) : selectedDay ? (
                      daySlots.length ? (
                        daySlots.map((slot) => (
                          <button
                            key={slot.start}
                            type="button"
                            className={`bk-slot${selectedSlot === slot.start ? ' sel' : ''}`}
                            role="listitem"
                            onClick={() => {
                              setSelectedSlot(slot.start);
                              setStep('form');
                              setNoteHtml('');
                              if (window.__tick) window.__tick();
                            }}
                          >
                            {timeFmt.format(new Date(slot.start))}
                          </button>
                        ))
                      ) : (
                        <p className="bk-empty">No free times that day.</p>
                      )
                    ) : null}
                  </div>
                </div>
              </div>
            )}

            {step === 'form' && (
              <div className="bk-step bk-form" id="bkForm">
                <button
                  type="button"
                  className="bk-back"
                  id="bkBack"
                  onClick={() => {
                    setStep('pick');
                    setSelectedSlot(null);
                    setNoteHtml('');
                  }}
                >
                  <span className="bk-back-ar" aria-hidden="true">
                    ←
                  </span>
                  <span id="bkWhen">{selectedSlot ? fullFmt.format(new Date(selectedSlot)) : ''}</span>
                </button>
                <div className={`field${errors.name ? ' bad' : ''}`}>
                  <label htmlFor="bkName">Name</label>
                  <input
                    id="bkName"
                    name="name"
                    type="text"
                    placeholder="Your name"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                    }}
                    required
                  />
                  {errors.name && (
                    <span className="field-err" role="status">
                      {errors.name}
                    </span>
                  )}
                </div>
                <div className={`field${errors.email ? ' bad' : ''}`}>
                  <label htmlFor="bkEmail">Email</label>
                  <input
                    id="bkEmail"
                    name="email"
                    type="email"
                    placeholder="you@brand.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                    }}
                    required
                  />
                  {errors.email && (
                    <span className="field-err" role="status">
                      {errors.email}
                    </span>
                  )}
                </div>
                <div className={`field${errors.site ? ' bad' : ''}`}>
                  <label htmlFor="bkSite">Website or Instagram</label>
                  <input
                    id="bkSite"
                    name="site"
                    type="text"
                    placeholder="brand.com or @brand"
                    autoComplete="url"
                    value={site}
                    onChange={(e) => {
                      setSite(e.target.value);
                      if (errors.site) setErrors((p) => ({ ...p, site: '' }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleConfirm();
                      }
                    }}
                    required
                  />
                  {errors.site && (
                    <span className="field-err" role="status">
                      {errors.site}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className={`btn btn-fill${submitting ? ' busy' : ''}`}
                  id="bkConfirm"
                  disabled={submitting}
                  onClick={handleConfirm}
                >
                  {submitting ? 'Booking' : 'Book a discovery call '}
                  <span className="a arw" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M7.5 16.5 16.5 7.5M16.5 7.5H9.6M16.5 7.5v6.9" />
                    </svg>
                    <svg viewBox="0 0 24 24">
                      <path d="M7.5 16.5 16.5 7.5M16.5 7.5H9.6M16.5 7.5v6.9" />
                    </svg>
                  </span>
                </button>
              </div>
            )}

            {step === 'done' && (
              <div className="bk-step bk-done" id="bkDone">
                <p className="bk-done-t">Booked.</p>
                <p className="bk-done-w" id="bkDoneWhen">
                  {doneWhen}
                </p>
                <p className="bk-done-n">
                  The invite with the video link is in your inbox. We look at your website before the call.
                </p>
              </div>
            )}

            <p className="consent">
              By booking a call, you agree to our <Link to="/privacy">Privacy Policy</Link>.
            </p>
            {noteHtml && <p className="note" id="bkNote" dangerouslySetInnerHTML={{ __html: noteHtml }} />}
          </div>
        </div>
      </div>
    </section>
  );
}
