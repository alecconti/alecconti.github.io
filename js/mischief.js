// For anyone who can't keep their hands to themselves. Poke the cactus and
// sooner or later the whole shelf goes over. Pictures swing on their nails,
// then drop. The ficus sheds leaves, and whoever was asleep in it. One thing
// sets off another, and "Tidy up" undoes all of it.
import * as THREE from './vendor/three.module.min.js';
import { FICUS, TOWER_Z } from './room.js';

const P = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const pose = (o) => ({ at: o.position.clone(), turn: o.quaternion.clone() });
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const any = (a, b) => a + (b - a) * Math.random();
const Z = P(0, 0, 1);

const FORGOTTEN = 12000; // ms until a poke no longer counts toward the next
const LAST_WORDS = { dali: 'It was disintegrating anyway.', italy: 'Arrivederci.' };

/**
 * states: the books. calm: somebody would rather things didn't move about.
 * basket: a box the size of the one under the tree.
 */
export function createMischief({ studio, room, tower, states, basket, calm, portrait, inHand, place, boxFor, towerBoxes, show, tell }) {
  const { cactus, ficus, bird, pictures, briefcase, furniture } = room;
  const heart = P(FICUS.x, 13.2, FICUS.z); // where the bird sleeps
  let clock = 0; // ms since the visitor arrived
  let standing = true; // the shelf
  let engine = null; // on its way since the first poke
  let world = null;
  let falling = false;
  let landed = true;
  let thud = false; // the shelf is on its way down but hasn't hit the floor
  let sway = null;
  let tidying = null;
  let shakes = 0;

  /* ---------- What can come loose ---------- */
  const parts = [
    ...states.map((s) => ({
      object: s.group,
      home: s.shelf,
      mass: 0.25 + s.W * s.H * s.T * 0.5,
      boxes: [{ half: P(s.W / 2, s.H / 2, s.T / 2) }],
      held: () => s === inHand(),
      moved() {
        s.rest.at.copy(s.group.position);
        s.rest.turn.copy(s.group.quaternion);
        s.out.set(0, 1, 0);
        s.lift = s.cant = 0;
        boxFor(s);
      },
    })),
    { object: cactus, home: pose(cactus), mass: 1.4, boxes: [{ at: P(0, 1.1, 0), half: P(0.72, 1.1, 0.72) }] },
    {
      object: tower.group,
      home: pose(tower.group),
      mass: 9,
      centre: P(0, tower.top * 0.46, TOWER_Z),
      boxes: [
        { at: P(0, 0.215, TOWER_Z + 0.1), half: P(1.7, 0.2, 1.66) },
        { at: P(0, tower.top / 2 + 0.1, TOWER_Z - 1.05), half: P(0.53, tower.top / 2 - 0.2, 0.2) },
        ...tower.plates.map((y) => ({ at: P(0, y - 0.03, TOWER_Z - 0.05), half: P(1.03, 0.03, 0.87) })),
      ],
    },
  ];
  for (const p of pictures) {
    Object.assign(p, {
      mass: 1.6,
      boxes: [{ at: p.middle, half: p.half }],
      angle: 0,
      spin: 0,
      pace: Math.sqrt(147 / (p.half.y * 2)), // how fast something that tall swings from its top edge
      crooked: false,
      down: false,
      moved: () => studio.setBox(p.slot, p.middle.clone().applyQuaternion(p.object.quaternion).add(p.object.position), p.object.quaternion, p.half, p.colour),
    });
  }

  // the briefcase bulges, and its buckles stand out further still; whatever leans on it rests on those
  const BUCKLES = 0.26;
  const padded = {
    at: P(0, 0, BUCKLES / 2).applyQuaternion(briefcase.turn).add(briefcase.at),
    turn: briefcase.turn,
    half: P(0, 0, BUCKLES / 2).add(briefcase.half),
  };

  const start = () =>
    (engine ??= import('./physics.js')
      .then(({ createPhysics }) => createPhysics({ solid: [padded, basket, ...furniture], loose: [...parts, ...pictures], hit }))
      .then((made) => (world = made))
      .catch(() => (engine = null))); // it never arrived, so everything stays put

  const pokes = {};
  /** How many times this has been poked lately, counting now. */
  function count(name) {
    const p = pokes[name];
    pokes[name] = { n: p && clock - p.at < FORGOTTEN ? p.n + 1 : 1, at: clock };
    return pokes[name].n;
  }

  /** Something has just been let go. */
  function release(items, push) {
    world.free(items, push);
    falling = true;
    if (calm) while (world.step(100)); // straight to how it ends up
    showMess();
  }
  const messy = () => !standing || ficus.bare() || pictures.some((p) => p.down || p.crooked);
  const showMess = () => document.body.classList.toggle('messy', messy());

  /* ---------- The shelf ---------- */
  function pokeCactus() {
    if (!standing || tidying) return;
    start();
    const n = count('cactus');
    if (n > 2) {
      timber();
      return;
    }
    sway = { start: clock, size: n === 1 ? 0.012 : 0.034 };
    tell(n === 1 ? 'It wobbles.' : 'Careful. It really is top-heavy.');
  }

  async function timber() {
    if (!(await start()) || !standing || tidying || inHand()) return;
    if (sway) setSway(0);
    sway = null;
    standing = landed = false;
    thud = !calm;
    towerBoxes(false);
    show('room', true); // step back from it
    // One good shove at the top: it swings over the corner of its foot and comes down
    // across the rug, on its side. (A little less or more, and it lands on its face.)
    // On a tall screen it falls toward you, where there is room.
    const [way, speed, twist] = portrait() ? [1.24, 1.62, 0.1] : [0.73, 1.99, -0.15];
    const spin = P(speed * Math.sin(way), twist, -speed * Math.cos(way));
    const foot = P(1.76 * Math.cos(way), 0, TOWER_Z + 0.1 + 1.76 * Math.sin(way));
    release(parts, (at) => {
      const v = P().crossVectors(spin, P().copy(at).sub(foot));
      v.y = Math.max(-1, v.y);
      return { v, w: spin };
    });
  }

  /** It lands, and the rest of the room feels it. */
  function hit(it, speed) {
    if (!thud || it.object !== tower.group || speed < 14) return;
    thud = false;
    for (const p of pictures) {
      if (p.down) continue;
      p.spin += any(0.07, 0.12) * p.pace * (Math.random() < 0.5 ? -1 : 1);
      p.crooked = true;
    }
    ficus.shake(0.22);
    ficus.drop(8, 0.4);
    startle();
  }

  const tilt = new THREE.Quaternion();
  const axis = P(0.15, 0, -1).normalize();
  function setSway(angle) {
    tilt.setFromAxisAngle(axis, angle);
    for (const { object, home } of parts) {
      object.position.copy(home.at).applyQuaternion(tilt);
      object.quaternion.copy(tilt).multiply(home.turn);
    }
  }

  /* ---------- Pictures ---------- */
  function setAngle(p) {
    p.object.quaternion.setFromAxisAngle(Z, p.angle);
    p.object.position.copy(p.nail).applyQuaternion(p.object.quaternion).negate().add(p.nail).add(p.home.at);
  }

  /** side: 1 pushes it to the right, -1 to the left. */
  async function pokePicture(p, side) {
    if (p.down || tidying) return false;
    start();
    const n = count(p.name);
    if (bird.spot === p.perch) startle();
    if (n < 3) {
      p.crooked = n > 1;
      if (calm) p.angle = side * 0.03 * (n - 1);
      else p.spin += side * (n === 1 ? 0.05 : 0.2) * p.pace;
      if (calm) setAngle(p);
      if (n > 1) tell('Now it’s crooked.');
      showMess();
      return;
    }
    if (!(await start()) || p.down || tidying) return;
    p.down = true;
    pokes[p.name] = null;
    show('room');
    tell(LAST_WORDS[p.name]);
    // its foot kicks out from the wall, so that it slides down and stays leaning there, face
    // out. (Much less or more, and it comes to rest on its face, showing only brown paper.)
    release([p], () => ({ v: P(side * 0.8, 0, 2.2), w: P(-2, 0, THREE.MathUtils.clamp(p.spin * 0.55 + side * 0.2, -1.2, 1.2)) }));
    p.spin = 0;
  }

  /** On its nail it is a pendulum, until friction stops it a little short of level. */
  function swing(p, seconds) {
    if (p.down || !p.spin) return false;
    for (let left = seconds; left > 0 && p.spin; left -= 0.008) {
      const h = Math.min(left, 0.008);
      const was = p.spin;
      p.spin += (-p.pace * p.pace * p.angle - 1.5 * p.spin) * h;
      p.angle += p.spin * h;
      if (was * p.spin <= 0 && Math.abs(p.angle) < 0.024) p.spin = 0;
    }
    setAngle(p);
    return true;
  }

  /* ---------- The tree, and who lives in it ---------- */
  function shakeTree() {
    if (tidying) return;
    shakes++;
    if (!calm) ficus.shake(shakes > 1 ? 0.8 : 0.55);
    ficus.drop(Math.round(any(10, 15)));
    if (calm) ficus.step(10); // they are simply on the floor
    if (shakes > 1 && !bird.object.visible) {
      startle();
      tell('Oh. Somebody lives in there.');
    }
    showMess();
  }

  /** Off to the best place that is still where it was, other than this one. */
  function startle() {
    if (bird.flying) return;
    shakes = 0;
    const [dali, italy] = pictures;
    const free = [italy, dali].filter((p) => !p.down).map((p) => p.perch).concat(briefcase.perch).filter((perch) => perch !== bird.spot);
    bird.fly(bird.object.visible ? bird.object.position : heart, free[0], heart);
  }
  const goHome = () => bird.fly(bird.object.position, null, heart);

  /* ---------- Putting it all back ---------- */
  function tidy() {
    if (tidying || inHand()) return;
    const items = [];
    const back = (it, wait) => items.push({ it, wait, from: pose(it.object) });
    if (!standing) {
      parts.forEach((it, i) => back(it, it.object === tower.group ? 0 : it.object === cactus ? 1500 : 520 + (i % states.length) * 32));
      show('room', true, true);
    }
    pictures.forEach((p, i) => {
      if (p.down || p.angle) back(p, 150 + i * 220);
      studio.clearBox(p.slot);
    });
    falling = thud = false;
    landed = true;
    sway = null;
    ficus.regrow();
    if (calm) ficus.step(10);
    if (bird.perch) goHome();
    for (const name of Object.keys(pokes)) pokes[name] = null;
    tidying = { start: clock, items };
    document.body.classList.remove('messy');
  }

  function tidyStep() {
    let done = true;
    for (const { it, wait, from } of tidying.items) {
      const k = smooth(THREE.MathUtils.clamp((clock - tidying.start - (calm ? 0 : wait)) / (calm ? 1 : 900), 0, 1));
      if (k < 1) done = false;
      it.object.position.lerpVectors(from.at, it.home.at, k);
      it.object.quaternion.copy(from.turn).slerp(it.home.turn, k);
      if (it.object === tower.group) continue;
      const up = Math.sin(k * Math.PI);
      it.object.position.z += up * 2.6;
      it.object.position.y += up * 1.2;
    }
    if (!standing) states.forEach(boxFor);
    if (!done) return;
    for (const { it } of tidying.items) world?.hold(it);
    tidying = null;
    for (const p of pictures) Object.assign(p, { angle: 0, spin: 0, crooked: false, down: false });
    if (standing) return;
    standing = true;
    towerBoxes(true);
    for (const s of states) {
      s.rest.at.copy(s.shelf.at);
      s.rest.turn.copy(s.shelf.turn);
      s.out.set(0, 0, 1);
      place(s);
    }
  }

  return {
    timber,
    tidy,
    get standing() { return standing; },
    /** The books are not where a hand could take one. */
    get busy() { return !landed || !!tidying || !!sway; },

    /** Somebody touched a thing, `side` of its middle. True if it's worth a closer look. */
    touch(thing, side) {
      if (thing === 'cactus') pokeCactus();
      else if (thing === 'ficus') shakeTree();
      else if (['briefcase', 'fan', 'chair', 'table', 'lamp'].includes(thing)) return true;
      else {
        const p = pictures.find((it) => it.name === thing);
        if (p) {
          pokePicture(p, side);
          return pokes[thing]?.n === 1;
        }
      }
      return false;
    },

    /** Moves everything on by dt milliseconds; true if anything did move. */
    step(dt) {
      clock += dt;
      let moved = false;
      if (falling) {
        moved = true;
        falling = world.step(dt);
        if (!falling && !landed) {
          landed = true;
          tell('Well. The books still open.');
        }
      }
      if (tidying) {
        moved = true;
        tidyStep();
      }
      if (sway) {
        moved = true;
        const t = (clock - sway.start) / 1000;
        if (t > 1.9) sway = null;
        setSway(sway ? sway.size * Math.sin(t * 9) * Math.exp(-t * 2.4) : 0);
      }
      const seconds = dt / 1000;
      for (const p of pictures) if (swing(p, seconds)) moved = true;
      if (ficus.step(seconds)) moved = true;
      if (!(bird.perch && inHand()) && bird.step(seconds)) moved = true; // it sits still while somebody reads
      if (bird.perch && bird.restless && !inHand()) goHome();
      return moved;
    },
  };
}
