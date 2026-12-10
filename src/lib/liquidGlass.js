const SVG_NS = 'http://www.w3.org/2000/svg';
let svgHost = null;
let filterCounter = 0;
const cache = {};
const defaults = {
  bezel: 24,
  thickness: 28,
  ior: 1.5,
  scaleRatio: 1,
  blur: 0.6,
  specOpacity: 0.55,
  specSat: 7,
  specWidth: 2.2,
  light: -60,
  sat: 1.25,
  bri: 1.04,
};

function el(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  return node;
}

function profileFn(t) {
  return Math.pow(1 - Math.pow(1 - t, 4), 0.25);
}

function buildFilter(id, w, h, radius, opts) {
  const lite = w * h > 250000 || !!opts.lite;
  const scale = w * h > 60000 ? 1 : Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.max(8, Math.round(w * scale));
  const ch = Math.max(8, Math.round(h * scale));
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(radius, hw, hh);
  const bezel = Math.max(4, Math.min(opts.bezel, hw, hh));

  const prof = (() => {
    const arr = new Float32Array(128);
    let maxV = 0;
    const invIor = 1 / opts.ior;
    for (let i = 0; i < 128; i++) {
      const t = Math.min(0.9999, Math.max(1e-4, i / 127));
      const eps = 0.001;
      const slope = ((profileFn(Math.min(1, t + eps)) - profileFn(Math.max(0, t - eps))) / (2 * eps)) * (opts.thickness / opts.bezel);
      const norm = Math.sqrt(slope * slope + 1);
      const nx = -slope / norm;
      const ny = 1 / norm;
      const c = ny;
      const k = 1 - invIor * invIor * (1 - c * c);
      if (k < 0) arr[i] = 0;
      else {
        const f = invIor * c - Math.sqrt(k);
        const m = f * ny - invIor;
        const v = m < 0 ? ((f * nx) / -m) * opts.thickness * profileFn(t) : 0;
        arr[i] = v;
        if (Math.abs(v) > maxV) maxV = Math.abs(v);
      }
    }
    return { arr, max: maxV || 1 };
  })();

  const rad = (opts.light * Math.PI) / 180;
  const lx = Math.cos(rad);
  const ly = Math.sin(rad);
  const dispCanvas = document.createElement('canvas');
  const specCanvas = document.createElement('canvas');
  dispCanvas.width = specCanvas.width = cw;
  dispCanvas.height = specCanvas.height = ch;
  const dCtx = dispCanvas.getContext('2d');
  const sCtx = specCanvas.getContext('2d');
  const dImg = dCtx.createImageData(cw, ch);
  const sImg = sCtx.createImageData(cw, ch);
  const dd = dImg.data;
  const sd = sImg.data;

  for (let y = 0; y < ch; y++) {
    const py = (y + 0.5) / scale;
    for (let x = 0; x < cw; x++) {
      const px = (x + 0.5) / scale;
      const idx = 4 * (y * cw + x);
      const sx = px < hw ? -1 : 1;
      const sy = py < hh ? -1 : 1;
      const ax = Math.abs(px - hw) - (hw - r);
      const ay = Math.abs(py - hh) - (hh - r);
      let dist = 0;
      let nx = 0;
      let ny = 0;
      if (ax > 0 && ay > 0) {
        const e = Math.sqrt(ax * ax + ay * ay) || 1;
        dist = e - r;
        nx = (sx * ax) / e;
        ny = (sy * ay) / e;
      } else if (ax > ay) {
        dist = ax - r;
        nx = sx;
      } else {
        dist = ay - r;
        ny = sy;
      }
      const g = -dist;
      dd[idx + 2] = 128;
      dd[idx + 3] = 255;
      dd[idx] = dd[idx + 1] = 128;
      if (g >= 0 && g < bezel) {
        const p = prof.arr[Math.min(127, Math.round((g / bezel) * 127))] / prof.max;
        dd[idx] = Math.round(128 - nx * p * 127);
        dd[idx + 1] = Math.round(128 - ny * p * 127);
        const dot = Math.abs(nx * lx + ny * ly);
        let q = Math.max(0, 1 - g / opts.specWidth);
        q = q * q * (3 - 2 * q);
        const z = q * (0.12 + 0.88 * Math.pow(dot, 2.2));
        sd[idx] = sd[idx + 1] = sd[idx + 2] = 255;
        sd[idx + 3] = Math.round(255 * Math.min(1, z));
      }
    }
  }
  dCtx.putImageData(dImg, 0, 0);
  sCtx.putImageData(sImg, 0, 0);

  const dispUrl = dispCanvas.toDataURL();
  const specUrl = specCanvas.toDataURL();
  const dispScale = 2 * prof.max * opts.scaleRatio;

  const filter = el('filter', {
    id,
    x: 0,
    y: 0,
    width: w,
    height: h,
    filterUnits: 'userSpaceOnUse',
    primitiveUnits: 'userSpaceOnUse',
    'color-interpolation-filters': 'sRGB',
  });
  const doBlur = opts.blur > 0 && (!lite || opts.forceBlur);
  if (doBlur) {
    filter.appendChild(el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: opts.blur, result: 'b' }));
  }
  const feDispImg = el('feImage', { x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'm' });
  feDispImg.setAttribute('href', dispUrl);
  filter.appendChild(feDispImg);
  filter.appendChild(
    el('feDisplacementMap', {
      in: doBlur ? 'b' : 'SourceGraphic',
      in2: 'm',
      scale: dispScale.toFixed(2),
      xChannelSelector: 'R',
      yChannelSelector: 'G',
      result: 'ref0',
    })
  );
  const sat = opts.sat;
  const bri = opts.bri;
  const m = [
    0.213 + 0.787 * sat,
    0.715 - 0.715 * sat,
    0.072 - 0.072 * sat,
    0.213 - 0.213 * sat,
    0.715 + 0.285 * sat,
    0.072 - 0.072 * sat,
    0.213 - 0.213 * sat,
    0.715 - 0.715 * sat,
    0.072 + 0.928 * sat,
  ];
  filter.appendChild(
    el('feColorMatrix', {
      in: 'ref0',
      type: 'matrix',
      values: [
        m[0] * bri, m[1] * bri, m[2] * bri, 0, 0,
        m[3] * bri, m[4] * bri, m[5] * bri, 0, 0,
        m[6] * bri, m[7] * bri, m[8] * bri, 0, 0,
        0, 0, 0, 1, 0,
      ].map((v) => +v.toFixed(4)).join(' '),
      result: 'ref',
    })
  );
  const feSpecImg = el('feImage', { x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'sp' });
  feSpecImg.setAttribute('href', specUrl);
  filter.appendChild(feSpecImg);

  if (lite) {
    filter.appendChild(
      el('feComposite', {
        in: 'sp',
        in2: 'ref',
        operator: 'arithmetic',
        k1: 0,
        k2: 1.1 * opts.specOpacity,
        k3: 1,
        k4: 0,
      })
    );
  } else {
    filter.appendChild(el('feColorMatrix', { in: 'ref', type: 'saturate', values: opts.specSat, result: 'vivid' }));
    filter.appendChild(el('feComposite', { in: 'vivid', in2: 'sp', operator: 'in', result: 'glint' }));
    filter.appendChild(
      el('feComposite', {
        in: 'glint',
        in2: 'ref',
        operator: 'arithmetic',
        k1: 0,
        k2: opts.specOpacity,
        k3: 1,
        k4: 0,
        result: 'o1',
      })
    );
    filter.appendChild(
      el('feComposite', {
        in: 'sp',
        in2: 'o1',
        operator: 'arithmetic',
        k1: 0,
        k2: 0.75 * opts.specOpacity,
        k3: 1,
        k4: 0,
      })
    );
  }

  if (!svgHost) {
    svgHost = document.createElementNS(SVG_NS, 'svg');
    svgHost.setAttribute('aria-hidden', 'true');
    svgHost.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    document.body.appendChild(svgHost);
  }
  svgHost.appendChild(filter);
}

