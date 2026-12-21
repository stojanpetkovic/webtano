'use client';

import { useEffect, useRef } from 'react';

/*
 * The homepage's moving centrepiece: a cloud of light points drawn with WebGL.
 * At rest it is a slowly turning sphere that leans toward the pointer; as the
 * page scrolls past the hero it unfolds into a flowing wave and fades out.
 * No libraries: one small shader pair. It pauses off screen, draws a single
 * still frame for reduced motion, and leaves the CSS glow behind it if WebGL
 * is not available.
 */

const VERT = `
attribute vec3 aA;
attribute vec3 aB;
attribute float aR;
uniform float uT;
uniform float uMorph;
uniform float uAspect;
uniform float uPx;
uniform float uScale;
uniform vec2 uOffset;
uniform vec2 uMouse;
uniform vec2 uPointer;
varying float vAlpha;
varying float vTone;

mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }

void main() {
  // Sphere that breathes, with ripples running over its surface.
  float ripple = sin(aA.y * 6.0 + uT * 1.4) * 0.035 + sin(aA.x * 5.0 - uT * 1.1 + aR * 6.2831) * 0.025;
  vec3 a = aA * (1.0 + ripple);
  // Flowing wave field.
  vec3 b = aB;
  b.y += sin(b.x * 1.3 + uT * 0.9) * 0.28 + cos(b.z * 1.7 + uT * 0.7) * 0.22;
  // Points leave the sphere at slightly different moments, so it unfolds rather than snaps.
  float m = smoothstep(0.0, 1.0, clamp(uMorph * 1.6 - aR * 0.6, 0.0, 1.0));
  vec3 p = mix(a, b, m);
  p = rotY(uT * 0.09 + uMouse.x * 0.45) * rotX(-0.18 - uMouse.y * 0.3 + m * 0.42) * p;
  p *= uScale;
  p.z -= 4.6;
  float f = 2.4;
  vec2 proj = p.xy * f / -p.z;
  vec2 pos = vec2(proj.x / uAspect + uOffset.x, proj.y + uOffset.y);
  // Points near the pointer drift away from it, like a hand passing through.
  vec2 away = pos - uPointer;
  away.x *= uAspect;
  float near = exp(-dot(away, away) * 9.0);
  pos += normalize(away + 1e-4) * near * 0.09 * vec2(1.0 / uAspect, 1.0);
  gl_Position = vec4(pos, 0.0, 1.0);
  float depth = smoothstep(-6.2, -3.2, p.z);
  gl_PointSize = uPx * (0.7 + aR * 1.6) * (0.5 + depth * 1.1) * 7.0 / -p.z * (1.0 + near * 1.5);
  vAlpha = (0.15 + depth * 0.95) * (1.0 - uMorph * 0.3) + near * 0.6;
  vTone = clamp(aR * 0.6 + (aA.y * 0.5 + 0.5) * 0.4, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
varying float vAlpha;
varying float vTone;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a *= a;
  vec3 navy = vec3(0.145, 0.388, 0.922);
  vec3 cyan = vec3(0.004, 0.686, 0.914);
  vec3 ice = vec3(0.72, 0.91, 1.0);
  vec3 col = mix(navy, cyan, vTone);
  col = mix(col, ice, smoothstep(0.82, 1.0, vTone) * 0.7);
  gl_FragColor = vec4(col * a * vAlpha, a * vAlpha);
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

function buildPoints(count: number) {
  const a = new Float32Array(count * 3);
  const b = new Float32Array(count * 3);
  const r = new Float32Array(count);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const side = Math.ceil(Math.sqrt(count));
  // Most points make the sphere; the rest a tilted orbit ring around it.
  const sphere = Math.round(count * 0.82);
  for (let i = 0; i < count; i++) {
    if (i < sphere) {
      // Even spread over the sphere (Fibonacci lattice).
      const y = 1 - (i / (sphere - 1)) * 2;
      const rad = Math.sqrt(1 - y * y);
      const th = golden * i;
      a[i * 3] = Math.cos(th) * rad * 1.2;
      a[i * 3 + 1] = y * 1.2;
      a[i * 3 + 2] = Math.sin(th) * rad * 1.2;
    } else {
      const th = Math.random() * Math.PI * 2;
      const rr = 1.6 + (Math.random() - 0.5) * 0.18 + (Math.random() < 0.3 ? 0.18 : 0);
      const x = Math.cos(th) * rr, z = Math.sin(th) * rr, y = (Math.random() - 0.5) * 0.05;
      // Tilt the ring 22 degrees around x and 10 around z.
      const c1 = Math.cos(0.38), s1 = Math.sin(0.38), c2 = Math.cos(0.17), s2 = Math.sin(0.17);
      const y1 = y * c1 - z * s1, z1 = y * s1 + z * c1;
      a[i * 3] = x * c2 - y1 * s2;
      a[i * 3 + 1] = x * s2 + y1 * c2;
      a[i * 3 + 2] = z1;
    }
    // A square grid for the wave, shuffled against the sphere order so the unfold swirls.
    const j = (i * 7919) % count;
    const gx = (j % side) / side - 0.5;
    const gz = Math.floor(j / side) / side - 0.5;
    b[i * 3] = gx * 6.5;
    b[i * 3 + 1] = -0.6;
    b[i * 3 + 2] = gz * 6.5;
    r[i] = Math.random();
  }
  return { a, b, r };
}

export function HeroScene() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const hero = canvas?.parentElement;
    if (!canvas || !hero) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const small = window.matchMedia('(max-width: 767px)').matches;
    const count = small ? 6000 : 14000;
    const { a, b, r } = buildPoints(count);
    const attr = (name: string, data: Float32Array, size: number) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    attr('aA', a, 3);
    attr('aB', b, 3);
    attr('aR', r, 1);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uT = u('uT'), uMorph = u('uMorph'), uAspect = u('uAspect'), uPx = u('uPx'), uScale = u('uScale'), uOffset = u('uOffset'), uMouse = u('uMouse'), uPointer = u('uPointer');

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const wide = w >= 1024;
      gl.uniform1f(uAspect, w / h);
      gl.uniform1f(uPx, dpr);
      // Desktop: the sphere sits right of the headline. Phones: centred, behind the text.
      gl.uniform1f(uScale, wide ? 0.92 : 0.78);
      gl.uniform2f(uOffset, wide ? 0.46 : 0, wide ? 0.04 : 0.12);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Pointer and scroll eased toward their targets, so motion stays smooth.
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, px: 9, py: 9, tpx: 9, tpy: 9 };
    let morph = 0, morphTarget = 0;
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      const box = canvas.getBoundingClientRect();
      mouse.tpx = ((e.clientX - box.left) / box.width) * 2 - 1;
      mouse.tpy = 1 - ((e.clientY - box.top) / box.height) * 2;
    };
    const onScroll = () => {
      morphTarget = Math.min(1, Math.max(0, window.scrollY / (hero.offsetHeight * 0.85)));
    };
    onScroll();
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let visible = true;
    const start = performance.now();
    const draw = (now: number) => {
      const t = still ? 8 : (now - start) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;
      mouse.px += (mouse.tpx - mouse.px) * 0.12;
      mouse.py += (mouse.tpy - mouse.py) * 0.12;
      morph += (morphTarget - morph) * 0.08;
      gl.uniform1f(uT, t);
      gl.uniform1f(uMorph, morph);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform2f(uPointer, mouse.px, mouse.py);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
      if (!still && visible) frame = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) frame = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    frame = requestAnimationFrame(draw);
    canvas.dataset.ready = 'true';

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      // The context stays: a remount (React dev mode, fast refresh) asks this canvas for it again.
      gl.deleteProgram(prog);
    };
  }, []);

  return <canvas ref={ref} data-ready="false" className="hero-canvas pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}
