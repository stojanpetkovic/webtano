'use client';

import { useEffect, useRef } from 'react';
import { GLASS_FRAG, ORBIT_FRAG, ORBIT_VERT, QUAD_VERT } from './heroShaders';

/*
 * The homepage's centrepiece: liquid glass, rendered live with WebGL and no libraries.
 * Points of light sweep in from deep space and gather into the WebTano mark; it fills with
 * glass and the points fly off into a ring around it. From then on the glass keeps flowing
 * from one shape to the next: the mark, a dashboard, rising traffic, a funnel of leads. The pointer carries
 * a drop of its own that sticks to the glass, and a click moves on to the next shape.
 * The entrance plays once per visit.
 *
 * It pauses off screen, lowers its resolution on slow devices, draws one still frame for
 * reduced motion, and leaves the CSS glow behind it where WebGL is not available.
 */

type Vec3 = [number, number, number];
/** A glass rod: from, to, radius. */
type Rod = [Vec3, Vec3, number];
interface Shape {
  rods: Rod[];
  dot: [number, number, number, number];
}

const rod = (x1: number, y1: number, x2: number, y2: number, r: number): Rod => [[x1, y1, 0], [x2, y2, 0], r];

// Every shape has the same six rods and one dot, so each can flow into the next. Spare rods hide inside others.
const SHAPES: Shape[] = [
  // The mark, from public/brand/webtano-mark.svg.
  {
    rods: [
      rod(-1.2, 0.66, -0.6, -0.8, 0.215),
      rod(-0.6, -0.8, 0, 0.3, 0.215),
      rod(0, 0.3, 0.6, -0.8, 0.215),
      rod(0.6, -0.8, 1.07, 0.34, 0.215),
      rod(-1.2, 0.66, -0.6, -0.8, 0.2),
      rod(0.6, -0.8, 1.07, 0.34, 0.2),
    ],
    dot: [1.26, 0.92, 0, 0.275],
  },
  // The dashboard: a window with its top bar, and a trend line climbing to the dot.
  {
    rods: [
      rod(-1.3, 0.88, -1.3, -0.88, 0.1),
      rod(-1.3, -0.88, 1.3, -0.88, 0.1),
      rod(1.3, -0.88, 1.3, 0.88, 0.1),
      rod(1.3, 0.88, -1.3, 0.88, 0.1),
      rod(-1.3, 0.5, 1.3, 0.5, 0.05),
      rod(-0.86, -0.5, 0.18, -0.02, 0.1),
    ],
    dot: [0.72, 0.16, 0, 0.17],
  },
  // Traffic: five rising bars with the dot over the tallest.
  {
    rods: [
      rod(-1.16, -0.9, -1.16, -0.58, 0.19),
      rod(-0.58, -0.9, -0.58, -0.26, 0.19),
      rod(0, -0.9, 0, 0.06, 0.19),
      rod(1.16, -0.9, 1.16, 0.74, 0.19),
      rod(0.58, -0.9, 0.58, 0.38, 0.19),
      rod(1.16, -0.9, 1.16, 0.74, 0.18),
    ],
    dot: [1.16, 1.24, 0, 0.19],
  },
  // Leads: a funnel that narrows to a spout, with one lead dropping out of it.
  {
    rods: [
      rod(-1.3, 0.9, 1.3, 0.9, 0.09),
      rod(-1.3, 0.9, -0.22, -0.32, 0.12),
      rod(1.3, 0.9, 0.22, -0.32, 0.12),
      rod(0, -0.32, 0, -0.86, 0.2),
      rod(-0.72, 0.3, 0.72, 0.3, 0.06),
      rod(0, -0.32, 0, -0.86, 0.19),
    ],
    dot: [0, -1.32, 0, 0.17],
  },
];

// The entrance, in seconds: points gather into the mark, a light passes over it, glass fills it, points let go.
const GATHERED = 1.9;
const FILL = 2.5;
const INTRO = 3.7;
const INTRO_KEY = 'wt_hero_intro';
const HOLD = 4.4; // seconds a shape stays
const FLOW = 1.9; // seconds from one shape to the next

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
// Arrives a little past its target and settles, like something with weight.
const settle = (x: number) => 1 + 2.1 * Math.pow(x - 1, 3) + 1.1 * Math.pow(x - 1, 2);

