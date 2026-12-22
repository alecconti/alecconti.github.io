// The bluebird that lives in the ficus. Its wings are real rows of feathers
// that beat from the shoulder and the wrist; at rest they fold along its back.
import * as THREE from './vendor/three.module.min.js';
import { merged } from './geometry.js';

const P = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const any = (a, b) => a + (b - a) * Math.random();
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const color = (hex) => new THREE.Color(hex);
const BLUE = color('#2b5aa6');
const DEEP = color('#1a2744');
const RUST = color('#a04f2a');
const PALE = color('#dcd4c6');

const SPEED = 23; // units a second; a unit is ten centimetres
const UPRIGHT = 0.62; // how steeply it sits, radians
const STAYS = 24000; // ms before it goes home by itself

/** One feather lying along -z: a rounded vane either side of a shaft. */
function feather(length, half, from, to, arch = 0.05) {
  const rows = 6;
  const [pos, uv, col, idx] = [[], [], [], []];
  const c = color('#000');
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const w = half * Math.min(1, Math.sqrt(t * 5 + 0.12)) * (t > 0.6 ? Math.sqrt(Math.max(0.02, 1 - ((t - 0.6) / 0.4) ** 2.6)) : 1);
    c.copy(from).lerp(to, t * t);
    for (const s of [-1, 0, 1]) {
      pos.push(s * w, arch * Math.sin(Math.PI * t * 0.9) * length - Math.abs(s) * w * 0.22, -t * length);
      uv.push((s + 1) / 2, t);
      const k = s ? 1 : 0.72;
      col.push(c.r * k, c.g * k, c.b * k);
    }
    if (i < rows) for (const a of [i * 3, i * 3 + 1]) idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(0), 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const TURN = new THREE.Matrix4();
/** Fans a feather out by `yaw`, tips it by `pitch` and `roll`, and roots it at a point. */
const plant = (geo, x, y, z, yaw = 0, pitch = 0, roll = 0) => geo.applyMatrix4(TURN.makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')).setPosition(x, y, z));

/** A rounded lump of down: `shape` moves each point of a unit sphere, `paint` colours it. */
function down(shape, paint) {
  const g = new THREE.SphereGeometry(1, 30, 22);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const v = P();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = paint(v.clone(), 0.5 + 0.5 * Math.sin(v.x * 23 + v.z * 31) * Math.sin(v.y * 27 + v.z * 11));
    shape(v);
    p.setXYZ(i, v.x, v.y, v.z);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Array(p.count).fill(1), 1));
  g.computeVertexNormals();
  return g;
}

