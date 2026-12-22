// Alec's room: walls, a door and a window, floor, rug, the red tower, a cactus,
// a ficus, two pictures and a briefcase. One unit is ten centimetres. The back
// wall is z = 0, the floor y = 0, and the tower stands at x = 0.
import * as THREE from './vendor/three.module.min.js';
import { CASE, buildBriefcase } from './briefcase.js';
import { plankGeometry } from './geometry.js';
import { greeting, noteLabel, picture } from './pictures.js';
import { ELSEWHERE } from './studio.js';

export const LEFT = -19.6;
export const RIGHT = 14.8;
export const CEILING = 24.4;
const DEPTH = 62;
const DOOR = { x: -14.3, w: 7.6, h: 20.4, trim: 0.85 };
export const TOWER_Z = 1.75; // middle of the stacks
export const FICUS = { x: -10.9, z: 4.2 };
export const RUG = { x0: -1.9, x1: 13.5, z0: 3.3, z1: 20.3 };
const RED = '#a5121a';
// each of these is a box in the studio's list, and must not shade itself
const SELF = { case: { uSelf: { value: ELSEWHERE } }, basket: { uSelf: { value: ELSEWHERE + 1 } }, pot: { uSelf: { value: ELSEWHERE + 2 } } };

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a, b) => a + (b - a) * rand();