function program(gl: WebGLRenderingContext, vert: string, frag: string) {
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  const cache = new Map<string, WebGLUniformLocation | null>();
  const u = (name: string) => {
    if (!cache.has(name)) cache.set(name, gl.getUniformLocation(prog, name));
    return cache.get(name)!;
  };
  return { prog, u };
}

/** The points: their place in the ring (angle, radius, height, speed), size and random, and their place on the mark. */
function buildOrbit(count: number, px: number) {
  const o = new Float32Array(count * 4);
  const s = new Float32Array(count * 2);
  const w = new Float32Array(count * 3);
  const { rods, dot } = SHAPES[0];
  for (let i = 0; i < count; i++) {
    const inner = Math.random() < 0.62;
    const spread = (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
    const radius = inner ? 1.98 + spread * 0.22 : 2.3 + spread * 0.8;
    o.set([Math.random() * Math.PI * 2, radius, spread * (inner ? 0.03 : 0.14), 0.16 / radius], i * 4);
    s.set([(1.3 + Math.pow(Math.random(), 4) * 3.2) * px, Math.random()], i * 2);
    // An even spot on the surface of the mark: on its dot, or around one of its four strokes.
    const z = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, c = Math.sqrt(1 - z * z);
    if (i % 9 === 0) {
      w.set([dot[0] + Math.cos(a) * c * dot[3], dot[1] + Math.sin(a) * c * dot[3], z * dot[3]], i * 3);
    } else {
      const [p, q, r] = rods[i % 4];
      const f = Math.random(), dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
      const side = Math.cos(a) * r;
      w.set([p[0] + dx * f - (dy / len) * side, p[1] + dy * f + (dx / len) * side, Math.sin(a) * r], i * 3);
    }
  }
  return { o, s, w };
}

export function HeroScene() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const hero = canvas?.parentElement;
    if (!canvas || !hero) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    // On phones the words wait for the mark (see .hero-copy in site.css); this lets them in.
    const reveal = () => {
      hero.dataset.stage = 'done';
    };
    const safety = window.setTimeout(reveal, 6000);
    const glass = gl && program(gl, QUAD_VERT, GLASS_FRAG);
    const orbit = gl && program(gl, ORBIT_VERT, ORBIT_FRAG);
    if (!gl || !glass || !orbit) {
      reveal();
      return () => window.clearTimeout(safety);
    }

    const small = window.matchMedia('(max-width: 767px)').matches;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const buffer = (data: Float32Array<ArrayBuffer>) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    };
    const count = small ? 2200 : 7000;
    const dust = buildOrbit(count, small ? 0.8 : 1);
    const quadBuf = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
    const orbitBuf = buffer(dust.o);
    const sizeBuf = buffer(dust.s);
    const markBuf = buffer(dust.w);
    const aP = gl.getAttribLocation(glass.prog, 'aP');
    const aO = gl.getAttribLocation(orbit.prog, 'aO');
    const aS = gl.getAttribLocation(orbit.prog, 'aS');
    const aW = gl.getAttribLocation(orbit.prog, 'aW');
    const point = (loc: number, buf: WebGLBuffer | null, size: number) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    // Quality is the share of the full resolution to draw; it drops when frames run late.
    let quality = 1;
    let dpr = 1;
    const view = { aspect: 1, scale: 1, x: 0, y: 0 };
    // Phones: the entrance plays large in the middle of the screen, then the mark settles
    // into the space above the headline. Both places are measured from the page.
    let phone = false;
    const big = { scale: 0.4, x: 0, y: 0.08 };
    const rest = { scale: 0.25, x: 0, y: 0.5 };
    const resize = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5) * quality;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      view.aspect = w / h;
      if (w >= 1024) {
        // Right of the headline, and never wider than the room it has there.
        view.scale = Math.min(0.88, (w / h) * 0.46);
        view.x = 0.47;
        view.y = 0.14;
      } else if (w >= 768) {
        view.scale = 0.42;
        view.x = 0.5;
        view.y = 0.42;
      }
      phone = w < 768;
      if (phone) {
        // One unit of the mark's space is 0.24 * h * scale pixels; the mark is about 3 wide and 2.4 tall.
        const unit = 0.24 * h;
        big.scale = Math.min((w * 0.84) / (3 * unit), (h * 0.42) / (2.4 * unit));
        big.y = 0.1;
        // The headline block is laid out at the bottom; the mark takes the room above it.
        const copy = hero.querySelector<HTMLElement>('[data-hero-copy]');
        // The first part of it that shows: the small label above the headline is hidden on phones.
        const first = copy ? ([...copy.children] as HTMLElement[]).find((el) => el.offsetHeight > 0) : null;
        const room = copy && first ? Math.max(copy.offsetTop + first.offsetTop - canvas.offsetTop, h * 0.2) : h * 0.4;
        // After the entrance the mark stays the hero: about 62% of the width, centred above the words.
        rest.scale = Math.min((room * 0.66) / (2.4 * unit), (w * 0.62) / (3 * unit));
        rest.y = 1 - (2 * room * 0.5) / h;
      }
    };
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (still) frame = requestAnimationFrame(draw);
    });

    // The pointer, eased, so everything that follows it moves smoothly.
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, dx: 0, dy: 0, dtx: 0, dty: 0, px: 9, py: 9, size: 0, last: -10 };
    // Someone who has already seen the entrance starts with the finished mark.
    let played = false;
    try {
      played = sessionStorage.getItem(INTRO_KEY) === '1';
    } catch {
      // Storage blocked: the entrance plays each time.
    }
    let clock = played ? INTRO : 0;
    const skipped = played;
    let age = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const box = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      const nx = ((e.clientX - box.left) / box.width) * 2 - 1;
      const ny = 1 - ((e.clientY - box.top) / box.height) * 2;
      mouse.px = nx;
      mouse.py = ny;
      mouse.dtx = (((nx - view.x) * view.aspect) / view.scale) * (5 / 2.4);
      mouse.dty = ((ny - view.y) / view.scale) * (5 / 2.4);
      mouse.last = clock;
    };

    // The running order: which shape we are on, and when the flow to the next one starts.
    let from = 0, to = 0;
    let flowStart = -100;
    let nextAt = INTRO + HOLD - 1;
    const advance = () => {
      from = to;
      to = (to + 1) % SHAPES.length;
      flowStart = clock;
      nextAt = clock + FLOW + HOLD;
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest('a, button') || clock < INTRO || clock - flowStart < FLOW) return;
      advance();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    hero.addEventListener('click', onClick);

    const A = new Float32Array(24), B = new Float32Array(18), D = new Float32Array(20), R = new Float32Array(9);
    let spin = 0;

    /** Works out every rod and drop for this moment. */
    const pose = (t: number) => {
      // How far the glass has filled the mark.
      const fill = still ? 1 : clamp01((t - FILL + 0.35) / 1.15);
      const flow = clamp01((t - flowStart) / FLOW);
      const moving = Math.sin(flow * Math.PI);
      const a = SHAPES[from], b = SHAPES[to];
      for (let i = 0; i < 6; i++) {
        // Rods leave one after another, so the glass pours rather than slides.
        const f = smooth(clamp01(flow * 1.45 - i * 0.075));
        const arc = Math.sin(f * Math.PI) * (i % 2 ? 0.55 : -0.55);
        // Each stroke is drawn from its start to its end as it fills.
        const drawn = smooth(clamp01(fill * 2.2 - (i % 4) * 0.36));
        for (let k = 0; k < 3; k++) {
          const p = mix(a.rods[i][0][k], b.rods[i][0][k], f) + (k === 2 ? arc : 0);
          const q = mix(a.rods[i][1][k], b.rods[i][1][k], f) + (k === 2 ? arc : 0);
          A[i * 4 + k] = p;
          B[i * 3 + k] = mix(p, q, drawn);
        }
        // Before it fills, a stroke has a negative radius, which leaves nothing to see.
        A[i * 4 + 3] = mix(a.rods[i][2], b.rods[i][2], f) * clamp01(drawn * 4) - (drawn > 0 ? 0 : 0.6);
      }
      const f = settle(clamp01(flow * 1.25 - 0.2));
      const pop = settle(clamp01((fill - 0.62) / 0.38));
      const bob = Math.sin(t * 1.6) * 0.025;
      D[0] = mix(a.dot[0], b.dot[0], f);
      D[1] = mix(a.dot[1], b.dot[1], f) + bob;
      D[2] = Math.sin(f * Math.PI) * 0.7;
      D[3] = mix(a.dot[3], b.dot[3], clamp01(f)) * (fill > 0.62 ? pop : 0);
      // Three small drops that are thrown off while the glass flows, and fall back into it.
      for (let i = 0; i < 3; i++) {
        const ang = t * (0.9 + i * 0.23) + i * 2.1;
        const reach = mix(0.7, 1.75, moving);
        D.set([Math.cos(ang) * reach, Math.sin(ang * 1.3) * reach * 0.7, Math.sin(ang) * 0.8, 0.13 * moving * (1 - i * 0.2)], 4 + i * 4);
      }
      return { fill, flow, moving };
    };

    let shown = 0;
    const draw = (now: number) => {
      const dt = shown ? Math.min((now - shown) / 1000, 0.05) : 0.016;
      shown = now;
      clock += dt;
      age += dt;
      const t = still ? INTRO + 1 : clock;
      if (!still && t > nextAt) advance();

      const { fill, flow, moving } = pose(t);
      if (!played && clock > INTRO) {
        played = true;
        try {
          sessionStorage.setItem(INTRO_KEY, '1');
        } catch {
          // Storage blocked: nothing to remember.
        }
      }
      const ease = 1 - Math.pow(0.03, dt);
      mouse.x += (mouse.tx - mouse.x) * ease;
      mouse.y += (mouse.ty - mouse.y) * ease;
      mouse.dx += (mouse.dtx - mouse.dx) * ease * 1.4;
      mouse.dy += (mouse.dty - mouse.dy) * ease * 1.4;
      const close = clamp01(2.6 - Math.hypot(mouse.dx, mouse.dy));
      const awake = clock - mouse.last < 3 && t >= INTRO ? 1 : 0;
      mouse.size += (0.2 * close * awake - mouse.size) * ease;

      // One full turn while it flows, a slow sway while it rests.
      spin = smooth(flow) * Math.PI * 2 - (still ? 0 : Math.pow(1 - clamp01(t / GATHERED), 3) * 1.6);
      const ry = spin + Math.sin(t * 0.45) * 0.34 + mouse.x * 0.42 - 0.12;
      const rx = Math.sin(t * 0.37) * 0.09 + mouse.y * 0.26 + 0.06;
      const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
      // Columns of rotX * rotY.
      R.set([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
      // The pointer's drop lives in the room, so turn it into the object's own space.
      D.set([mouse.dx * R[0] + mouse.dy * R[1], mouse.dx * R[3] + mouse.dy * R[4], mouse.dx * R[6] + mouse.dy * R[7], mouse.size], 16);

      const landed = clamp01((t - FILL - 0.5) / 1.6);
      const wave = flow > 0 && flow < 1 ? clamp01(flow * 1.2 - 0.2) : landed < 1 ? landed : 0;
      const flash = Math.exp(-Math.pow((t - FILL - 0.55) * 3.6, 2)) * 0.7 + moving * 0.12;
      // The light crosses the mark while it is still points, then once in the middle of every rest.
      const sweep = t < FILL ? mix(-2.4, 2.6, clamp01((t - GATHERED + 0.35) / 0.95)) : mix(-2.6, 2.8, clamp01((t - (nextAt - HOLD * 0.62)) / 1.5));
      if (phone) {
        // Large through the entrance, then it glides up and the words come in under it.
        const g = still || skipped ? 1 : smooth(clamp01((t - 3.05) / 1.15));
        if (g > 0.5 && hero.dataset.stage !== 'done') reveal();
        view.scale = mix(big.scale, rest.scale, g);
        view.x = mix(big.x, rest.x, g);
        view.y = mix(big.y, rest.y, g);
      }
      const lift = view.y + Math.sin(t * 0.8) * 0.012;

      gl.clear(gl.COLOR_BUFFER_BIT);
      const ring = (front: number) => {
        gl.useProgram(orbit.prog);
        point(aO, orbitBuf, 4);
        point(aS, sizeBuf, 2);
        point(aW, markBuf, 3);
        gl.uniform2f(orbit.u('uRes'), canvas.width, canvas.height);
        gl.uniform2f(orbit.u('uOffset'), view.x, lift);
        gl.uniform1f(orbit.u('uScale'), view.scale);
        gl.uniform1f(orbit.u('uT'), t);
        gl.uniform1f(orbit.u('uPx'), dpr);
        gl.uniformMatrix3fv(orbit.u('uRot'), false, R);
        gl.uniform2f(orbit.u('uPointer'), mouse.px, mouse.py);
        gl.uniform1f(orbit.u('uGather'), still ? 1 : clamp01(t / GATHERED));
        gl.uniform1f(orbit.u('uRelease'), still ? 1 : clamp01((t - FILL) / (INTRO - FILL)));
        gl.uniform1f(orbit.u('uSweep'), sweep);
        gl.uniform1f(orbit.u('uWave'), still ? 0 : wave);
        gl.uniform1f(orbit.u('uFront'), front);
        gl.uniform2f(orbit.u('uLean'), mouse.x * -0.08, mouse.y * 0.12);
        gl.drawArrays(gl.POINTS, 0, count);
        gl.disableVertexAttribArray(aO);
        gl.disableVertexAttribArray(aS);
        gl.disableVertexAttribArray(aW);
      };
      ring(0);
      gl.useProgram(glass.prog);
      point(aP, quadBuf, 2);
      gl.uniform2f(glass.u('uRes'), canvas.width, canvas.height);
      gl.uniform2f(glass.u('uOffset'), view.x, lift);
      gl.uniform1f(glass.u('uScale'), view.scale);
      gl.uniform1f(glass.u('uT'), t);
      gl.uniform1f(glass.u('uFuse'), 0.07 + moving * 0.4);
      gl.uniform1f(glass.u('uWobble'), 0.005 + moving * 0.055 + (1 - fill) * 0.04);
      gl.uniform1f(glass.u('uFade'), still ? 1 : fill > 0 ? clamp01(age * 1.6) : 0);
      gl.uniform1f(glass.u('uSweep'), still ? 9 : sweep);
      gl.uniform1f(glass.u('uFlash'), still ? 0 : flash);
      gl.uniformMatrix3fv(glass.u('uRot'), false, R);
      gl.uniform4fv(glass.u('uA'), A);
      gl.uniform3fv(glass.u('uB'), B);
      gl.uniform4fv(glass.u('uDrop'), D);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(aP);
      ring(1);

      if (!still && visible) frame = requestAnimationFrame(tick);
    };

    // Watches the real frame rate and lowers the resolution when the device cannot keep up.
    let frame = 0, visible = true, seen = 0, since = 0;
    const tick = (now: number) => {
      if (!seen) since = now;
      if (++seen > 45) {
        const average = (now - since) / 45;
        if (average > 21 && average < 200 && quality > 0.45) {
          quality *= 0.8;
          resize();
        }
        seen = 0;
      }
      draw(now);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      shown = seen = 0;
      if (visible) frame = requestAnimationFrame(still ? draw : tick);
    });
    ro.observe(canvas);
    io.observe(canvas);
    canvas.dataset.ready = 'true';

    if (!phone) reveal();
    return () => {
      window.clearTimeout(safety);
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      hero.removeEventListener('click', onClick);
      // The context stays: a remount (React dev mode, fast refresh) asks this canvas for it again.
      for (const b of [quadBuf, orbitBuf, sizeBuf, markBuf]) gl.deleteBuffer(b);
      gl.deleteProgram(glass.prog);
      gl.deleteProgram(orbit.prog);
    };
  }, []);

  return <canvas ref={ref} data-ready="false" className="hero-canvas pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}