export function buildBird({ material, put, scene, calm }) {
  const plumes = material('feather', { vertexColors: true, roughness: 0.74, side: THREE.DoubleSide });
  const horn = material('plain', { color: '#1b1816', roughness: 0.4 });
  const wet = material('plain', { color: '#080706', roughness: 0.08 });

  const bird = new THREE.Group(); // stands on its feet; looks along +z
  const body = new THREE.Group();
  bird.add(body);
  const shade = color('#000');
  const soft = (a, b, v) => smooth(Math.min(1, Math.max(0, (v - a) / (b - a))));

  // egg-shaped, fullest at the breast: blue above, rust below, white under the tail
  const thin = (k) => (k < 0 ? 1 - 0.55 * k * k : 1 - 0.16 * k * k);
  put(down(
    (v) => v.set(v.x * 0.235 * thin(v.z), v.y * 0.235 * thin(v.z) + (v.z < 0 ? 0.05 * v.z * v.z : 0), v.z * 0.5),
    (v, n) => shade.copy(RUST).lerp(PALE, soft(0.05, -0.35, v.z + n * 0.12)).lerp(BLUE, soft(-0.12, 0.2, v.y + n * 0.14)),
  ), plumes, 0, 0, 0, body);

  put(down((v) => v.set(v.x * 0.182, v.y * 0.172 + 0.085, v.z * 0.21 + 0.27), (v, n) => shade.copy(RUST).lerp(BLUE, soft(-0.42, -0.05, v.y + n * 0.2))), plumes, 0, 0, 0, body); // the neck
  const head = new THREE.Group();
  head.position.set(0, 0.12, 0.38);
  body.add(head);
  put(down((v) => v.set(v.x * 0.152, v.y * 0.148 + 0.02, v.z * 0.166 + 0.06), (v, n) => shade.copy(RUST).lerp(BLUE, soft(-0.75, -0.4, v.y + n * 0.16))), plumes, 0, 0, 0, head);
  const beak = put(new THREE.ConeGeometry(0.034, 0.13, 12), horn, 0, 0.005, 0.27, head);
  beak.rotation.x = Math.PI / 2 + 0.06;
  beak.scale.set(1, 1, 0.8);
  for (const s of [-1, 1]) put(new THREE.SphereGeometry(0.027, 14, 10), wet, s * 0.127, 0.052, 0.135, head);

  const tail = put(merged(Array.from({ length: 7 }, (_, i) => plant(feather(0.76 - Math.abs(i - 3) * 0.02, 0.054, BLUE, DEEP, 0), (i - 3) * 0.012, 0.06 - Math.abs(i - 3) * 0.008, -0.4, (3 - i) * 0.07))), plumes, 0, 0, 0, body);

  /* Wings: the arm carries the secondaries, the hand the long primaries */
  const inner = merged([
    ...Array.from({ length: 9 }, (_, i) => plant(feather(0.5 - i * 0.004, 0.062, BLUE, DEEP), 0.03 + i * 0.067, 0, 0.03 + i * 0.012, -0.05 + i * 0.012)),
    ...Array.from({ length: 9 }, (_, i) => plant(feather(0.29, 0.054, BLUE, BLUE), 0.03 + i * 0.067, 0.014, 0.05 + i * 0.012, 0, 0.03)),
    ...Array.from({ length: 10 }, (_, i) => plant(feather(0.16, 0.046, BLUE, BLUE), 0.02 + i * 0.062, 0.026, 0.075 + i * 0.012, 0, 0.1)),
  ]);
  const outer = merged([
    ...Array.from({ length: 9 }, (_, i) => plant(feather(0.55 + i * 0.045 - Math.max(0, i - 6) * 0.06, 0.056 - i * 0.0018, BLUE, DEEP), i * 0.034, -0.002 * i, 0.02 + i * 0.006, -(0.06 + i * 0.152))),
    ...Array.from({ length: 8 }, (_, i) => plant(feather(0.26, 0.046, BLUE, BLUE), i * 0.034, 0.014, 0.04 + i * 0.006, -(0.04 + i * 0.14), 0.05)),
  ]);
  const wings = [1, -1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.16, 0.12, 0.17);
    arm.scale.x = side;
    put(inner, plumes, 0, 0, 0, arm);
    const hand = new THREE.Group();
    hand.position.set(0.6, 0.004, 0.09);
    put(outer, plumes, 0, 0, 0, hand);
    arm.add(hand);
    body.add(arm);
    return { arm, hand, side };
  });
  // folded: small feathers over the shoulder, the long dark ones closed behind them and crossing over the rump
  const folded = put(merged([1, -1].flatMap((s) => [
    down((v) => {
      // follows the flank it lies on, a feather's thickness above it
      const [y, z, out] = [0.05 + v.y * 0.14 - v.z * 0.03, v.z * 0.33 - 0.02, v.x * s];
      const flank = 0.235 * thin(z / 0.5) * Math.sqrt(Math.max(0.02, 1 - (y / 0.235) ** 2 - (z / 0.5) ** 2));
      v.set(s * (flank + (out > 0 ? 0.012 + 0.03 * out : 0.03 * out)), y, z);
    }, (v, n) => shade.copy(DEEP).lerp(BLUE, soft(-0.75, 0.1, v.y * 1.1 + v.z * 0.4 + n * 0.12))),
    ...Array.from({ length: 6 }, (_, i) => plant(feather(0.6 - i * 0.055, 0.042, DEEP, DEEP, 0), s * (0.19 + i * 0.004), 0.085 - i * 0.026, -0.12, s * 0.27, -0.05 + i * 0.016, s * -(1.0 + i * 0.05))),
  ])), plumes, 0, 0, 0, body);

  const legs = new THREE.Group();
  bird.add(legs);
  for (const s of [-1, 1]) {
    const leg = put(new THREE.CylinderGeometry(0.012, 0.012, 0.17, 6), horn, s * 0.07, 0.085, 0, legs);
    leg.rotation.z = s * 0.1;
    for (const [turn, len] of [[-0.45, 0.1], [0, 0.12], [0.45, 0.1], [Math.PI, 0.08]]) {
      const toe = put(new THREE.CylinderGeometry(0.007, 0.01, len, 5), horn, s * 0.075 + Math.sin(turn) * len * 0.5, 0.008, Math.cos(turn) * len * 0.5, legs);
      toe.rotation.set(Math.PI / 2, 0, -turn);
    }
  }
  bird.scale.setScalar(1.12);
  bird.visible = false;
  scene.add(bird);

  /* ---------- Where it is and what it is doing ---------- */
  let trip = null;
  let perch = null; // where it is sitting; null while it is in the tree
  let beat = 0;
  let look = { from: 0, to: 0, t: 1 };
  let next = 0;
  let sat = 0;

  function sit() {
    body.position.set(0, 0.36, 0);
    body.rotation.set(-UPRIGHT, 0, 0);
    head.rotation.set(UPRIGHT - 0.04, look.to, 0, 'YXZ');
    tail.scale.x = 0.8;
    folded.visible = legs.visible = true;
    for (const { arm } of wings) arm.visible = false;
  }
  /** up: 0 is level flight, 1 is braking to land. */
  function flap(seconds, up, power) {
    beat += seconds * Math.PI * 2 * 8.5;
    const lift = Math.sin(beat);
    for (const { arm, hand, side } of wings) {
      arm.visible = true;
      arm.rotation.set(0.12 * Math.cos(beat), 0, side * (0.16 + 0.95 * power * lift));
      hand.rotation.set(0, 0.55 * power * Math.max(0, Math.cos(beat)), 0.05 + 0.6 * power * Math.sin(beat - 1.15));
    }
    body.position.set(0, 0.3 - 0.05 * power * lift, 0);
    body.rotation.set(-UPRIGHT * up, 0, 0);
    head.rotation.set(UPRIGHT * up * 0.9, 0, 0);
    tail.scale.x = 1.5 + up;
    folded.visible = false;
    legs.visible = up > 0.6;
  }

  /** Flies to a perch { at, facing }, or home to the tree if `to` is null and `home` says where that is. */
  function fly(from, to, home) {
    const end = to ? to.at : home;
    const start = from.clone();
    const out = Math.min(9, start.distanceTo(end) * 0.42);
    const way = end.clone().sub(start);
    const points = [
      start,
      start.clone().addScaledVector(way, 0.14).add(P(0, 0.5, out * 0.55)),
      start.clone().addScaledVector(way, 0.45).add(P(0, -0.8, out)), // toward us, and dipping a little
      start.clone().addScaledVector(way, 0.8).add(P(0, -0.9, out * 0.75)),
      end.clone().add(to ? P(way.x > 0 ? 1.4 : -1.4, 0.25, 2.2) : P(way.x > 0 ? -1 : 1, 0.4, 2.6)),
      end.clone(),
    ];
    if (!to) points.splice(4, 1); // straight in among the leaves
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    trip = { curve, to, t: 0, time: calm ? 0.001 : (curve.getLength() / SPEED) * 1.35, hurry: !perch, yaw: null, roll: 0 };
    perch = null;
    bird.visible = true;
  }

  const tangent = P();
  /** Moves it on by `seconds`; false while it sits still or is out of sight. */
  function step(seconds) {
    if (trip) {
      trip.t += seconds;
      const k = Math.min(1, trip.t / trip.time);
      // bursts out of the leaves, lifts off a perch gently, and slows to land
      const landing = trip.to ? 1 - (1 - k) ** 1.7 : k;
      const u = trip.hurry ? landing : mix(k ** 1.6, landing, k);
      trip.curve.getPointAt(u, bird.position);
      trip.curve.getTangentAt(Math.min(0.999, u), tangent);
      const heading = Math.atan2(tangent.x, tangent.z);
      if (trip.yaw === null) trip.yaw = heading;
      let turned = ((heading - trip.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const brake = trip.to ? smooth(Math.max(0, (k - 0.72) / 0.28)) : 0;
      if (trip.to) turned = mix(turned, ((trip.to.facing - trip.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI, brake);
      const ease = 1 - Math.exp(-seconds * 11);
      trip.yaw += turned * ease;
      trip.roll = mix(trip.roll, Math.max(-0.9, Math.min(0.9, -turned * 1.5)) * (1 - brake), ease);
      bird.rotation.set(-Math.asin(tangent.y) * 0.75 * (1 - brake), trip.yaw, trip.roll, 'YXZ');
      const coasting = Math.sin(trip.t * 5.2) > 0.72 && brake === 0 && k > 0.25;
      flap(seconds, brake, coasting ? 0.12 : 1);
      if (k < 1) return true;
      if (trip.to) {
        perch = trip.to;
        bird.position.copy(perch.at);
        bird.rotation.set(0, perch.facing, 0);
        look = { from: 0, to: 0, t: 1 };
        sat = 0;
        next = 900;
        sit();
      } else bird.visible = false;
      trip = null;
      return true;
    }
    if (!perch || calm) return false;
    sat += seconds * 1000;
    if (look.t < 1) {
      look.t = Math.min(1, look.t + seconds / 0.09); // birds don't pan, they snap
      head.rotation.y = mix(look.from, look.to, smooth(look.t));
      return true;
    }
    if (sat > next) {
      next = sat + any(1500, 4200);
      look = { from: look.to, to: any(-1.2, 1.2), t: 0 };
    }
    return false;
  }

  return {
    object: bird,
    fly,
    step,
    get perch() { return perch; },
    get flying() { return !!trip; },
    /** Where it is heading or sitting; null when it is in the tree or on its way there. */
    get spot() { return trip ? trip.to : perch; },
    get restless() { return sat > STAYS; },
  };
}
