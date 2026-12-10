import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const STORAGE_KEY = 'tq_consent2';

export default function ConsentNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        const timer = setTimeout(() => setVisible(true), 2200);
        return () => clearTimeout(timer);
      }
    } catch {
      const timer = setTimeout(() => setVisible(true), 2200);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const onOpen = (e) => {
      e.preventDefault();
      setVisible(true);
    };
    window.addEventListener('tq:open-cookies', onOpen);
    return () => window.removeEventListener('tq:open-cookies', onOpen);
  }, []);

  const save = (choice) => {
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {}
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="ck on" role="dialog" aria-label="Privacy preferences">
      <div className="ck-in">
        <p className="ck-txt">
          We use essential storage for site preferences and optional analytics cookies (Microsoft Clarity &amp; LinkedIn) to understand what brings teams to Torque.{' '}
          <Link to="/privacy">Privacy policy</Link>
        </p>
        <div className="ck-btns">
          <button type="button" className="btn btn-line" onClick={() => save('necessary')}>
            Only necessary
          </button>
          <button type="button" className="btn btn-fill" onClick={() => save('all')}>
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
}
