import { useEffect, useRef } from 'react';

export default function BackgroundMesh() {
  const meshRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const mesh = meshRef.current;
    const rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let px = 0;
    let py = 0;
    let rafMesh = 0;
    let rafGl = 0;

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const tickMesh = () => {
      rafMesh = requestAnimationFrame(tickMesh);
      if (window.__screenCovered && window.__screenCovered()) return;
      if (!rm && mesh) {
        const ax = mx / window.innerWidth - 0.5;
        const ay = my / window.innerHeight - 0.5;
        px += 0.05 * (55 * ax - px);
        py += 0.05 * (55 * ay - py);
        mesh.style.transform = `translate(${px.toFixed(2)}px,${py.toFixed(2)}px)`;
      }
    };
    rafMesh = requestAnimationFrame(tickMesh);

    // WebGL Fluid background
    if (canvas && !rm) {
      let gl = null;
      try {
        gl =
          canvas.getContext('webgl', { alpha: false, antialias: false }) ||
          canvas.getContext('experimental-webgl');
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
uniform vec2 res;uniform float t;uniform vec2 mo;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.0;a*=0.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/res.xy;float ar=res.x/res.y;vec2 p=vec2(uv.x*ar,uv.y);
  float n=fbm(p*2.0+t*0.05);p+=0.09*vec2(fbm(p*1.5+t*0.05+n),fbm(p*1.5-t*0.04));
  vec2 b0=vec2((0.38+0.30*sin(t*0.16))*ar,0.46+0.26*cos(t*0.13));
  vec2 b1=vec2((0.64+0.26*cos(t*0.12))*ar,0.56+0.28*sin(t*0.11));
  vec2 b2=vec2((0.34+0.26*sin(t*0.10+1.0))*ar,0.60+0.24*cos(t*0.15));
  vec2 bm=vec2(mo.x*ar,mo.y);
  float f=0.0;
  f+=0.27/(length(p-b0)+0.05);f+=0.22/(length(p-b1)+0.05);f+=0.25/(length(p-b2)+0.05);f+=0.17/(length(p-bm)+0.05);
  float m=smoothstep(1.1,2.6,f);
  float hue=fbm(p*1.3-t*0.04);
  vec3 OR=vec3(0.80,0.40,0.13),GR=vec3(0.46,0.10,0.15),OR2=vec3(0.90,0.63,0.17),BG=vec3(0.027,0.020,0.016);
  vec3 col=mix(OR,GR,smoothstep(0.35,0.66,hue));col=mix(col,OR2,smoothstep(0.55,1.0,m)*0.5);
  vec3 oc=mix(BG,col,m)*0.75;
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
            const uMo = gl.getUniformLocation(prog, 'mo');

            const dpr = 0.5 * Math.min(window.devicePixelRatio || 1, 1.5);
            const resize = () => {
              const w = Math.max(2, (window.innerWidth * dpr) | 0);
              const h = Math.max(2, (window.innerHeight * dpr) | 0);
              canvas.width = w;
              canvas.height = h;
              gl.viewport(0, 0, w, h);
            };
            resize();
            window.addEventListener('resize', resize);
            if (mesh) mesh.style.opacity = '0.25';

            let smx = 0.5;
            let smy = 0.5;
            const start = performance.now();
            const renderGl = (now) => {
              rafGl = requestAnimationFrame(renderGl);
              if (document.hidden || (window.__covered && window.__covered())) return;
              smx += 0.05 * (mx / window.innerWidth - smx);
              smy += 0.05 * (1 - my / window.innerHeight - smy);
              gl.uniform2f(uRes, canvas.width, canvas.height);
              gl.uniform1f(uTime, 0.001 * (now - start));
              gl.uniform2f(uMo, smx, smy);
              gl.drawArrays(gl.TRIANGLES, 0, 3);
            };
            rafGl = requestAnimationFrame(renderGl);

            return () => {
              window.removeEventListener('pointermove', onMove);
              window.removeEventListener('resize', resize);
              cancelAnimationFrame(rafMesh);
              cancelAnimationFrame(rafGl);
            };
          }
        }
      }
    }

    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(rafMesh);
      cancelAnimationFrame(rafGl);
    };
  }, []);

  return (
    <div className="bg" aria-hidden="true">
      <div className="mesh" id="mesh" ref={meshRef}>
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
      </div>
      <canvas className="fluid" id="fluid" ref={canvasRef} />
      <div className="grain" />
      <div className="vignette" />
    </div>
  );
}
