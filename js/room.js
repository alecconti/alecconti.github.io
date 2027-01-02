// Alec's room: walls, mouldings, a door and a window, floor, rug, the red tower,
// a cactus, a ficus, two pictures, a briefcase, and a corner to read in. One unit is ten centimetres. The back
// wall is z = 0, the floor y = 0, and the tower stands at x = 0.
import * as THREE from './vendor/three.module.min.js';
import { buildBird } from './bird.js';
import { CASE, buildBriefcase } from './briefcase.js';
import { buildFan } from './fan.js';
import { plantFicus } from './ficus.js';
import { CHAIR, LAMP, TABLE, buildChair, buildLamp, buildTable, hangCurtains } from './furniture.js';
import { bend, mouldingGeometry, plankGeometry, turnedGeometry } from './geometry.js';
import { greeting, hang, noteLabel, picture } from './pictures.js';
import { ELSEWHERE } from './studio.js';
import { shelfCard } from './textures.js';

export const LEFT = -19.6;
export const RIGHT = 14.8;
export const CEILING = 25.6;
const DEPTH = 80;
const DOOR = { x: -14.3, w: 7.6, h: 20.4, trim: 0.85 };
export const TOWER_Z = 1.75; // middle of the stacks
export const FICUS = { x: -10.9, z: 4.2 };
export const RUG = { x0: -14.6, x1: 11.4, z0: 6.3, z1: 20.3, pile: 0.17 };
export const SKIRTING = { h: 1.9, d: 0.26 };
const SEAT = { x: -15.7, z: 10.4, turn: 0.82 };
const SIDE = { x: -12.9, z: 7.5 };
const LIGHT = { x: -18.2, z: 3.4 };
const WINDOW = { z: 13.2, w: 9.6, h: 14.4, y: 12.6 };
const RED = '#a5121a';
const POT = { uSelf: { value: ELSEWHERE + 2 } }; // its own box in the studio's list, which must not shade it

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a, b) => a + (b - a) * rand();

