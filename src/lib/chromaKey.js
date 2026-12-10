let sharedGlk = null;

function keepPlaying(video, visible, now) {
  if (!visible || (window.__covered && window.__covered())) return;
  if (video.readyState < 2) {
    if (!video.__kicked) {
      video.__kicked = true;
      try {
        video.preload = 'auto';
        video.load();
      } catch {}
    }
    return;
  }
  const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!rm && video.paused) {
    const backoff = (video.__fails || 0) >= 3 ? 10000 : 1000;
    if (!video.__lastPlay || now - video.__lastPlay > backoff) {
      video.__lastPlay = now;
      try {
        const p = video.play();
        if (p && p.then) {
          p.then(
            () => {
              video.__fails = 0;
            },
            () => {
              video.__fails = (video.__fails || 0) + 1;
            }
          );
        }
      } catch {
        video.__fails = (video.__fails || 0) + 1;
      }
    }
  }
}

export function getGlKeyer() {
  if (sharedGlk) return sharedGlk;
  const mobile = window.innerWidth <= 880;
  const size = mobile ? 360 : 720;

  let off = null;
  let fallbackCanvas = null;
  let useBitmap = false;
  try {
    if (!mobile && window.OffscreenCanvas && 'transferToImageBitmap' in OffscreenCanvas.prototype) {
      off = new OffscreenCanvas(size, size);
      const test = document.createElement('canvas');
      useBitmap = !!test.getContext('bitmaprenderer');
      if (!useBitmap) off = null;
    }
  } catch {
    off = null;
    useBitmap = false;
  }

  const target = off || (fallbackCanvas = document.createElement('canvas'));
  if (fallbackCanvas) {
    fallbackCanvas.width = size;
    fallbackCanvas.height = size;
  }

  let gl = null;
  try {
    gl =
      target.getContext('webgl', { premultipliedAlpha: false, alpha: true, preserveDrawingBuffer: false, antialias: false }) ||
      target.getContext('experimental-webgl', { premultipliedAlpha: false, alpha: true });
  } catch {}
  if (!gl) return null;

  const hasDeriv = !!gl.getExtension('OES_standard_derivatives');

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  }

  const vs = compile(
    gl.VERTEX_SHADER,
    'attribute vec2 p;varying vec2 uv;void main(){uv=vec2((p.x+1.0)*0.5,1.0-(p.y+1.0)*0.5);gl_Position=vec4(p,0.0,1.0);}'
  );
  if (!vs) return null;

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.disable(gl.BLEND);
  gl.clearColor(0, 0, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

  const progs = {};
  sharedGlk = {
    gl,
    hasDeriv,
    prog(name, fsSrc) {
      if (progs[name]) return progs[name];
      const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      if (!fs) return null;
      const pr = gl.createProgram();
      gl.attachShader(pr, vs);
      gl.attachShader(pr, fs);
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
      progs[name] = {
        pr,
        lp: gl.getAttribLocation(pr, 'p'),
        t0: gl.getUniformLocation(pr, 't0'),
        t1: gl.getUniformLocation(pr, 't1'),
        k: gl.getUniformLocation(pr, 'k'),
      };
      return progs[name];
    },
    tex() {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return t;
    },
    upload(tex, video) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    },
    draw(prog, tex0, tex1, k, destCanvas) {
      gl.useProgram(prog.pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(prog.lp);
      gl.vertexAttribPointer(prog.lp, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex0);
      gl.uniform1i(prog.t0, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tex1);
      gl.uniform1i(prog.t1, 1);
      if (prog.k) gl.uniform1f(prog.k, k);
      gl.viewport(0, 0, size, size);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (useBitmap) {
        let br = destCanvas.__br;
        if (br === undefined) br = destCanvas.__br = destCanvas.getContext('bitmaprenderer');
        if (br) {
          try {
            br.transferFromImageBitmap(off.transferToImageBitmap());
            return true;
          } catch {
            return false;
          }
        }
        return false;
      }
      let ctx = destCanvas.__ctx;
      if (ctx === undefined) ctx = destCanvas.__ctx = destCanvas.getContext('2d');
      if (!ctx) return false;
      ctx.clearRect(0, 0, destCanvas.width, destCanvas.height);
      ctx.drawImage(fallbackCanvas, 0, 0, size, size, 0, 0, destCanvas.width, destCanvas.height);
      return true;
    },
  };
  return sharedGlk;
}

