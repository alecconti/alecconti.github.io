// The ficus from the photograph: one slim trunk, an uneven crown of round,
// dark leaves held upward, standing in a braided basket. Shake it and it
// sways, and some of those very leaves come down.
import * as THREE from './vendor/three.module.min.js';
import { merged } from './geometry.js';
import { swayingShadow } from './studio.js';

let seed = 986288596; // this seed grew the tree that looks most like the one at home
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a, b) => a + (b - a) * rand();
const any = (a, b) => a + (b - a) * Math.random();
const P = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (t) => t * t * (3 - 2 * t);

const TOP = 17.3;
const SWING = 8.4; // how fast the trunk springs back, radians a second

/** keep: how far leaves may land from the trunk before they meet a wall, as { left, back }. */
export function plantFicus({ put, material, instanced, uSelf, keep }) {
  const g = new THREE.Group();
  const uShake = { value: new THREE.Vector4() };
  basket();
  const bark = material('bark', { color: '#a08a6c', roughness: 0.85 }, { uSelf, uShake });
  const twig = material('bark', { color: '#7d6a45', roughness: 0.8 }, { uShake });
  const tube = (pts, r0, r1) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const n = pts.length * 5;
    const sides = r0 > 0.09 ? 14 : 5;
    const geo = new THREE.TubeGeometry(curve, n, 1, sides);
    const pos = geo.attributes.position;
    const c = P();
    for (let i = 0; i < pos.count; i++) {
      const k = Math.floor(i / (sides + 1)) / n;
      curve.getPointAt(k, c);
      const r = (r0 + (r1 - r0) * k) * (r0 > 0.09 ? 1 + 0.06 * Math.sin(k * 41) * Math.sin(k * 17) : 1);
      pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * r, c.y + (pos.getY(i) - c.y) * r, c.z + (pos.getZ(i) - c.z) * r);
    }
    return { geo, curve };
  };
  const wood = [];
  const limb = (pts, r0, r1) => {
    const { geo, curve } = tube(pts, r0, r1);
    wood.push(geo);
    return curve;
  };
  const leaves = [];
  /** Leaves climb the twig in a spiral, each cupped up toward the light. */
  const clothe = (curve, count, from) => {
    const start = rand() * 7;
    for (let i = 0; i < count; i++) {
      const t = Math.min(1, from + ((1 - from) * i) / (count - 1));
      const at = curve.getPointAt(t);
      const along = curve.getTangentAt(t);
      const a = start + i * 2.4;
      const side = P(Math.cos(a), 0, Math.sin(a)).addScaledVector(along, -(Math.cos(a) * along.x + Math.sin(a) * along.z)).normalize();
      const tip = i > count - 3;
      const d = side.clone().multiplyScalar(tip ? 0.45 : between(0.75, 1.15)).addScaledVector(along, between(0.6, 1)).add(P(0, between(-0.1, 0.4), 0)).normalize();
      const n = along.clone().multiplyScalar(0.8).addScaledVector(side, -0.5).add(P(between(-0.25, 0.25), 0.45, between(-0.25, 0.25)));
      const s = P().crossVectors(d, n).normalize();
      n.crossVectors(s, d);
      const size = between(0.8, 1.2) * (tip ? 0.8 : 1);
      leaves.push(new THREE.Matrix4().makeBasis(s, d, n).scale(P(size, size, size)).setPosition(at));
    }
  };

  const { geo: trunkGeo, curve: trunk } = tube([P(0, 2.7, 0), P(0.04, 6, 0.03), P(-0.1, 9.4, 0), P(-0.04, 12, 0.06), P(0.08, 14.6, 0), P(0.05, TOP, 0.04)], 0.215, 0.03);
  const trunkAt = (y) => trunk.getPointAt((y - 2.7) / (TOP - 2.7));
  /** Short leafy twigs up a branch, looser and longer toward the light. */
  const dress = (branch, count, from, a) => {
    for (let k = 0; k < count; k++) {
      const at = branch.getPointAt(Math.min(0.97, from + ((1 - from) * (k + between(0, 0.7))) / count));
      const turn = a + k * 2.4 + between(-0.4, 0.4);
      const l = between(0.7, 1.35);
      const dir = P(Math.cos(turn), between(0.25, 1.3), Math.sin(turn)).normalize();
      const end = at.clone().addScaledVector(dir, l).add(P(0, 0.2, 0));
      clothe(limb([at, at.clone().addScaledVector(dir, l * 0.5), end], 0.02, 0.009), Math.round(5 + l * 3), 0.25);
    }
  };
  // the spire, then the branches that give the crown its shoulders and gaps:
  // the height each leaves the trunk, and where it ends
  clothe(limb([trunkAt(TOP - 0.7), P(0.1, TOP + 0.1, 0.05), P(0.02, TOP + 0.75, 0)], 0.03, 0.012), 11, 0.1);
  dress({ getPointAt: (t) => trunk.getPointAt(0.6 + 0.4 * t) }, 20, 0, 0.4);
  for (const [y, ...end] of [
    [10.3, -2.6, 15.3, 0.5], [10.0, -3.9, 12.8, -0.3], [9.7, -2.9, 10.4, 0.9], [11.6, -1.4, 15.0, -1.4],
    [11.6, 1.9, 15.9, -0.2], [10.4, 3.1, 13.4, 0.6], [9.8, 2.5, 10.8, 0.4], [10.8, 2.7, 12.2, -1.6],
    [10.4, -0.7, 13.3, 2.8], [9.8, 0.9, 10.9, 2.7], [10.8, 1.9, 13.6, 2.0], [9.9, -1.9, 11.7, 2.3],
    [10.9, 0.4, 13.7, -2.7], [9.8, -1.0, 11.2, -2.7], [10.3, -2.4, 13.1, -1.9], [12.8, 0.8, 16.1, 1.1], [12.4, -0.9, 15.9, 0.8],
  ]) {
    const from = trunkAt(y);
    const to = P(...end);
    const p = (k, up) => P(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * up, from.z + (to.z - from.z) * k);
    const branch = limb([from, p(0.36, 0.2), p(0.72, 0.55), to], 0.055, 0.014);
    const len = from.distanceTo(to);
    clothe(branch, 9, 0.62);
    dress(branch, Math.round(2 + len * 2.3), 0.3, rand() * 7);
  }
  const crown = instanced(leafGeometry(), material('leaf', { side: THREE.DoubleSide, roughness: 0.4 }, { uShake }), leaves, g);
  crown.boundingSphere = new THREE.Sphere(P(0, 9, 0), 12); // wherever its leaves end up
  for (const m of [crown, put(trunkGeo, bark, 0, 0, 0, g), put(merged(wood), twig, 0, 0, 0, g)]) m.customDepthMaterial = swayingShadow(uShake);

  /* ---------- Shaken ---------- */

  const all = leaves.map((m, i) => {
    const leaf = { i, home: { at: P(), turn: new THREE.Quaternion() }, size: P(), at: P(), turn: new THREE.Quaternion(), down: false };
    m.decompose(leaf.home.at, leaf.home.turn, leaf.size);
    leaf.at.copy(leaf.home.at);
    leaf.turn.copy(leaf.home.turn);
    return leaf;
  });
  const top = { x: 0, z: 0, vx: 0, vz: 0, flutter: 0, clock: 0 };
  const trips = new Map(); // leaves on their way down, or back up

  /** size: about how far the top of the tree swings. */
  function shake(size, way = any(-0.5, 0.5)) {
    top.vx += Math.cos(way) * size * SWING * (top.vx < 0 ? -1 : 1);
    top.vz += Math.sin(way) * size * SWING;
    top.flutter = Math.min(0.62, top.flutter + size * 0.62);
  }

  const FLAT = new THREE.Quaternion().setFromAxisAngle(P(1, 0, 0), -Math.PI / 2);
  const OVER = FLAT.clone().multiply(new THREE.Quaternion().setFromAxisAngle(P(0, 1, 0), Math.PI));
  const UP = P(0, 1, 0);
  const q = new THREE.Quaternion();
  const axis = P();
  const matrix = new THREE.Matrix4();

  /** Lets go of some leaves. The outer ones fall first. */
  function drop(count, within = 0.7) {
    const hanging = all.filter((l) => !l.down);
    const reach = (l) => Math.hypot(l.home.at.x, l.home.at.z);
    for (let n = 0; n < count && hanging.length; n++) {
      const few = Array.from({ length: 3 }, () => Math.floor(Math.random() * hanging.length)).sort((a, b) => reach(hanging[b]) - reach(hanging[a]));
      const [leaf] = hanging.splice(few[0], 1);
      leaf.down = true;
      const a = Math.atan2(leaf.at.z, leaf.at.x) + any(-0.7, 0.7);
      const far = any(2.6, 6.2);
      const to = P(Math.max(keep.left, Math.cos(a) * far), any(0.09, 0.13), Math.max(keep.back, Math.sin(a) * far));
      if (Math.hypot(to.x, to.z) < 2.4) to.z = 2.6; // not into the basket
      const across = any(0, Math.PI * 2);
      const speed = any(5.2, 8);
      const time = (leaf.at.y - to.y) / speed + 0.25;
      const base = Math.random() < 0.6 ? FLAT : OVER;
      const [rate, phase, wide, spin, yaw] = [any(4.4, 6.6), any(0, 6), any(0.5, 1.15), any(-1.6, 1.6), any(0, 6)];
      const from = { at: leaf.at.clone(), turn: leaf.turn.clone() };
      trips.set(leaf, {
        t: -any(0, within),
        time,
        move(t) {
          // quickly up to speed, then rocking from side to side the way a leaf does
          const gone = (s) => s - 0.25 * (1 - Math.exp(-s / 0.25));
          const k = Math.min(1, gone(t) / gone(time));
          const free = Math.sin(Math.PI * k) ** 0.6;
          const rock = rate * t + phase;
          leaf.at.lerpVectors(from.at, to, k);
          leaf.at.x += Math.cos(across) * wide * Math.sin(rock) * free;
          leaf.at.z += Math.sin(across) * wide * Math.sin(rock) * free;
          leaf.at.y += 0.3 * wide * Math.cos(rock * 2) * free;
          leaf.at.z = Math.max(leaf.at.z, keep.back);
          axis.set(Math.sin(across), 0, -Math.cos(across));
          leaf.turn.setFromAxisAngle(axis, 1.05 * Math.cos(rock) * free + 0.05).multiply(q.setFromAxisAngle(UP, yaw + spin * t)).multiply(base);
          if (k < 0.2) leaf.turn.slerp(from.turn, 1 - smooth(k / 0.2));
        },
      });
    }
  }

  /** Every fallen leaf finds its way back to its own twig. */
  function regrow() {
    for (const leaf of all) {
      if (!leaf.down) continue;
      leaf.down = false;
      const from = { at: leaf.at.clone(), turn: leaf.turn.clone() };
      const [turnBy, time] = [any(-2.5, 2.5), any(0.8, 1.2)];
      trips.set(leaf, {
        t: -any(0, 0.7),
        time,
        move(t) {
          const k = smooth(Math.min(1, t / time));
          leaf.at.lerpVectors(from.at, leaf.home.at, k);
          leaf.at.x += Math.sin(k * Math.PI) * Math.sin(turnBy);
          leaf.at.z += Math.sin(k * Math.PI) * (1 + Math.cos(turnBy));
          leaf.turn.copy(from.turn).slerp(leaf.home.turn, k);
        },
      });
    }
  }

  /** Moves everything on by `seconds`; false when nothing is moving. */
  function step(seconds) {
    const swinging = top.flutter > 0 || top.x || top.z || top.vx || top.vz;
    if (swinging) {
      for (let left = seconds; left > 0; left -= 0.008) {
        const h = Math.min(left, 0.008);
        top.vx += (-SWING * SWING * top.x - 2.1 * top.vx) * h;
        top.vz += (-SWING * SWING * top.z - 2.1 * top.vz) * h;
        top.x += top.vx * h;
        top.z += top.vz * h;
      }
      top.flutter *= Math.exp(-seconds * 1.9);
      top.clock += seconds;
      if (top.flutter < 0.012 && Math.hypot(top.x, top.z) < 0.004 && Math.hypot(top.vx, top.vz) < 0.03) Object.assign(top, { x: 0, z: 0, vx: 0, vz: 0, flutter: 0, clock: 0 });
      uShake.value.set(top.x, top.z, top.flutter, top.clock);
    }
    for (const [leaf, trip] of trips) {
      trip.t += seconds;
      if (trip.t < 0) continue;
      trip.move(Math.min(trip.t, trip.time));
      crown.setMatrixAt(leaf.i, matrix.compose(leaf.at, leaf.turn, leaf.size));
      crown.instanceMatrix.needsUpdate = true;
      if (trip.t >= trip.time) trips.delete(leaf);
    }
    return !!swinging || trips.size > 0;
  }

  return { group: g, shake, drop, regrow, step, bare: () => all.some((l) => l.down) };

  /** Water hyacinth, braided in rows, with a wrapped rim and two handles. */
  function basket() {
    const straw = material('straw', { color: '#c79c64', roughness: 0.82 }, { uSelf });
    const strand = new THREE.SphereGeometry(1, 10, 8);
    const rows = 12;
    const tall = 3.35;
    const wide = (y) => 1.52 + 0.17 * (y / tall);
    const strands = [];
    const m = new THREE.Matrix4();
    const lay = (at, dir, out, sx, sy, sz) => {
      const side = P().crossVectors(dir, out).normalize();
      m.makeBasis(side, dir.clone().normalize(), P().crossVectors(side, dir).normalize());
      m.scale(P(sx, sy, sz)).setPosition(at);
      strands.push(m.clone());
    };
    for (let r = 0; r < rows; r++) {
      const y = ((r + 0.5) / rows) * (tall - 0.5);
      const n = 40;
      for (let i = 0; i < n; i++) {
        for (const half of [-1, 1]) {
          const a = ((i + (half > 0 ? 0.5 : 0) + between(-0.1, 0.1) + (r % 2) * 0.3) / n) * Math.PI * 2;
          const out = P(Math.cos(a), 0, Math.sin(a));
          const round = P(-Math.sin(a), 0, Math.cos(a));
          const at = out.clone().multiplyScalar(wide(y) + between(-0.015, 0.03)).setY(y + half * 0.052);
          lay(at, round.addScaledVector(P(0, 1, 0), half * 0.62), out, 0.075 * between(0.85, 1.15), 0.175, 0.085);
        }
      }
    }
    const lip = (count, thick, spot) => {
      for (let i = 0; i < count; i++) {
        const [p, along] = spot(i / count);
        const out = p.clone().setY(0).normalize();
        const lean = P(0, 1, 0).addScaledVector(along, 0.22);
        lay(p, lean, out, 0.052, thick, 0.13);
      }
    };
    lip(120, 0.23, (k) => {
      const a = k * Math.PI * 2;
      return [P(Math.cos(a) * 1.71, tall - 0.24, Math.sin(a) * 1.71), P(-Math.sin(a), 0, Math.cos(a))];
    });
    for (const s of [0, Math.PI]) {
      const mid = P(Math.cos(s + 0.25) * 1.71, tall - 0.15, Math.sin(s + 0.25) * 1.71);
      const along = P(-Math.sin(s + 0.25), 0, Math.cos(s + 0.25));
      for (let i = 0; i <= 26; i++) {
        const t = (i / 26) * Math.PI;
        const at = mid.clone().addScaledVector(along, Math.cos(t) * 0.42).add(P(0, Math.sin(t) * 0.58, 0));
        const dir = along.clone().multiplyScalar(-Math.sin(t) * 0.42).add(P(0, Math.cos(t) * 0.58, 0)).normalize();
        const out = mid.clone().setY(0).normalize();
        const across = P().crossVectors(dir, out);
        lay(at, across.addScaledVector(dir, 0.35), out, 0.05, 0.105, 0.1);
      }
    }
    instanced(strand, straw, strands, g);
    // dark behind the weave, and the nursery pot inside
    const dark = material('plain', { color: '#2b2015', roughness: 1, side: THREE.DoubleSide }, { uSelf });
    put(new THREE.CylinderGeometry(wide(tall) - 0.03, wide(0) - 0.03, tall - 0.3, 48, 1, true), dark, 0, (tall - 0.3) / 2, 0, g);
    const nursery = material('plain', { color: '#141414', roughness: 0.55, side: THREE.DoubleSide }, { uSelf });
    put(new THREE.CylinderGeometry(1.42, 1.3, 0.5, 48, 1, true), nursery, 0, 2.85, 0, g);
    put(new THREE.TorusGeometry(1.42, 0.035, 8, 48), nursery, 0, 3.1, 0, g).rotation.x = Math.PI / 2;
    put(new THREE.CircleGeometry(1.42, 48), material('clay', { color: '#241a13', roughness: 1 }, { uSelf }), 0, 2.86, 0, g).rotation.x = -Math.PI / 2;
  }
}

/** One leaf: narrow at the stalk, round at the end, folded along its rib. */
function leafGeometry() {
  const L = 0.8;
  const rows = 9;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const blade = Math.max(0, (t - 0.1) / 0.9);
    const w = 0.012 + 0.24 * Math.pow(Math.sin(Math.PI * Math.pow(blade, 1.55)), 0.72);
    for (const s of [-1, -0.5, 0, 0.5, 1]) {
      pos.push(s * w, t * L, Math.abs(s) * w * 0.28 - 0.1 * t * t);
      uv.push((s + 1) / 2, t);
    }
    if (i < rows) for (let k = 0; k < 4; k++) {
      const a = i * 5 + k;
      idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
