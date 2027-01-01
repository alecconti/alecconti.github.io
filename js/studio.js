// Light, materials and film. One large soft light casts shadows that sharpen
// at contact; every surface knows which books stand near it, so corners darken
// and cloth colour spills onto the shelf. When nothing moves, frames are
// averaged until the picture is as clean as a long exposure.
import * as THREE from './vendor/three.module.min.js';
import { bakeMaterials } from './textures.js';
import { BOARD, JOINT, SQUARE } from './geometry.js';

export const MAX_BOXES = 59;
export const PANES = 3; // of glass, floating over the picture
/** The last boxes: the briefcase, the ficus basket, the cactus pot, the foot of the tower, two pictures, the chair, its table, the lamp. */
export const ELSEWHERE = MAX_BOXES - 9;
/** The ceiling fan never stops, so it has a layer to itself and is laid over the finished picture. */
export const FAN_LAYER = 2;
const SETTLE = 40; // frames averaged once still

const coarse = matchMedia('(pointer: coarse)').matches;
const TAPS = coarse ? [7, 11] : [10, 18];

/* ---------- Soft shadows (percentage-closer, with a real light size) ---------- */

const SHADOW_FN = /* glsl */ `
  #define SEARCH_TAPS ${TAPS[0]}
  #define SHADOW_TAPS ${TAPS[1]}
  uniform float uFrame;
  uniform vec4 uSoft; // light size, frustum width, frustum depth, bias
  vec2 vogel(int i, int n, float phi) {
    float r = sqrt((float(i) + 0.5) / float(n));
    float t = float(i) * 2.39996323 + phi;
    return r * vec2(cos(t), sin(t));
  }
  float gradientNoise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  float softShadow(sampler2D map, vec3 c) {
    vec3 dx = dFdx(c), dy = dFdy(c);
    float det = dx.x * dy.y - dx.y * dy.x;
    // slope of the receiver across the shadow map, so tilted faces don't shadow themselves
    vec2 slope = abs(det) > 1e-12 ? vec2(dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z) / det : vec2(0.0);
    slope = clamp(slope, -2.5, 2.5);
    float phi = 6.2831853 * gradientNoise(gl_FragCoord.xy + 5.588238 * uFrame);
    float reach = uSoft.x * 7.0 / uSoft.y;
    float sum = 0.0, n = 0.0;
    for (int i = 0; i < SEARCH_TAPS; i++) {
      vec2 o = vogel(i, SEARCH_TAPS, phi) * reach;
      float d = unpackRGBAToDepth(texture2D(map, c.xy + o));
      if (d < c.z + dot(slope, o) - uSoft.w) { sum += d; n += 1.0; }
    }
    if (n < 0.5) return 1.0;
    float gap = max(0.0, c.z - sum / n) * uSoft.z;
    float radius = clamp(gap * uSoft.x, 0.012, uSoft.x * 7.0) / uSoft.y;
    float lit = 0.0;
    for (int i = 0; i < SHADOW_TAPS; i++) {
      vec2 o = vogel(i, SHADOW_TAPS, phi + 1.7) * radius;
      lit += step(c.z + dot(slope, o) - uSoft.w, unpackRGBAToDepth(texture2D(map, c.xy + o)));
    }
    return lit / float(SHADOW_TAPS);
  }
  float gSun = 1.0; // how much of the window this point can see
`;

function patchShadows() {
  const chunk = THREE.ShaderChunk;
  if (chunk.shadowmap_pars_fragment.includes('softShadow')) return;
  chunk.shadowmap_pars_fragment = chunk.shadowmap_pars_fragment
    .replace('#ifdef USE_SHADOWMAP', `#ifdef USE_SHADOWMAP\n${SHADOW_FN}`)
    .replace(/#if defined\( SHADOWMAP_TYPE_PCF \)[\s\S]*?#endif/, 'shadow = softShadow(shadowMap, shadowCoord.xyz);');
}

/* ---------- What stands near a point ---------- */

const NEARBY = /* glsl */ `
  #define BOXES ${MAX_BOXES}
  #define ELSEWHERE ${ELSEWHERE}
  uniform sampler2D tBoxes; // rows: centre, half size + on/off, colour, inverse rotation
  uniform vec4 uAround; // outside this column (x, z, radius, top) only the last few boxes matter
  uniform float uSelf;
  uniform vec3 uSunDir;
  uniform float uWindow;
  uniform vec3 uRoom; // left wall, right wall, ceiling
  uniform vec3 uHeart; // middle of the ficus
  uniform vec3 uBounce; // what the sunlit floor sends back up
  uniform float uLift; // how much of that this surface gets
  uniform vec4 uLamp; // the floor lamp, and how bright it is
  uniform vec3 uLampColor;
  varying vec3 vWorld;
  varying vec3 vLocal;
  varying vec2 vFlat;
  varying float vPart;

  vec3 edgeFlux(vec3 a, vec3 b) {
    float x = dot(a, b), y = abs(x);
    float p = 0.8543985 + (0.4965155 + 0.0145206 * y) * y;
    float q = 3.4175940 + (4.1616724 + y) * y;
    float v = p / q;
    float k = x > 0.0 ? v : 0.5 * inversesqrt(max(1.0 - x * x, 1e-7)) - v;
    return cross(a, b) * k;
  }
  vec3 quadFlux(vec3 a, vec3 b, vec3 c, vec3 d) {
    a = normalize(a); b = normalize(b); c = normalize(c); d = normalize(d);
    return edgeFlux(a, b) + edgeFlux(b, c) + edgeFlux(c, d) + edgeFlux(d, a);
  }
  // Share of the sky a box hides from a surface point (cosine weighted).
  float boxCover(vec3 p, vec3 n, vec3 h) {
    vec3 f = vec3(0.0);
    vec3 s = vec3(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0, p.z < 0.0 ? -1.0 : 1.0);
    if (abs(p.x) > h.x) f += s.x * quadFlux(vec3(s.x*h.x,-h.y,-h.z)-p, vec3(s.x*h.x,h.y,-h.z)-p, vec3(s.x*h.x,h.y,h.z)-p, vec3(s.x*h.x,-h.y,h.z)-p);
    if (abs(p.y) > h.y) f += s.y * quadFlux(vec3(-h.x,s.y*h.y,-h.z)-p, vec3(-h.x,s.y*h.y,h.z)-p, vec3(h.x,s.y*h.y,h.z)-p, vec3(h.x,s.y*h.y,-h.z)-p);
    if (abs(p.z) > h.z) f += s.z * quadFlux(vec3(-h.x,-h.y,s.z*h.z)-p, vec3(h.x,-h.y,s.z*h.z)-p, vec3(h.x,h.y,s.z*h.z)-p, vec3(-h.x,h.y,s.z*h.z)-p);
    float l = length(f);
    if (l < 1e-5) return 0.0;
    float z = -dot(f, n);
    return clamp(max((l * l + z) / (l + 1.0), 0.0), 0.0, 1.0);
  }
  vec3 turn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  void nearby(vec3 pos, vec3 nor, out float hidden, out vec3 spill) {
    hidden = 0.0; spill = vec3(0.0);
    if (uSelf < -1.5) return;
    bool far = distance(pos.xz, uAround.xy) > uAround.z || pos.y > uAround.w;
    for (int i = far ? ELSEWHERE : 0; i < BOXES; i++) {
      vec4 half4 = texelFetch(tBoxes, ivec2(i, 1), 0);
      if (half4.w < 0.5 || abs(float(i) - uSelf) < 0.5) continue;
      vec4 at = texelFetch(tBoxes, ivec2(i, 0), 0);
      vec3 d = pos - at.xyz;
      if (dot(d, d) > at.w) continue;
      vec4 q = texelFetch(tBoxes, ivec2(i, 3), 0);
      vec3 p = turn(q, d), n = turn(q, nor);
      float c = boxCover(p, n, half4.xyz) * (1.0 - smoothstep(0.35, 1.0, dot(d, d) / at.w));
      hidden += c; spill += c * texelFetch(tBoxes, ivec2(i, 2), 0).rgb;
    }
    float over = max(1.0, hidden / 0.94);
    hidden /= over; spill /= over;
  }
  // Rooms are darker where two planes meet.
  float cornerShade(vec3 p, vec3 n) {
    float s = 1.0;
    if (abs(n.z) < 0.5) s *= 1.0 - 0.34 * exp(-p.z * 0.55);
    if (abs(n.x) < 0.5) s *= (1.0 - 0.34 * exp((uRoom.x - p.x) * 0.55)) * (1.0 - 0.34 * exp((p.x - uRoom.y) * 0.55));
    if (abs(n.y) < 0.5) s *= (1.0 - 0.30 * exp(-p.y * 0.6)) * (1.0 - 0.22 * exp((p.y - uRoom.z) * 0.5));
    return s;
  }
  float pane(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * (1.0 - smoothstep(b - s, b + s, x)); }
  // Sunlight as it falls through a tall window with glazing bars.
  float windowLight(vec3 pos) {
    if (uWindow == 0.0) return 1.0;
    if (uWindow < 0.0) { // a lamp just out of frame: bright near the shelf, falling off
      vec3 q = (pos - vec3(1.0, 11.5, 0.6)) * vec3(0.9, 0.62, 0.7);
      return mix(0.06, 1.0, exp(-dot(q, q) * 0.017));
    }
    vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir));
    vec3 v = cross(uSunDir, u);
    float a = dot(pos, u), b = dot(pos, v);
    float across = 0.0;
    float x = mod(a + 8.4, 19.0);
    for (int i = 0; i < 3; i++) across += pane(x, 0.6 + float(i) * 4.3, 4.6 + float(i) * 4.3, 0.2);
    float down = pane(b, -5.0, 1.6, 0.2) + pane(b, 1.95, 7.4, 0.2) + pane(b, 7.75, 12.6, 0.2);
    return mix(1.0, across * down, uWindow);
  }
`;

const VERT_PARS = /* glsl */ `
  attribute float aPart;
  float hashId(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  varying vec3 vWorld;
  varying vec3 vLocal;
  varying vec2 vFlat;
  varying float vPart;
`;

/* ---------- A tree that can be shaken ---------- */

const SWAY = /* glsl */ `
  uniform vec4 uShake; // how far the top has swung (x, z), how wildly the leaves flutter, and the time
  // the basket holds the foot of the trunk; the higher, the further it goes
  vec3 swung(vec3 p) {
    float h = clamp((p.y - 2.9) / 14.4, 0.0, 1.1);
    vec2 by = uShake.xy * h * h;
    return vec3(p.x + by.x, p.y - dot(by, by) * 0.06, p.z + by.y);
  }
  #ifdef USE_INSTANCING
    vec3 fluttered(vec3 v) {
      float own = fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453);
      float hanging = smoothstep(4.0, 8.0, instanceMatrix[3].y); // not the ones already on the floor
      float a = uShake.z * hanging * sin(uShake.w * (17.0 + 12.0 * own) + own * 40.0);
      float b = uShake.z * hanging * 0.7 * sin(uShake.w * (13.0 + 9.0 * own) + own * 71.0);
      v.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * v.yz;
      v.xy = mat2(cos(b), sin(b), -sin(b), cos(b)) * v.xy;
      return v;
    }
  #else
    vec3 fluttered(vec3 v) { return v; }
  #endif
`;

/** Lets a vertex shader sway with the tree. */
function swaying(code) {
  const { project_vertex: project, worldpos_vertex: world } = THREE.ShaderChunk;
  return code
    .replace('#include <common>', `#include <common>\n${SWAY}`)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = fluttered(objectNormal);')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = fluttered(transformed);')
    .replace('#include <project_vertex>', project.replace('mvPosition = modelViewMatrix * mvPosition;', 'mvPosition.xyz = swung(mvPosition.xyz); mvPosition = modelViewMatrix * mvPosition;'))
    .replace('#include <worldpos_vertex>', world.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition.xyz = swung(worldPosition.xyz); worldPosition = modelMatrix * worldPosition;'));
}

/** The shadow of something that sways has to sway too. */
export function swayingShadow(uShake) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uShake = uShake;
    shader.vertexShader = swaying(shader.vertexShader);
  };
  m.customProgramCacheKey = () => 'swaying shadow';
  return m;
}