export function attachServiceVideo(video, canvas, { chroma = true, alphaSrc = null, msrc = null, isFrozen = null } = {}) {
  if (!video || !canvas) return () => {};
  let disposed = false;
  let rafId = 0;
  let io = null;

  const mobile = window.innerWidth <= 880;
  if (mobile && msrc) video.setAttribute('src', msrc);
  if (mobile && canvas.width > 320) {
    canvas.width = 300;
    canvas.height = 300;
  }

  let posterEl = null;
  if (alphaSrc && video.parentNode) {
    posterEl = video.parentNode.querySelector('.svc-poster');
    if (!posterEl) {
      posterEl = document.createElement('img');
      posterEl.className = 'svc-poster';
      posterEl.alt = '';
      posterEl.setAttribute('aria-hidden', 'true');
      posterEl.decoding = 'async';
      posterEl.src = alphaSrc.replace(/\.webm$/, '-poster.webp');
      video.parentNode.insertBefore(posterEl, video.parentNode.firstChild);
    }
    const hidePoster = () => {
      if (video.readyState >= 2) {
        posterEl.classList.add('off');
        video.removeEventListener('playing', hidePoster);
        video.removeEventListener('loadeddata', hidePoster);
      }
    };
    video.addEventListener('playing', hidePoster);
    video.addEventListener('loadeddata', hidePoster);

    const ua = navigator.userAgent;
    const isSafari = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox/.test(ua);
    let canAlphaWebm = false;
    try {
      canAlphaWebm = !isSafari && !!video.canPlayType('video/webm; codecs="vp9"');
    } catch {}

    if (canAlphaWebm) {
      canvas.style.display = 'none';
      video.setAttribute('src', alphaSrc);
      video.className = 'svc-vid-alpha';
      video.style.cssText = '';
      video.preload = 'none';
      let vis = !window.IntersectionObserver;
      if (window.IntersectionObserver) {
        io = new IntersectionObserver((entries) => {
          vis = entries[0].isIntersecting;
        }, { rootMargin: '200px' });
        io.observe(video);
      }
      const tickAlpha = (now) => {
        if (disposed) return;
        rafId = requestAnimationFrame(tickAlpha);
        const frozen = isFrozen ? isFrozen() : false;
        if (vis && !frozen) keepPlaying(video, vis, now);
        else if (!video.paused) {
          try {
            video.pause();
          } catch {}
        }
      };
      rafId = requestAnimationFrame(tickAlpha);
      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        if (io) io.disconnect();
      };
    }
  }

  const fallback = () => {
    try {
      canvas.style.display = 'none';
      video.className = 'svc-vid-fallback';
      video.style.cssText = '';
    } catch {}
  };

  const glk = getGlKeyer();
  if (!glk) {
    fallback();
    return () => {
      disposed = true;
    };
  }

  let prog = chroma
    ? glk.prog(
        'chroma',
        'precision highp float;varying vec2 uv;uniform sampler2D t0;uniform sampler2D t1;uniform float k;void main(){vec4 c=mix(texture2D(t0,uv),texture2D(t1,uv),k);float g=c.g-max(c.r,c.b);float a=1.0-smoothstep(0.04,0.22,g);float mx=max(c.r,max(c.g,c.b));float mn=min(c.r,min(c.g,c.b));float dd=mx-mn+1e-5;float h=(mx<=c.r+1e-6)?mod((c.g-c.b)/dd,6.0):((mx<=c.g+1e-6)?(c.b-c.r)/dd+2.0:(c.r-c.g)/dd+4.0);h*=60.0;float sat=dd/max(mx,1e-5);float greenish=smoothstep(66.0,74.0,h)*(1.0-smoothstep(165.0,175.0,h))*smoothstep(0.15,0.30,sat);a*=1.0-greenish;float spill=max(0.0,c.g-max(c.r,c.b)*1.05);c.g-=spill;c.rb+=spill*0.35;gl_FragColor=vec4(c.rgb,a);}'
      )
    : glk.hasDeriv
    ? glk.prog(
        'luma-aa',
        '#extension GL_OES_standard_derivatives : enable\nprecision highp float;varying vec2 uv;uniform sampler2D t0;uniform sampler2D t1;uniform float k;void main(){vec4 c=mix(texture2D(t0,uv),texture2D(t1,uv),k);float l=max(max(c.r,c.g),c.b);float e=clamp(fwidth(l)*1.4,0.01,0.05);float a=smoothstep(0.12,0.15+e*2.0,l);gl_FragColor=vec4(c.rgb,a);}'
      )
    : null;

  if (!prog) {
    prog = glk.prog(
      'luma',
      'precision highp float;varying vec2 uv;uniform sampler2D t0;uniform sampler2D t1;uniform float k;void main(){vec4 c=mix(texture2D(t0,uv),texture2D(t1,uv),k);float l=max(max(c.r,c.g),c.b);float a=smoothstep(0.12,0.22,l);gl_FragColor=vec4(c.rgb,a);}'
    );
  }
  if (!prog) {
    fallback();
    return () => {};
  }

  const textures = [glk.tex(), glk.tex()];
  let broken = false;
  let vis = !window.IntersectionObserver;
  let curIdx = 0;
  let prevIdx = 1;
  let blending = false;
  let blendStart = 0;
  let prevTime = -1;
  let lastDraw = 0;

  if (window.IntersectionObserver) {
    io = new IntersectionObserver((entries) => {
      vis = entries[0].isIntersecting;
    }, { rootMargin: '200px' });
    io.observe(canvas);
  }

  const frame = (now) => {
    if (disposed) return;
    rafId = requestAnimationFrame(frame);
    if (!vis || (window.__covered && window.__covered()) || broken) return;
    const frozen = isFrozen ? isFrozen() : false;
    if (!frozen) keepPlaying(video, vis, now);
    else if (!video.paused) {
      try {
        video.pause();
      } catch {}
    }
    if (video.readyState < 2) return;
    if (now - lastDraw < (mobile ? 66 : 32) && !blending) return;
    lastDraw = now;
    const ct = video.currentTime || 0;
    if (prevTime >= 0 && prevTime - ct > 0.2 && !blending) {
      prevIdx = 1 - curIdx;
      blending = true;
      blendStart = now;
    }
    try {
      glk.upload(textures[curIdx], video);
    } catch {
      broken = true;
      fallback();
      return;
    }
    let k = 1;
    let a = curIdx;
    let b = curIdx;
    if (blending) {
      k = (now - blendStart) / 150;
      if (k >= 1) {
        k = 1;
        blending = false;
      }
      a = prevIdx;
      b = curIdx;
    }
    if (!glk.draw(prog, textures[a], textures[b], k, canvas)) {
      broken = true;
      fallback();
      return;
    }
    if (!blending) curIdx = 1 - curIdx;
    prevTime = ct;
  };
  rafId = requestAnimationFrame(frame);

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    if (io) io.disconnect();
  };
}

