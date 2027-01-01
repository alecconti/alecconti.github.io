// Somewhere to sit and read: a channelled velvet chair, a marble table with an
// espresso on it, a lamp with two glass globes, and linen at the window.
import * as THREE from './vendor/three.module.min.js';
import { bend, sheetGeometry, turnedGeometry } from './geometry.js';

const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const ease = (a, b, t) => THREE.MathUtils.smoothstep(t, a, b);

/* ---------- The chair ---------- */

export const CHAIR = { r: 3.15, top: 6.7 };

/** The back and arms in one: a wall of upright channels, bent three quarters of the way round. */
function shellGeometry() {
  const [mid, thick] = [2.72, 0.4]; // radius, half thickness
  const [bottom, arm] = [0.5, 4.9];
  const HALF = 2.12; // radians from the middle of the back to the end of an arm
  const CHANNELS = 26;
  const around = 44;
  return sheetGeometry(CHANNELS * 9, around, (u, v) => {
    const a = (u * 2 - 1) * HALF;
    const left = (HALF - Math.abs(a)) * mid; // how far to the end of the arm
    const end = Math.sqrt(1 - (1 - clamp(left / 0.42, 0, 1)) ** 2); // which is rounded off
    const top = arm + (CHAIR.top - arm) * (1 - ease(0.45, 1.8, Math.abs(a))) - (1 - end) * 0.4;
    const ridge = Math.abs(Math.sin((u * CHANNELS * Math.PI)));
    const t = (thick - 0.06 + 0.11 * Math.sqrt(ridge)) * end;
    // once round the cross section: up the outside, over the top, down the inside
    const straight = top - thick - bottom;
    const whole = straight * 2 + Math.PI * thick;
    let s = v * whole;
    let [out, y] = [0, 0];
    if (s < straight) [out, y] = [t, bottom + s];
    else if ((s -= straight) < Math.PI * thick) {
      const b = s / thick;
      [out, y] = [t * Math.cos(b), top - thick + thick * Math.sin(b)];
    } else [out, y] = [-t, top - thick - (s - Math.PI * thick)];
    const r = mid + out;
    const inside = out < 0 ? ease(3.4, 5.4, y) * 0.55 + 0.45 : 1; // dim where it meets the seat
    return [-Math.sin(a) * r, y, -Math.cos(a) * r, (0.5 + 0.5 * Math.sqrt(ridge)) * inside];
  }, [HALF * 2 * mid, 12]);
}

/** A cushion, plump in the middle and drawn in at the corners. */
function pillowGeometry(w, h, d) {
  return sheetGeometry(40, 40, (u, v) => {
    // both faces in one sheet: the far half of v is the back
    const face = v < 0.5 ? 1 : -1;
    const [x, y] = [u * 2 - 1, face * (v < 0.5 ? v * 4 - 1 : v * 4 - 3)];
    const puff = Math.pow(Math.max(0, (1 - x ** 4) * (1 - y ** 4)), 0.55);
    const pinch = 1 - 0.07 * (1 - x * x) * y * y - 0.07 * (1 - y * y) * x * x;
    return [x * w * pinch * face, y * h * pinch * face, face * puff * d, 0.6 + 0.4 * puff];
  }, [w * 2, h * 4]);
}

