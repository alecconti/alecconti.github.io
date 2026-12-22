// A worn leather briefcase: a soft box with sides that fold like a bellows, a
// flap held down by two buckled straps, a handle, piping and stitching. Every
// strip of leather is laid over the same body, so it follows each curve of it.
import * as THREE from './vendor/three.module.min.js';
import { plankGeometry } from './geometry.js';

export const CASE = { x: 2.2, y: 1.6, z: 0.56, lean: 0.36, turn: 0.17 }; // half sizes, how far it leans, and how carelessly (radians)
const { x: X, y: Y, z: Z } = CASE;
const R = 0.19; // how round the edges have worn
const FLAP = { half: X - 0.09, end: 2 * Z + 1.92, corner: 0.72, lift: 0.055 };
const STRAPS = [-1.18, 1.18];
const STRAP = { half: 0.185, end: FLAP.end + 0.62, lift: 0.05 };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Where a point on a plain box ends up on the leather, `lift` above it. */
function skin(x, y, z, lift = 0) {
  const c = new THREE.Vector3(clamp(x, R - X, X - R), clamp(y, R - Y, Y - R), clamp(z, R - Z, Z - R));
  const n = new THREE.Vector3(x, y, z).sub(c).normalize();
  const [u, v, w] = [c.x / (X - R), c.y / (Y - R), c.z / (Z - R)];
  c.addScaledVector(n, R + lift);
  c.z += n.z * 0.1 * (1 - u * u) * (1 - v * v); // the belly
  c.x -= n.x * 0.24 * (1 - w * w) * smooth(-1.1, 0.7, v); // the folded sides
  c.y -= Math.max(0, n.y) * 0.05 * (1 - u * u); // the top has sagged
  return c;
}

/** The outline seen from the side: up the back (s < 0), over the top, down the front. */
const around = (x, s, lift) => (s < 0 ? skin(x, Y + s, -Z, lift) : s < 2 * Z ? skin(x, Y, s - Z, lift) : skin(x, Y - (s - 2 * Z), Z, lift));

/** Stops along an edge, close together where it turns the corner. */
const BEND = Array.from({ length: 7 }, (_, k) => R * Math.tan((k / 6) * (Math.PI / 4)));
function stops(half, mid) {
  const c = half - R;
  return [...BEND.slice(1).reverse().map((t) => -c - t), ...Array.from({ length: mid + 1 }, (_, i) => -c + (2 * c * i) / mid), ...BEND.slice(1).map((t) => c + t)];
}

/** Smooth normals across the seams between patches that share an edge. */
function weld(g) {
  g.computeVertexNormals();
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const sums = new Map();
  const keys = [];
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2000)).join();
    keys.push(key);
    if (!sums.has(key)) sums.set(key, new THREE.Vector3());
    sums.get(key).add(new THREE.Vector3().fromBufferAttribute(n, i));
  }
  keys.forEach((key, i) => {
    const v = sums.get(key).clone().normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  });
  return g;
}

function body() {
  const lines = [stops(X, 22), stops(Y, 16), stops(Z, 10)];
  const g = new THREE.BoxGeometry(2, 2, 2, ...lines.map((l) => l.length - 1));
  const p = g.attributes.position;
  const face = g.attributes.normal;
  const uv = g.attributes.uv;
  const wear = [];
  for (let i = 0; i < p.count; i++) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)].map((v, k) => lines[k][Math.round(((v + 1) / 2) * (lines[k].length - 1))]);
    const q = skin(...at);
    p.setXYZ(i, q.x, q.y, q.z);
    const onSide = Math.abs(face.getX(i)) > 0.5;
    const onTop = Math.abs(face.getY(i)) > 0.5;
    uv.setXY(i, onSide ? at[2] + 7 : at[0], onTop ? at[2] + 3 : at[1]);
    const turned = at.filter((v, k) => Math.abs(v) > [X, Y, Z][k] - R * 0.6).length;
    wear.push(turned > 2 ? 1 : turned > 1 ? 0.75 : 0);
  }
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(wear, 1));
  return weld(g);
}

