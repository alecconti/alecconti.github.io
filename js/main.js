import * as THREE from './vendor/three.module.min.js';
import { LEXICON_FEED, LIBRARY, SECTIONS, SECTION_ORDER, STATIC_BOOKS, esc, liveBooks, sameBook } from './books.js';
import { BOARD, SQUARE, boardGeometry, bulge, headbandGeometry, pagesGeometry, ribbonGeometry, spineGeometry } from './geometry.js';
import { createGlass } from './glass.js';
import { LOOKS, chooseLook } from './looks.js';
import { createMischief } from './mischief.js';
import { Reader } from './reader.js';
import { CEILING, FICUS, LEFT, RIGHT, TOWER_Z, buildRoom } from './room.js';
import { fillScreen, screenFill } from './screen.js';
import { ELSEWHERE, createStudio } from './studio.js';
import { coverArt, headbandTexture, paperbackArt, printedSpine, spineArt } from './textures.js';
import { opened } from './visits.js';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lookName = chooseLook();
const look = LOOKS[lookName];
document.documentElement.dataset.look = lookName;
document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();

const FOV = 30;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

const $ = (sel) => document.querySelector(sel);
const stage = $('#stage');
const caption = $('#caption');

/* ---------- Data ---------- */

// Lexicon only answers pages it knows, so the live site asks through its own address (see vercel.json)
const FEED = ['localhost', '127.0.0.1', 'alecconti.github.io'].includes(location.hostname) ? LEXICON_FEED : '/shelf.json';

async function loadFeed() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3000); // the room doesn't wait longer than that
  try {
    const res = await fetch(FEED, { signal: ctrl.signal });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function orderBooks(books) {
  return books.slice().sort((a, b) => SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section));
}

/* ---------- Accessible list (also the fallback without WebGL) ---------- */

function buildList(books, openById) {
  const nav = $('#book-list');
  nav.innerHTML = '';
  let section = null;
  for (const book of books) {
    if (book.section !== section) {
      section = book.section;
      const h = document.createElement('h2');
      h.textContent = SECTIONS[section];
      nav.append(h);
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'list-spine';
    btn.style.setProperty('--cloth', book.cloth);
    btn.style.setProperty('--foil', book.foil);
    btn.innerHTML = `<span>${esc(book.title)}</span><small>${esc(book.subtitle)}</small>`;
    btn.addEventListener('click', () => openById(book.id));
    nav.append(btn);
  }
}

/* ---------- Scene ---------- */

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && c.getContext('webgl2'));
  } catch {
    return false;
  }
}

const clamp = THREE.MathUtils.clamp;
const lerp = (a, b, t) => a + (b - a) * t;
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);

// The room fades in and the loader fades out, then goes
function arrived() {
  document.body.classList.add('ready');
  setTimeout(() => $('#loader')?.remove(), 600);
}