/** A round chair facing +z. */
export function buildChair({ put, material, slot }) {
  const uSelf = { value: slot };
  const g = new THREE.Group();
  const velvet = material('velvet', { color: '#10332f', roughness: 0.82, side: THREE.DoubleSide }, { uSelf });
  const brass = material('plain', { color: '#ae8a55', metalness: 1, roughness: 0.3 }, { uSelf });
  put(shellGeometry(), velvet, 0, 0, 0, g);
  put(turnedGeometry([[2.5, 0], [2.62, 0], [2.62, 0], [2.64, 0.05], [2.64, 0.42], [2.5, 0.42]], 80), brass, 0, 0, 0, g);
  put(turnedGeometry([[2.5, 0.42], [2.9, 0.46], ...bend(2.9, 0.62, 0.16, -1, 0, 5), ...bend(2.9, 2.3, 0.16, 0, 1, 5), [0, 2.48]], 80), velvet, 0, 0, 0, g);
  const seat = put(turnedGeometry([[0, 2.45], [2.25, 2.45], ...bend(2.2, 2.85, 0.38, -1, 0, 7), ...bend(2.16, 3.42, 0.42, 0, 1, 8), [1.5, 3.95], [0.8, 4.02], [0, 4.04]], 72), velvet, 0, 0, 0.12, g);
  seat.scale.z = 1.06;
  const pillow = put(pillowGeometry(1.35, 0.85, 0.42), material('linen', { color: '#7c4424', roughness: 0.9, side: THREE.DoubleSide }, { uSelf, uThrough: { value: new THREE.Vector3() } }), -0.25, 4.82, -1.35, g);
  pillow.rotation.set(-0.3, 0.12, 0.07);
  return g;
}

/* ---------- The table, and what's on it ---------- */

export const TABLE = { r: 1.3, h: 4.5 };

export function buildTable({ put, material, slot }) {
  const uSelf = { value: slot };
  const g = new THREE.Group();
  const marble = material('marble', { color: '#14120f', roughness: 0.16 }, { uSelf });
  const brass = material('plain', { color: '#ae8a55', metalness: 1, roughness: 0.28 }, { uSelf });
  const china = material('plain', { color: '#ece7dc', roughness: 0.22, side: THREE.DoubleSide }, { uSelf });
  const { r, h } = TABLE;
  put(turnedGeometry([[0, h - 0.2], [r - 0.05, h - 0.2], ...bend(r - 0.05, h - 0.1, 0.1, -1, 1, 10), [0, h]], 72), marble, 0, 0, 0, g);
  put(turnedGeometry([[0.16, 0.3], [0.16, h - 0.42], [0.16, h - 0.42], [0.6, h - 0.2]], 40), brass, 0, 0, 0, g);
  put(turnedGeometry([[0, 0], [0.84, 0], ...bend(0.84, 0.13, 0.08, -1, 1, 8), [0.3, 0.27], [0.16, 0.42]], 56), marble, 0, 0, 0, g);
  // an espresso, just poured
  const cup = new THREE.Group();
  put(turnedGeometry([[0, 0.02], [0.22, 0.02], [0.52, 0.09], [0.54, 0.11], [0.5, 0.1], [0.2, 0.05], [0, 0.05]], 40), china, 0, 0, 0, cup);
  put(turnedGeometry([[0.14, 0.05], [0.16, 0.08], [0.25, 0.2], [0.29, 0.44], [0.27, 0.45], [0.235, 0.22], [0.12, 0.12], [0, 0.11]], 40), china, 0, 0, 0, cup);
  put(new THREE.CircleGeometry(0.262, 32), material('plain', { color: '#3a1c0b', roughness: 0.3 }, { uSelf }), 0, 0.36, 0, cup).rotation.x = -Math.PI / 2;
  put(new THREE.TorusGeometry(0.1, 0.026, 8, 20), china, 0.34, 0.29, 0, cup);
  cup.position.set(0.3, h, 0.35);
  cup.rotation.y = -0.6;
  g.add(cup);
  return g;
}

/* ---------- The lamp ---------- */

export const LAMP = { globe: [0, 13.9, 0], r: 1.35, base: 0.95, h: 15.3 };