/**
 * A strip of leather laid over the body. columns run across it from -1 to 1;
 * `end(x)` is where each column stops, `half(s)` how wide it is there, and
 * `lift(x, s)` the height of whatever lies beneath.
 */
function strip({ at = 0, from, columns, end, half, thick, under = () => 0 }) {
  const tan = BEND.map((t) => t);
  const fixed = [from, from * 0.6 - R * 0.4, ...tan.map((t) => t - R), ...tan.slice(0, -1).reverse().map((t) => R - t), ...[1, 2, 3, 4, 5, 6].map((k) => R + ((2 * Z - 2 * R) * k) / 7), ...tan.map((t) => 2 * Z - R + t), ...tan.slice(0, -1).reverse().map((t) => 2 * Z + R - t)];
  const N = 30;
  const rows = [...fixed.map((s) => () => s), ...Array.from({ length: N }, (_, k) => (x) => {
    const start = 2 * Z + R;
    const t = (k + 1) / N;
    return start + (end(x) - start) * (t === 1 ? 1 : t * 0.985);
  })];
  // the outermost ring is the cut edge, going down to the leather underneath
  const across = [columns[0], ...columns, columns[columns.length - 1]];
  const down = [rows[0], ...rows, rows[rows.length - 1]];
  const pos = [];
  const uv = [];
  const wear = [];
  const idx = [];
  down.forEach((row, j) => {
    across.forEach((c, i) => {
      const flatX = at + c * half(0);
      const s = row(flatX);
      const x = at + c * half(s);
      const cut = i === 0 || j === 0 || i === across.length - 1 || j === down.length - 1;
      const border = cut || i === 1 || i === across.length - 2 || j === down.length - 2;
      const q = around(x, s, under(x, s) + (cut ? -0.03 : border ? thick * 0.6 : thick));
      pos.push(q.x, q.y, q.z);
      uv.push(x + 11, s);
      wear.push(border ? 0.8 : Math.max(0, 0.5 - Math.min(Math.abs(s), Math.abs(s - 2 * Z)) * 3));
      if (i && j) {
        const a = j * across.length + i;
        idx.push(a - across.length - 1, a - 1, a - across.length, a - across.length, a - 1, a);
      }
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(wear, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const spread = (n, tight) => Array.from({ length: n + 1 }, (_, i) => {
  const t = (i / n) * 2 - 1;
  const v = (1 - tight) * t + tight * Math.sin((t * Math.PI) / 2);
  return Math.abs(t) === 1 ? t : v * 0.985;
});

/** Where the flap ends, with its corners cut round. */
function flapEnd(x) {
  const over = Math.abs(x) - (FLAP.half - FLAP.corner);
  return over <= 0 ? FLAP.end : FLAP.end - FLAP.corner + Math.sqrt(Math.max(0, FLAP.corner ** 2 - over ** 2));
}
const overFlap = (x, s) => FLAP.lift * (1 - smooth(-0.02, 0.16, s - flapEnd(x)));

/** A tube with a radius that changes along it. */
function cord(points, radius, segments, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed);
  const sides = 10;
  const g = new THREE.TubeGeometry(curve, segments, 1, sides, closed);
  const p = g.attributes.position;
  const c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.floor(i / (sides + 1)) / segments);
    curve.getPointAt(t, c);
    const r = radius(t);
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r);
  }
  return g;
}

/** Builds the case standing on y = 0 with its back at z = 0, then leans it. */
export function buildBriefcase({ put, material, instanced, slot }) {
  const uSelf = { value: slot };
  const whole = new THREE.Group();
  const g = new THREE.Group();
  g.position.set(0, Y, Z);
  whole.add(g);
  const hide = material('leather', { color: '#6f3d1f', roughness: 0.5 }, { uSelf });
  const dark = material('leather', { color: '#4b2712', roughness: 0.48 }, { uSelf });
  const brass = material('plain', { color: '#b48d47', metalness: 1, roughness: 0.3 }, { uSelf });
  const thread = material('plain', { color: '#c8a873', roughness: 0.8 }, { uSelf });

  put(body(), hide, 0, 0, 0, g);
  put(strip({ from: -1.1, columns: spread(40, 0.55), end: flapEnd, half: () => FLAP.half, thick: FLAP.lift }), hide, 0, 0, 0, g);

  // piping around the front, where the side panels are sewn on
  const [xs, ys] = [stops(X, 14), stops(Y, 10)];
  const rim = [...xs.map((x) => [x, -Y]), ...ys.slice(1).map((y) => [X, y]), ...xs.slice(0, -1).reverse().map((x) => [x, Y]), ...ys.slice(1, -1).reverse().map((y) => [-X, y])];
  put(cord(rim.map(([x, y]) => skin(x, y, Z, 0.012)), () => 0.03, 260, true), dark, 0, 0, 0, g);

  /** A frame of reference lying on the leather: x across, y up, z out. */
  const lying = (x, s, lift) => {
    const e = 0.02;
    const p = around(x, s, lift);
    const across = around(x + e, s, lift).sub(around(x - e, s, lift)).normalize();
    const up = around(x, s - e, lift).sub(around(x, s + e, lift)).normalize();
    const out = new THREE.Vector3().crossVectors(across, up).normalize();
    return new THREE.Matrix4().makeBasis(across, new THREE.Vector3().crossVectors(out, across), out).setPosition(p);
  };
  const lay = (geo, mat, x, s, lift, parent = g) => {
    const m = put(geo, mat, 0, 0, 0, parent);
    m.applyMatrix4(lying(x, s, lift));
    return m;
  };

  const stitches = [];
  const m = new THREE.Matrix4();
  /** Sews along a line of [x, s] points, one stitch about every 0.8 mm. */
  const sew = (line, lift) => {
    const pts = line.map(([x, s]) => around(x, s, lift(x, s)));
    const run = [0];
    for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + pts[i].distanceTo(pts[i - 1]));
    let i = 1;
    for (let d = 0.04; d < run[run.length - 1]; d += 0.085) {
      while (run[i] < d) i++;
      const t = (d - run[i - 1]) / (run[i] - run[i - 1]);
      const [x, s] = [0, 1].map((k) => line[i - 1][k] + (line[i][k] - line[i - 1][k]) * t);
      const out = new THREE.Vector3().setFromMatrixColumn(lying(x, s, 0), 2);
      const along = pts[i].clone().sub(pts[i - 1]).normalize();
      const side = new THREE.Vector3().crossVectors(along, out).normalize();
      m.makeBasis(side, along, new THREE.Vector3().crossVectors(side, along)).scale(new THREE.Vector3(0.0105, 0.029, 0.009)).setPosition(around(x, s, lift(x, s)));
      stitches.push(m.clone());
    }
  };
  const inset = 0.1;
  const turn = Array.from({ length: 13 }, (_, k) => (k / 12) * (Math.PI / 2));
  const corner = FLAP.corner - inset;
  const [cx, cs] = [FLAP.half - FLAP.corner, FLAP.end - FLAP.corner];
  const sideLine = Array.from({ length: 14 }, (_, k) => 0.2 + ((cs - 0.2) * k) / 14);
  sew([
    ...sideLine.map((s) => [-FLAP.half + inset, s]),
    ...turn.map((a) => [-cx - corner * Math.cos(a), cs + corner * Math.sin(a)]),
    ...turn.slice().reverse().map((a) => [cx + corner * Math.cos(a), cs + corner * Math.sin(a)]),
    ...sideLine.slice().reverse().map((s) => [FLAP.half - inset, s]),
  ], () => FLAP.lift + 0.002);

  for (const at of STRAPS) {
    const tip = (s) => {
      const over = (s - (STRAP.end - 0.2)) / 0.2;
      return over <= 0 ? STRAP.half : STRAP.half * Math.sqrt(Math.max(0.004, 1 - over * over));
    };
    put(strip({ at, from: -0.9, columns: [-1, -0.8, -0.4, 0, 0.4, 0.8, 1], end: () => STRAP.end, half: tip, thick: STRAP.lift, under: overFlap }), dark, 0, 0, 0, g);
    const above = (x, s) => overFlap(x, s) + STRAP.lift + 0.002;
    const down = Array.from({ length: 34 }, (_, k) => 0.1 + ((STRAP.end - 0.32) * k) / 33);
    for (const side of [-1, 1]) sew(down.map((s) => [at + side * (STRAP.half - 0.045), s]), above);

    // the buckle, its tongue, the loop that keeps the end down, and two holes
    const s = FLAP.end - 0.5;
    const lift = FLAP.lift + STRAP.lift;
    const [w, h, r] = [0.27, 0.2, 0.07];
    const frame = [];
    for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
      for (let k = 0; k <= 4; k++) {
        const a = ((a0 + k / 4) * Math.PI) / 2;
        frame.push(new THREE.Vector3(sx * (w - r) + r * Math.cos(a), sy * (h - r) + r * Math.sin(a), 0));
      }
    }
    lay(cord(frame, () => 0.034, 72, true), brass, at, s, lift + 0.03);
    const tongue = new THREE.CapsuleGeometry(0.02, 0.36, 4, 10);
    tongue.rotateX(0.12);
    lay(tongue, brass, at, s, lift + 0.062);
    const loop = plankGeometry(STRAP.half * 2 + 0.07, 0.07, 0.13, 0.025).translate(0, 0.065, 0);
    lay(loop, dark, at, s + 0.34, lift + 0.012);
    for (const k of [0.6, 0.72]) lay(new THREE.CircleGeometry(0.02, 12), material('plain', { color: '#160b05', roughness: 1 }, { uSelf }), at, s + k, overFlap(at, s + k) + STRAP.lift + 0.004);
  }
  instanced(new THREE.SphereGeometry(1, 6, 5), thread, stitches, g).castShadow = false;

  // the handle hangs from two rings
  const top = around(0, Z, FLAP.lift).y;
  const grip = new THREE.Group();
  grip.position.set(0, top + 0.1, 0);
  for (const x of [-0.72, 0.72]) {
    put(new THREE.TorusGeometry(0.13, 0.026, 10, 28), brass, x, 0, 0, grip);
    lay(new THREE.BoxGeometry(0.24, 0.42, 0.05), dark, x, Z, FLAP.lift + 0.02);
  }
  const arch = [[-0.72, 0.1], [-0.7, 0.26], [-0.56, 0.45], [-0.3, 0.55], [0, 0.575], [0.3, 0.55], [0.56, 0.45], [0.7, 0.26], [0.72, 0.1]];
  put(cord(arch.map(([x, y]) => new THREE.Vector3(x, y, 0)), (t) => 0.062 + 0.055 * smooth(0.12, 0.36, Math.min(t, 1 - t) * 1.6), 60), dark, 0, 0, 0, grip);
  grip.rotation.x = 0.62; // gravity takes it forward
  g.add(grip);
  const perch = new THREE.Object3D(); // the top of its arch
  perch.position.set(0.1, 0.69, 0);
  grip.add(perch);
  whole.userData.perch = perch;

  // only the far top corner touches the wall, the way a case gets put down
  whole.rotation.set(-CASE.lean, CASE.turn, 0, 'YXZ');
  whole.position.z = 0.07 + X * Math.sin(CASE.turn) + 2 * Y * Math.sin(CASE.lean) * Math.cos(CASE.turn);
  return whole;
}
