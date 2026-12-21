/*
 * Shaders for the hero scene (see HeroScene.tsx).
 *
 * GLASS draws the liquid glass object: a full-screen quad where each pixel marches a ray
 * against six capsules and a few drops, blended so they fuse like liquid. ORBIT draws the
 * dust ring around it as points. Both share one camera: at z = 5, focal length 2.4.
 */

export const QUAD_VERT = `
attribute vec2 aP;
void main() { gl_Position = vec4(aP, 0.0, 1.0); }`;

export const GLASS_FRAG = `
precision highp float;
uniform vec2 uRes;
uniform vec2 uOffset;
uniform float uScale;
uniform float uT;
uniform float uFuse;
uniform float uWobble;
uniform float uFade;
uniform float uFlash;
uniform float uSweep;
uniform mat3 uRot;
uniform vec4 uA[6];
uniform vec3 uB[6];
uniform vec4 uDrop[5];

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float capsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / (dot(ba, ba) + 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float map(vec3 p) {
  float d = 1e3;
  for (int i = 0; i < 6; i++) d = smin(d, capsule(p, uA[i].xyz, uB[i], uA[i].w), uFuse);
  for (int i = 0; i < 5; i++) {
    if (uDrop[i].w > 0.004) d = smin(d, length(p - uDrop[i].xyz) - uDrop[i].w, uFuse + 0.12);
  }
  // The surface is never quite still.
  return d + uWobble * sin(p.x * 5.0 + uT * 1.7) * sin(p.y * 4.3 - uT * 1.3) * sin(p.z * 4.7 + uT * 1.1);
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0025, -0.0025);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

// A rectangular studio light seen in direction d.
float softbox(vec3 d, vec3 n, vec3 t, vec2 size, float blur) {
  float k = dot(d, n);
  if (k <= 0.0) return 0.0;
  vec2 q = abs(vec2(dot(d, t), dot(d, cross(n, t))) / k);
  vec2 e = 1.0 - smoothstep(size - blur, size + blur, q);
  return e.x * e.y;
}

// The room the glass reflects: dark navy with a few long lights in the brand's blues.
vec3 studio(vec3 d) {
  vec3 c = mix(vec3(0.002, 0.005, 0.016), vec3(0.018, 0.05, 0.15), smoothstep(-0.7, 0.9, d.y));
  c += vec3(0.86, 0.95, 1.0) * 2.6 * softbox(d, normalize(vec3(0.15, 1.0, 0.55)), vec3(1.0, 0.0, 0.0), vec2(1.3, 0.16), 0.07);
  c += vec3(0.80, 0.93, 1.0) * 1.7 * softbox(d, normalize(vec3(-0.75, 0.35, 0.75)), vec3(0.0, 1.0, 0.0), vec2(0.9, 0.09), 0.05);
  c += vec3(0.004, 0.62, 0.95) * 2.0 * softbox(d, normalize(vec3(-1.0, -0.1, -0.15)), vec3(0.0, 1.0, 0.0), vec2(1.2, 0.35), 0.2);
  c += vec3(0.12, 0.30, 1.0) * 2.4 * softbox(d, normalize(vec3(1.0, 0.05, 0.1)), vec3(0.0, 1.0, 0.0), vec2(1.2, 0.4), 0.25);
  c += vec3(0.32, 0.22, 1.0) * 1.0 * softbox(d, normalize(vec3(0.35, -1.0, 0.2)), vec3(1.0, 0.0, 0.0), vec2(1.0, 0.3), 0.25);
  return c;
}

vec3 shade(vec3 p, vec3 rd) {
  vec3 n = normalAt(p);
  vec3 nw = uRot * n;
  vec3 rw = uRot * rd;
  float facing = clamp(-dot(nw, rw), 0.0, 1.0);
  float fresnel = 0.05 + 0.95 * pow(1.0 - facing, 4.0);

  // How much glass lies behind this point; thin edges let more light through.
  float thick = clamp(-map(p + rd * 0.16) * 6.0, 0.0, 1.0);
  vec3 body = mix(vec3(0.10, 0.27, 0.95), vec3(0.004, 0.66, 0.93), smoothstep(-1.0, 0.9, p.y + p.x * 0.35));
  body = mix(body, vec3(0.56, 0.89, 1.0), smoothstep(0.35, 1.3, p.y) * 0.55);

  // Each colour bends a little differently, which splits the lights at the edges.
  vec3 through;
  through.r = studio(refract(rw, nw, 0.76)).r;
  through.g = studio(refract(rw, nw, 0.72)).g;
  through.b = studio(refract(rw, nw, 0.68)).b;
  // Light gathers on the far side of a glass rod.
  float caustic = pow(clamp(dot(refract(rw, nw, 0.7), normalize(vec3(-0.25, -0.75, -0.6))), 0.0, 1.0), 5.0);

  float rim = pow(1.0 - facing, 1.6);
  vec3 col = body * (0.025 + 0.10 * thick * (0.5 + 0.5 * nw.y) + 0.34 * rim) + through * body * 1.15 + body * caustic * 0.8;
  // Thin film: a faint shift of hue toward the rim.
  vec3 film = 0.5 + 0.5 * cos(6.2831 * (facing * 1.1 + vec3(0.62, 0.42, 0.20)) + p.x * 0.8);
  col += film * vec3(0.30, 0.42, 0.75) * pow(1.0 - facing, 2.0) * 0.5;
  col += studio(reflect(rw, nw)) * (fresnel * 1.1 + 0.16);
  col += vec3(1.0) * pow(max(dot(reflect(rw, nw), normalize(vec3(0.45, 0.75, 0.6))), 0.0), 180.0) * 1.6;
  // A band of light passes over the glass now and then.
  float band = exp(-pow((p.x + p.y * 0.45 - uSweep) * 4.5, 2.0));
  col += (body * 0.7 + vec3(0.35, 0.5, 0.6)) * band * (0.25 + 0.75 * fresnel + 0.35 * facing);
  col *= 1.0 + uFlash * 1.4;
  // Filmic roll-off, so highlights stay smooth instead of clipping.
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  return pow(clamp(col, 0.0, 1.0), vec3(0.4545));
}

void main() {
  vec2 ndc = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  vec2 uv = (ndc - uOffset) * vec2(uRes.x / uRes.y, 1.0) / uScale;
  vec3 ro = vec3(0.0, 0.0, 5.0) * uRot;
  vec3 rd = normalize(vec3(uv, -2.4)) * uRot;

  // Skip the pixels that cannot touch the object.
  float b = dot(ro, rd);
  float disc = b * b - dot(ro, ro) + 6.25;
  if (disc <= 0.0) { gl_FragColor = vec4(0.0); return; }
  float t = max(-b - sqrt(disc), 0.0), end = -b + sqrt(disc);

  float near = 1e3, nearT = t;
  float pixel = 2.0 / (uRes.y * uScale * 2.4);
  for (int i = 0; i < 64; i++) {
    float d = map(ro + rd * t);
    if (d < near) { near = d; nearT = t; }
    if (d < 0.0012 || t > end) break;
    t += d * 0.92;
  }

  float edge = pixel * nearT;
  float cover = 1.0 - smoothstep(0.0012, 0.0012 + edge * 1.3, near);
  vec3 col = cover > 0.0 ? shade(ro + rd * nearT, rd) : vec3(0.0);
  // Glow in the air around the glass.
  float halo = exp(-max(near, 0.0) * 5.5) * (0.17 + uFlash * 0.5) * smoothstep(0.0, 1.2, disc);
  vec3 glow = vec3(0.04, 0.34, 0.95) * halo;
  gl_FragColor = vec4(col * cover + glow * (1.0 - cover), cover + halo * 0.25 * (1.0 - cover)) * uFade;
}`;