const SURFACE = {
  cloth: {
    pars: /* glsl */ `
      uniform sampler2D tCloth, tArt;
      uniform vec4 uArt; // origin u, origin v, 1/width, 1/height
      uniform vec3 uFoil, uEnd;
      uniform vec3 uSize;
      uniform float uGloss, uHasArt, uShine, uPrint; // uPrint: the art is a picture in colour, not foil
      float art(vec2 f, float bias) {
        vec2 q = (f - uArt.xy) * uArt.zw;
        if (uPrint > 0.5 || uHasArt < 0.5 || vPart < 0.5 || vPart > 1.5 || q.x < 0.005 || q.x > 0.995 || q.y < 0.005 || q.y > 0.995) return 0.0;
        return texture2D(tArt, q, bias).r;
      }
      float gFoil = 0.0, gGroove = 0.0, gEnd = 0.0; vec3 gWeave;`,
    color: /* glsl */ `
      gWeave = texture2D(tCloth, vFlat * 1.9).rgb;
      gFoil = art(vFlat, -0.6);
      gEnd = step(1.5, vPart) * step(vPart, 2.5) * step(0.052, uSize.x - vLocal.x) * step(0.052, uSize.y * 0.5 - abs(vLocal.y));
      if (vPart > 0.5 && vPart < 1.5 && uSize.z > 0.5) gGroove = 0.5 - 0.5 * cos(6.2831853 * clamp(vFlat.x / ${JOINT.toFixed(3)}, 0.0, 1.0));
      vec3 dyed = diffuseColor.rgb * mix(0.80, 1.16, gWeave.g) * mix(0.62, 1.12, gWeave.r) * mix(0.96, 1.05, gWeave.b);
      diffuseColor.rgb = mix(dyed, diffuseColor.rgb, uGloss);
      if (uPrint > 0.5 && vPart > 0.5 && vPart < 1.5) diffuseColor.rgb = texture2D(tArt, clamp((vFlat - uArt.xy) * uArt.zw, 0.003, 0.997), -0.6).rgb;
      // stamping leaves the odd thread uncovered
      float wornOff = smoothstep(0.03, 0.2, gWeave.r + gWeave.b * 0.2);
      gFoil *= mix(mix(0.72, 1.0, wornOff), 1.0, uGloss);
      diffuseColor.rgb = mix(diffuseColor.rgb, uFoil, gFoil);
      diffuseColor.rgb = mix(diffuseColor.rgb, uEnd * mix(0.96, 1.03, gWeave.b), gEnd);`,
    rough: /* glsl */ `
      roughnessFactor = mix(mix(0.86, uShine, uGloss), mix(0.34 + 0.16 * gWeave.b, 0.24, uGloss), gFoil);
      roughnessFactor = mix(roughnessFactor, 0.9, gEnd);`,
    metal: 'metalnessFactor = gFoil * 0.96;',
    normal: /* glsl */ `
      {
        vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
        vec2 s0 = dFdx(vFlat), s1 = dFdy(vFlat);
        vec3 q1p = cross(q1, normal), q0p = cross(normal, q0);
        vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
        float m = max(dot(T, T), dot(B, B));
        float k = m == 0.0 ? 0.0 : inversesqrt(m);
        T *= k; B *= k;
        const float e = 1.0 / 512.0;
        vec2 cu = vFlat * 1.9;
        float h0 = gWeave.r;
        vec2 g = vec2(texture2D(tCloth, cu + vec2(e, 0.0)).r - h0, texture2D(tCloth, cu + vec2(0.0, e)).r - h0);
        g *= mix(1.15, 0.3, gFoil) * (1.0 - uGloss) * (1.0 - gEnd * 0.8);
        // the die presses into the board: a soft shoulder around every letter
        const float d = 0.0042;
        vec2 press = vec2(art(vFlat + vec2(d, 0.0), 1.2) - art(vFlat - vec2(d, 0.0), 1.2), art(vFlat + vec2(0.0, d), 1.2) - art(vFlat - vec2(0.0, d), 1.2));
        g -= press * 0.75;
        // lacquer is never perfectly flat
        g += uGloss * (texture2D(tCloth, vFlat * 0.06).bb - 0.5) * 0.012;
        normal = normalize(normal - T * g.x - B * g.y);
      }`,
    ao: 'ambientOcclusionLocal *= 1.0 - 0.55 * gGroove;',
    // light catching the loose fibres at grazing angles
    end: /* glsl */ `
      {
        float graze = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0);
        reflectedLight.indirectDiffuse += irradiance * RECIPROCAL_PI * diffuseColor.rgb * graze * 0.5 * (1.0 - uGloss) * (1.0 - gFoil);
      }`,
  },
  pages: {
    pars: 'uniform sampler2D tSheets; uniform vec3 uSize; float gEdge = 0.0;',
    color: /* glsl */ `
      gEdge = 1.0 - step(2.5, vPart);
      vec2 sheetUv = vec2(vLocal.z * 0.62, (abs(vGeo.y) > 0.5 ? vLocal.x : vLocal.y) * 0.4);
      vec3 sheet = texture2D(tSheets, sheetUv).rgb;
      diffuseColor.rgb *= mix(1.0, mix(0.70, 1.08, sheet.r) * mix(0.93, 1.03, sheet.g), gEdge);`,
    rough: '',
    metal: '',
    normal: /* glsl */ `
      {
        float e = 1.0 / 1024.0;
        float g = (texture2D(tSheets, sheetUv + vec2(e, 0.0)).r - sheet.r) * gEdge;
        normal = normalize(normal + normalize((viewMatrix * vec4(vZAxis, 0.0)).xyz) * -g * 1.1);
      }`,
    ao: /* glsl */ `
      {
        // the boards and the spine shade the pages they protect
        float nearBoard = (uSize.z * 0.5 - ${BOARD.toFixed(3)}) - abs(vLocal.z);
        float shade = mix(0.42, 1.0, smoothstep(0.0, ${(SQUARE * 1.6).toFixed(3)}, nearBoard));
        shade *= mix(0.4, 1.0, smoothstep(-0.06, 0.1, vLocal.x));
        ambientOcclusionLocal *= mix(1.0, shade, gEdge);
      }`,
    end: '',
  },
  // the ceiling: painted plaster, with the rolled-on texture you see in raking light
  paint: {
    pars: 'uniform sampler2D tPlaster; uniform vec2 uFanAt;',
    color: /* glsl */ `
      vec2 pUv = vWorld.xz * 0.11;
      vec3 pl = texture2D(tPlaster, pUv).rgb;
      float roll = texture2D(tPlaster, pUv * 5.0).b;
      diffuseColor.rgb *= 0.975 + 0.05 * pl.g;`,
    rough: '',
    metal: '',
    normal: /* glsl */ `
      {
        const float e = 1.0 / 1024.0;
        vec2 g = vec2(texture2D(tPlaster, pUv * 5.0 + vec2(e, 0.0)).b, texture2D(tPlaster, pUv * 5.0 + vec2(0.0, e)).b) - roll;
        normal = normalize(normal - (viewMatrix * vec4(g.x, 0.0, g.y, 0.0)).xyz * 0.1);
      }`,
    // the blades take a little light from the plaster above them, evenly, since they go round
    ao: 'ambientOcclusionLocal *= cornerShade(vWorld, normalize(vZAxis)) * (1.0 - 0.2 * exp(-pow(distance(vWorld.xz, uFanAt) / 6.0, 4.0)));',
    end: '',
  },
  // grasscloth: reeds woven by hand and pasted up in strips, no two quite the same colour
  grasscloth: {
    pars: 'uniform sampler2D tGrass, tPlaster; vec4 gReed; float gJoin;',
    color: /* glsl */ `
      vec3 facing = normalize(vZAxis);
      float along = abs(facing.x) > 0.5 ? vWorld.z + 3.1 : vWorld.x + 2.6;
      float strip = floor(along / 9.1);
      float sid = fract(sin(strip * 78.23 + facing.x * 9.0) * 437.58);
      float into = along - strip * 9.1;
      gJoin = 1.0 - smoothstep(0.012, 0.03 + fwidth(along), min(into, 9.1 - into));
      vec2 gUv = vec2(along * 0.19, vWorld.y * 0.25) + vec2(sid * 5.3, sid * 2.7);
      gReed = texture2D(tGrass, gUv);
      vec4 broad = texture2D(tGrass, gUv * vec2(0.16, 0.13) + 0.37);
      float cloudy = texture2D(tPlaster, vec2(along, vWorld.y) * 0.03 + sid).g;
      float tone = (gReed.g - 0.5) * 0.46 + (broad.g - 0.5) * 0.14 + (cloudy - 0.45) * 0.22 + (sid - 0.5) * 0.07;
      diffuseColor.rgb *= mix(0.68, 1.1, gReed.r) * (1.0 + tone);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.28, 1.2, 1.02), gReed.b * 0.6);
      diffuseColor.rgb *= 1.0 - 0.14 * gJoin;`,
    rough: 'roughnessFactor = 0.78 - 0.2 * gReed.a * gReed.r;', // dry, with a little silk to it
    metal: '',
    normal: /* glsl */ `
      {
        const float e = 1.0 / 1024.0;
        vec2 g = vec2(texture2D(tGrass, gUv + vec2(e, 0.0)).r, texture2D(tGrass, gUv + vec2(0.0, e)).r) - gReed.r;
        vec3 bump = (abs(facing.x) > 0.5 ? vec3(0.0, g.y, g.x) : vec3(g, 0.0)) * 0.55;
        normal = normalize(normal - (viewMatrix * vec4(bump, 0.0)).xyz);
      }`,
    ao: 'ambientOcclusionLocal *= cornerShade(vWorld, facing);',
    end: '',
  },
  // walnut, laid in chevrons that point at the window side of the room
  floor: {
    pars: 'uniform sampler2D tOak; vec4 gOak; float gSeam; vec2 gTilt;',
    color: /* glsl */ `
      const float COL = 6.2, BOARD_W = 1.15, R = 0.70710678;
      float col = floor(vWorld.x / COL);
      float side = mod(col, 2.0) < 0.5 ? 1.0 : -1.0;
      float lx = vWorld.x - (col + 0.5) * COL;
      vec2 onBoard = vec2(lx - side * vWorld.z, vWorld.z + side * lx) * R; // along it, and across
      float row = floor(onBoard.y / BOARD_W);
      float id = fract(sin(dot(vec2(row, col), vec2(12.99, 78.23))) * 43758.5);
      float id2 = fract(id * 91.7);
      float in1 = onBoard.y - row * BOARD_W;
      vec2 fUv = vec2(onBoard.x / 11.0 + id * 7.3, in1 / 5.2 + id2 * 3.1);
      // the boards turn at every seam, but the size of a pixel doesn't
      vec2 wx = dFdx(vWorld.xz), wy = dFdy(vWorld.xz);
      gOak = textureGrad(tOak, fUv, vec2((wx.x - side * wx.y) / 11.0, (wx.y + side * wx.x) / 5.2) * R, vec2((wy.x - side * wy.y) / 11.0, (wy.y + side * wy.x) / 5.2) * R);
      float px = length(abs(wx) + abs(wy)) * 0.6;
      float seam = min(min(in1, BOARD_W - in1), (COL * 0.5 - abs(lx)) * R);
      gSeam = (1.0 - smoothstep(0.008, 0.02 + px, seam)) * min(1.0, 0.05 / (0.02 + px));
      float grain = dot(gOak.rgb, vec3(0.5, 0.35, 0.15));
      vec3 walnut = mix(vec3(0.022, 0.0105, 0.006), vec3(0.128, 0.070, 0.038), smoothstep(0.16, 0.62, grain));
      walnut = mix(walnut, walnut * vec3(1.18, 1.0, 0.82), id2);
      diffuseColor.rgb = walnut * mix(0.72, 1.3, id) * (1.0 + 0.1 * side) * (1.0 - 0.72 * gSeam);
      gTilt = (vec2(id, id2) - 0.5) * 0.02;`,
    rough: 'roughnessFactor = 0.4 - (gOak.a - 0.6) * 0.25 + 0.35 * gSeam;',
    metal: '',
    normal: /* glsl */ `
      {
        const float e = 1.0 / 1024.0;
        float g = (texture2D(tOak, fUv + vec2(0.0, e)).a - gOak.a) * 0.18;
        normal = normalize(normal + (viewMatrix * vec4(gTilt.x - g * side * R, 0.0, gTilt.y - g * R, 0.0)).xyz);
      }`,
    ao: 'ambientOcclusionLocal *= cornerShade(vWorld, normalize(vZAxis)) * 0.95;',
    end: '',
  },
  // a wool rug: a stack of shells, each showing only the tufts tall enough to
  // reach it, dyed in half and quarter circles
  wool: {
    pars: /* glsl */ `
      uniform sampler2D tPlaster;
      uniform vec4 uRug; // left, back, right, front
      const vec3 DYES[6] = vec3[6](
        vec3(0.74, 0.64, 0.48),    // undyed
        vec3(0.016, 0.014, 0.014), // black
        vec3(0.34, 0.185, 0.072),  // tobacco
        vec3(0.17, 0.020, 0.018),  // oxblood
        vec3(0.018, 0.060, 0.054), // petrol
        vec3(0.54, 0.41, 0.26));   // camel
      // per tile: ground, shape, its heart, and which way it turns (0-3 quarter circles, 4-7 half circles)
      const ivec4 TILES[8] = ivec4[8](
        ivec4(0, 2, 2, 2), ivec4(0, 1, 5, 3), ivec4(5, 3, 0, 4), ivec4(0, 2, 1, 1),
        ivec4(1, 5, 1, 1), ivec4(0, 4, 4, 0), ivec4(0, 2, 5, 6), ivec4(5, 1, 0, 2));
      vec3 dyed(vec2 p, float px) {
        vec2 size = uRug.zw - uRug.xy;
        vec2 rim = min(p, size - p);
        float edge = min(rim.x, rim.y);
        const float B = 0.85;
        vec2 grid = vec2(4.0, 2.0), q = (p - B) / (size - 2.0 * B) * grid;
        vec2 cell = clamp(floor(q), vec2(0.0), grid - 1.0), f = clamp(q - cell, 0.0, 1.0);
        ivec4 t = TILES[int(cell.y) * 4 + int(cell.x)];
        vec2 heart = t.w == 0 ? vec2(0.0) : t.w == 1 ? vec2(1.0, 0.0) : t.w == 2 ? vec2(1.0) : t.w == 3 ? vec2(0.0, 1.0)
          : t.w == 4 ? vec2(0.5, 0.0) : t.w == 5 ? vec2(1.0, 0.5) : t.w == 6 ? vec2(0.5, 1.0) : vec2(0.0, 0.5);
        float whole = t.w > 3 ? 0.5 : 1.0, d = distance(f, heart) / whole, s = px / (6.1 * whole) + 0.003;
        vec3 c = mix(DYES[t.y], DYES[t.x], smoothstep(1.0 - s, 1.0 + s, d));
        c = mix(DYES[t.z], c, smoothstep(0.5 - s, 0.5 + s, d));
        c = mix(DYES[0], c, smoothstep(B - px, B + px, edge));
        return mix(DYES[1], c, smoothstep(0.34 - px, 0.34 + px, edge));
      }`,
    color: /* glsl */ `
      vec2 lean = (texture2D(tPlaster, vWorld.xz * 0.06).rg - 0.45) * 0.3;
      vec2 tuft = (vWorld.xz + lean * vPart) * 11.0;
      vec2 spread = fwidth(tuft);
      float fine = 1.0 - smoothstep(0.5, 1.6, max(spread.x, spread.y)); // from across the room it is simply cloth
      vec2 cell = floor(tuft);
      vec2 r2 = fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5);
      float strand = 1.0 - length(fract(tuft) - 0.5 - (r2 - 0.5) * 0.35) * 1.55;
      float tall = 0.6 + 0.4 * r2.x;
      if (vPart > 0.01 && fine > 0.02 && strand * tall < vPart * 0.5 * fine) discard;
      vec2 onRug = vWorld.xz - uRug.xy + (r2 - 0.5) * 0.05 * fine;
      vec3 abrash = texture2D(tPlaster, vec2(vWorld.x * 0.012, vWorld.z * 0.11)).rgb; // no two dye lots match
      diffuseColor.rgb = dyed(onRug, max(spread.x, spread.y) / 11.0 * 0.5) * mix(0.84, 1.14, abrash.g);
      diffuseColor.rgb *= mix(1.0, mix(0.4, 1.12, vPart) * mix(0.8, 1.2, r2.y), fine);`,
    rough: '', metal: '',
    normal: 'normal = normalize(normal + (viewMatrix * vec4((r2.x - 0.5) * 0.7, 0.0, (r2.y - 0.5) * 0.7, 0.0)).xyz * fine);',
    ao: 'ambientOcclusionLocal *= mix(1.0, mix(0.45, 1.0, vPart), fine);',
    end: '',
  },
  // mohair velvet: dark where you look into the pile, pale along every edge
  velvet: {
    pars: 'uniform sampler2D tPlaster, tCloth;',
    color: /* glsl */ `
      vec3 nap = texture2D(tPlaster, vFlat * 0.16).rgb;
      vec3 pile = texture2D(tCloth, vFlat * 3.1).rgb;
      diffuseColor.rgb *= mix(0.72, 1.3, smoothstep(0.3, 0.62, nap.r)) * mix(0.9, 1.1, pile.b);`,
    rough: '', metal: '',
    normal: 'normal = normalize(normal + (viewMatrix * vec4((nap.r - 0.45) * 0.3, (nap.g - 0.45) * 0.3, 0.0, 0.0)).xyz);',
    ao: 'ambientOcclusionLocal *= vPart;',
    end: /* glsl */ `
      {
        float graze = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.2);
        vec3 sheen = mix(diffuseColor.rgb, vec3(0.34, 0.42, 0.38), 0.24) * graze;
        reflectedLight.indirectDiffuse += irradiance * RECIPROCAL_PI * sheen * 1.6;
      }`,
  },
  // washed linen, with daylight coming through it
  linen: {
    pars: 'uniform sampler2D tCloth, tOak; uniform vec3 uThrough;',
    color: /* glsl */ `
      vec3 wv = texture2D(tCloth, vFlat * 2.3).rgb;
      vec3 slub = texture2D(tOak, vec2(vFlat.y * 0.05, vFlat.x * 0.45)).rgb;
      diffuseColor.rgb *= mix(0.86, 1.06, wv.r) * mix(0.9, 1.08, slub.g * 1.6);`,
    rough: '', metal: '', normal: '', ao: 'ambientOcclusionLocal *= vPart;',
    end: 'reflectedLight.indirectDiffuse += diffuseColor.rgb * uThrough * vPart;',
  },
  // black marble with a few white veins
  marble: {
    pars: 'uniform sampler2D tPlaster;',
    color: /* glsl */ `
      vec2 mUv = (vLocal.xz + vec2(vLocal.y * 0.7, vLocal.y * 0.4)) * 0.13;
      vec2 wander = texture2D(tPlaster, mUv).rg - 0.45;
      float vein = abs(texture2D(tPlaster, mUv * 0.6 + wander * 0.5 + 0.2).g - 0.47);
      float fineVein = abs(texture2D(tPlaster, mUv * 1.7 + wander * 0.4 + 0.6).g - 0.5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.58, 0.52), 0.8 * (1.0 - smoothstep(0.0, 0.016, vein)) + 0.25 * (1.0 - smoothstep(0.0, 0.01, fineVein)));`,
    rough: '', metal: '', normal: '', ao: '', end: '',
  },
  // blown glass around a bulb: brightest where you look straight at it
  opal: {
    pars: '', color: '', rough: '', metal: '',
    normal: 'totalEmissiveRadiance *= mix(0.3, 1.15, saturate(dot(normal, normalize(vViewPosition))));',
    ao: '', end: '',
  },
  // powder-coated steel
  steel: {
    pars: 'uniform sampler2D tPlaster;',
    color: '',
    rough: '',
    metal: '',
    normal: /* glsl */ `
      {
        vec2 q = (abs(vGeo.y) > 0.5 ? vWorld.xz : vWorld.xy + vWorld.zz) * 1.6;
        const float e = 1.0 / 1024.0;
        float h = texture2D(tPlaster, q).b;
        vec2 g = vec2(texture2D(tPlaster, q + vec2(e, 0.0)).b, texture2D(tPlaster, q + vec2(0.0, e)).b) - h;
        normal = normalize(normal - (viewMatrix * vec4(abs(vGeo.y) > 0.5 ? vec3(g.x, 0.0, g.y) : vec3(g, 0.0), 0.0)).xyz * 0.07);
      }`,
    // light that finds its way between the shelves bounces from red to red, and stays red
    ao: /* glsl */ `
      {
        float seen = 1.0 - hidden;
        vec3 c = diffuseColor.rgb;
        vec3 bounced = ((seen * (2.0404 * c - 0.3324) - 4.7951 * c + 0.6417) * seen + 2.7552 * c + 0.6903) * seen;
        spill += 2.0 * max(vec3(0.0), bounced - seen);
      }`,
    end: '',
  },
  clay: {
    pars: 'uniform sampler2D tPlaster;',
    color: `vec3 cl = texture2D(tPlaster, vFlat * vec2(1.2, 0.8)).rgb; diffuseColor.rgb *= 0.86 + 0.28 * cl.r;`,
    rough: 'roughnessFactor += 0.12 * (cl.b - 0.5);', metal: '', normal: '', ao: '', end: '',
  },
  leaf: {
    pars: '',
    color: /* glsl */ `
      float rib = 1.0 - smoothstep(0.0, 0.05, abs(vFlat.x - 0.5));
      float veins = 0.5 + 0.5 * sin((vFlat.y - abs(vFlat.x - 0.5) * 0.7) * 70.0);
      vec3 young = vec3(0.085, 0.19, 0.035), old = vec3(0.016, 0.062, 0.021);
      diffuseColor.rgb = mix(old, young, pow(vPart, 3.0)) * (0.88 + 0.16 * veins);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.22, 0.07), rib * 0.45);`,
    rough: 'roughnessFactor = 0.36 + 0.14 * vPart;', metal: '',
    normal: 'normal = normalize(normal + faceDirection * (viewMatrix * vec4((vFlat.x - 0.5) * 0.25, 0.0, 0.0, 0.0)).xyz);',
    ao: 'ambientOcclusionLocal *= mix(0.42, 1.0, smoothstep(0.4, 3.4, length((vWorld - uHeart) * vec3(1.0, 0.8, 1.0))));',
    // light coming through from the far side
    end: /* glsl */ `
      #if NUM_DIR_LIGHTS > 0
      {
        float through = saturate(-dot(normal, directionalLights[0].direction));
        reflectedLight.directDiffuse += directionalLights[0].color * gSun * through * diffuseColor.rgb * vec3(0.55, 0.6, 0.2) * 0.45;
      }
      #endif`,
  },
  // pebbled hide, rubbed paler wherever a hand or a floor has reached it
  leather: {
    pars: /* glsl */ `
      uniform sampler2D tPlaster;
      vec2 spot(vec2 c) { return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5); }
      // xy: the way to the middle of this pebble, z: how far it is to the next one
      vec3 pebble(vec2 p) {
        vec2 c = floor(p), f = p - c, at = vec2(0.0);
        float near = 9.0, next = 9.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(float(x), float(y)), o = g + 0.1 + 0.8 * spot(c + g) - f;
          float d = dot(o, o);
          if (d < near) { next = near; near = d; at = o; } else next = min(next, d);
        }
        return vec3(at, sqrt(next) - sqrt(near));
      }`,
    color: /* glsl */ `
      vec2 lUv = vFlat * 31.0;
      float fine = 1.0 - smoothstep(0.3, 0.9, max(fwidth(lUv.x), fwidth(lUv.y)));
      vec3 peb = pebble(lUv);
      float gap = (1.0 - smoothstep(0.0, 0.2, peb.z)) * fine;
      vec3 cloud = texture2D(tPlaster, vFlat * 0.085 + 0.3).rgb;
      float scuff = smoothstep(0.55, 0.72, texture2D(tPlaster, vec2(vFlat.x * 0.32 + vFlat.y * 0.05, vFlat.y * 0.035)).r);
      float rub = clamp(smoothstep(0.35, 0.95, vPart + (cloud.r - 0.45) * 1.3) + scuff * 0.3, 0.0, 1.0);
      diffuseColor.rgb *= mix(0.55, 1.45, smoothstep(0.25, 0.7, cloud.g)) * (1.0 - 0.3 * gap);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + vec3(0.075, 0.042, 0.018), rub * 0.75);`,
    rough: 'roughnessFactor = clamp(roughnessFactor + 0.16 * rub + 0.2 * gap - 0.1 * (cloud.r - 0.45), 0.2, 1.0);',
    metal: '',
    normal: /* glsl */ `
      {
        vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
        vec2 s0 = dFdx(vFlat), s1 = dFdy(vFlat);
        vec3 q1p = cross(q1, normal), q0p = cross(normal, q0);
        vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
        float m = max(dot(T, T), dot(B, B));
        float k = m == 0.0 ? 0.0 : inversesqrt(m);
        const float e = 3.0 / 1024.0;
        vec2 lump = vec2(texture2D(tPlaster, vFlat * 0.085 + 0.3 + vec2(e, 0.0)).r, texture2D(tPlaster, vFlat * 0.085 + 0.3 + vec2(0.0, e)).r) - cloud.r;
        vec2 g = -peb.xy * 0.3 * fine + lump * 2.2;
        normal = normalize(normal - (T * g.x + B * g.y) * k);
      }`,
    ao: 'ambientOcclusionLocal *= 1.0 - 0.35 * gap;',
    end: '',
  },
  bark: {
    pars: 'uniform sampler2D tOak;',
    color: 'vec3 bk = texture2D(tOak, vec2(vFlat.y * 0.6, vFlat.x * 0.5)).rgb; diffuseColor.rgb *= 0.55 + 1.0 * bk.g;',
    rough: '', metal: '', normal: '', ao: '', end: '',
  },
  straw: {
    pars: 'uniform sampler2D tOak;',
    color: 'vec3 fb = texture2D(tOak, vec2(vFlat.y * 0.25 + vPart, vFlat.x * 0.35 + vPart * 7.0)).rgb; diffuseColor.rgb *= (0.45 + 1.15 * fb.g) * mix(0.72, 1.18, vPart);',
    rough: '', metal: '', normal: '', ao: 'ambientOcclusionLocal *= 0.45 + 0.55 * smoothstep(0.1, 0.8, vLocal.z);', end: '',
  },
  cactus: {
    pars: '',
    color: /* glsl */ `
      float ridge = 0.5 + 0.5 * cos(vFlat.x * 6.2831853 * 14.0);
      diffuseColor.rgb = mix(vec3(0.035, 0.10, 0.035), vec3(0.16, 0.30, 0.09), pow(ridge, 1.5)) * (0.75 + 0.4 * vFlat.y);`,
    rough: '', metal: '', normal: '', ao: 'ambientOcclusionLocal *= 0.45 + 0.55 * ridge;', end: '',
  },
  // paper or canvas behind the picture's own texture
  print: {
    pars: 'uniform sampler2D tCloth; uniform float uCanvas;',
    color: 'vec3 wv = texture2D(tCloth, vFlat * vec2(9.0, 12.0)).rgb; diffuseColor.rgb *= mix(1.0, 0.90 + 0.16 * wv.r, uCanvas);',
    rough: '', metal: '', normal: '', ao: '', end: '',
  },
  // long feathers, with barbs running out from the shaft (part 0), and the small
  // ones that cover a body, laid like roof tiles from the beak back (part 1)
  feather: {
    pars: 'uniform sampler2D tOak, tPlaster;',
    color: /* glsl */ `
      if (vPart < 0.5) {
        vec3 barb = texture2D(tOak, vec2(vFlat.y * 1.7 - abs(vFlat.x - 0.5) * 0.5, vFlat.x * 0.21)).rgb;
        diffuseColor.rgb *= 0.5 + 1.0 * barb.g;
      } else {
        float row = floor(vLocal.z * 17.0);
        vec2 tile = fract(vec2(atan(vLocal.y, vLocal.x) * 3.5014 + 0.5 * mod(row, 2.0), vLocal.z * 17.0)) - vec2(0.5, 0.0);
        float tip = smoothstep(0.0, 0.7, tile.y + 0.5 - tile.x * tile.x * 1.7);
        float fine = 1.0 - smoothstep(0.35, 0.9, fwidth(vLocal.z * 17.0));
        float fluff = texture2D(tPlaster, vec2(atan(vLocal.y, vLocal.x) * 0.9, vLocal.z * 0.35)).b;
        diffuseColor.rgb *= mix(0.97, mix(0.84, 1.03, tip), fine) * (0.74 + 0.52 * fluff);
      }`,
    rough: '', metal: '', normal: '', ao: '',
    end: /* glsl */ `
      {
        float graze = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
        reflectedLight.indirectDiffuse += irradiance * RECIPROCAL_PI * diffuseColor.rgb * graze * 0.7;
      }`,
  },
  plain: { pars: '', color: '', rough: '', metal: '', normal: '', ao: '', end: '' },
};

