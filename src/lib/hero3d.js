let mountCounter = 0;

export function configureHero3DConfig() {
  window.__TQ_T = {
    glb: '/tq/T.glb',
    env: '/tq/env3.hdr',
    hold: 5.2,
    trans: 1,
    order: ['copper', 'stonefire', 'marble', 'prism', 'liquid', 'fluted', 'drift'],
    looks: {
      copper: {
        color: '/tq/copper_color.webp',
        orm: '/tq/copper_orm.webp',
        normal: '/tq/copper_normal.webp',
        kind: 'std',
        params: {},
      },
      stonefire: {
        color: '/tq/rock_color.webp',
        orm: '/tq/rock_orm.webp',
        normal: '/tq/rock_normal.webp',
        glb: '/tq/T_rock.glb',
        kind: 'fire',
        params: { nscale: 1.8 },
      },
      marble: {
        color: '/tq/marble_color.webp',
        orm: '/tq/marble_orm.webp',
        normal: '/tq/marble_normal.webp',
        kind: 'std',
        params: { clearcoat: 1, clearcoatRoughness: 0.03 },
      },
      prism: {
        color: '/tq/prism_color.webp',
        orm: '/tq/prism_orm.webp',
        normal: '/tq/prism_normal.webp',
        glb: '/tq/T_prism.glb',
        kind: 'crystal',
        params: { ior: 1.56, disp: 0.05, base: 0.3, refr: 2.6, abs: '#fbfcff' },
      },
      liquid: {
        color: '/tq/liquid_color.webp',
        orm: '/tq/liquid_orm.webp',
        normal: '/tq/liquid_normal.webp',
        glb: '/tq/T_liquid.glb',
        kind: 'liquid',
        params: { ice: 1 },
      },
      fluted: {
        color: '/tq/fluted_color.webp',
        orm: '/tq/fluted_orm.webp',
        normal: '/tq/fluted_normal.webp',
        glb: '/tq/T_fluted.glb',
        kind: 'glass',
        params: { ior: 1.5, disp: 0.02, base: 0.32, refr: 0.5 },
      },
      drift: {
        color: '/tq/drift_color.webp',
        orm: '/tq/drift_orm.webp',
        normal: '/tq/drift_normal.webp',
        glb: '/tq/T_drift.glb',
        kind: 'std',
        params: {},
      },
    },
    draco: '/draco/',
  };

  const soundNames = ['metal', 'fire', 'stone', 'crystal', 'ice', 'glass', 'wood'];
  window.__tqOnStart = (idx) => {
    if (idx < 0) return;
    if (window.__finishSound) {
      window.__finishSound(soundNames[idx], window.__tqUser ? 1 : 0.6);
    }
    window.__tqUser = false;
  };
}

export function mountHero3DEngine() {
  configureHero3DConfig();
  let script = null;
  let fallbackTimer = 0;

  // Defer by 1 tick so React StrictMode's immediate unmount cancels cleanly
  const startTimer = setTimeout(() => {
    const id = ++mountCounter;
    script = document.createElement('script');
    script.type = 'module';
    script.src = `/app.js?run=${id}`;
    document.body.appendChild(script);

    fallbackTimer = setTimeout(() => {
      const compose = document.getElementById('heroCompose');
      if (compose && !compose.classList.contains('has3d')) {
        compose.classList.add('no3d');
      }
    }, 4000);
  }, 0);

  return () => {
    clearTimeout(startTimer);
    clearTimeout(fallbackTimer);
    if (script && script.parentNode) script.parentNode.removeChild(script);
  };
}
