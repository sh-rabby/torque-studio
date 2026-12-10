import { useEffect, useState } from 'react';
import { initSoundSystem, subscribeSound, toggleSound } from '../../lib/sound';

export default function SoundToggle() {
  const [on, setOn] = useState(false);
  const [away, setAway] = useState(false);
  const [mobile, setMobile] = useState(() => window.innerWidth <= 880);

  useEffect(() => {
    initSoundSystem();
    const unsub = subscribeSound(setOn);
    const update = () => {
      const m = window.innerWidth <= 880;
      setMobile(m);
      setAway(m && window.scrollY < 0.45 * window.innerHeight);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      unsub();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const label = mobile ? (on ? 'Sound: on' : 'Sound: off') : on ? 'Sound on' : 'Sound off';

  return (
    <button
      className={`snd${on ? ' on' : ''}${away ? ' snd--away' : ''}`}
      id="sndBtn"
      data-link
      aria-pressed={on}
      onClick={toggleSound}
    >
      <span className="bars">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span id="sndLabel">{label}</span>
    </button>
  );
}