export function attachBustChroma(video, canvas, msrc) {
  if (!video || !canvas) return () => {};
  let disposed = false;
  let rafId = 0;
  let io = null;
  const mobile = window.innerWidth <= 880;
  if (mobile && msrc) video.setAttribute('src', msrc);

  const fallback = () => {
    try {
      canvas.style.display = 'none';
      video.className = 'bustvid-fallback';
      video.style.cssText = '';
    } catch {}
  };

  const glk = getGlKeyer();
  if (!glk) {
    fallback();
    return () => {};
  }

  const prog = glk.prog(
    mobile ? 'bust-sq' : 'bust',
    `precision mediump float;varying vec2 uv;uniform sampler2D t0;uniform sampler2D t1;uniform float k;void main(){float cw=${
      mobile ? '1.0' : '0.5625'
    };float ux=0.5+(uv.x-0.5)*cw;if(ux<0.0||ux>1.0){discard;}vec4 c=texture2D(t0,vec2(ux,uv.y));float l=max(max(c.r,c.g),c.b);float a=smoothstep(0.045,0.22,l);gl_FragColor=vec4(c.rgb,a);}`
  );
  if (!prog) {
    fallback();
    return () => {};
  }

  const tex = glk.tex();
  let broken = false;
  let lastDraw = 0;
  let vis = !window.IntersectionObserver;
  if (window.IntersectionObserver) {
    io = new IntersectionObserver((entries) => {
      vis = entries[0].isIntersecting;
    }, { rootMargin: '200px' });
    io.observe(canvas);
  }

  const frame = (now) => {
    if (disposed) return;
    rafId = requestAnimationFrame(frame);
    if (!vis || (window.__covered && window.__covered())) return;
    keepPlaying(video, vis, now);
    if (now - lastDraw < (mobile ? 66 : 32) || video.readyState < 2 || broken) return;
    lastDraw = now;
    try {
      glk.upload(tex, video);
    } catch {
      broken = true;
      fallback();
      return;
    }
    if (!glk.draw(prog, tex, tex, 1, canvas)) {
      broken = true;
      fallback();
    }
  };
  rafId = requestAnimationFrame(frame);

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    if (io) io.disconnect();
  };
}