function applyToNode(node, opts) {
  if (opts.skip) {
    if (node.__lgk !== 'skip') {
      node.__lgk = 'skip';
      node.style.removeProperty('backdrop-filter');
      node.style.removeProperty('-webkit-backdrop-filter');
      node.classList.add('lgx-css');
    }
    return;
  }
  node.classList.remove('lgx-css');
  const w = Math.round(node.offsetWidth);
  const h = Math.round(node.offsetHeight);
  if (w < 8 || h < 8) return;
  const r = parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0;
  const key = `${w}x${h}r${Math.round(r)}${JSON.stringify(opts)}`;
  if (node.__lgk === key) return;
  node.__lgk = key;
  let id = cache[key];
  if (!id) {
    id = cache[key] = 'lgx' + ++filterCounter;
    buildFilter(id, w, h, r, opts);
  }
  node.style.setProperty('backdrop-filter', `url(#${id})`, 'important');
  node.style.setProperty('-webkit-backdrop-filter', `url(#${id})`, 'important');
}

export function initLiquidGlass() {
  const isChrome = window.chrome || /Chrome\//.test(navigator.userAgent);
  if (!isChrome || window.innerWidth <= 880) return () => {};

  document.documentElement.classList.add('lgx-ready');
  const baseOpts = { blur: 1.2, specSat: 5, specOpacity: 0.38, sat: 1.35, bri: 1.06 };
  const btnSel = '.nav-cta,.cta-pill,.btn-line,.btn-fill,.pr-toggle,.snd,.pv-back,.pv-cta,.pv-next-pill,.pv-live-full,.pvd-zoom,.pvl-btn,.pv-live-skip';

  const queue = [];
  let scheduled = false;
  const ric = window.requestIdleCallback || ((cb) => setTimeout(() => cb({ timeRemaining: () => 8 }), 16));

  function flush(deadline) {
    while (queue.length && deadline.timeRemaining() > 4) {
      const node = queue.shift();
      if (!document.body.contains(node)) continue;
      if (node.__lgf) Object.assign(node.__lgo, node.__lgf(node));
      applyToNode(node, node.__lgo);
    }
    if (queue.length) ric(flush, { timeout: 300 });
    else scheduled = false;
  }

  function enqueue(node) {
    if (queue.indexOf(node) < 0) queue.push(node);
    if (!scheduled) {
      scheduled = true;
      ric(flush, { timeout: 300 });
    }
  }

  const ro = window.ResizeObserver
    ? new ResizeObserver((entries) => {
        entries.forEach((entry) => {
          const n = entry.target;
          clearTimeout(n.__lgt);
          n.__lgt = setTimeout(() => enqueue(n), 120);
        });
      })
    : null;

  function optFor(node) {
    const h = node.offsetHeight;
    const o = { ...defaults, ...baseOpts };
    if (node.offsetWidth * h > 40000) {
      o.skip = true;
      return o;
    }
    const large = h > 200;
    o.bezel = large ? 30 : Math.max(6, 0.5 * h);
    o.thickness = large ? 36 : Math.max(10, Math.min(40, 0.9 * h));
    return o;
  }

  function scan() {
    document.querySelectorAll('.svc-plaque,.glass,.glass-soft,.svc-card,.pr-card,.bk,.bk-row,.cl,.sl-glass,.ck,.snd,.btn-line,.pr-toggle,.rd-cta,.rd-keys,.pv-bar .pv-back,.pv-cta').forEach((n) => {
      if (n.__lgChk || n.closest('.mobile,.loader,.lq-drop,.nav')) return;
      n.__lgChk = 1;
      n.classList.add('lgx');
      if (n.parentElement && n.parentElement.closest('.lgx')) {
        n.classList.add('lgx-rim');
      } else {
        n.__lgf = optFor;
        n.__lgo = optFor(n);
        n.__lgk = null;
        n.classList.add('lgx-on');
        enqueue(n);
        if (ro) ro.observe(n);
      }
    });
  }

  const timer = setTimeout(scan, 300);
  let moTimer = 0;
  const mo = new MutationObserver(() => {
    clearTimeout(moTimer);
    moTimer = setTimeout(scan, 250);
  });
  mo.observe(document.body, { childList: true, subtree: true });

  const onMove = (e) => {
    const node = e.target.closest && e.target.closest(btnSel);
    if (!node) return;
    const r = node.getBoundingClientRect();
    node.style.setProperty('--lx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
    node.style.setProperty('--ly', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
  };
  const onOver = (e) => {
    const node = e.target.closest && e.target.closest(btnSel);
    if (node) node.classList.add('lq-hot');
  };
  const onOut = (e) => {
    const node = e.target.closest && e.target.closest(btnSel);
    if (node && !node.contains(e.relatedTarget)) node.classList.remove('lq-hot', 'lq-down');
  };
  const onDown = (e) => {
    const node = e.target.closest && e.target.closest(btnSel);
    if (node) node.classList.add('lq-down');
  };
  const onUp = () => {
    document.querySelectorAll('.lq-down').forEach((n) => n.classList.remove('lq-down'));
  };

  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerover', onOver);
  document.addEventListener('pointerout', onOut);
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('pointerup', onUp);

  return () => {
    clearTimeout(timer);
    clearTimeout(moTimer);
    mo.disconnect();
    if (ro) ro.disconnect();
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerover', onOver);
    document.removeEventListener('pointerout', onOut);
    document.removeEventListener('pointerdown', onDown);
    document.removeEventListener('pointerup', onUp);
  };
}
