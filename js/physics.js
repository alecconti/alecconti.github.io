// Whatever comes loose falls in one small world, so a picture can land on the
// briefcase and a book can roll into a picture. The engine is only fetched
// once somebody starts poking.
import * as THREE from './vendor/three.module.min.js';
import { LEFT, RIGHT, RUG, SKIRTING } from './room.js';

const STEP = 1 / 120;
const LONGEST = 7000; // ms after which everything has had its chance to settle
const NOWHERE = new THREE.Vector3();

/**
 * solid: [{ at, turn, half }], boxes that stay put whatever hits them.
 * loose: [{ object, mass, centre, boxes: [{ at, half }], moved, held }], things held in
 *   place until freed; the centre of mass and the boxes are in the object's own space.
 *   While held() says somebody has it in their hands, the object is left alone.
 * hit(item, speed): something landed.
 */
export async function createPhysics({ solid, loose, hit }) {
  const C = await import('./vendor/cannon-es.min.js');
  const size = (v) => new C.Vec3(v.x, v.y, v.z);
  const world = new C.World({ gravity: new C.Vec3(0, -98, 0), allowSleep: true });
  world.broadphase = new C.SAPBroadphase(world);
  world.solver.iterations = 18;
  world.defaultContactMaterial.friction = 0.42;
  world.defaultContactMaterial.restitution = 0.06;
  world.defaultContactMaterial.contactEquationStiffness = 5e7;

  // nothing may start out touching a wall, or a shove goes into the wall instead
  for (const [x, rx, ry] of [[0, -Math.PI / 2, 0], [0, 0, 0], [LEFT, 0, Math.PI / 2], [RIGHT, 0, -Math.PI / 2]]) {
    const b = new C.Body({ mass: 0, shape: new C.Plane(), position: new C.Vec3(x, 0, 0) });
    b.quaternion.setFromEuler(rx, ry, 0);
    world.addBody(b);
  }
  const upright = new THREE.Quaternion();
  const block = (x0, x1, y0, y1, z0, z1) => ({
    at: new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
    half: new THREE.Vector3((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2),
    turn: upright,
  });
  const rug = block(RUG.x0, RUG.x1, -2, RUG.pile, RUG.z0, RUG.z1); // things land on its pile, not under it
  const skirting = block(LEFT, RIGHT, -1, SKIRTING.h, -1, 0.17);
  for (const { at, turn, half } of [rug, skirting, ...solid]) {
    const b = new C.Body({ mass: 0, shape: new C.Box(size(half)) });
    b.position.copy(at);
    b.quaternion.copy(turn);
    world.addBody(b);
  }

  const bodies = new Map();
  const v = new THREE.Vector3();
  /** Puts the body where its object is, and keeps it there. */
  function hold(it) {
    const b = bodies.get(it);
    b.type = C.Body.KINEMATIC;
    b.velocity.setZero();
    b.angularVelocity.setZero();
    b.quaternion.copy(it.object.quaternion);
    b.position.copy(v.copy(it.centre ?? NOWHERE).applyQuaternion(it.object.quaternion).add(it.object.position));
    b.updateInertiaWorld(true);
    b.aabbNeedsUpdate = true;
  }
  for (const it of loose) {
    const b = new C.Body({ mass: it.mass, linearDamping: 0.06, angularDamping: 0.12, sleepSpeedLimit: 0.9, sleepTimeLimit: 0.35 });
    for (const { at = NOWHERE, half } of it.boxes) b.addShape(new C.Box(size(half)), size(v.copy(at).sub(it.centre ?? NOWHERE)));
    b.addEventListener('collide', (e) => hit(it, Math.abs(e.contact.getImpactVelocityAlongNormal())));
    world.addBody(b);
    bodies.set(it, b);
    hold(it);
  }

  let left = 0;
  return {
    hold,
    /** Lets go of some things, each with a push: shove(where) gives { v, w }, its speed and spin. */
    free(items, shove) {
      for (const it of items) {
        const b = bodies.get(it);
        hold(it);
        b.type = C.Body.DYNAMIC;
        const push = shove(b.position);
        b.velocity.copy(push.v);
        b.angularVelocity.copy(push.w);
        b.wakeUp();
      }
      left = LONGEST;
    },
    /** Moves everything on by dt milliseconds; false once it has all come to rest. */
    step(dt) {
      const n = Math.max(1, Math.round(dt / 1000 / STEP));
      for (let i = 0; i < n; i++) world.step(STEP);
      left -= dt;
      let awake = false;
      for (const [it, b] of bodies) {
        if (b.type !== C.Body.DYNAMIC || b.sleepState === C.Body.SLEEPING) continue;
        if (it.held?.()) continue;
        it.object.quaternion.copy(b.quaternion);
        it.object.position.copy(b.position).sub(v.copy(it.centre ?? NOWHERE).applyQuaternion(it.object.quaternion));
        it.moved?.();
        if (left < 0) b.sleep();
        else awake = true;
      }
      return awake;
    },
  };
}
