// Knocking the bookshelf over. The physics engine is only fetched when
// somebody pushes hard enough.
import * as THREE from './vendor/three.module.min.js';
import { LEFT, RIGHT, RUG, TOWER_Z } from './room.js';

/**
 * pieces: [{ object, half: Vector3, mass }], tower: { group, top, plates },
 * solid: [{ at, turn, half }], the things that stay where they are,
 * way: where it falls, from 0 (along the wall, to the right) to a quarter turn (at you).
 */
export async function topple(pieces, tower, solid, way) {
  const C = await import('./vendor/cannon-es.min.js');
  const world = new C.World({ gravity: new C.Vec3(0, -98, 0), allowSleep: true });
  world.broadphase = new C.SAPBroadphase(world);
  world.solver.iterations = 18;
  world.defaultContactMaterial.friction = 0.42;
  world.defaultContactMaterial.restitution = 0.06;
  world.defaultContactMaterial.contactEquationStiffness = 5e7;

  const plane = (x, y, z, rx, ry) => {
    const b = new C.Body({ mass: 0, shape: new C.Plane(), position: new C.Vec3(x, y, z) });
    b.quaternion.setFromEuler(rx, ry, 0);
    world.addBody(b);
  };
  // nothing may start out touching a wall, or the shove goes into the wall instead
  plane(0, 0, 0, -Math.PI / 2, 0);
  plane(0, 0, 0, 0, 0);
  plane(LEFT, 0, 0, 0, Math.PI / 2);
  plane(RIGHT, 0, 0, 0, -Math.PI / 2);
  // books land on the pile of the rug, not under it
  const rug = { at: new THREE.Vector3((RUG.x0 + RUG.x1) / 2, -0.82, (RUG.z0 + 0.5 + RUG.z1) / 2), turn: new THREE.Quaternion(), half: new THREE.Vector3((RUG.x1 - RUG.x0) / 2, 1, (RUG.z1 - RUG.z0 - 0.5) / 2) };
  for (const { at, turn, half } of [rug, ...solid]) {
    const b = new C.Body({ mass: 0, shape: new C.Box(new C.Vec3(half.x, half.y, half.z)) });
    b.position.copy(at);
    b.quaternion.copy(turn);
    world.addBody(b);
  }

  const damping = { linearDamping: 0.06, angularDamping: 0.12, sleepSpeedLimit: 0.9, sleepTimeLimit: 0.35 };
  const bodies = pieces.map(({ object, half, mass, lift = 0 }) => {
    const b = new C.Body({ mass, ...damping });
    b.addShape(new C.Box(new C.Vec3(half.x, half.y, half.z)), new C.Vec3(0, lift, 0));
    b.position.copy(object.position);
    b.quaternion.copy(object.quaternion);
    world.addBody(b);
    return b;
  });
  const mid = tower.top * 0.46;
  const frame = new C.Body({ mass: 9, position: new C.Vec3(0, mid, TOWER_Z), ...damping });
  const part = (x, y, z, dx, dy, dz) => frame.addShape(new C.Box(new C.Vec3(x, y, z)), new C.Vec3(dx, dy - mid, dz));
  part(1.72, 0.2, 1.72, 0, 0.215, 0.1);
  part(0.53, tower.top / 2 - 0.2, 0.2, 0, tower.top / 2 + 0.1, -1.05);
  for (const y of tower.plates) part(1.03, 0.03, 0.87, 0, y - 0.03, -0.05);
  world.addBody(frame);

  // One good shove at the top: it swings about the edge of its foot and comes
  // down across the rug.
  const spin = new C.Vec3(1.62 * Math.sin(way), 0.1, -1.62 * Math.cos(way));
  const foot = new C.Vec3(1.76 * Math.cos(way), 0, TOWER_Z + 0.1 + 1.76 * Math.sin(way));
  for (const b of [...bodies, frame]) {
    b.velocity = spin.cross(b.position.vsub(foot));
    b.velocity.y = Math.max(-1, b.velocity.y);
    b.angularVelocity.copy(spin);
  }

  const offset = new THREE.Vector3(0, -mid, -TOWER_Z);
  let elapsed = 0;
  return {
    /** Moves everything on by dt milliseconds; false once it has all come to rest. */
    step(dt) {
      const n = Math.max(1, Math.round(dt / 8.33));
      for (let i = 0; i < n; i++) world.step(1 / 120);
      elapsed += n * 8.33;
      bodies.forEach((b, i) => {
        pieces[i].object.position.copy(b.position);
        pieces[i].object.quaternion.copy(b.quaternion);
      });
      tower.group.quaternion.copy(frame.quaternion);
      tower.group.position.copy(offset).applyQuaternion(tower.group.quaternion).add(frame.position);
      return elapsed < 7000 && [...bodies, frame].some((b) => b.sleepState !== C.Body.SLEEPING);
    },
  };
}