export function buildRoom(studio, look, tower, { narrow, calm }) {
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
  const touchable = [];
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  /** A plain shape around something, so that pointing at it needn't find one leaf or spine. */
  const feel = (name, geo, x, y, z, parent) => {
    const m = new THREE.Mesh(geo, unseen);
    m.position.set(x, y, z);
    m.userData.thing = name;
    parent.add(m);
    touchable.push(m);
    return m;
  };

  /* Shell. The back wall is built around the doorway. */
  const paint = material('grasscloth', { color: look.wall, roughness: 0.78 });
  const span = RIGHT - LEFT;
  const middle = (LEFT + RIGHT) / 2;
  const [doorL, doorR] = [DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2];
  const wall = (x0, x1, y0, y1) => put(new THREE.PlaneGeometry(x1 - x0, y1 - y0), paint, (x0 + x1) / 2, (y0 + y1) / 2, 0);
  const left = put(new THREE.PlaneGeometry(DEPTH, CEILING), paint, LEFT, CEILING / 2, DEPTH / 2);
  left.rotation.y = Math.PI / 2;
  const right = put(new THREE.PlaneGeometry(DEPTH, CEILING), paint, RIGHT, CEILING / 2, DEPTH / 2);
  right.rotation.y = -Math.PI / 2;
  const fanAt = { x: narrow ? 0 : middle + 0.6, z: 8.2 };
  const lifted = { uLift: { value: 1 } }; // lit from below, by the floor
  const ceiling = put(new THREE.PlaneGeometry(span, DEPTH), material('paint', { color: '#e8e0d2', roughness: 0.95 }, { ...lifted, uFanAt: { value: new THREE.Vector2(fanAt.x, fanAt.z) } }), middle, CEILING, DEPTH / 2);
  ceiling.rotation.x = Math.PI / 2;
  const floor = put(new THREE.PlaneGeometry(span, DEPTH + 1), material('floor', { roughness: 0.5 }), middle, 0, DEPTH / 2 - 0.5);
  floor.rotation.x = -Math.PI / 2;
  // the walls must not shade the room they enclose
  for (const m of [wall(LEFT, doorL, 0, CEILING), wall(doorR, RIGHT, 0, CEILING), wall(doorL, doorR, DOOR.h, CEILING), left, right, ceiling, floor]) m.castShadow = false;

  const trim = material('steel', { color: '#e4e2dd', roughness: 0.42 });
  const along = (profile, mat, length, x, y, z, turn) => {
    const m = put(mouldingGeometry(profile, length), mat, x, y, z);
    m.rotation.y = turn;
    m.castShadow = false;
  };
  // a tall plain board, with a bead along the top and a shoe where it meets the floor
  const { h: high, d: deep } = SKIRTING;
  const board = [
    [[deep, 0], ...bend(deep - 0.1, 0.16, 0.1, 0, 1, 5)],
    [[0.15, 0.26], [0.15, high - 0.36]],
    [[0.15, high - 0.36], [0.11, high - 0.34]],
    bend(0.1, high - 0.25, 0.085, -0.9, 0.9, 8),
    [[0.11, high - 0.16], ...bend(0.11, high - 0.02, 0.09, -1, -1.9, 5)],
    [[0.03, high], [0, high]],
  ];
  const skirting = (length, x, z, turn) => along(board, trim, length, x, 0, z, turn);
  const [trimL, trimR] = [doorL - DOOR.trim, doorR + DOOR.trim];
  skirting(trimL - LEFT, (LEFT + trimL) / 2, 0, 0);
  skirting(RIGHT - trimR, (RIGHT + trimR) / 2, 0, 0);
  skirting(DEPTH, LEFT, DEPTH / 2, Math.PI / 2);
  skirting(DEPTH, RIGHT, DEPTH / 2, -Math.PI / 2);

  /* Crown moulding: a bead, a deep cove and two steps, where the walls meet the ceiling */
  const plaster = material('steel', { color: '#e8e0d2', roughness: 0.6 }, lifted);
  const crown = [
    [[0, -1.72], [0.1, -1.72]],
    [[0.1, -1.72], [0.1, -1.56]],
    bend(0.11, -1.46, 0.1, -1, 1, 10),
    [[0.11, -1.36], [0.2, -1.36]],
    [[0.2, -1.36], [0.2, -1.26]],
    bend(1.08, -1.26, 0.88, 2, 1, 16),
    [[1.08, -0.38], [1.08, -0.28]],
    [[1.08, -0.28], [1.2, -0.28]],
    bend(1.2, -0.17, 0.11, -1, 0, 6),
    [[1.31, -0.17], [1.31, -0.1], [1.31, 0]],
  ];
  along(crown, plaster, span, middle, CEILING, 0, 0);
  along(crown, plaster, DEPTH, LEFT, CEILING, DEPTH / 2, Math.PI / 2);
  along(crown, plaster, DEPTH, RIGHT, CEILING, DEPTH / 2, -Math.PI / 2);

  /* The fan, and the plaster rose it hangs from */
  {
    const rings = [[0.7, -0.24], [1.0, -0.24], ...bend(1.0, -0.14, 0.1, -1, 0, 5), [1.16, -0.1], [2.5, -0.07], [2.5, -0.07], ...bend(2.66, -0.1, 0.14, 2, 4, 10), [2.84, -0.06], [2.84, -0.06], ...bend(3.0, -0.09, 0.12, 2, 4, 8), [3.2, -0.04], [3.3, 0]];
    const rose = turnedGeometry(rings, 96);
    put(rose, plaster, fanAt.x, CEILING, fanAt.z).castShadow = false;
    // petals, pressed into the flat of it
    const petal = new THREE.SphereGeometry(1, 16, 10).scale(0.56, 0.09, 0.17).translate(1.82, -0.08, 0);
    const petals = Array.from({ length: 24 }, (_, i) => new THREE.Matrix4().makeRotationY((i / 24) * Math.PI * 2).setPosition(fanAt.x, CEILING, fanAt.z));
    instanced(petal, plaster, petals, scene).castShadow = false;
  }
  const fan = buildFan({ put, material, studio, scene }, fanAt.x, CEILING, fanAt.z, narrow ? 1.95 : 2.75); // on a phone the greeting needs the room
  feel('fan', new THREE.CylinderGeometry(fan.reach, fan.reach, 0.5, 24), fan.at.x, fan.at.y, fan.at.z, scene);
  feel('fan', new THREE.CylinderGeometry(1.2, 1.2, 2.2, 12), fan.at.x, fan.at.y + 0.4, fan.at.z, scene);
  things.push({ name: 'fan', x: fan.at.x, y: fan.at.y + 0.6, z: fan.at.z, w: 14, h: 6, el: -0.16 });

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
    const { w, h } = WINDOW;
    const piece = (len, d, z, x, y, up) => {
      const m = put(plankGeometry(len, d, z, 0.03), trim, x, y, z, g);
      m.rotation.set(Math.PI / 2, up ? Math.PI / 2 : 0, 0);
      m.castShadow = false;
      return m;
    };
    // across the street: pale sky, and below it the haze of sunlit plaster
    const pane = new THREE.PlaneGeometry(w, h, 1, 8);
    const haze = Array.from(pane.attributes.uv.array).filter((_, i) => i % 2).flatMap((v) => {
      const k = THREE.MathUtils.smoothstep(v, 0.2, 0.62);
      return [0.62 + 0.38 * k, 0.46 + 0.54 * k, 0.3 + 0.7 * k];
    });
    pane.setAttribute('color', new THREE.Float32BufferAttribute(haze, 3));
    const glass = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ color: new THREE.Color(...look.outside), vertexColors: true }));
    glass.position.z = 0.02;
    g.add(glass);
    for (const s of [-1, 1]) {
      piece(h + 1.6, 0.8, 0.16, s * (w / 2 + 0.4), 0, true);
      piece(w, 0.8, 0.16, 0, s * (h / 2 + 0.4));
    }
    piece(w + 2.2, 0.34, 0.6, 0, -h / 2 - 0.1);
    for (const x of [-w / 6, w / 6]) piece(h, 0.3, 0.12, x, 0, true);
    for (const y of [-h / 6, h / 6]) piece(w, 0.16, 0.1, 0, y);
    g.position.set(RIGHT, WINDOW.y, WINDOW.z);
    g.rotation.y = -Math.PI / 2;
    scene.add(g);
  }

  hangCurtains({ put, material, scene, through: look.through }, RIGHT, WINDOW.z, WINDOW.w / 2, CEILING - 2.7, 0.85);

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

  /* A wool rug, in front of the tower and the tree */
  const shells = 6;
  const rugMat = material('wool', { roughness: 1 }, { uRug: { value: new THREE.Vector4(RUG.x0, RUG.z0, RUG.x1, RUG.z1) } });
  for (let i = 0; i < shells; i++) {
    const g = new THREE.PlaneGeometry(RUG.x1 - RUG.x0, RUG.z1 - RUG.z0);
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Array(4).fill(i / (shells - 1)), 1));
    const m = put(g, rugMat, (RUG.x0 + RUG.x1) / 2, 0.02 + (RUG.pile - 0.02) * (i / (shells - 1)), (RUG.z0 + RUG.z1) / 2);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
  }

  /* The reading corner. Each piece is also a box, for the light and for whatever falls on it. */
  const furniture = [];
  {
    const stand = (name, object, { x, z, turn = 0 }, half, slot, colour, view) => {
      object.position.set(x, 0, z);
      object.rotation.y = turn;
      scene.add(object);
      furniture.push({ at: new THREE.Vector3(x, half.y, z), turn: object.quaternion.clone(), half, slot, colour: new THREE.Color(colour) });
      if (view) things.push({ name, x, z, ...view });
    };
    const chair = buildChair({ put, material, slot: ELSEWHERE + 6 });
    chair.position.y = RUG.pile * 0.5;
    stand('chair', chair, SEAT, new THREE.Vector3(2.3, 2.9, 2.3), ELSEWHERE + 6, '#10332f', { y: 3.6, w: 8.4, h: 9 });
    feel('chair', new THREE.CylinderGeometry(CHAIR.r, CHAIR.r, CHAIR.top, 20), 0, CHAIR.top / 2, 0, chair);
    const table = buildTable({ put, material, slot: ELSEWHERE + 7 });
    stand('table', table, SIDE, new THREE.Vector3(TABLE.r * 0.7, TABLE.h / 2, TABLE.r * 0.7), ELSEWHERE + 7, '#14120f', { y: 3.6, w: 4.4, h: 5 });
    feel('table', new THREE.CylinderGeometry(TABLE.r, TABLE.r, TABLE.h + 0.5, 16), 0, TABLE.h / 2 + 0.25, 0, table);
    const lamp = buildLamp({ put, material, slot: ELSEWHERE + 8, brightness: look.globe });
    stand('lamp', lamp, LIGHT, new THREE.Vector3(LAMP.base * 0.75, 0.5, LAMP.base * 0.75), ELSEWHERE + 8, '#14120f', { y: 11.6, w: 7, h: 9 });
    feel('lamp', new THREE.CapsuleGeometry(1.5, 5, 4, 12), 0.4, 11.8, 0.2, lamp);
    shared.uLamp.value.set(LIGHT.x + 0.3, LAMP.globe[1] - 1, LIGHT.z + 0.1, look.lamp);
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
  for (const { y, text } of tower.cards) {
    // a card in the edge of the shelf, the way bookshops do it
    const card = shelfCard(text);
    put(new THREE.BoxGeometry(2.3, 2.3 / card.aspect, 0.012), material('print', { map: card.texture, roughness: 0.85 }, { uCanvas: { value: 0 } }), 0, y - 1.15 / card.aspect - 0.07, TOWER_Z + 0.93, shelf);
  }
  feel('tower', new THREE.BoxGeometry(1.06, tower.top, 0.42), 0, tower.top / 2, TOWER_Z - 1.05, shelf);
  feel('tower', new THREE.BoxGeometry(3.5, 0.42, 3.5), 0, 0.21, TOWER_Z + 0.1, shelf);
  scene.add(shelf);

  /* Cactus */
  const cactus = new THREE.Group();
  cactus.position.set(0, tower.top, TOWER_Z);
  const clay = material('clay', { color: '#8c3420', roughness: 0.55, side: THREE.DoubleSide }, POT);
  const lathe = (pts, n = 72) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
  const pot = [[0, 0], [0.56, 0], [0.585, 0.02], [0.72, 0.98], [0.725, 0.985], [0.8, 0.99], [0.815, 1.005], [0.835, 1.25], [0.825, 1.27], [0.79, 1.27], [0.775, 1.25], [0.745, 1.0], [0.72, 0.95]];
  put(lathe(pot), clay, 0, 0, 0, cactus);
  put(new THREE.CircleGeometry(0.75, 40), material('clay', { color: '#241a13', roughness: 1 }, POT), 0, 1.08, 0, cactus).rotation.x = -Math.PI / 2;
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
  put(body, material('cactus', { roughness: 0.62 }, POT), 0, 1.6, 0, cactus);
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
  instanced(spine, material('plain', { color: '#d9c795', roughness: 0.6 }, POT), spines, cactus);
  // its name tag
  const tag = put(new THREE.CylinderGeometry(0.792, 0.752, 0.36, 24, 1, true, -0.47, 0.94), material('print', { map: noteLabel('Market-Price'), roughness: 0.85 }, { uCanvas: { value: 0 }, ...POT }), 0, 0.62, 0, cactus);
  tag.scale.setScalar(0.93);
  feel('cactus', new THREE.CapsuleGeometry(1, 0.9, 4, 12), 0, 1.35, 0, cactus); // wide enough for a finger
  scene.add(cactus);

  /* Ficus, and whoever lives in it */
  const ficus = plantFicus({ put, material, instanced, uSelf: { value: ELSEWHERE + 1 }, keep: { left: LEFT + 0.7 - FICUS.x, back: 0.7 - FICUS.z } });
  ficus.group.position.set(FICUS.x, 0, FICUS.z);
  feel('ficus', new THREE.SphereGeometry(1, 16, 12), 0, 13.7, 0, ficus.group).scale.set(4.1, 4.5, 3.8);
  feel('ficus', new THREE.CylinderGeometry(0.4, 0.4, 7, 8), 0, 6.5, 0, ficus.group);
  feel('ficus', new THREE.CylinderGeometry(1.8, 1.6, 3.7, 20), 0, 1.85, 0, ficus.group);
  scene.add(ficus.group);
  shared.uHeart.value.set(FICUS.x, 12.4, FICUS.z);
  const bird = buildBird({ material, put, scene, calm });

  /* The briefcase, leaning on the wall at the right */
  const briefcase = buildBriefcase({ put, material, instanced, slot: ELSEWHERE });
  briefcase.position.x = narrow ? 4.7 : 11.2;
  feel('briefcase', new THREE.BoxGeometry(CASE.x * 2, CASE.y * 2 + 0.6, CASE.z * 2 + 0.2), 0, CASE.y + 0.3, CASE.z, briefcase);
  scene.add(briefcase);
  briefcase.updateMatrixWorld(true);
  const placed = {
    at: new THREE.Vector3(0, CASE.y, CASE.z).applyMatrix4(briefcase.matrixWorld),
    turn: briefcase.quaternion.clone(),
    half: new THREE.Vector3(CASE.x, CASE.y, CASE.z),
    perch: { at: briefcase.userData.perch.getWorldPosition(new THREE.Vector3()), facing: -1.2 },
  };
  things.push({ name: 'briefcase', x: briefcase.position.x, y: 1.75, z: placed.at.z, w: 6.4, h: 4.6 });

  /* Pictures */
  const wake = () => studio.wake();
  const across = narrow ? 4 : 5.5; // on a phone the whole map still has to fit beside the tower
  const pictures = [
    hang({ put, material, scene }, 'dali', picture('dali.jpg', 1000 / 772, wake), 3.5, -4.45, 12.7, { frame: '#6b3d26', frameWidth: 0.27, mat: 0.52, mount: '#5b484e', canvas: 1, tint: '#b2b2b2', slot: ELSEWHERE + 4 }),
    hang({ put, material, scene }, 'italy', picture('italy-1827.jpg', 1280 / 1636, wake), across, narrow ? 4.45 : 6.4, narrow ? 13.4 : 14.9, { frame: '#33241a', frameWidth: 0.2, mat: 0.34, mount: '#ddd3bb', tint: '#d8cfba', slot: ELSEWHERE + 5 }),
  ];
  for (const { name, object, half } of pictures) {
    feel(name, new THREE.BoxGeometry(half.x * 2, half.y * 2, 0.26), 0, 0, 0.13, object);
    things.push({ name, x: object.position.x, y: object.position.y, w: half.x * 2, h: half.y * 2 });
  }

  /* The greeting, painted on the wall */
  const coarse = matchMedia('(pointer: coarse)').matches;
  const hello = greeting('Hi, I’m Alec.', coarse ? 'Tap a book to read.' : 'Click a book to read.');
  const wide = narrow ? 8.6 : 7.6;
  // on a phone it goes over the tower, however tall that has grown, clear of the cactus and under the fan
  const helloY = narrow ? Math.min(tower.top + 4.7, CEILING - 3.4) : 7.35;
  const ink = material('plain', { color: '#f6ecd9', alphaMap: hello.texture, transparent: true, roughness: 0.75 });
  put(new THREE.PlaneGeometry(wide, wide / hello.aspect), ink, narrow ? -0.3 : 6.5, helloY, 0.012).castShadow = false;

  things.push({ name: 'cactus', x: 0, y: tower.top + 1.2, w: 2.4, h: 3.2 });
  return { things, touchable, cactus, ficus, bird, pictures, briefcase: placed, fan, furniture };

  function instanced(geo, mat, matrices, parent) {
    const m = new THREE.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((x, i) => m.setMatrixAt(i, x));
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
}