async function main() {
  const arriving = loadFeed(); // while the fonts load
  await Promise.race([
    Promise.all([
      document.fonts.load('400 40px "Newsreader"'),
      document.fonts.load('500 40px "Newsreader"'),
      document.fonts.load('italic 400 40px "Newsreader"'),
    ]),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {});

  const feed = await arriving;
  const books = orderBooks([...STATIC_BOOKS, ...liveBooks(feed)]);
  const byId = new Map(books.map((b) => [b.id, b]));

  const reader = new Reader($('#reader'), { onClose: () => closeBook() });
  let openBook = () => {};
  buildList(books, (id) => openBook(id));
  const fromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (byId.has(id)) openBook(id);
  };
  addEventListener('hashchange', fromHash);
  const remember = (book) => {
    document.body.classList.toggle('reading', !!book);
    history.replaceState(null, '', book ? `#${book.id}` : location.pathname + location.search);
    if (book) opened(book.title);
  };
  const readingKeys = (e) => {
    if (e.key === 'Escape') closeBook();
    else if (reader.isOpen && e.key === 'ArrowRight') reader.next();
    else if (reader.isOpen && e.key === 'ArrowLeft') reader.prev();
  };

  let studio = null;
  try {
    studio = webglAvailable() && createStudio(stage, look);
  } catch (err) {
    console.warn(err);
  }
  if (!studio) {
    // no room, then: the books stand in a row, and open on the page
    document.body.classList.add('no-webgl');
    arrived();
    const lay = () => {
      const [vw, vh] = [innerWidth, innerHeight];
      const one = vw < 760;
      const h = Math.min(vh * 0.78, one ? vw * 1.32 : vw * 0.62);
      const w = (h / 1.42) * (one ? 1 : 2);
      return [{ left: (vw - w) / 2, top: (vh - h) / 2, width: w, height: h }, one];
    };
    openBook = (id) => {
      if (reader.isOpen) return;
      reader.open(byId.get(id), ...lay());
      remember(byId.get(id));
    };
    closeBook = () => {
      reader.close();
      remember(null);
    };
    addEventListener('resize', () => reader.relayout(...lay()));
    addEventListener('keydown', (e) => reader.isOpen && readingKeys(e));
    fromHash();
    return;
  }
  fillScreen();
  const { scene, camera, material } = studio;
  const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  let changed = true; // the view or an object moved
  let reshade = true; // an object moved, so its shadow did too
  studio.wake = () => (changed = reshade = true);

  /* What goes on which shelf, from the top down: the site's books at eye
     level, the ones from home underneath. One I'm reading moves up, and opens. */
  const group = (...sections) => books.filter((b) => sections.includes(b.section));
  const reading = group('reading', 'read').slice(0, 7);
  const shelves = [
    group('about', 'agents'),
    group('projects'),
    group('work'),
    group('notebooks'),
    reading,
    group('favorites'),
    ...LIBRARY.map((row) => row.filter((p) => !reading.some((r) => sameBook(r, p)))),
  ].filter((row) => row.length);
  let y = 0.42;
  const plates = [];
  const cards = []; // what is written on the edge of a shelf
  const slots = [];
  shelves.slice().reverse().forEach((shelf, i) => {
    if (i) {
      y += 0.72;
      plates.push(y);
    }
    if (shelf[0].section === 'favorites') cards.push({ y, text: SECTIONS.favorites });
    for (const book of shelf.slice().reverse()) {
      slots.push({ book, y: y + book.thickness / 2 });
      y += book.thickness + 0.004;
    }
  });
  y += 0.72;
  plates.push(y);
  const tower = { group: new THREE.Group(), top: y, plates, cards };
  const narrow = stage.clientWidth / (stage.clientHeight - screenFill.bleed * 2) < 0.9;
  const room = buildRoom(studio, look, tower, { narrow, calm: reduceMotion });

  /* Books, lying on their backs with the spines facing out */
  const FLAT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(vec(0, 0, -1), vec(-1, 0, 0), vec(0, 1, 0)));
  const UP = vec(0, 1, 0);
  let seed = 41;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const states = slots.map(({ book, y }, index) => {
    const { thickness: T, width: W, height: H } = book;
    const own = book.section !== 'library';
    const b = bulge(T);
    const slot = index + 1 < ELSEWHERE ? index + 1 : -1; // slot 0 is the column
    const uSelf = { value: slot };
    const size = { value: vec(W, H, 1) };
    const back = spineGeometry(T, H);
    const foil = { value: new THREE.Color(book.foil) };
    const end = { value: new THREE.Color(book.cloth).lerp(new THREE.Color('#f3eadb'), 0.86) };
    const gloss = { value: book.finish ? 1 : 0 };
    const uShine = { value: book.finish === 'jacket' ? 0.42 : 0.17 };
    const none = { value: null };
    const cloth = (tArt, art, uSize) =>
      material('cloth', { color: book.cloth }, {
        uSelf, uFoil: foil, uEnd: end, uGloss: gloss, uShine, uSize,
        tArt: tArt ? { value: tArt } : none,
        uHasArt: { value: tArt ? 1 : 0 },
        uPrint: { value: book.cover && tArt ? 1 : 0 },
        uArt: { value: new THREE.Vector4(...(art ?? [0, 0, 1, 1])) },
      });
    const plain = cloth(null, null, size);
    const printed = book.cover && paperbackArt(book, back.length, studio.renderer);
    const mats = {
      front: own ? cloth(printed ? printed.front : coverArt(book, studio.renderer), [0, 0, 1 / W, 1 / H], size) : plain,
      back: plain,
      spine: cloth(printed ? printed.spine : (book.finish === 'jacket' ? printedSpine : spineArt)(book, back.length, studio.renderer), [0, 0, 1 / back.length, 1 / H], { value: vec(W, H, 0) }),
      pages: material('pages', { color: own ? '#efe6d3' : '#e6dac0', roughness: 0.93 }, { uSelf, uSize: { value: vec(W, H, T) } }),
    };
    if (own && !printed) mats.band = material('plain', { map: headbandTexture(book.foil, book.finish ? '#c9c9c6' : '#f0e7d4'), roughness: 0.6 }, { uSelf });

    const g = new THREE.Group();
    const hold = new THREE.Group(); // origin on the hinge line
    hold.position.x = -W / 2;
    g.add(hold);
    const meshes = [];
    const add = (parent, geo, mat) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      meshes.push(mesh);
      return mesh;
    };
    add(hold, boardGeometry(W, H, true), mats.back).position.z = -T / 2 + BOARD / 2;
    add(hold, back.geometry, mats.spine);
    add(hold, pagesGeometry(W, H, T), mats.pages);
    if (mats.band) for (const s of [1, -1]) add(hold, headbandGeometry(T), mats.band).position.y = s * (H / 2 - SQUARE + 0.004);
    const hinge = new THREE.Group();
    hinge.position.z = T / 2 - BOARD / 2;
    add(hinge, boardGeometry(W, H, false), mats.front);
    hold.add(hinge);
    if (book.ribbon) {
      mats.ribbon = material('plain', { color: '#8d1a20', roughness: 0.42, side: THREE.DoubleSide }, { uSelf });
      add(hold, ribbonGeometry(W, H, 0.5), mats.ribbon);
    }
    scene.add(g);

    // nobody stacks books perfectly square
    const turn = new THREE.Quaternion().setFromAxisAngle(UP, (rand() - 0.5) * (own ? 0.07 : 0.13)).multiply(FLAT);
    const at = vec((rand() - 0.5) * 0.16, y, TOWER_Z + 0.86 - W / 2 - b + (rand() - 0.5) * 0.1);
    if (printed) at.z = Math.max(at.z, TOWER_Z - 0.82 + W / 2); // too deep for the shelf, so it sticks out
    g.position.copy(at);
    g.quaternion.copy(turn);
    // a simple box to feel for with the pointer
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(W + b, H, T), new THREE.MeshBasicMaterial({ visible: false }));
    proxy.position.x = -b / 2;
    g.add(proxy);

    const state = { book, own, group: g, hinge, uSelf, slot, meshes, W, H, T, b, lift: 0, cant: 0, side: index % 2 ? -1 : 1, mats: Object.values(mats), colour: new THREE.Color(book.cloth), shelf: { at, turn }, rest: { at: at.clone(), turn: turn.clone() }, from: null, out: vec(0, 0, 1) };
    proxy.userData.state = state;
    state.proxy = proxy;
    state.ghost = (on) => state.mats.forEach((m) => { m.colorWrite = m.depthWrite = !on; });
    return state;
  });
  const proxies = states.map((s) => s.proxy);
  const still = new THREE.Quaternion();
  const red = new THREE.Color('#a5121a');
  function towerBoxes(standing) {
    const half = standing ? vec(0.53, tower.top / 2, 0.21) : vec(1e-3, 1e-3, 1e-3);
    studio.setBox(0, vec(0, tower.top / 2, TOWER_Z - 1.05), still, half, red);
    studio.setBox(ELSEWHERE + 3, vec(0, standing ? 0.21 : -9, TOWER_Z + 0.1), still, vec(1.75, 0.21, 1.75), red);
    studio.setBox(ELSEWHERE + 2, vec(0, standing ? tower.top + 0.64 : -9, TOWER_Z), still, vec(0.62, 0.62, 0.62), new THREE.Color('#8c3420'));
    studio.around(standing ? 0 : 3, TOWER_Z + (standing ? 0 : 2), standing ? 4.6 : 22, tower.top + 5);
  }
  towerBoxes(true);
  // the round basket is given the square that fits inside it
  const basket = { at: vec(FICUS.x, 1.6, FICUS.z), turn: still, half: vec(1.08, 1.6, 1.08) };
  studio.setBox(ELSEWHERE + 1, basket.at, basket.turn, basket.half, new THREE.Color('#c79c64'));
  for (const it of room.furniture) studio.setBox(it.slot, it.at, it.turn, it.half, it.colour);
  studio.setBox(ELSEWHERE, room.briefcase.at, room.briefcase.turn, room.briefcase.half, new THREE.Color('#6f3d1f'));

  /* The camera: a point it looks at, an angle around it, and a distance. */
  const view = { w: 1, h: 1, over: 0 }; // the window, and how far the picture carries on above and below it
  const cam = { x: 0, y: 9, z: TOWER_Z, az: 0.1, el: 0.03, d: 40 };
  const goal = { ...cam };
  const speed = { x: 0, y: 0, z: 0, az: 0, el: 0, d: 0 }; // per second
  // How firmly the camera is pulled to its goal: in the hand, after a nudge or a flick, on a trip, drifting.
  const [HAND, NUDGE, TRIP, DRIFT] = [70, 10, 6, 1.7];
  let tether = TRIP;
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const aspect = () => view.w / view.h;
  const portrait = () => aspect() < 0.9;
  const fit = (w, h) => Math.max(h / (2 * TAN), w / (2 * TAN * aspect()));
  const FAR = 68; // any farther and it would be in the next room
  // far enough back for the ceiling, the fan and some of the rug
  const home = () => Math.min(FAR, portrait() ? fit(14, 31) : fit(33, 32));
  /** How high to look on a phone, so that the fan hangs clear of the links, and the greeting under it. */
  const upright = () => {
    const seen = 2 * TAN * home();
    const motor = room.fan.at.y + 1.9; // its top, as it appears against the wall behind
    return clamp(motor + seen * (($('.masthead').getBoundingClientRect().bottom + 10) / view.h - 0.5), 12, 13.8);
  };
  const farthest = () => Math.min(FAR, home() * 1.12);

  const VIEWS = {
    room: (standing = mischief.standing) => {
      if (!standing) { // what matters now is on the floor
        const d = Math.min(56, 1.12 * (portrait() ? fit(14, 27) : fit(29, 23.4)));
        return portrait() ? { x: 0.1, y: 9.25, z: 9, az: 0, el: 0.22, d } : { x: 1.4, y: 8.6, z: 4, az: 0.02, el: 0.17, d };
      }
      return { x: portrait() ? 0.2 : -2.4, y: portrait() ? upright() : 12, z: TOWER_Z, az: portrait() ? 0.1 : 0.04, el: 0.035, d: home() };
    },
    shelf: () => {
      if (!mischief.standing) return VIEWS.room();
      const ownFloor = Math.min(...states.filter((s) => s.own).map((s) => s.shelf.at.y)) - 1;
      const h = tower.top + 0.3 - ownFloor;
      return { x: portrait() ? 0.25 : 0.4, y: ownFloor + h / 2, z: TOWER_Z + 0.8, az: 0.2, el: 0.13, d: fit(3.6, h * 1.14) };
    },
    tree: () => ({ x: FICUS.x, y: 9.2, z: FICUS.z, az: 0, el: 0.02, d: fit(10.5, 21) }), // down to where the leaves land
  };
  function limit() {
    goal.d = clamp(goal.d, 4.2, farthest());
    goal.az = clamp(goal.az, -0.95, 0.95);
    goal.el = clamp(goal.el, -0.26, 0.75);
    goal.x = clamp(goal.x, LEFT + 3, RIGHT - 2);
    goal.y = clamp(goal.y, 0.6, CEILING - 1.5);
  }
  /** Moves the camera; slowly when it moves by itself, promptly when somebody asked. */
  function go(to, slowly = false) {
    tether = slowly ? DRIFT : TRIP;
    Object.assign(goal, to);
    limit();
  }
  const show = (name, slowly, standing) => go(VIEWS[name](standing), slowly);
  /** Goes to look at something, unless we are already close to the middle of it. */
  function approach(to, w, h) {
    const there = cam.d < to.d * 1.3 && Math.abs(cam.x - to.x) < w / 2 && Math.abs(cam.y - to.y) < h / 2;
    if (!there) go(to);
    return !there;
  }
  /** Stops the camera where it is, under a hand. */
  function grab() {
    Object.assign(goal, cam);
    for (const key in speed) speed[key] = 0;
    limit();
  }
  /** One step of a spring that never overshoots from rest. It keeps its speed when the goal or the pull changes. */
  function travel(dt, k) {
    const near = cam.d * 0.00012; // a fifth of a pixel
    let moved = false;
    for (const key in speed) {
      const off = cam[key] - goal[key];
      if (!off && !speed[key]) continue;
      moved = true;
      const t = dt / 1000;
      const push = speed[key] + k * off;
      const fade = Math.exp(-k * t);
      const rest = key === 'az' || key === 'el' ? 0.0003 : near;
      cam[key] = goal[key] + (off + push * t) * fade;
      speed[key] = (speed[key] - k * push * t) * fade;
      if (reduceMotion || (Math.abs(cam[key] - goal[key]) < rest && Math.abs(speed[key]) < rest * 20)) {
        cam[key] = goal[key];
        speed[key] = 0;
      }
    }
    return moved;
  }

  function aim() {
    const az = cam.az + lean.x;
    const el = cam.el + lean.y;
    camera.position.set(
      clamp(cam.x + Math.sin(az) * Math.cos(el) * cam.d, LEFT + 0.9, RIGHT - 0.9),
      clamp(cam.y + Math.sin(el) * cam.d, 0.5, CEILING - 1),
      Math.max(2.2, cam.z + Math.cos(az) * Math.cos(el) * cam.d),
    );
    camera.lookAt(cam.x, cam.y, cam.z);
    camera.updateMatrixWorld();
  }

  /** The room was arranged for a wide screen or a tall one. If it has been turned, start again. */
  function rearrange() {
    if (!current && (narrow ? aspect() > 0.98 : aspect() < 0.84)) location.reload();
  }
  let turning = 0;
  function resize() {
    view.w = Math.max(1, stage.clientWidth);
    view.over = screenFill.bleed;
    view.h = Math.max(1, stage.clientHeight - view.over * 2);
    const whole = view.h + view.over * 2;
    camera.aspect = view.w / whole;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((TAN * whole) / view.h)); // the window itself always sees FOV
    clearTimeout(turning);
    turning = setTimeout(rearrange, 400);
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    studio.resize(view.w, whole);
    limit();
    changed = true;
    if (current) {
      hold(current);
      if (reader.isOpen) reader.relayout(...readerRect(current));
    }
  }
  const unitsPerPixel = () => (2 * TAN * cam.d) / view.h;

  /* A book in hand. `progress` runs from where it lay (0) to open on the page
     (1), and can turn around at any moment. */
  const single = () => view.w < 760 || aspect() < 1.05;
  let current = null;
  let progress = 0;
  let wanted = 0;
  let hovered = null;
  const q = new THREE.Quaternion();
  const v = vec();

  function openPose(s) {
    const across = single() ? s.W : s.W * 2;
    const d = Math.max(s.H / (0.77 * 2 * TAN), across / (0.9 * 2 * TAN * aspect()));
    const at = vec(single() ? SQUARE / 2 : s.W / 2, 0.05 * d * TAN, -d - s.T / 2 + BOARD);
    return { at: at.applyQuaternion(camera.quaternion).add(camera.position), turn: camera.quaternion };
  }

  function boxFor(s) {
    if (s.slot < 0) return;
    v.set(-s.b / 2, 0, 0).applyQuaternion(s.group.quaternion).add(s.group.position);
    const k = s === current ? Math.max(0.001, 1 - progress * 2.5) : 1;
    studio.setBox(s.slot, v, s.group.quaternion, vec((s.W + s.b) / 2, s.H / 2, s.T / 2).multiplyScalar(k), s.colour);
  }

  function place(s) {
    s.group.position.copy(s.rest.at).addScaledVector(s.out, s.lift * 0.62);
    s.group.quaternion.copy(s.rest.turn);
    if (s.out.z > 0.5 && s.cant) {
      s.group.position.x += s.cant * 0.38;
      q.setFromAxisAngle(UP, s.cant * 0.14);
      s.group.quaternion.premultiply(q);
    }
    s.group.updateMatrixWorld(true);
    boxFor(s);
  }

  const drawn = vec();
  function hold(s) {
    const pull = smooth(span(progress, 0, 0.42));
    const turn = smooth(span(progress, 0.2, 0.8));
    const lid = smooth(span(progress, 0.56, 1));
    aim();
    const to = openPose(s);
    const start = s.from ?? s.rest;
    drawn.copy(s.rest.at).addScaledVector(s.out, s.W + 0.5);
    s.group.position.copy(start.at).lerp(drawn, pull).lerp(to.at, turn);
    s.group.quaternion.copy(start.turn).slerp(to.turn, turn);
    s.hinge.rotation.y = -Math.PI * lid;
    s.uSelf.value = progress > 0.3 ? -2 : s.slot; // in the hand, nothing stands near it
    s.group.updateMatrixWorld(true);
    boxFor(s);
  }

  function readerRect(s) {
    aim();
    camera.clearViewOffset();
    s.group.updateMatrixWorld(true);
    const isSingle = single();
    const right = s.W - SQUARE - s.W / 2;
    const left = isSingle ? -s.W / 2 : -s.W / 2 - (s.W - SQUARE);
    const top = s.H / 2 - SQUARE;
    const at = (px, py) => {
      v.set(px, py, s.T / 2 - BOARD).applyMatrix4(s.group.matrixWorld).project(camera);
      return [((v.x + 1) / 2) * view.w, ((1 - v.y) / 2) * (view.h + view.over * 2) - view.over];
    };
    const [x0, y0] = at(left, top);
    const [x1, y1] = at(right, -top);
    return [{ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }, isSingle];
  }

  function open(s, walking = false) {
    if (current || mischief.busy) return;
    current = s;
    s.from = { at: s.group.position.clone(), turn: s.group.quaternion.clone() };
    wanted = 1;
    inviting = false;
    setHover(null);
    // stand still while reading: come gently to a stop, or finish the walk to the shelf
    if (!walking) {
      for (const key in speed) goal[key] = cam[key] + speed[key] / NUDGE;
      tether = NUDGE;
      limit();
    }
    for (const mesh of s.meshes) mesh.layers.enable(1);
    remember(s.book);
  }

  function close() {
    if (!current) return;
    if (progress >= 0.8) current.from = null;
    wanted = 0;
    if (reader.isOpen) reader.close();
    remember(null);
  }

  closeBook = close;
  openBook = (id) => {
    const s = states.find((st) => st.book.id === id);
    if (!s || current) return;
    const far = cam.d > 24 && !mischief.busy;
    if (far) show('shelf');
    open(s, far);
  };

  function advance(dt) {
    if (!current || progress === wanted) return;
    const ms = reduceMotion ? 1 : wanted ? 1500 : 1050;
    progress = clamp(progress + (wanted ? 1 : -1) * (dt / ms), 0, 1);
    hold(current);
    changed = reshade = true;
    if (progress !== wanted) return;
    if (wanted) {
      current.lift = current.cant = 0;
      Object.assign(cam, goal); // all but there already
      lean.x = lean.y = 0;
      hold(current);
      reader.open(current.book, ...readerRect(current));
    } else {
      const s = current;
      for (const mesh of s.meshes) mesh.layers.disable(1);
      current = null;
      s.uSelf.value = s.slot;
      if (!s.from) s.lift = s.cant = 0;
      s.from = null;
      place(s);
      rearrange();
    }
  }

  /* ---------- Things that can be knocked over ---------- */
  const mischief = createMischief({
    studio, room, tower, states, place, boxFor, towerBoxes, show, tell, portrait,
    basket: { ...basket, half: vec(1.6, 1.6, 1.6) },
    calm: reduceMotion,
    inHand: () => current,
  });
  let typed = '';
  addEventListener('keydown', (e) => {
    typed = (typed + e.key.toLowerCase()).slice(-6);
    if (typed === 'timber') mischief.timber();
  });
  $('#tidy').addEventListener('click', mischief.tidy);

  /* ---------- Pointer: drag to move, scroll or pinch to zoom, click to open ---------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function cast(x, y) {
    ndc.set((x / view.w) * 2 - 1, 1 - ((y + view.over) / (view.h + view.over * 2)) * 2);
    aim();
    camera.clearViewOffset();
    ray.setFromCamera(ndc, camera);
  }
  const touchable = [...proxies, ...room.touchable];
  /** What is under the pointer: a book, or one of the other things, and which side of its middle. */
  function pick(x, y) {
    cast(x, y);
    const [hit] = ray.intersectObjects(touchable, false);
    if (!hit) return {};
    const { state, thing } = hit.object.userData;
    return { state, thing, side: hit.object.worldToLocal(hit.point).x < 0 ? 1 : -1 };
  }

  /** Is the middle of the tree's crown comfortably on the screen? */
  function crownInView() {
    v.set(FICUS.x, 13.7, FICUS.z).project(camera);
    return Math.abs(v.x) < 0.7 && Math.abs(v.y) * (1 + (view.over * 2) / view.h) < 0.9;
  }

  const SAY = {
    dali: ['The Disintegration of the Persistence of Memory', 'Salvador Dalí, 1952–54'],
    italy: ['Italy', 'Anthony Finley, Philadelphia, 1827'],
    ficus: ['Ficus'],
    briefcase: ['Briefcase'],
    fan: ['Ceiling fan'],
    chair: ['Reading chair'],
    table: ['Espresso'],
    lamp: ['Floor lamp'],
    cactus: ['Market-Price', 'The cactus. Please don’t poke it.'],
  };
  let telling = 0;
  function caption2(title, sub) {
    caption.innerHTML = `<strong>${esc(title)}</strong>${sub ? `<span>${esc(sub)}</span>` : ''}`;
    caption.classList.add('shown');
    document.body.classList.add('captioned');
  }
  function hush() {
    caption.classList.remove('shown');
    document.body.classList.remove('captioned');
  }
  function tell(...words) {
    caption2(...words);
    clearTimeout(telling);
    telling = setTimeout(() => {
      telling = 0;
      hush();
    }, 2600);
  }
  function setHover(s, thing) {
    const key = s ?? thing ?? null;
    if (hovered === key) return;
    hovered = key;
    stage.style.cursor = key ? 'pointer' : 'grab';
    if (telling) return;
    if (s) caption2(s.book.title, s.book.press ? `${s.book.byline} · one of my favorite books ever` : s.own ? s.book.subtitle : `${s.book.byline} · from my shelf at home`);
    else if (thing) caption2(...SAY[thing]);
    else hush();
  }

  const fingers = new Map();
  let drag = null;
  let pinch = null;
  const canvas = studio.renderer.domElement;
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  /** Moves the scene with the hand; sideways also carries you a little way around it. */
  function shift(dx, dy, orbit) {
    tether = NUDGE;
    const u = unitsPerPixel();
    if (orbit) {
      goal.az -= dx * 0.0052;
      goal.el += dy * 0.004;
    } else {
      goal.x -= dx * u * 0.62;
      goal.az -= (dx * u * 0.38) / goal.d + dx * 0.0011;
      goal.y += dy * u;
    }
    limit();
  }
  /** Zooms toward what is under the pointer. */
  function zoom(factor, x = view.w / 2, y = view.h / 2) {
    const was = goal.d;
    goal.d = clamp(goal.d * factor, 4.2, farthest());
    const u = (2 * TAN * (was - goal.d)) / view.h;
    goal.x += (x - view.w / 2) * u;
    goal.y -= (y - view.h / 2) * u;
    tether = NUDGE;
    limit();
  }

  stage.addEventListener('pointerdown', (e) => {
    if (current) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size > 1) {
      if (fingers.size > 2) return;
      if (!drag?.moved) grab();
      pinch = spread();
      if (drag) drag.moved = true;
      return;
    }
    // a finger alone changes nothing: until it moves, this may be a tap
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, orbit: e.button === 2 || e.shiftKey, trail: [] };
  });
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  let hoverEvent = null;
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && !reduceMotion) {
      lean.tx = (e.clientX / view.w - 0.5) * 0.09;
      lean.ty = (e.clientY / view.h - 0.5) * 0.035;
    }
    if (current) return;
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && fingers.size === 2) {
      const now = spread();
      zoom(pinch.d / now.d, now.x, now.y);
      shift(now.x - pinch.x, now.y - pinch.y);
      pinch = now;
    } else if (drag && drag.id === e.pointerId) {
      const slip = e.pointerType === 'mouse' ? 6 : 12; // a fingertip rolls a little as it taps
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > slip) {
        drag.moved = true;
        grab();
        drag.x = e.clientX;
        drag.y = e.clientY;
        stage.setPointerCapture?.(e.pointerId);
        setHover(null);
        stage.style.cursor = 'grabbing';
      }
      if (drag.moved) {
        shift(e.clientX - drag.x, e.clientY - drag.y, drag.orbit);
        drag.trail.push([e.timeStamp, e.clientX, e.clientY]);
        if (drag.trail.length > 5) drag.trail.shift();
        drag.x = e.clientX;
        drag.y = e.clientY;
      }
    } else if (e.pointerType === 'mouse') hoverEvent = e.target === canvas ? e : null;
  });
  const lift = (e) => {
    fingers.delete(e.pointerId);
    if (pinch) {
      pinch = null;
      drag = null; // the finger left behind doesn't carry on dragging
      return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    const { moved, trail, orbit, sx, sy } = drag;
    drag = null;
    stage.style.cursor = 'grab';
    if (current || e.type === 'pointercancel') return;
    if (moved) {
      if (trail.length > 1 && e.timeStamp - trail[trail.length - 1][0] < 50) {
        const [t0, x0, y0] = trail[0];
        const [t1, x1, y1] = trail[trail.length - 1];
        const k = 130 / Math.max(8, t1 - t0); // let a flick carry on
        shift((x1 - x0) * k, (y1 - y0) * k, orbit);
      }
      return;
    }
    if (e.button === 2) return;
    const { state, thing, side } = pick(sx, sy); // where the finger landed, not where it lifted
    if (thing === 'ficus' && !crownInView()) show('tree'); // a tall screen shows only its outermost leaves
    if (state?.own) open(state);
    else if (state || thing === 'tower') {
      const went = approach(VIEWS.shelf(), 3.6, 40);
      if (!went && state && e.pointerType !== 'mouse') tell(state.book.title, `${state.book.byline} · from my shelf at home`);
    } else if (thing && mischief.touch(thing, side)) {
      if (e.pointerType !== 'mouse') tell(...SAY[thing]); // nothing hovers on a touch screen
      const t = room.things.find((it) => it.name === thing);
      approach({ x: t.x, y: t.y, z: t.z ?? 0, az: 0, el: t.el ?? (t.z ? 0.12 : 0), d: fit(t.w * 1.35, t.h * 1.35) }, t.w, t.h);
    }
  };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  stage.addEventListener(
    'wheel',
    (e) => {
      if (current) return;
      e.preventDefault();
      const px = e.deltaY * (e.deltaMode ? 24 : 1);
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) shift(-e.deltaX, 0);
      else zoom(Math.exp(clamp(px, -160, 160) * (e.ctrlKey ? 0.009 : 0.0016)), e.clientX, e.clientY);
    },
    { passive: false },
  );
  stage.addEventListener('pointerleave', () => {
    hoverEvent = null;
    setHover(null);
  });

  addEventListener('keydown', (e) => {
    if (current) return void readingKeys(e);
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const step = 0.16 * view.h;
    const moves = { ArrowRight: [-step, 0], ArrowLeft: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (moves[e.key]) shift(...moves[e.key]);
    else if (e.key === '+' || e.key === '=') zoom(0.78);
    else if (e.key === '-') zoom(1.28);
    else if (e.key === 'Escape') show('room');
  });
  $('#zoom-in').addEventListener('click', () => zoom(0.68));
  $('#zoom-out').addEventListener('click', () => zoom(1.47));

  /* ---------- An invitation ----------
     Once the room has faded in, the books slide out one after another and back
     with a slight turn so the silhouette shifts even from across the room. One
     stays half drawn and angled toward the light until a book is opened. */
  const mine = states.filter((s) => s.own).reverse(); // top of the shelf first
  const offered = mine.find((s) => s.book.id === 'agents') ?? mine[0];
  let inviting = true;
  let stirAt = 0;
  let stirring = 0;
  const arrive = performance.now();
  function nudge(s, now) {
    if (!inviting) return [0, 0];
    const turn = 1750 + mine.indexOf(s) * 95;
    if (s === offered && (reduceMotion || now - arrive > turn + 220)) return [1.45, 1.15];
    if (reduceMotion || !s.own) return [0, 0];
    if (now - arrive > turn && now - arrive < turn + 420) return [1.1, s.side * 0.72];
    return stirAt && s === mine[stirring] && now - stirAt < 1000 ? [1, s.side * 0.75] : [0, 0];
  }
  function invite(now) {
    if (!inviting || reduceMotion || hovered || drag || now - arrive < 5500 || now - stirAt < 5000) return;
    stirAt = now;
    do stirring = (stirring + 5) % mine.length;
    while (mine[stirring] === offered && mine.length > 1);
  }

  /* ---------- Loop ---------- */
  const glass = createGlass(studio, stage, [$('.links'), $('.controls'), $('#tidy')]);
  const chase = (from, to, k, rest) => (Math.abs(to - from) < rest ? to : from + (to - from) * k);
  let before = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(50, now - before);
    before = now;
    // here rather than when it happens, so that a picture is drawn before the empty canvas is seen
    if (stage.clientWidth !== view.w || stage.clientHeight !== view.h + view.over * 2 || screenFill.bleed !== view.over) resize();

    if (hoverEvent && !drag && !mischief.busy) {
      const { state, thing } = pick(hoverEvent.clientX, hoverEvent.clientY);
      setHover(state ?? null, thing === 'tower' ? null : thing);
      hoverEvent = null;
    }
    if (!current || progress < 1) {
      if (travel(dt, drag?.moved || pinch ? HAND : tether)) changed = true;
      const [tx, ty] = current ? [0, 0] : [lean.tx, lean.ty];
      if (lean.x !== tx || lean.y !== ty) {
        const l = 1 - Math.exp(-dt / 160);
        lean.x = chase(lean.x, tx, l, 0.0003);
        lean.y = chase(lean.y, ty, l, 0.0003);
        changed = true;
      }
    }
    advance(dt);
    if (mischief.step(dt)) changed = reshade = true;
    invite(now);
    for (const s of states) {
      const [nLift, nCant] = nudge(s, now);
      const toLift = s === hovered ? Math.max(1, nLift + 0.2) : nLift;
      const toCant = s === hovered ? (inviting && s === offered ? 1.25 : s.side * 0.45) : nCant;
      if (s === current || (s.lift === toLift && s.cant === toCant) || mischief.busy) continue;
      const k = reduceMotion ? 1 : 1 - Math.exp(-dt / (s === hovered ? 85 : 170));
      s.lift = chase(s.lift, toLift, k, 0.002);
      s.cant = chase(s.cant, toCant, k, 0.002);
      place(s);
      changed = reshade = true;
    }

    // the fan slows down for somebody reading, and stops while the book is open
    const turning = !reduceMotion && progress < 1;
    if (turning) room.fan.turn((dt / 1000) * (1 - smooth(progress)));

    if (changed) {
      aim();
      camera.clearViewOffset();
    }
    studio.render(now, changed, { reshade, turning, glass: glass.step(), hero: current, open: smooth(span(progress, 0.1, 0.8)) });
    changed = reshade = false;
  }

  states.forEach(place);
  resize();
  const asked = new URLSearchParams(location.search).get('view');
  show(asked === 'shelf' ? 'shelf' : 'room');
  Object.assign(cam, goal);
  if (!asked && !reduceMotion && !location.hash) {
    // start a step back and to one side, then settle
    Object.assign(cam, { az: goal.az - 0.3, el: goal.el + 0.06, d: farthest() });
    tether = DRIFT;
  }
  window.shelfSettled = studio.settled; // lets a screenshot wait for a finished picture
  requestAnimationFrame((now) => {
    tick(now);
    arrived();
  });

  setTimeout(fromHash, 400);
}

let closeBook = () => {};
document.addEventListener('touchstart', () => {}, { passive: true }); // Safari shows :active only to pages that listen
main().catch((err) => {
  arrived(); // nothing more is coming, so don't say it's loading
  throw err;
});