export const ORBIT_VERT = `
attribute vec4 aO;
attribute vec2 aS;
attribute vec3 aW;
uniform mat3 uRot;
uniform vec2 uPointer;
uniform float uGather;
uniform float uRelease;
uniform float uSweep;
uniform vec2 uRes;
uniform vec2 uOffset;
uniform float uScale;
uniform float uT;
uniform float uPx;
uniform float uWave;
uniform float uFront;
uniform vec2 uLean;
varying float vAlpha;
varying float vTone;

void main() {
  // aO: angle, radius, height, speed. aS: size, random.
  float ang = aO.x + uT * aO.w;
  // A new shape sends a ripple outward through the ring.
  float ripple = exp(-pow((aO.y - 1.3 - uWave * 2.4) * 3.2, 2.0)) * (1.0 - uWave) * step(0.001, uWave);
  float rad = aO.y + ripple * 0.12;
  vec3 p = vec3(cos(ang) * rad, aO.z + ripple * 0.16 + sin(ang * 3.0 + uT * 0.6) * 0.03, sin(ang) * rad);
  float cx = cos(0.34 + uLean.y), sx = sin(0.34 + uLean.y);
  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
  float cz = cos(0.20 + uLean.x), sz = sin(0.20 + uLean.x);
  p = vec3(p.x * cz - p.y * sz, p.x * sz + p.y * cz, p.z);

  // The entrance: scattered deep in space, gathered into the mark, then let go into the ring.
  float r1 = aS.y, r2 = fract(aS.y * 57.31), r3 = fract(aS.y * 191.7);
  float g = clamp(uGather * 1.6 - r2 * 0.6, 0.0, 1.0);
  g = 1.0 - pow(1.0 - g, 3.5);
  float rel = clamp(uRelease * 1.5 - r3 * 0.5, 0.0, 1.0);
  rel = rel * rel * (3.0 - 2.0 * rel);
  vec3 mark = uRot * aW;
  vec3 space = vec3((r1 - 0.62) * 13.0, (r2 - 0.5) * 8.0, -9.0 + r3 * 12.0);
  float turn = (1.0 - g) * 2.2;
  space.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * space.xz;
  float burst = sin(rel * 3.14159);
  p = mix(mix(space, mark, g), p, rel) + normalize(mark + vec3(0.0, 0.0, 0.3)) * burst * (0.3 + r1 * 0.7);
  float held = g * (1.0 - rel);
  float scan = exp(-pow((aW.x + aW.y * 0.45 - uSweep) * 4.0, 2.0)) * held;
  p.z = min(p.z, 4.4);

  vec2 pos = p.xy * 2.4 / (5.0 - p.z) * uScale;
  pos = vec2(pos.x * uRes.y / uRes.x, pos.y) + uOffset;
  // Points near the pointer drift out of its way.
  vec2 away = pos - uPointer;
  away.x *= uRes.x / uRes.y;
  float near = exp(-dot(away, away) * 16.0) * rel;
  pos += normalize(away + 1e-4) * near * 0.07 * vec2(uRes.y / uRes.x, 1.0);
  // Drawn in two halves, behind and in front of the glass.
  bool shown = (p.z > 0.0) == (uFront > 0.5);
  gl_Position = shown ? vec4(pos, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);

  float depth = smoothstep(-2.6, 2.4, p.z);
  // Three comets of light run around the ring.
  float comet = pow(fract((ang - uT * 0.55) / 6.2831 * 3.0), 14.0) * rel;
  float twinkle = 0.75 + 0.25 * sin(uT * (1.0 + r2 * 2.5) + r1 * 40.0);
  gl_PointSize = uPx * aS.x * (0.55 + depth * 1.1) * (1.0 + comet * 0.9 + ripple * 1.2 + scan * 0.9 + held * 0.35 + near) * 5.0 / (5.0 - p.z);
  vAlpha = ((0.10 + depth * 0.50) * twinkle + comet * 0.9 + ripple * 0.9 + held * 0.5 + (1.0 - g) * 0.35 + scan * 0.7 + near * 0.5) * smoothstep(0.0, 0.25, uGather);
  // The ring dims where it would pass behind the headline and text.
  if (uRes.x > uRes.y * 1.2) vAlpha *= mix(1.0, smoothstep(-0.16, 0.12, pos.x), rel);
  vTone = clamp(aS.y * 0.55 + comet * 0.6 + ripple * 0.5 + scan * 0.6 + held * 0.15, 0.0, 1.0);
}`;

export const ORBIT_FRAG = `
precision mediump float;
varying float vAlpha;
varying float vTone;
void main() {
  float a = 1.0 - smoothstep(0.0, 0.5, length(gl_PointCoord - 0.5));
  a *= a * vAlpha;
  vec3 col = mix(vec3(0.13, 0.38, 0.95), vec3(0.004, 0.69, 0.93), smoothstep(0.0, 0.55, vTone));
  col = mix(col, vec3(0.82, 0.95, 1.0), smoothstep(0.55, 1.0, vTone));
  gl_FragColor = vec4(col * a, a * 0.6);
}`;
