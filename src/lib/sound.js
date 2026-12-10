let initialized = false;
let audioCtx = null;
let masterGain = null;
let bandpass = null;
let windGain = null;
let reverbNode = null;
let isOn = false;
let windReady = false;
let ambientBuffer = null;
let ambientLoading = false;
let ambientGain = null;
let ambientLooper = null;
let ambientTargetVol = 0;
let ambientCurVol = 0;
let pointerSpeed = 0;
let smoothSpeed = 0;
let lastX = null;
let lastY = null;
let slideActive = false;
let slideLast = -1;
let slideAcc = 0;
let noiseTapBuf = null;
let spinNodes = [];
let spinFilter = null;
let spinGain = null;
let spinActive = false;
let spinTargetGain = 0;
let spinTargetFreq = 720;
let finishScale = 1;
let lastTick = 0;
let lastSwipe = 0;
let lastWhy = 0;
let lastFlow = 0;
let lastFaq = 0;
let lastSvc = 0;
let listeners = new Set();

function notify() {
  listeners.forEach((fn) => fn(isOn));
}

export function subscribeSound(fn) {
  listeners.add(fn);
  fn(isOn);
  return () => listeners.delete(fn);
}

export function isSoundOn() {
  return isOn;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function ensureReverb() {
  if (reverbNode || !audioCtx) return;
  const sr = audioCtx.sampleRate;
  const len = (2.8 * sr) | 0;
  const buf = audioCtx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (2 * Math.random() - 1) * Math.pow(1 - i / len, 3.2);
    }
  }
  reverbNode = audioCtx.createConvolver();
  reverbNode.buffer = buf;
  const g = audioCtx.createGain();
  g.gain.value = 0.85;
  reverbNode.connect(g);
  g.connect(masterGain);
}

function ensureTapBuffer() {
  if (noiseTapBuf || !audioCtx) return;
  const len = Math.ceil(0.06 * audioCtx.sampleRate);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (2 * Math.random() - 1) * Math.pow(1 - i / len, 2.2);
  }
  noiseTapBuf = buf;
}

function createCrossfadeLooper(destGain, getBuf) {
  let playing = false;
  let timer = null;
  function schedule(when) {
    const buf = getBuf();
    if (!playing || !audioCtx || !buf) return;
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const g = audioCtx.createGain();
    src.connect(g);
    g.connect(destGain);
    const dur = buf.duration;
    const fade = Math.min(2, dur / 3);
    g.gain.setValueAtTime(1e-4, when);
    g.gain.linearRampToValueAtTime(1, when + fade);
    g.gain.setValueAtTime(1, when + dur - fade);
    g.gain.linearRampToValueAtTime(1e-4, when + dur);
    try {
      src.start(when);
      src.stop(when + dur + 0.1);
    } catch {}
    const nextAt = when + dur - fade;
    timer = setTimeout(() => schedule(nextAt), Math.max(30, 1000 * (nextAt - audioCtx.currentTime - 0.5)));
  }
  return {
    start() {
      if (!playing && audioCtx && getBuf()) {
        playing = true;
        schedule(audioCtx.currentTime + 0.06);
      }
    },
    stop() {
      playing = false;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    },
    playing() {
      return playing;
    },
  };
}

function startAmbientLoop() {
  if (!audioCtx || ambientGain) return;
  ambientGain = audioCtx.createGain();
  ambientGain.gain.value = 0;
  ambientGain.connect(masterGain);
  ambientLooper = createCrossfadeLooper(ambientGain, () => ambientBuffer);
  if (ambientLooper && !ambientLooper.playing()) ambientLooper.start();
}

function loadAmbient() {
  if (ambientLoading || !audioCtx) return;
  ambientLoading = true;
  fetch('/ambient.mp3')
    .then((r) => r.arrayBuffer())
    .then((ab) => audioCtx.decodeAudioData(ab))
    .then((decoded) => {
      ambientBuffer = decoded;
      if (isOn) startAmbientLoop();
    })
    .catch(() => {
      ambientLoading = false;
    });
}

function createAudioContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audioCtx = new Ctx();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 1;
  const comp = audioCtx.createDynamicsCompressor();
  comp.threshold.value = -1.5;
  comp.knee.value = 0;
  comp.ratio.value = 20;
  comp.attack.value = 0.002;
  comp.release.value = 0.18;
  masterGain.connect(comp);
  comp.connect(audioCtx.destination);

  const len = (2 * audioCtx.sampleRate) | 0;
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = 2 * Math.random() - 1;
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  bandpass = audioCtx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.value = 700;
  bandpass.Q.value = 0.9;
  windGain = audioCtx.createGain();
  windGain.gain.value = 0;
  src.connect(bandpass);
  bandpass.connect(windGain);
  windGain.connect(masterGain);
  src.start();
  windReady = true;
  loadAmbient();
}

function updatePlayback() {
  if (isOn) {
    ambientTargetVol = 0.34;
    if (ambientBuffer) {
      startAmbientLoop();
      if (ambientLooper && !ambientLooper.playing()) ambientLooper.start();
    }
  } else {
    ambientTargetVol = 0;
  }
}

export function enableSound() {
  if (!audioCtx) {
    try {
      createAudioContext();
    } catch {
      return;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  isOn = true;
  updatePlayback();
  notify();
  try {
    localStorage.removeItem('tq_snd');
  } catch {}
}

export function disableSound() {
  isOn = false;
  updatePlayback();
  notify();
  try {
    localStorage.setItem('tq_snd', 'off');
  } catch {}
}

export function toggleSound() {
  if (isOn) disableSound();
  else enableSound();
}

function noiseSource(dur) {
  const buf = audioCtx.createBuffer(1, Math.ceil(audioCtx.sampleRate * dur), audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
  const s = audioCtx.createBufferSource();
  s.buffer = buf;
  return s;
}

function env(gainNode, t, attack, peak, decay) {
  gainNode.gain.setValueAtTime(1e-4, t);
  gainNode.gain.exponentialRampToValueAtTime(Math.max(peak * finishScale, 2e-4), t + attack);
  gainNode.gain.exponentialRampToValueAtTime(1e-4, t + attack + decay);
}

function wetSend(amt) {
  const g = audioCtx.createGain();
  g.connect(masterGain);
  if (reverbNode && amt) {
    const r = audioCtx.createGain();
    r.gain.value = amt;
    g.connect(r);
    r.connect(reverbNode);
  }
  return g;
}

function sweepNoise(t, dur, f0, f1, peak) {
  const s = noiseSource(dur);
  const f = audioCtx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = audioCtx.createGain();
  env(g, t, 0.45 * dur, peak, 0.55 * dur);
  s.connect(f);
  f.connect(g);
  g.connect(wetSend(0.4));
  s.start(t);
  s.stop(t + dur + 0.05);
}

function tone(t, freq, type, peak, attack, decay, wet) {
  const osc = audioCtx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const g = audioCtx.createGain();
  env(g, t, attack, peak, decay);
  osc.connect(g);
  g.connect(wetSend(wet));
  osc.start(t);
  osc.stop(t + attack + decay + 0.05);
}

function crack(t, freq, q, peak, decay, wet) {
  const s = noiseSource(0.1);
  const f = audioCtx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = audioCtx.createGain();
  env(g, t, 0.002, peak, decay);
  s.connect(f);
  f.connect(g);
  g.connect(wetSend(wet));
  s.start(t);
  s.stop(t + 0.12);
}

function sparkles(t, span, count, freq, peak) {
  for (let i = 0; i < count; i++) {
    crack(t + Math.random() * span, freq * (0.7 + 0.8 * Math.random()), 6, peak * (0.4 + 0.6 * Math.random()), 0.015 + 0.03 * Math.random(), 0.15);
  }
}

function faqTone(f1, f2, amp) {
  if (!isOn || !audioCtx || !masterGain) return;
  const now = performance.now();
  if (now - lastFaq < 80) return;
  lastFaq = now;
  ensureReverb();
  const base = audioCtx.currentTime + 0.005;
  [f1, f2].forEach((f, idx) => {
    const t = base + 0.055 * idx;
    const o1 = audioCtx.createOscillator();
    const o2 = audioCtx.createOscillator();
    const mod = audioCtx.createGain();
    const g = audioCtx.createGain();
    o1.type = 'sine';
    o1.frequency.value = f;
    o2.type = 'sine';
    o2.frequency.value = 2.5 * f;
    mod.gain.setValueAtTime(0.5 * f, t);
    mod.gain.exponentialRampToValueAtTime(0.004 * f, t + 0.18);
    o2.connect(mod);
    mod.connect(o1.frequency);
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(amp / (idx ? 1.15 : 1), t + 0.012);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 0.42);
    o1.connect(g);
    g.connect(masterGain);
    if (reverbNode) {
      const rg = audioCtx.createGain();
      rg.gain.value = 0.35;
      g.connect(rg);
      rg.connect(reverbNode);
    }
    o1.start(t);
    o2.start(t);
    o1.stop(t + 0.45);
    o2.stop(t + 0.45);
  });
}

function slideTick() {
  if (!audioCtx || !masterGain || !noiseTapBuf) return;
  const t = audioCtx.currentTime;
  const s = audioCtx.createBufferSource();
  s.buffer = noiseTapBuf;
  const f = audioCtx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 2600;
  f.Q.value = 3;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(1e-4, t);
  g.gain.exponentialRampToValueAtTime(0.28, t + 0.002);
  g.gain.exponentialRampToValueAtTime(1e-4, t + 0.025);
  s.connect(f);
  f.connect(g);
  g.connect(masterGain);
  s.start(t);
}

export function initSoundSystem() {
  if (initialized) return;
  initialized = true;

  const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let stored = null;
  try {
    stored = localStorage.getItem('tq_snd');
  } catch {}

  if (stored !== 'off' && !rm) {
    isOn = true;
    notify();
    const unlock = () => {
      document.removeEventListener('pointerdown', unlock, true);
      document.removeEventListener('keydown', unlock, true);
      document.removeEventListener('touchend', unlock, true);
      if (isOn && !audioCtx) enableSound();
    };
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('keydown', unlock, true);
    document.addEventListener('touchend', unlock, true);
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (lastX != null) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        pointerSpeed = Math.min(Math.hypot(dx, dy), 80);
      }
      lastX = e.clientX;
      lastY = e.clientY;
    },
    { passive: true }
  );

  function frame() {
    if (audioCtx && ambientGain) {
      ambientCurVol += 0.05 * (ambientTargetVol - ambientCurVol);
      ambientGain.gain.value = clamp01(ambientCurVol);
      if (ambientTargetVol < 0.01 && ambientCurVol < 0.02 && ambientLooper && ambientLooper.playing()) {
        ambientLooper.stop();
      }
    }
    if (windReady && isOn && windGain && bandpass) {
      smoothSpeed += 0.16 * (pointerSpeed - smoothSpeed);
      pointerSpeed *= 0.88;
      const amt = Math.min(smoothSpeed / 80, 1);
      windGain.gain.value = slideActive || spinActive ? 0 : 0.2 * amt;
      bandpass.frequency.value = 420 + 2200 * amt;
    } else if (windGain) {
      windGain.gain.value = 0;
    }
    if (spinGain && spinFilter) {
      if (spinActive) {
        spinTargetGain += 0.04 * (0.32 - spinTargetGain);
        spinTargetFreq += 0.04 * (720 - spinTargetFreq);
      }
      const cur = spinGain.gain.value;
      spinGain.gain.value = cur + 0.08 * (spinTargetGain - cur);
      spinFilter.frequency.value += 0.06 * (spinTargetFreq - spinFilter.frequency.value);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.__tick = () => {
    if (!isOn || !audioCtx || !masterGain) return;
    const now = performance.now();
    if (now - lastTick < 120) return;
    lastTick = now;
    const t = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(1500, t);
    o.frequency.exponentialRampToValueAtTime(560, t + 0.025);
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(0.17, t + 0.003);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 0.06);
    o.connect(g);
    g.connect(masterGain);
    o.start(t);
    o.stop(t + 0.07);
  };

  window.__slideStart = () => {
    if (!isOn || !audioCtx) return;
    ensureReverb();
    ensureTapBuffer();
    slideActive = true;
    slideLast = -1;
    slideAcc = 0;
  };
  window.__slideMove = (p) => {
    if (!isOn || !audioCtx) return;
    const v = clamp01(p);
    if (slideLast < 0) {
      slideLast = v;
      return;
    }
    slideAcc += Math.abs(v - slideLast);
    slideLast = v;
    let guard = 0;
    while (slideAcc >= 0.03 && guard < 2) {
      slideAcc -= 0.03;
      slideTick();
      guard++;
    }
  };
  window.__slideEnd = () => {
    slideActive = false;
  };

  window.__swipe = () => {
    if (!isOn || !audioCtx || !masterGain) return;
    const now = performance.now();
    if (now - lastSwipe < 80) return;
    lastSwipe = now;
    ensureReverb();
    ensureTapBuffer();
    const t = audioCtx.currentTime;
    const s = audioCtx.createBufferSource();
    s.buffer = noiseTapBuf;
    const f = audioCtx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2350;
    f.Q.value = 2.4;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(0.9, t + 0.002);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 0.05);
    s.connect(f);
    f.connect(g);
    g.connect(masterGain);
    if (reverbNode) {
      const rg = audioCtx.createGain();
      rg.gain.value = 0.16;
      g.connect(rg);
      rg.connect(reverbNode);
    }
    s.start(t);
    const o = audioCtx.createOscillator();
    const og = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.value = 1900;
    og.gain.setValueAtTime(1e-4, t);
    og.gain.exponentialRampToValueAtTime(0.085, t + 0.002);
    og.gain.exponentialRampToValueAtTime(1e-4, t + 0.03);
    o.connect(og);
    og.connect(masterGain);
    o.start(t);
    o.stop(t + 0.04);
  };

  window.__finishSound = (kind, mult) => {
    if (!isOn || !audioCtx || !masterGain) return;
    ensureReverb();
    const scales = { metal: 7, fire: 12, stone: 8, wood: 14, crystal: 5.5, glass: 8.5, ice: 11 };
    finishScale = (mult == null ? 1 : mult) * (scales[kind] || 5);
    const t = audioCtx.currentTime + 0.02;
    sweepNoise(t, 0.95, 380, 2600, 0.05);
    if (kind === 'metal') {
      [1, 2.76, 5.4].forEach((m, i) => tone(t + 0.05, 660 * m, 'sine', 0.05 / (i + 1), 0.003, 1.4 / (i + 1), 0.5));
    } else if (kind === 'fire') {
      sweepNoise(t + 0.05, 1.2, 160, 900, 0.3);
      sparkles(t + 0.12, 1, 16, 1700, 0.32);
    } else if (kind === 'stone') {
      crack(t + 0.05, 260, 4, 1, 0.18, 0.35);
      tone(t + 0.05, 170, 'sine', 0.09, 0.002, 0.22, 0.3);
      crack(t + 0.09, 540, 6, 0.4, 0.08, 0.3);
    } else if (kind === 'wood') {
      crack(t + 0.05, 430, 6, 1, 0.12, 0.3);
      tone(t + 0.05, 410, 'triangle', 0.07, 0.002, 0.13, 0.25);
      crack(t + 0.11, 880, 6, 0.35, 0.06, 0.25);
      tone(t + 0.11, 820, 'triangle', 0.025, 0.002, 0.07, 0.2);
    } else if (kind === 'crystal') {
      [1568, 2093, 2637, 3136].forEach((f, i) =>
        tone(t + 0.04 + 0.045 * i, f * (1 + 0.004 * (Math.random() - 0.5)), 'sine', 0.03, 0.004, 1.8, 0.8)
      );
    } else if (kind === 'glass') {
      [1175, 1760].forEach((f, i) => tone(t + 0.05 + 0.06 * i, f, 'sine', 0.035, 0.004, 1.1, 0.6));
    } else if (kind === 'ice') {
      sparkles(t + 0.05, 0.5, 10, 3200, 0.35);
      tone(t + 0.08, 2349, 'sine', 0.025, 0.003, 1.2, 0.7);
      tone(t + 0.15, 3136, 'sine', 0.018, 0.003, 1, 0.7);
    }
  };

  window.__spinStart = () => {
    if (!isOn || !audioCtx) return;
    if (!spinGain) {
      ensureReverb();
      spinFilter = audioCtx.createBiquadFilter();
      spinFilter.type = 'lowpass';
      spinFilter.frequency.value = 720;
      spinFilter.Q.value = 0.6;
      spinGain = audioCtx.createGain();
      spinGain.gain.value = 0;
      spinFilter.connect(spinGain);
      spinGain.connect(masterGain);
      const rg = audioCtx.createGain();
      rg.gain.value = 0.6;
      spinGain.connect(rg);
      if (reverbNode) rg.connect(reverbNode);
      [174.61, 261.63, 392, 440, 523.25].forEach((f) => {
        [1, 1.006].forEach((det) => {
          const osc = audioCtx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.value = f * det;
          const g = audioCtx.createGain();
          g.gain.value = 0.1;
          osc.connect(g);
          g.connect(spinFilter);
          osc.start();
          spinNodes.push(osc);
        });
      });
    }
    spinActive = true;
  };
  window.__spinMove = (vel) => {
    if (!isOn || !audioCtx || !spinGain) return;
    const t = Math.min(40 * Math.abs(vel || 0), 1);
    spinTargetGain = 0.32 + 0.34 * t;
    spinTargetFreq = 720 + 2400 * t;
  };
  window.__spinEnd = () => {
    spinActive = false;
    spinTargetGain = 0;
  };

  window.__chime = () => {
    if (!isOn || !audioCtx || !masterGain) return;
    ensureReverb();
    const base = audioCtx.currentTime + 0.02;
    const g = audioCtx.createGain();
    g.gain.value = 0.9;
    g.connect(masterGain);
    const rg = audioCtx.createGain();
    rg.gain.value = 0.5;
    if (reverbNode) rg.connect(reverbNode);
    [174.61, 261.63, 349.23, 392, 523.25].forEach((f, i) => {
      const t = base + 0.04 * i;
      const o1 = audioCtx.createOscillator();
      const o2 = audioCtx.createOscillator();
      const mod = audioCtx.createGain();
      const og = audioCtx.createGain();
      o1.type = 'sine';
      o1.frequency.value = f;
      o2.type = 'sine';
      o2.frequency.value = 3 * f;
      mod.gain.setValueAtTime(0.9 * f, t);
      mod.gain.exponentialRampToValueAtTime(0.008 * f, t + 0.45);
      o2.connect(mod);
      mod.connect(o1.frequency);
      const amp = 0.34 / Math.sqrt(i + 1);
      og.gain.setValueAtTime(1e-4, t);
      og.gain.exponentialRampToValueAtTime(amp, t + 0.05);
      og.gain.exponentialRampToValueAtTime(1e-4, t + 2.1);
      o1.connect(og);
      og.connect(g);
      og.connect(rg);
      o1.start(t);
      o2.start(t);
      o1.stop(t + 2.2);
      o2.stop(t + 2.2);
    });
  };

  window.__chimeClose = () => {
    if (!isOn || !audioCtx || !masterGain) return;
    ensureReverb();
    const base = audioCtx.currentTime + 0.02;
    const g = audioCtx.createGain();
    g.gain.value = 0.85;
    g.connect(masterGain);
    const rg = audioCtx.createGain();
    rg.gain.value = 0.5;
    if (reverbNode) rg.connect(reverbNode);
    [523.25, 392, 349.23, 261.63, 174.61].forEach((f, i) => {
      const t = base + 0.04 * i;
      const o1 = audioCtx.createOscillator();
      const o2 = audioCtx.createOscillator();
      const mod = audioCtx.createGain();
      const og = audioCtx.createGain();
      o1.type = 'sine';
      o1.frequency.value = f;
      o2.type = 'sine';
      o2.frequency.value = 3 * f;
      mod.gain.setValueAtTime(0.02 * f, t);
      mod.gain.exponentialRampToValueAtTime(0.8 * f, t + 0.3);
      o2.connect(mod);
      mod.connect(o1.frequency);
      const amp = 0.32 / Math.sqrt(i + 1);
      og.gain.setValueAtTime(1e-4, t);
      og.gain.exponentialRampToValueAtTime(amp, t + 0.32);
      og.gain.exponentialRampToValueAtTime(1e-4, t + 0.46);
      o1.connect(og);
      og.connect(g);
      og.connect(rg);
      o1.start(t);
      o2.start(t);
      o1.stop(t + 0.5);
      o2.stop(t + 0.5);
    });
  };

  window.__whyStep = () => {
    if (!isOn || !audioCtx || !masterGain) return;
    const now = performance.now();
    if (now - lastWhy < 90) return;
    lastWhy = now;
    ensureReverb();
    const t = audioCtx.currentTime + 0.005;
    const o1 = audioCtx.createOscillator();
    const o2 = audioCtx.createOscillator();
    const mod = audioCtx.createGain();
    const g = audioCtx.createGain();
    o1.type = 'sine';
    o1.frequency.value = 392;
    o2.type = 'sine';
    o2.frequency.value = 1176;
    mod.gain.setValueAtTime(196, t);
    mod.gain.exponentialRampToValueAtTime(1.568, t + 0.22);
    o2.connect(mod);
    mod.connect(o1.frequency);
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.015);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 0.7);
    o1.connect(g);
    g.connect(masterGain);
    if (reverbNode) {
      const rg = audioCtx.createGain();
      rg.gain.value = 0.4;
      g.connect(rg);
      rg.connect(reverbNode);
    }
    o1.start(t);
    o2.start(t);
    o1.stop(t + 0.8);
    o2.stop(t + 0.8);
  };

  window.__flowStep = () => {
    if (!isOn || !audioCtx || !masterGain) return;
    const now = performance.now();
    if (now - lastFlow < 110) return;
    lastFlow = now;
    ensureTapBuffer();
    ensureReverb();
    const t = audioCtx.currentTime;
    const s = audioCtx.createBufferSource();
    s.buffer = noiseTapBuf;
    const f = audioCtx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1500;
    f.Q.value = 2.2;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(0.4, t + 0.002);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 0.045);
    s.connect(f);
    f.connect(g);
    g.connect(masterGain);
    if (reverbNode) {
      const rg = audioCtx.createGain();
      rg.gain.value = 0.12;
      g.connect(rg);
      rg.connect(reverbNode);
    }
    s.start(t);
    const o = audioCtx.createOscillator();
    const og = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.value = 660;
    og.gain.setValueAtTime(1e-4, t);
    og.gain.exponentialRampToValueAtTime(0.07, t + 0.003);
    og.gain.exponentialRampToValueAtTime(1e-4, t + 0.06);
    o.connect(og);
    og.connect(masterGain);
    o.start(t);
    o.stop(t + 0.07);
  };

  window.__faqOpen = () => faqTone(523.25, 698.46, 0.2);
  window.__faqClose = () => faqTone(698.46, 523.25, 0.14);

  window.__svcTouch = () => {
    if (!isOn || !audioCtx || !masterGain) return;
    const now = performance.now();
    if (now - lastSvc < 120) return;
    lastSvc = now;
    ensureReverb();
    const t = audioCtx.currentTime + 0.004;
    const g = audioCtx.createGain();
    g.gain.value = 0.9;
    g.connect(masterGain);
    const rg = audioCtx.createGain();
    rg.gain.value = 0.4;
    if (reverbNode) rg.connect(reverbNode);
    [
      [523.25, 0.3, 0.5],
      [261.63, 0.1, 0.35],
    ].forEach(([freq, amp, dur]) => {
      const o1 = audioCtx.createOscillator();
      const o2 = audioCtx.createOscillator();
      const mod = audioCtx.createGain();
      const og = audioCtx.createGain();
      o1.type = 'sine';
      o1.frequency.value = freq;
      o2.type = 'sine';
      o2.frequency.value = 3 * freq;
      mod.gain.setValueAtTime(0.8 * freq, t);
      mod.gain.exponentialRampToValueAtTime(0.006 * freq, t + 0.2);
      o2.connect(mod);
      mod.connect(o1.frequency);
      og.gain.setValueAtTime(1e-4, t);
      og.gain.exponentialRampToValueAtTime(amp, t + 0.008);
      og.gain.exponentialRampToValueAtTime(1e-4, t + dur);
      o1.connect(og);
      og.connect(g);
      og.connect(rg);
      o1.start(t);
      o2.start(t);
      o1.stop(t + dur + 0.05);
      o2.stop(t + dur + 0.05);
    });
  };
}
