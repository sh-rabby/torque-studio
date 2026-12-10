import { useEffect, useRef, useState } from 'react';
import { enableSound } from '../../lib/sound';

export default function Preloader({ onReady }) {
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);
  const [removed, setRemoved] = useState(false);
  const fluidRef = useRef(null);
  const vidRef = useRef(null);

  useEffect(() => {
    document.body.classList.add('loading');
    const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    let seen = false;
    try {
      seen = !!sessionStorage.getItem('tq_seen');
      sessionStorage.setItem('tq_seen', '1');
    } catch {}

    const finish = () => {
      setDone(true);
      document.body.classList.remove('loading');
      onReady?.();
      setTimeout(() => {
        setRemoved(true);
      }, 820);
    };

    window.__enterSite = finish;

    let rafPct = 0;
    let doneTimer = 0;
    if (rm) {
      setPct(100);
      doneTimer = setTimeout(finish, 400);
    } else {
      const dur = window.innerWidth <= 880 ? (seen ? 400 : 900) : seen ? 600 : 1500;
      const start = performance.now();
      const step = (now) => {
        const p = Math.max(0, Math.min(1, (now - start) / dur));
        setPct(Math.round(100 * p));
        if (p < 1) rafPct = requestAnimationFrame(step);
        else doneTimer = setTimeout(finish, 160);
      };
      rafPct = requestAnimationFrame(step);
    }

    // Loader fluid WebGL shader
    const canvas = fluidRef.current;
    let rafFluid = 0;
    let cleanupResize = null;
    if (canvas) {
      if (window.innerWidth <= 880) {
        canvas.style.background =
          'radial-gradient(80% 60% at 30% 40%,rgba(204,102,33,.85),rgba(118,26,38,.5) 45%,rgba(7,5,4,1) 75%),#07050a';
      } else {
        let gl = null;
        try {
          gl = canvas.getContext('webgl', { alpha: false, antialias: false }) || canvas.getContext('experimental-webgl');
        } catch {}
        if (gl) {
          const compile = (type, src) => {
            const sh = gl.createShader(type);
            gl.shaderSource(sh, src);
            gl.compileShader(sh);
            return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
          };
          const vs = compile(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}');
          const fs = compile(
            gl.FRAGMENT_SHADER,
            `precision highp float;
uniform vec2 res;uniform float t;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.0;a*=0.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/res.xy;float ar=res.x/res.y;vec2 p=vec2(uv.x*ar,uv.y);
  float n=fbm(p*2.0+t*0.05);p+=0.09*vec2(fbm(p*1.5+t*0.05+n),fbm(p*1.5-t*0.04));
  vec2 b0=vec2((0.38+0.30*sin(t*0.16))*ar,0.46+0.26*cos(t*0.13));
  vec2 b1=vec2((0.64+0.26*cos(t*0.12))*ar,0.56+0.28*sin(t*0.11));
  vec2 b2=vec2((0.34+0.26*sin(t*0.10+1.0))*ar,0.60+0.24*cos(t*0.15));
  float f=0.0;
  f+=0.27/(length(p-b0)+0.05);f+=0.22/(length(p-b1)+0.05);f+=0.25/(length(p-b2)+0.05);
  float m=smoothstep(1.1,2.6,f);
  float hue=fbm(p*1.3-t*0.04);
  vec3 OR=vec3(0.80,0.40,0.13),GR=vec3(0.46,0.10,0.15),OR2=vec3(0.90,0.63,0.17),BG=vec3(0.027,0.020,0.016);
  vec3 col=mix(OR,GR,smoothstep(0.35,0.66,hue));col=mix(col,OR2,smoothstep(0.55,1.0,m)*0.5);
  vec3 oc=mix(BG,col,m)*0.82;
  gl_FragColor=vec4(oc,1.0);
}`
          );
          if (vs && fs) {
            const prog = gl.createProgram();
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.linkProgram(prog);
            if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
              gl.useProgram(prog);
              const buf = gl.createBuffer();
              gl.bindBuffer(gl.ARRAY_BUFFER, buf);
              gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
              const loc = gl.getAttribLocation(prog, 'p');
              gl.enableVertexAttribArray(loc);
              gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
              const uRes = gl.getUniformLocation(prog, 'res');
              const uTime = gl.getUniformLocation(prog, 't');
              const dpr = 0.6 * Math.min(window.devicePixelRatio || 1, 1.5);
              const resize = () => {
                const w = Math.max(2, (window.innerWidth * dpr) | 0);
                const h = Math.max(2, (window.innerHeight * dpr) | 0);
                canvas.width = w;
                canvas.height = h;
                gl.viewport(0, 0, w, h);
              };
              resize();
              window.addEventListener('resize', resize);
              cleanupResize = () => window.removeEventListener('resize', resize);
              const st = performance.now();
              const draw = (now) => {
                if (!fluidRef.current) return;
                rafFluid = requestAnimationFrame(draw);
                gl.uniform2f(uRes, canvas.width, canvas.height);
                gl.uniform1f(uTime, 0.001 * (now - st));
                gl.drawArrays(gl.TRIANGLES, 0, 3);
              };
              rafFluid = requestAnimationFrame(draw);
            }
          }
        }
      }
    }

    if (vidRef.current) {
      vidRef.current.play().catch(() => {});
    }

    return () => {
      document.body.classList.remove('loading');
      cancelAnimationFrame(rafPct);
      cancelAnimationFrame(rafFluid);
      clearTimeout(doneTimer);
      cleanupResize?.();
    };
  }, [onReady]);

  if (removed) return null;

  return (
    <div
      className={`loader${done ? ' done' : ''}`}
      id="loader"
      aria-hidden="true"
      onClick={() => {
        enableSound();
        if (pct > 30 && !done) {
          setDone(true);
          document.body.classList.remove('loading');
          onReady?.();
          setTimeout(() => setRemoved(true), 820);
        }
      }}
    >
      <canvas className="ld-fluid" id="ldFluid" ref={fluidRef} />
      <div className="mesh">
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
      </div>
      <video
        ref={vidRef}
        className="loader-orbvid ok"
        id="loaderOrb"
        src="/media/e91f9f36-0fc9-4d11-9386-b5b1c8c91e60.mp4"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
      />
      <div className="ld-streak" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <canvas className="loader-3d" id="loader3d" />
      <div className="ld-pct" id="ldPct">
        {pct}
        <span>%</span>
      </div>
      <div className="loader-scrim" />
      <div className="ld-hint">
        <span className="d" /> Sound on · click anywhere to start
      </div>
    </div>
  );
}
