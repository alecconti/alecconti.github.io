// The ceiling fan: five black blades on brass arms, never in a hurry. It has a
// layer of its own, because it keeps turning after the rest of the room has
// settled (see drawFan in studio.js).
import * as THREE from './vendor/three.module.min.js';
import { bend, plankGeometry, turnedGeometry } from './geometry.js';
import { FAN_LAYER } from './studio.js';

const BLADES = 5;
const REACH = 6.5; // from the middle to the tip of a blade
const PACE = 1.55; // radians a second, about fifteen turns a minute
const PITCH = 0.2;

/** A blade lying along x: narrow at the arm, wider toward a rounded tip. */
function bladeGeometry() {
  const [from, r] = [1.75, 0.34];
  const [near, far] = [0.5, 0.74];
  const s = new THREE.Shape();
  s.moveTo(from, -near + 0.12);
  s.quadraticCurveTo(from, -near, from + 0.12, -near);
  s.lineTo(REACH - r, -far);
  s.quadraticCurveTo(REACH, -far, REACH, -far + r);
  s.lineTo(REACH, far - r);
  s.quadraticCurveTo(REACH, far, REACH - r, far);
  s.lineTo(from + 0.12, near);
  s.quadraticCurveTo(from, near, from, near - 0.12);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 8 });
  return g.translate(0, 0, -0.02).rotateX(Math.PI / 2);
}

/** drop: how far the blades hang below the ceiling. */
export function buildFan({ put, material, studio, scene }, x, ceiling, z, drop) {
  const g = new THREE.Group();
  g.position.set(x, ceiling, z);
  const own = { uSelf: { value: -2 }, uLift: { value: 1 } }; // nothing stands near it, and the floor lights it from below
  const black = material('plain', { color: '#1a1613', roughness: 0.46 }, own);
  const brass = material('plain', { color: '#ae8a55', metalness: 1, roughness: 0.27 }, own);

  put(turnedGeometry([[0, -0.62], [0.2, -0.62], [0.2, -0.62], [0.24, -0.52], ...bend(0.3, -0.06, 0.5, -0.9, 0, 10), [0.8, 0]]), brass, 0, 0, 0, g);
  put(new THREE.CylinderGeometry(0.11, 0.11, drop, 20), brass, 0, -drop / 2, 0, g);
  // the motor, with a band of brass round it
  put(turnedGeometry([[0.14, 0.75], [0.3, 0.72], [0.34, 0.6], [0.34, 0.6], [0.95, 0.5], ...bend(0.95, 0.34, 0.16, 1, 0, 6), [1.11, 0.2]]), black, 0, -drop, 0, g).material.side = THREE.DoubleSide;
  put(turnedGeometry([[1.13, 0.05], [1.15, 0.07], [1.15, 0.19], [1.13, 0.21]]), brass, 0, -drop, 0, g);

  const rotor = new THREE.Group();
  rotor.position.y = -drop;
  rotor.rotation.y = 0.35;
  g.add(rotor);
  put(turnedGeometry([[0, -0.42], [0.55, -0.4], ...bend(0.72, -0.18, 0.3, -0.95, 0, 8), [1.1, 0.04]]), black, 0, 0, 0, rotor);
  put(turnedGeometry([[0, -0.78], [0.1, -0.77], [0.16, -0.7], [0.12, -0.6], [0.12, -0.6], [0.4, -0.5], [0.44, -0.41]]), brass, 0, 0, 0, rotor);
  const blade = bladeGeometry();
  const arm = plankGeometry(1.5, 0.3, 0.06, 0.02);
  const yoke = plankGeometry(0.42, 0.78, 0.05, 0.02);
  const inlay = plankGeometry(3.5, 0.055, 0.02, 0.005);
  for (let i = 0; i < BLADES; i++) {
    const spoke = new THREE.Group();
    spoke.rotation.y = (i / BLADES) * Math.PI * 2;
    rotor.add(spoke);
    put(arm, brass, 1.55, -0.05, 0, spoke);
    const pitched = new THREE.Group();
    pitched.rotation.x = PITCH;
    spoke.add(pitched);
    put(blade, black, 0, 0, 0, pitched);
    put(yoke, brass, 2.1, -0.045, 0, pitched);
    put(inlay, brass, 4.3, -0.045, 0, pitched); // a line of brass let into the underside
  }

  g.traverse((o) => {
    o.castShadow = o.receiveShadow = false; // the sun comes in lower than this
    o.layers.set(FAN_LAYER);
  });
  scene.add(g);
  studio.fan.box = new THREE.Box3(
    new THREE.Vector3(x - REACH - 0.1, ceiling - drop - 0.85, z - REACH - 0.1),
    new THREE.Vector3(x + REACH + 0.1, ceiling, z + REACH + 0.1),
  );
  return {
    at: { x, y: ceiling - drop, z },
    reach: REACH,
    /** Carries it on for some seconds. */
    turn(seconds) {
      rotor.rotation.y = (rotor.rotation.y + seconds * PACE) % (Math.PI * 2);
    },
  };
}