export function createStudio(stage, look) {
  patchShadows();
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap; // depth only; softShadow() does the filtering
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = look.exposure;
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.4, 140);

  /* Light */
  const sunDir = new THREE.Vector3(...look.sun.dir).normalize();
  const sun = new THREE.DirectionalLight(look.sun.color, look.sun.intensity);
  const HALF = 15;
  const DEPTH = 64;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(coarse ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -HALF, right: HALF, top: HALF, bottom: -HALF, near: 0, far: DEPTH });
  sun.layers.enable(1);
  sun.layers.enable(FAN_LAYER);
  sun.target.position.set(-2.5, 9, 2);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, DEPTH / 2);
  scene.add(sun, sun.target);

  scene.environmentIntensity = look.env.intensity;

  const boxData = new Float32Array(MAX_BOXES * 4 * 4);
  const boxes = new THREE.DataTexture(boxData, MAX_BOXES, 4, THREE.RGBAFormat, THREE.FloatType);
  const shared = {
    uFrame: { value: 0 },
    uSoft: { value: new THREE.Vector4(look.sun.size, HALF * 2, DEPTH, 0.02 / DEPTH) },
    tBoxes: { value: boxes },
    uAround: { value: new THREE.Vector4(0, 0, 0, 0) },
    uSunDir: { value: sunDir },
    uWindow: { value: look.window },
    uRoom: { value: new THREE.Vector3() },
    uHeart: { value: new THREE.Vector3() },
    uBounce: { value: new THREE.Vector3(...look.bounce) },
    uLamp: { value: new THREE.Vector4(0, 0, 0, 0) },
    uLampColor: { value: new THREE.Color('#ffc98a') },
    tCloth: { value: null },
    tOak: { value: null },
    tPlaster: { value: null },
    tGrass: { value: null },
    tSheets: { value: null },
  };

  /* The weave, the grain and the window's glow are drawn once, on the graphics
     card. It may drop them while the page is in the background. */
  function bake() {
    const maps = bakeMaterials(renderer);
    shared.tCloth.value = maps.cloth;
    shared.tOak.value = maps.oak;
    shared.tPlaster.value = maps.plaster;
    shared.tGrass.value = maps.grass;
    shared.tSheets.value = maps.sheets;
    scene.environment = bakeRoom(renderer, look, sunDir);
  }
  bake();

  /** A physically based material made of one of the surfaces above. Given a uShake, it sways. */
  function material(kind, params = {}, uniforms = {}) {
    const s = SURFACE[kind];
    const m = new THREE.MeshStandardMaterial(params);
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared, { uSelf: { value: -1 }, uLift: { value: 0 } }, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERT_PARS}\nvarying vec3 vGeo; varying vec3 vZAxis;`)
        .replace(
          '#include <fog_vertex>',
          `#include <fog_vertex>
           vec4 inRoom = vec4(position, 1.0); vPart = aPart;
           #ifdef USE_INSTANCING
             inRoom = instanceMatrix * inRoom; vPart = hashId(float(gl_InstanceID));
           #endif
           vWorld = (modelMatrix * inRoom).xyz; vLocal = position; vFlat = uv;
           vGeo = normal; vZAxis = (modelMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz;`,
        );
      if (uniforms.uShake) shader.vertexShader = swaying(shader.vertexShader);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${NEARBY}\nvarying vec3 vGeo; varying vec3 vZAxis;\n${s.pars}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n gSun = windowLight(vWorld);\n${s.color}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${s.rough}`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${s.metal}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n vec3 flatNormal = normal;\n${s.normal}`)
        .replace(
          '#include <aomap_fragment>',
          `#include <aomap_fragment>
           {
             float hidden; vec3 spill; float ambientOcclusionLocal = 1.0;
             vec3 outward = inverseTransformDirection(flatNormal, viewMatrix);
             nearby(vWorld, outward, hidden, spill);
             ${s.ao}
             ${s.end}
             reflectedLight.indirectDiffuse += diffuseColor.rgb * uBounce * uLift * saturate(0.25 - outward.y);
             if (uLamp.w > 0.0) {
               vec3 toLamp = uLamp.xyz - vWorld;
               float near2 = dot(toLamp, toLamp);
               reflectedLight.indirectDiffuse += diffuseColor.rgb * uLampColor * uLamp.w * saturate((dot(outward, toLamp) * inversesqrt(near2) + 0.2) / 1.2) / (near2 + 4.0);
             }
             vec3 open = vec3(1.0 - hidden) + spill * 0.5;
             reflectedLight.indirectDiffuse *= open * ambientOcclusionLocal;
             reflectedLight.indirectSpecular *= mix(1.0, (1.0 - hidden) * ambientOcclusionLocal, 0.85);
           }`,
        );
      // the window decides how much sun arrives, the shadow map what blocks it
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_begin>',
        THREE.ShaderChunk.lights_fragment_begin.replaceAll('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= gSun;'),
      );
    };
    m.customProgramCacheKey = () => (uniforms.uShake ? `${kind}, swaying` : kind);
    return m;
  }

  /* Film */
  const target = (opts = {}) =>
    new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...opts });
  const samples = 4;
  let room = null; // the shelf without the open book, thrown out of focus behind it
  const frameRT = target({ depthBuffer: true, samples });
  let sum = target();
  let sumNext = target();

  const fanRT = target({ depthBuffer: true, samples }); // only as big as the fan is on the screen

  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  quadScene.add(quad);
  const pass = (uniforms, fragment, extra = {}) =>
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vUv; ${fragment}`,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      ...extra,
    });
  const average = pass(
    { tNew: { value: null }, tOld: { value: null }, uMix: { value: 1 } },
    `uniform sampler2D tNew, tOld; uniform float uMix;
     void main() { vec3 c = min(texture2D(tNew, vUv).rgb, vec3(6.0)); gl_FragColor = vec4(mix(texture2D(tOld, vUv).rgb, c, uMix), 1.0); }`,
  );
  const defocus = pass(
    { tRoom: { value: null }, uBlur: { value: 0 }, uDim: { value: 1 }, uAspect: { value: 1 }, uFrame: shared.uFrame },
    `uniform sampler2D tRoom; uniform float uBlur, uDim, uAspect, uFrame;
     void main() {
       vec3 c = vec3(0.0); float phi = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588 * uFrame, vec2(0.06711056, 0.00583715))));
       float lod = log2(1.0 + uBlur * 130.0);
       for (int i = 0; i < 28; i++) {
         float r = sqrt((float(i) + 0.5) / 28.0), t = float(i) * 2.39996 + phi;
         c += textureLod(tRoom, vUv + r * uBlur * vec2(cos(t), sin(t) * uAspect), lod).rgb;
       }
       gl_FragColor = vec4(c / 28.0 * uDim, 1.0);
     }`,
  );
  const glass = {
    uPane: { value: Array.from({ length: PANES }, () => new THREE.Vector4()) },
    uShow: { value: new Array(PANES).fill(0) },
    uPoints: { value: new THREE.Vector2(1, 1) },
    uTint: { value: look.dark ? new THREE.Vector4(0.03, 0.022, 0.016, 0.62) : new THREE.Vector4(1, 0.98, 0.94, 0.34) },
  };
  const develop = pass(
    { tFilm: { value: null }, tFan: { value: fanRT.texture }, uFan: { value: new THREE.Vector4() }, uFanPart: { value: new THREE.Vector2(1, 1) }, uVignette: { value: look.vignette }, ...glass },
    `uniform sampler2D tFilm, tFan; uniform vec4 uFan; uniform vec2 uFanPart; uniform float uVignette; // uFan: where on the screen it is, and its size
     uniform vec4 uPane[${PANES}], uTint; uniform float uShow[${PANES}]; uniform vec2 uPoints;
     float n(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
     // the room, with the fan laid over it
     vec3 whole(vec2 at) {
       vec3 c = texture2D(tFilm, at).rgb;
       vec2 f = (at - uFan.xy) / max(uFan.zw, 1e-6);
       if (uFan.z <= 0.0 || min(f.x, f.y) < 0.0 || max(f.x, f.y) > 1.0) return c;
       vec4 over = textureLod(tFan, f * uFanPart, 0.0);
       return c * (1.0 - over.a) + min(over.rgb, vec3(6.0));
     }
     vec3 film(vec2 at) { return whole(vec2(at.x, uPoints.y - at.y) / uPoints); }
     // A pill of glass, thick in the middle and rounded off at the rim, where it
     // bends the room hardest and splits its colours a little. pane: middle, half size.
     vec3 through(vec3 c, vec2 at, vec4 pane, float show) {
       vec2 p = at - pane.xy;
       float r = min(pane.z, pane.w);
       vec2 out_ = p - clamp(p, r - pane.zw, pane.zw - r); // from the line down its middle
       float far = length(out_);
       if (show <= 0.0 || far > r + 1.0) return c;
       vec2 dir = out_ / max(far, 1e-3);
       float rim = clamp(far / r, 0.0, 1.0);
       vec2 bend = -dir * r * 1.15 * pow(rim, 4.0);
       vec3 g = vec3(0.0);
       float phi = 6.2831853 * n(gl_FragCoord.xy);
       for (int i = 0; i < 12; i++) {
         float t = float(i) * 2.39996 + phi;
         vec2 soft = at + 4.0 * sqrt((float(i) + 0.5) / 12.0) * vec2(cos(t), sin(t));
         g += vec3(film(soft + bend * 0.9).r, film(soft + bend).g, film(soft + bend * 1.1).b);
       }
       g /= 12.0;
       g = max(mix(vec3(dot(g, vec3(0.2126, 0.7152, 0.0722))), g, 1.35), 0.0);
       g = mix(g, uTint.rgb, uTint.a);
       g += uTint.rgb * 0.3 * pow(rim, 7.0) * abs(dot(dir, vec2(0.6, 0.8))); // light caught at two corners
       return mix(c, g, show * (1.0 - smoothstep(r - 0.5, r + 0.5, far)));
     }
     void main() {
       vec2 q = (vUv - 0.5) * vec2(1.0, 0.9);
       vec3 c = whole(vUv);
       for (int i = 0; i < ${PANES}; i++) c = through(c, vec2(vUv.x, 1.0 - vUv.y) * uPoints, uPane[i], uShow[i]);
       c *= 1.0 - uVignette * smoothstep(0.12, 0.62, dot(q, q) * 1.9);
       gl_FragColor = vec4(c, 1.0);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       gl_FragColor.rgb += (n(gl_FragCoord.xy) - 0.5) / 160.0;
     }`,
    { toneMapped: true },
  );
  const blit = (mat, to) => {
    quad.material = mat;
    renderer.setRenderTarget(to);
    renderer.render(quadScene, quadCam);
  };

  /* The fan. Everything else may have settled, so it is drawn by itself, in a
     picture just big enough to hold it, and laid over the room. Nothing in the
     room ever comes between it and the camera. */
  const fan = { box: null }; // the space it turns in
  const clear = new THREE.Color();
  const corner = new THREE.Vector3();
  function drawFan() {
    const where = develop.uniforms.uFan.value.set(0, 0, 0, 0);
    if (!fan.box) return false;
    camera.clearViewOffset();
    const { min, max } = fan.box;
    const edge = [1, 1, -1, -1];
    let ahead = false;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(camera.matrixWorldInverse);
      if (corner.z < -camera.near) ahead = true;
      corner.z = Math.min(corner.z, -camera.near);
      corner.applyMatrix4(camera.projectionMatrix);
      edge[0] = Math.min(edge[0], corner.x);
      edge[1] = Math.min(edge[1], corner.y);
      edge[2] = Math.max(edge[2], corner.x);
      edge[3] = Math.max(edge[3], corner.y);
    }
    const [W, H] = [frameRT.width, frameRT.height];
    const at = (v, n, round) => THREE.MathUtils.clamp(round((v * 0.5 + 0.5) * n), 0, n);
    const [x0, x1] = [at(edge[0], W, Math.floor), at(edge[2], W, Math.ceil)];
    const [y0, y1] = [at(edge[1], H, Math.floor), at(edge[3], H, Math.ceil)];
    const [w, h] = [x1 - x0, y1 - y0];
    if (!ahead || w < 1 || h < 1) return false; // out of sight
    if (w > fanRT.width || h > fanRT.height) fanRT.setSize(Math.min(W, Math.max(fanRT.width, Math.ceil(w / 128) * 128)), Math.min(H, Math.max(fanRT.height, Math.ceil(h / 128) * 128)));
    fanRT.viewport.set(0, 0, w, h);
    fanRT.scissor.set(0, 0, w, h);
    fanRT.scissorTest = true;
    camera.setViewOffset(W, H, x0, H - y1, w, h);
    camera.layers.set(FAN_LAYER);
    renderer.getClearColor(clear);
    const alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(fanRT);
    renderer.render(scene, camera);
    renderer.setClearColor(clear, alpha);
    camera.layers.set(0);
    camera.clearViewOffset();
    where.set(x0 / W, y0 / H, w / W, h / H);
    develop.uniforms.uFanPart.value.set(w / fanRT.width, h / fanRT.height);
    return true;
  }

  /* Pixels drawn per point on the screen: as many as it has, or as many as this
     machine can keep up with, which is fewer while things move. Only the film
     changes size: resizing the canvas itself can flicker. */
  const sharpest = Math.min(devicePixelRatio || 1, 2);
  const coarsest = Math.min(sharpest, coarse ? 1 : 0.65);
  let ratio = sharpest;
  let moving = sharpest;
  let resting = sharpest;
  let size = [4, 4];
  renderer.setPixelRatio(sharpest);
  function resize(w, h) {
    size = [w, h];
    renderer.setSize(w, h, false);
    defocus.uniforms.uAspect.value = w / h;
    load();
  }
  /** Puts film of the right size in the camera. */
  function load() {
    const [w, h] = size;
    const [W, H] = [Math.round(w * ratio), Math.round(h * ratio)];
    for (const rt of [frameRT, sum, sumNext]) rt.setSize(W, H);
    room?.setSize(W, H);
    fanRT.setSize(4, 4); // it grows back to what it needs
    still = 0;
  }
  function draw(at) {
    if (Math.abs(at - ratio) < 0.01) return;
    ratio = at;
    load();
  }

  let still = 0;
  let rested = false;
  let wasMoving = false;
  let last = 0;
  let pace = 16;
  let slow = 0;
  let trial = null; // how fast it went before we started drawing less
  let usual = 0; // ms a frame takes here however little is drawn: a phone saving power shows only 30 a second
  /** Finds out how much this machine can draw, from how long it has been taking. */
  function keepUp(now, moved) {
    if (moved !== wasMoving) last = slow = 0;
    wasMoving = moved;
    const ms = last && Math.min(1000, now - last);
    last = now;
    if (moved) {
      if (!ms) return;
      pace += (ms - pace) * 0.15;
      slow = ms > Math.max(26, usual * 1.3) ? slow + Math.min(4, ms / 32) : Math.max(0, slow - 0.5);
      if (slow < 14) return;
      trial ??= { pace, moving };
      if (moving < trial.moving * 0.72 && pace > trial.pace * 0.85) {
        // half the pixels and no faster, so it isn't the drawing
        usual = pace;
        moving = trial.moving;
        trial = null;
        draw(moving);
        last = slow = 0;
        return;
      }
      if (moving === coarsest) return;
      moving = Math.max(coarsest, moving * Math.min(0.85, Math.sqrt(22 / pace)));
      draw(moving);
    } else if (!rested) {
      if (still < 4) return;
      rested = true;
      draw(resting);
    } else {
      slow = ms > 240 ? slow + 1 : 0;
      if (slow < 2 || resting <= moving) return;
      resting = Math.max(moving, resting * Math.sqrt(140 / ms));
      draw(resting);
    }
    last = slow = 0;
  }
  const jitter = (i, b) => {
    let f = 1;
    let r = 0;
    for (let n = i; n > 0; n = Math.floor(n / b)) r += (f /= b) * (n % b);
    return r - 0.5;
  };

  /**
   * Draws a frame. `moved` starts a new exposure; otherwise frames add up until
   * the picture has settled, and then only the fan is, for as long as it turns.
   * frame.reshade redraws the shadows, needed only when an object has moved.
   * frame.turning says that the fan has moved, and frame.glass that the glass
   * did. Neither needs a new exposure.
   */
  function render(now, moved, frame) {
    if (moved) {
      still = 0;
      rested = false;
      draw(moving);
    }
    if (still >= SETTLE) {
      const turned = frame.turning && drawFan();
      if (turned || frame.glass) blit(develop, null);
      last = 0;
      return turned;
    }
    keepUp(now, moved);

    shared.uFrame.value = (shared.uFrame.value + 1) % 64;
    camera.setViewOffset(frameRT.width, frameRT.height, jitter(still + 1, 2), jitter(still + 1, 3), frameRT.width, frameRT.height);
    if (frame.reshade) renderer.shadowMap.needsUpdate = true;
    const { hero, open } = frame;
    const reading = hero && open > 0;
    if (reading) {
      room ??= target({ depthBuffer: true, samples, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      room.setSize(frameRT.width, frameRT.height);
      // The book in hand still shades the shelf, but is drawn separately, in focus.
      // The fan is thrown out of focus with everything else.
      hero.ghost(true);
      camera.layers.enable(FAN_LAYER);
      renderer.setRenderTarget(room);
      renderer.render(scene, camera);
      camera.layers.disable(FAN_LAYER);
      hero.ghost(false);
      defocus.uniforms.tRoom.value = room.texture;
      defocus.uniforms.uBlur.value = open * 0.012;
      defocus.uniforms.uDim.value = 1 + (look.dim - 1) * open;
      blit(defocus, frameRT);
      renderer.autoClear = false;
      camera.layers.set(1);
      renderer.setRenderTarget(frameRT);
      renderer.render(scene, camera);
      camera.layers.set(0);
      renderer.autoClear = true;
    } else {
      renderer.setRenderTarget(frameRT);
      renderer.render(scene, camera);
    }
    average.uniforms.tNew.value = frameRT.texture;
    average.uniforms.tOld.value = sum.texture;
    average.uniforms.uMix.value = 1 / (still + 1);
    blit(average, sumNext);
    [sum, sumNext] = [sumNext, sum];
    develop.uniforms.tFilm.value = sum.texture;
    if (reading) develop.uniforms.uFan.value.set(0, 0, 0, 0);
    else drawFan();
    blit(develop, null);
    still++;
    return true;
  }

  /** Tells every surface about a solid box standing nearby. */
  function setBox(i, at, turn, half, color) {
    const reach = Math.hypot(half.x, half.y, half.z) * 1.15 + 2.2;
    boxData.set([at.x, at.y, at.z, reach * reach], i * 4);
    boxData.set([half.x, half.y, half.z, 1], (MAX_BOXES + i) * 4);
    boxData.set([color.r, color.g, color.b, 1], (MAX_BOXES * 2 + i) * 4);
    boxData.set([-turn.x, -turn.y, -turn.z, turn.w], (MAX_BOXES * 3 + i) * 4);
    boxes.needsUpdate = true;
  }
  /** That box is no longer there. */
  function clearBox(i) {
    boxData[(MAX_BOXES + i) * 4 + 3] = 0;
    boxes.needsUpdate = true;
  }

  blit(defocus, frameRT); // prepared now, or the first book to be opened would stick
  renderer.setRenderTarget(null);

  const studio = {
    renderer, scene, camera, material, shared, fan, resize, render, setBox, clearBox, glass,
    wake() {}, // set by whoever draws: something changed by itself
    around: (...a) => shared.uAround.value.set(...a),
    settled: (frames = SETTLE) => still >= frames,
  };
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    bake();
    studio.wake();
  });
  return studio;
}