/** brightness: how strongly the glass itself glows. */
export function buildLamp({ put, material, slot, brightness }) {
  const own = { uSelf: { value: slot } };
  const g = new THREE.Group();
  const brass = material('plain', { color: '#ae8a55', metalness: 1, roughness: 0.26 }, own);
  const marble = material('marble', { color: '#14120f', roughness: 0.18 }, own);
  const glass = material('opal', { color: '#d9cdb8', roughness: 0.25, emissive: '#ffc98c', emissiveIntensity: brightness }, { uSelf: { value: -2 } });
  const { base, globe: [, top], r } = LAMP;
  put(turnedGeometry([[0, 0], [base - 0.04, 0], ...bend(base - 0.06, 0.06, 0.06, -1, 0, 4), ...bend(base - 0.06, 0.94, 0.06, 0, 1, 5), [0, 1]], 64), marble, 0, 0, 0, g);
  const stem = put(new THREE.CylinderGeometry(0.075, 0.075, top - r - 0.9, 16), brass, 0, 1 + (top - r - 0.9) / 2, 0, g);
  stem.receiveShadow = false;
  const holder = [[0.075, -0.5], [0.16, -0.42], [0.2, -0.2], [0.62, -0.02], [0.7, 0.14], [0.66, 0.15], [0, 0]];
  const ball = (x, y, z, size) => {
    put(turnedGeometry(holder.map(([a, b]) => [a * size, b * size]), 40), brass, x, y - r * size * 0.99, z, g).material.side = THREE.DoubleSide;
    put(new THREE.SphereGeometry(r * size, 48, 32), glass, x, y, z, g).castShadow = false;
  };
  ball(0, top, 0, 1);
  // the smaller one sits lower, out on an arm
  const [ax, ay, az] = [1.15, 10.1, 0.5];
  const arm = new THREE.CatmullRomCurve3([[0, 8.1, 0], [0.35, 7.95, 0.15], [0.85, 8.05, 0.37], [ax, 8.5, az], [ax, 9.1, az]].map((p) => new THREE.Vector3(...p)));
  put(new THREE.TubeGeometry(arm, 40, 0.06, 10), brass, 0, 0, 0, g);
  put(new THREE.SphereGeometry(0.13, 20, 14), brass, 0, 8.1, 0, g);
  ball(ax, ay, az, 0.6);
  return g;
}

/* ---------- Curtains ---------- */

/**
 * Drawn back either side of a window in the right-hand wall, whose middle is at
 * z. They hang from a brass pole at `top`, `off` the wall, and reach the floor.
 */
export function hangCurtains({ put, material, scene, through }, wall, z, half, top, off) {
  const linen = material('linen', { color: '#ddd2bd', roughness: 0.92, side: THREE.DoubleSide }, { uThrough: { value: new THREE.Vector3(...through) } });
  const brass = material('plain', { color: '#ae8a55', metalness: 1, roughness: 0.3 });
  const FOLDS = 8;
  const width = 3.3;
  const x = wall - off;
  for (const s of [-1, 1]) {
    const from = z + s * (half + width * 0.62);
    const cloth = sheetGeometry(FOLDS * 14, 36, (u, v) => {
      const y = 0.05 + v * (top - 0.3);
      const low = 1 - v;
      const a = u * FOLDS * TAU + Math.sin(u * 9 + s) * 0.5 + Math.sin(v * 3 + u * 11) * 0.22 * low;
      const deep = 0.2 + 0.22 * ease(0, 0.25, low) + 0.06 * Math.sin(u * 17 + s * 2);
      const fan = (u - 0.5) * (width * (0.9 + 0.16 * low)) + Math.sin(2 * a) * 0.07;
      const swell = deep * Math.sin(a);
      return [x + swell, y, from + fan, 0.62 + 0.38 * clamp(0.5 - 0.5 * (swell / 0.45), 0, 1)];
    }, [9, top]);
    put(cloth, linen).castShadow = false;
    for (let i = 0; i < FOLDS; i++) {
      const ring = put(new THREE.TorusGeometry(0.2, 0.028, 8, 24), brass, x, top - 0.13, from + ((i + 0.5) / FOLDS - 0.5) * width * 0.9);
      ring.castShadow = false;
    }
    put(new THREE.SphereGeometry(0.24, 24, 16), brass, x, top, z + s * (half + width * 1.3)).castShadow = false;
    const hook = put(new THREE.CylinderGeometry(0.06, 0.06, off, 10), brass, wall - off / 2, top, z + s * (half + width * 1.22));
    hook.rotation.z = Math.PI / 2;
    hook.castShadow = false;
  }
  const pole = put(new THREE.CylinderGeometry(0.1, 0.1, (half + width * 1.3) * 2, 16), brass, x, top, z);
  pole.rotation.x = Math.PI / 2;
  pole.castShadow = false;
}