export function buildRoom(studio, look, tower, narrow) {
  const { scene, material, shared } = studio;
  shared.uRoom.value.set(LEFT, RIGHT, CEILING);
  const things = []; // what a click can walk up to
  const put = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  /* Shell. The back wall is built around the doorway. */
  const paint = material('paint', { color: look.wall, roughness: 0.82 });
  const span = RIGHT - LEFT;
  const middle = (LEFT + RIGHT) / 2;
  const [doorL, doorR] = [DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2];
  const wall = (x0, x1, y0, y1) => put(new THREE.PlaneGeometry(x1 - x0, y1 - y0), paint, (x0 + x1) / 2, (y0 + y1) / 2, 0);
  const left = put(new THREE.PlaneGeometry(DEPTH, CEILING), paint, LEFT, CEILING / 2, DEPTH / 2);
  left.rotation.y = Math.PI / 2;
  const right = put(new THREE.PlaneGeometry(DEPTH, CEILING), paint, RIGHT, CEILING / 2, DEPTH / 2);
  right.rotation.y = -Math.PI / 2;
  const ceiling = put(new THREE.PlaneGeometry(span, DEPTH), material('paint', { color: '#e6e3dd', roughness: 0.95 }), middle, CEILING, DEPTH / 2);
  ceiling.rotation.x = Math.PI / 2;
  const floor = put(new THREE.PlaneGeometry(span, DEPTH + 1), material('floor', { roughness: 0.5 }), middle, 0, DEPTH / 2 - 0.5);
  floor.rotation.x = -Math.PI / 2;
  // the walls must not shade the room they enclose
  for (const m of [wall(LEFT, doorL, 0, CEILING), wall(doorR, RIGHT, 0, CEILING), wall(doorL, doorR, DOOR.h, CEILING), left, right, ceiling, floor]) m.castShadow = false;

  const trim = material('steel', { color: '#e4e2dd', roughness: 0.42 });
  const skirting = (length, x, z, turn) => {
    const g = new THREE.Group();
    const board = put(plankGeometry(length, 0.15, 0.95, 0.03), trim, 0, 0.95, 0.075, g);
    board.castShadow = false;
    put(plankGeometry(length, 0.24, 0.16, 0.05), trim, 0, 0.16, 0.12, g).castShadow = false;
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    scene.add(g);
  };
  const [trimL, trimR] = [doorL - DOOR.trim, doorR + DOOR.trim];
  skirting(trimL - LEFT, (LEFT + trimL) / 2, 0, 0);
  skirting(RIGHT - trimR, (RIGHT + trimR) / 2, 0, 0);
  skirting(DEPTH, LEFT, DEPTH / 2, Math.PI / 2);
  skirting(DEPTH, RIGHT, DEPTH / 2, -Math.PI / 2);

  /* The door behind the tree: two panels, square trim, a lever handle */
  {
    const g = new THREE.Group();
    const board = (w, h, d, x, y, z, r = 0.03) => put(plankGeometry(w, d, h, r), trim, x, y + h, z, g); // from y up, middle at z
    for (const s of [-1, 1]) {
      board(DOOR.trim, DOOR.h, 0.17, s * (DOOR.w + DOOR.trim) / 2, 0, 0.085);
      board(0.12, DOOR.h, 0.6, s * (DOOR.w / 2 + 0.02), 0, -0.22);
      board(0.14, DOOR.h, 0.3, s * (DOOR.w / 2 - 0.1), 0, -0.02);
    }
    board(DOOR.w + DOOR.trim * 2, DOOR.trim, 0.17, 0, DOOR.h, 0.085);
    board(DOOR.w, 0.12, 0.6, 0, DOOR.h - 0.06, -0.22);
    board(DOOR.w - 0.2, 0.14, 0.3, 0, DOOR.h - 0.17, -0.02);
    const [w, h] = [DOOR.w - 0.1, DOOR.h - 0.14];
    const [stile, foot, lock, lockAt, head] = [1.12, 2.1, 1.5, 8.3, 1.12];
    board(w, h, 0.06, 0, 0.1, -0.42);
    for (const s of [-1, 1]) board(stile, h, 0.14, s * (w - stile) / 2, 0.1, -0.33, 0.05);
    for (const [y, tall] of [[0.1, foot], [lockAt, lock], [h + 0.1 - head, head]]) board(w - stile * 2 + 0.06, tall, 0.14, 0, y, -0.33, 0.05);
    for (const [y0, y1] of [[foot + 0.1, lockAt], [lockAt + lock, h + 0.1 - head]]) board(w - stile * 2 - 0.62, y1 - y0 - 0.62, 0.12, 0, y0 + 0.31, -0.35, 0.055);
    const nickel = material('plain', { color: '#b7b1a6', metalness: 1, roughness: 0.34 });
    const hx = -(w - stile) / 2;
    const rose = put(plankGeometry(0.56, 0.56, 0.08, 0.02), nickel, hx, 9.1, -0.18, g);
    rose.rotation.x = Math.PI / 2;
    put(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 20), nickel, hx, 9.1, 0.02, g).rotation.x = Math.PI / 2;
    put(plankGeometry(1.2, 0.1, 0.19, 0.04), nickel, hx + 0.46, 9.1 + 0.095, 0.23, g);
    g.position.x = DOOR.x;
    scene.add(g);
  }

  /* A window on the right wall, for anyone who looks round */
  {
    const g = new THREE.Group();
    const [w, h] = [9.6, 13.4];
    const piece = (len, d, z, x, y, up) => {
      const m = put(plankGeometry(len, d, z, 0.03), trim, x, y, z, g);
      m.rotation.set(Math.PI / 2, up ? Math.PI / 2 : 0, 0);
      m.castShadow = false;
      return m;
    };
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...look.outside) }));
    glass.position.z = 0.02;
    g.add(glass);
    for (const s of [-1, 1]) {
      piece(h + 1.6, 0.8, 0.16, s * (w / 2 + 0.4), 0, true);
      piece(w, 0.8, 0.16, 0, s * (h / 2 + 0.4));
    }
    piece(w + 2.2, 0.34, 0.6, 0, -h / 2 - 0.1);
    for (const x of [-w / 6, w / 6]) piece(h, 0.3, 0.12, x, 0, true);
    for (const y of [-h / 6, h / 6]) piece(w, 0.16, 0.1, 0, y);
    g.position.set(RIGHT, 13, 17);
    g.rotation.y = -Math.PI / 2;
    scene.add(g);
  }

  /* The light switch by the door */
  {
    const g = new THREE.Group();
    const white = material('plain', { color: '#eceae5', roughness: 0.35 });
    put(plankGeometry(0.72, 1.16, 0.05, 0.02), white, 0, 0, 0.05, g).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) put(plankGeometry(0.32, 0.32, 0.05, 0.02), white, 0, s * 0.17, 0.075, g).rotation.x = Math.PI / 2 + s * 0.09;
    g.position.set(trimR + 1.15, 10.2, 0);
    scene.add(g);
  }

  // the wall socket
  const socket = new THREE.Group();
  const plate = material('plain', { color: '#eceae5', roughness: 0.35 });
  const slot = material('plain', { color: '#23211f', roughness: 0.8 });
  const face = put(plankGeometry(0.72, 1.16, 0.05, 0.02), plate, 0, 0, 0.05, socket);
  face.rotation.x = Math.PI / 2;
  for (const y of [0.27, -0.27]) {
    for (const x of [-0.075, 0.075]) put(new THREE.BoxGeometry(0.022, 0.085, 0.01), slot, x, y + 0.03, 0.05, socket);
    put(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 12), slot, 0, y - 0.08, 0.05, socket).rotation.x = Math.PI / 2;
  }
  socket.position.set(narrow ? 3.2 : 5.2, 3.4, 0);
  scene.add(socket);

  /* Black shag rug, under the front of the tower and off to the right */
  const shells = 11;
  const rugMat = material('shag', { color: '#17161a', roughness: 1 });
  for (let i = 0; i < shells; i++) {
    const g = new THREE.PlaneGeometry(RUG.x1 - RUG.x0, RUG.z1 - RUG.z0);
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Array(4).fill(i / (shells - 1)), 1));
    const m = put(g, rugMat, (RUG.x0 + RUG.x1) / 2, 0.015 + 0.3 * (i / (shells - 1)), (RUG.z0 + RUG.z1) / 2);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
  }

  /* The tower */
  const steel = material('steel', { color: RED, roughness: 0.36 });
  const shelf = tower.group;
  put(plankGeometry(3.5, 3.5, 0.1, 0.02), steel, 0, 0.42, TOWER_Z + 0.1, shelf);
  put(new THREE.BoxGeometry(3.3, 0.32, 3.3), steel, 0, 0.16, TOWER_Z + 0.1, shelf);
  put(new THREE.BoxGeometry(1.06, tower.top - 0.3, 0.42), steel, 0, tower.top / 2 + 0.12, TOWER_Z - 1.05, shelf);
  for (const y of tower.plates) {
    put(plankGeometry(2.06, 1.75, 0.035, 0.012), steel, 0, y, TOWER_Z - 0.05, shelf);
    put(new THREE.BoxGeometry(0.98, 0.3, 0.03), steel, 0, y - 0.17, TOWER_Z - 0.83, shelf);
  }
  scene.add(shelf);

  /* Cactus */
  const cactus = new THREE.Group();
  cactus.position.set(0, tower.top, TOWER_Z);
  const clay = material('clay', { color: '#8c3420', roughness: 0.55, side: THREE.DoubleSide }, SELF.pot);
  const lathe = (pts, n = 72) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
  const pot = [[0, 0], [0.56, 0], [0.585, 0.02], [0.72, 0.98], [0.725, 0.985], [0.8, 0.99], [0.815, 1.005], [0.835, 1.25], [0.825, 1.27], [0.79, 1.27], [0.775, 1.25], [0.745, 1.0], [0.72, 0.95]];
  put(lathe(pot), clay, 0, 0, 0, cactus);
  const soil = (own) => material('clay', { color: '#241a13', roughness: 1 }, own);
  put(new THREE.CircleGeometry(0.75, 40), soil(SELF.pot), 0, 1.08, 0, cactus).rotation.x = -Math.PI / 2;
  const body = new THREE.SphereGeometry(0.62, 140, 48);
  const p = body.attributes.position;
  const v = new THREE.Vector3();
  const ribs = 14;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = body.attributes.uv.getX(i) * Math.PI * 2;
    const round = Math.hypot(v.x, v.z) / 0.62;
    const k = 1 + 0.085 * Math.cos(a * ribs) * Math.min(1, round * 1.8);
    p.setXYZ(i, v.x * k, v.y * 1.08 - (v.y > 0.55 ? (v.y - 0.55) * 0.9 : 0), v.z * k);
  }
  body.computeVertexNormals();
  put(body, material('cactus', { roughness: 0.62 }, SELF.pot), 0, 1.6, 0, cactus);
  const spine = new THREE.ConeGeometry(0.0062, 0.3, 4, 1);
  spine.translate(0, 0.15, 0);
  const spines = [];
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  for (let r = 0; r < ribs; r++) {
    for (let j = 1; j < 12; j++) {
      const t = (j / 12.5) * 2.2;
      // the sphere's u runs backwards from +x, so ribs line up with cos(ribs * a)
      const a = Math.PI - (r / ribs) * Math.PI * 2;
      const n = new THREE.Vector3(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a));
      const at = n.clone().multiplyScalar(0.62 * (1 + 0.085 * Math.min(1, Math.sin(t) * 1.8))).setY(n.y * 0.66 + 1.6);
      for (let s = 0; s < 7; s++) {
        const dir = n.clone().add(new THREE.Vector3(between(-1, 1), between(-0.8, 1), between(-1, 1)).multiplyScalar(0.75)).normalize();
        q.setFromUnitVectors(up, dir);
        spines.push(new THREE.Matrix4().compose(at, q, new THREE.Vector3(1, between(0.55, 1.15), 1)));
      }
    }
  }
  instanced(spine, material('plain', { color: '#d9c795', roughness: 0.6 }, SELF.pot), spines, cactus);
  // its name tag
  const tag = put(new THREE.CylinderGeometry(0.792, 0.752, 0.36, 24, 1, true, -0.47, 0.94), material('print', { map: noteLabel('Market-Price'), roughness: 0.85 }, { uCanvas: { value: 0 }, ...SELF.pot }), 0, 0.62, 0, cactus);
  tag.scale.setScalar(0.93);
  cactus.traverse((m) => m.isMesh && (m.userData.thing = 'cactus'));
  scene.add(cactus);

  /* Ficus */
  const ficus = plantFicus({ put, material });
  ficus.position.set(FICUS.x, 0, FICUS.z);
  ficus.traverse((m) => m.isMesh && (m.userData.thing = 'ficus'));
  scene.add(ficus);
  shared.uHeart.value.set(FICUS.x, 12.4, FICUS.z);

  /* The briefcase, leaning on the wall at the right */
  const briefcase = buildBriefcase({ put, material, instanced, slot: ELSEWHERE });
  briefcase.position.x = narrow ? 4.7 : 11.2;
  briefcase.traverse((m) => m.isMesh && (m.userData.thing = 'briefcase'));
  scene.add(briefcase);
  briefcase.updateMatrixWorld(true);
  const placed = {
    at: new THREE.Vector3(0, CASE.y, CASE.z).applyMatrix4(briefcase.matrixWorld),
    turn: briefcase.quaternion.clone(),
    half: new THREE.Vector3(CASE.x, CASE.y, CASE.z),
  };
  things.push({ name: 'briefcase', x: briefcase.position.x, y: 1.75, z: placed.at.z, w: 6.4, h: 4.6 });

  /* Pictures */
  const hang = (name, texture, w, h, x, y, { frame, frameWidth, mat = 0, mount = '#efece4', canvas = 0, tint = '#fff' }) => {
    const g = new THREE.Group();
    const wood = material('bark', { color: frame, roughness: 0.42 });
    const W = w + mat * 2;
    const H = h + mat * 2;
    const f = frameWidth;
    const bar = (len, bx, by, turn) => {
      const m = put(plankGeometry(len, f, 0.24, 0.02), wood, bx, by, 0.26, g);
      m.rotation.set(Math.PI / 2, turn, 0);
      return m;
    };
    bar(W + f * 2, 0, H / 2 + f / 2, 0);
    bar(W + f * 2, 0, -H / 2 - f / 2, 0);
    bar(H, -W / 2 - f / 2, 0, Math.PI / 2);
    bar(H, W / 2 + f / 2, 0, Math.PI / 2);
    if (mat) put(new THREE.PlaneGeometry(W, H), material('print', { color: mount, roughness: 0.95 }, { uCanvas: { value: canvas } }), 0, 0, 0.06, g);
    // a painting stands off its mount; a print lies flat behind it
    if (canvas) put(new THREE.BoxGeometry(w, h, 0.1), material('plain', { color: '#cfc6b4', roughness: 0.8 }), 0, 0, 0.11, g);
    put(new THREE.PlaneGeometry(w, h), material('print', { map: texture, color: tint, roughness: canvas ? 0.5 : 0.8 }, { uCanvas: { value: 0 } }), 0, 0, canvas ? 0.163 : 0.065, g);
    put(new THREE.PlaneGeometry(W, H), wood, 0, 0, 0.02, g);
    g.position.set(x, y, 0);
    g.traverse((m) => m.isMesh && (m.userData.thing = name));
    scene.add(g);
    things.push({ name, x, y, w: W + f * 2, h: H + f * 2 });
    return g;
  };
  const wake = () => studio.wake();
  const dali = picture('dali.jpg', 1000 / 772, wake);
  hang('dali', dali.texture, 3.5, 3.5 / dali.aspect, -4.45, 12.7, { frame: '#6b3d26', frameWidth: 0.27, mat: 0.52, mount: '#5b484e', canvas: 1, tint: '#b2b2b2' });
  const map = picture('italy-1827.jpg', 1280 / 1636, wake);
  const across = narrow ? 4 : 5.5; // on a phone the whole map still has to fit beside the tower
  hang('italy', map.texture, across, across / map.aspect, narrow ? 4.45 : 6.4, narrow ? 13.4 : 14.9, { frame: '#33241a', frameWidth: 0.2, mat: 0.34, mount: '#ddd3bb', tint: '#d8cfba' });

  /* The greeting, painted on the wall */
  const hello = greeting('Hi, I’m Alec.');
  const wide = narrow ? 9.4 : 7.6;
  const ink = material('plain', { color: '#37322c', alphaMap: hello.texture, transparent: true, roughness: 0.75 });
  put(new THREE.PlaneGeometry(wide, wide / hello.aspect), ink, narrow ? -0.3 : 6.5, narrow ? 20.4 : 7.7, 0.012).castShadow = false;

  things.push({ name: 'cactus', x: 0, y: tower.top + 1.2, w: 2.4, h: 3.2 }, { name: 'ficus', x: FICUS.x, y: 9, z: FICUS.z, w: 9, h: 18 });
  shelf.traverse((m) => m.isMesh && (m.userData.thing = 'tower'));
  return { things, cactus, briefcase: placed, touchable: [shelf, cactus, ficus, briefcase, ...scene.children.filter((c) => c.isGroup && c.children[0]?.userData.thing)] };

  function instanced(geo, mat, matrices, parent) {
    const m = new THREE.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((x, i) => m.setMatrixAt(i, x));
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  /** The ficus from the photograph: one slim trunk, an uneven crown of round,
      dark leaves held upward, standing in a braided basket. */
  function plantFicus({ put, material }) {
    const g = new THREE.Group();
    basket(g);
    const bark = material('bark', { color: '#a08a6c', roughness: 0.85 }, SELF.basket);
    const twig = material('bark', { color: '#7d6a45', roughness: 0.8 });
    const limb = (pts, r0, r1, mat) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const n = pts.length * 5;
      const sides = r0 > 0.09 ? 14 : 5;
      const tube = new THREE.TubeGeometry(curve, n, 1, sides);
      const pos = tube.attributes.position;
      const c = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        const k = Math.floor(i / (sides + 1)) / n;
        curve.getPointAt(k, c);
        const r = (r0 + (r1 - r0) * k) * (r0 > 0.09 ? 1 + 0.06 * Math.sin(k * 41) * Math.sin(k * 17) : 1);
        pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * r, c.y + (pos.getY(i) - c.y) * r, c.z + (pos.getZ(i) - c.z) * r);
      }
      put(tube, mat, 0, 0, 0, g);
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
        const side = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).addScaledVector(along, -(Math.cos(a) * along.x + Math.sin(a) * along.z)).normalize();
        const tip = i > count - 3;
        const d = side.clone().multiplyScalar(tip ? 0.45 : between(0.75, 1.15)).addScaledVector(along, between(0.6, 1)).add(new THREE.Vector3(0, between(-0.1, 0.4), 0)).normalize();
        const n = along.clone().multiplyScalar(0.8).addScaledVector(side, -0.5).add(new THREE.Vector3(between(-0.25, 0.25), 0.45, between(-0.25, 0.25)));
        const s = new THREE.Vector3().crossVectors(d, n).normalize();
        n.crossVectors(s, d);
        const size = between(0.8, 1.2) * (tip ? 0.8 : 1);
        leaves.push(new THREE.Matrix4().makeBasis(s, d, n).scale(new THREE.Vector3(size, size, size)).setPosition(at));
      }
    };

    const top = 17.3;
    const P = (x, y, z) => new THREE.Vector3(x, y, z);
    const trunk = limb([P(0, 2.7, 0), P(0.04, 6, 0.03), P(-0.1, 9.4, 0), P(-0.04, 12, 0.06), P(0.08, 14.6, 0), P(0.05, top, 0.04)], 0.215, 0.03, bark);
    const trunkAt = (y) => trunk.getPointAt((y - 2.7) / (top - 2.7));
    /** Short leafy twigs up a branch, looser and longer toward the light. */
    const dress = (branch, count, from, a) => {
      for (let k = 0; k < count; k++) {
        const at = branch.getPointAt(Math.min(0.97, from + ((1 - from) * (k + between(0, 0.7))) / count));
        const turn = a + k * 2.4 + between(-0.4, 0.4);
        const l = between(0.7, 1.35);
        const dir = P(Math.cos(turn), between(0.25, 1.3), Math.sin(turn)).normalize();
        const end = at.clone().addScaledVector(dir, l).add(P(0, 0.2, 0));
        clothe(limb([at, at.clone().addScaledVector(dir, l * 0.5), end], 0.02, 0.009, twig), Math.round(5 + l * 3), 0.25);
      }
    };
    // the spire, then the branches that give the crown its shoulders and gaps:
    // the height each leaves the trunk, and where it ends
    clothe(limb([trunkAt(top - 0.7), P(0.1, top + 0.1, 0.05), P(0.02, top + 0.75, 0)], 0.03, 0.012, twig), 11, 0.1);
    const crown = trunk.clone();
    dress({ getPointAt: (t) => crown.getPointAt(0.6 + 0.4 * t) }, 20, 0, 0.4);
    for (const [y, ...end] of [
      [10.3, -2.6, 15.3, 0.5], [10.0, -3.9, 12.8, -0.3], [9.7, -2.9, 10.4, 0.9], [11.6, -1.4, 15.0, -1.4],
      [11.6, 1.9, 15.9, -0.2], [10.4, 3.1, 13.4, 0.6], [9.8, 2.5, 10.8, 0.4], [10.8, 2.7, 12.2, -1.6],
      [10.4, -0.7, 13.3, 2.8], [9.8, 0.9, 10.9, 2.7], [10.8, 1.9, 13.6, 2.0], [9.9, -1.9, 11.7, 2.3],
      [10.9, 0.4, 13.7, -2.7], [9.8, -1.0, 11.2, -2.7], [10.3, -2.4, 13.1, -1.9], [12.8, 0.8, 16.1, 1.1], [12.4, -0.9, 15.9, 0.8],
    ]) {
      const from = trunkAt(y);
      const to = P(...end);
      const p = (k, up) => P(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * up, from.z + (to.z - from.z) * k);
      const branch = limb([from, p(0.36, 0.2), p(0.72, 0.55), to], 0.055, 0.014, twig);
      const len = from.distanceTo(to);
      clothe(branch, 9, 0.62);
      dress(branch, Math.round(2 + len * 2.3), 0.3, rand() * 7);
    }
    instanced(leafGeometry(), material('leaf', { side: THREE.DoubleSide, roughness: 0.4 }), leaves, g);
    return g;
  }

  /** Water hyacinth, braided in rows, with a wrapped rim and two handles. */
  function basket(g) {
    const straw = material('straw', { color: '#c79c64', roughness: 0.82 }, SELF.basket);
    const strand = new THREE.SphereGeometry(1, 10, 8);
    const rows = 12;
    const tall = 3.35;
    const wide = (y) => 1.52 + 0.17 * (y / tall);
    const strands = [];
    const m = new THREE.Matrix4();
    const lay = (at, dir, out, sx, sy, sz) => {
      const side = new THREE.Vector3().crossVectors(dir, out).normalize();
      m.makeBasis(side, dir.clone().normalize(), new THREE.Vector3().crossVectors(side, dir).normalize());
      m.scale(new THREE.Vector3(sx, sy, sz)).setPosition(at);
      strands.push(m.clone());
    };
    for (let r = 0; r < rows; r++) {
      const y = ((r + 0.5) / rows) * (tall - 0.5);
      const n = 40;
      for (let i = 0; i < n; i++) {
        for (const half of [-1, 1]) {
          const a = ((i + (half > 0 ? 0.5 : 0) + between(-0.1, 0.1) + (r % 2) * 0.3) / n) * Math.PI * 2;
          const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
          const round = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
          const at = out.clone().multiplyScalar(wide(y) + between(-0.015, 0.03)).setY(y + half * 0.052);
          lay(at, round.addScaledVector(new THREE.Vector3(0, 1, 0), half * 0.62), out, 0.075 * between(0.85, 1.15), 0.175, 0.085);
        }
      }
    }
    const lip = (count, thick, spot) => {
      for (let i = 0; i < count; i++) {
        const [p, along] = spot(i / count);
        const out = p.clone().setY(0).normalize();
        const lean = new THREE.Vector3(0, 1, 0).addScaledVector(along, 0.22);
        lay(p, lean, out, 0.052, thick, 0.13);
      }
    };
    lip(120, 0.23, (k) => {
      const a = k * Math.PI * 2;
      return [new THREE.Vector3(Math.cos(a) * 1.71, tall - 0.24, Math.sin(a) * 1.71), new THREE.Vector3(-Math.sin(a), 0, Math.cos(a))];
    });
    for (const s of [0, Math.PI]) {
      const mid = new THREE.Vector3(Math.cos(s + 0.25) * 1.71, tall - 0.15, Math.sin(s + 0.25) * 1.71);
      const along = new THREE.Vector3(-Math.sin(s + 0.25), 0, Math.cos(s + 0.25));
      for (let i = 0; i <= 26; i++) {
        const t = (i / 26) * Math.PI;
        const at = mid.clone().addScaledVector(along, Math.cos(t) * 0.42).add(new THREE.Vector3(0, Math.sin(t) * 0.58, 0));
        const dir = along.clone().multiplyScalar(-Math.sin(t) * 0.42).add(new THREE.Vector3(0, Math.cos(t) * 0.58, 0)).normalize();
        const out = mid.clone().setY(0).normalize();
        const across = new THREE.Vector3().crossVectors(dir, out);
        lay(at, across.addScaledVector(dir, 0.35), out, 0.05, 0.105, 0.1);
      }
    }
    instanced(strand, straw, strands, g);
    // dark behind the weave, and the nursery pot inside
    const dark = material('plain', { color: '#2b2015', roughness: 1, side: THREE.DoubleSide }, SELF.basket);
    put(new THREE.CylinderGeometry(wide(tall) - 0.03, wide(0) - 0.03, tall - 0.3, 48, 1, true), dark, 0, (tall - 0.3) / 2, 0, g);
    const nursery = material('plain', { color: '#141414', roughness: 0.55, side: THREE.DoubleSide }, SELF.basket);
    put(new THREE.CylinderGeometry(1.42, 1.3, 0.5, 48, 1, true), nursery, 0, 2.85, 0, g);
    put(new THREE.TorusGeometry(1.42, 0.035, 8, 48), nursery, 0, 3.1, 0, g).rotation.x = Math.PI / 2;
    put(new THREE.CircleGeometry(1.42, 48), soil(SELF.basket), 0, 2.86, 0, g).rotation.x = -Math.PI / 2;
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