/** The room as the books see it: a tall window, a far wall, the shelf below. */
function bakeRoom(renderer, look, sunDir) {
  const e = look.env;
  const v = (a) => new THREE.Vector3(...a);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { sky: { value: v(e.sky) }, panel: { value: v(e.panel) }, rim: { value: v(e.rim) }, ground: { value: v(e.floor) }, sunDir: { value: sunDir } },
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; uniform vec3 sky, panel, rim, ground, sunDir;
      float box(vec2 p, vec2 a, vec2 b, float s) { vec2 q = smoothstep(a - s, a + s, p) * (1.0 - smoothstep(b - s, b + s, p)); return q.x * q.y; }
      void main() {
        vec3 n = normalize(d);
        vec3 c = mix(sky * 0.62, sky, smoothstep(-0.1, 0.9, n.y));
        c = mix(ground, c, smoothstep(-0.12, 0.04, n.y));
        float az = atan(n.x, n.z), el = asin(clamp(n.y, -1.0, 1.0));
        // window, behind the camera and to the right, in two lights
        float w = box(vec2(az, el), vec2(0.18, 0.02), vec2(0.62, 0.95), 0.03) + box(vec2(az, el), vec2(0.69, 0.02), vec2(1.13, 0.95), 0.03);
        c += panel * w;
        // a narrow light to the left, to draw the far edges
        c += rim * box(vec2(az, el), vec2(-1.35, -0.05), vec2(-1.05, 0.95), 0.05);
        // something dark behind the camera, so metal has contrast to reflect
        c *= 1.0 - 0.62 * box(vec2(az, el), vec2(-0.85, -0.2), vec2(-0.05, 0.55), 0.18);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), mat));
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(s, 0.012, 0.1, 30).texture;
  pm.dispose();
  return env;
}
