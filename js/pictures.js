// What hangs on the wall, and the note on the cactus.
import * as THREE from './vendor/three.module.min.js';
import { plankGeometry } from './geometry.js';

function sheet(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function texture(source) {
  const t = source instanceof THREE.Texture ? source : new THREE.CanvasTexture(source);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function noteLabel(text) {
  const [c, x] = sheet(512, 196);
  x.fillStyle = '#e9e2b4';
  x.fillRect(0, 0, 512, 196);
  x.fillStyle = '#2a2a33';
  x.font = '400 62px "Bradley Hand", "Segoe Print", "Marker Felt", "Comic Sans MS", cursive';
  x.textAlign = 'center';
  x.translate(256, 116);
  x.rotate(-0.03);
  x.fillText(text, 0, 0, 440);
  return texture(c);
}

export function greeting(text, sub) {
  const [c, x] = sheet(2048, sub ? 650 : 420);
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  let size = 380;
  do x.font = `400 ${(size -= 4)}px "Newsreader", "Iowan Old Style", Georgia, serif`;
  while (x.measureText(text).width > 1990);
  x.fillText(text, 1024, 300);
  if (sub) {
    x.fillStyle = '#eaeaea';
    let subSize = 172;
    do x.font = `italic 400 ${(subSize -= 2)}px "Newsreader", "Iowan Old Style", Georgia, serif`;
    while (x.measureText(sub).width > 1820);
    x.fillText(sub, 1024, 535);
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return { texture: t, aspect: c.width / c.height };
}

/** A picture from img/, on a plain sheet until it arrives. */
export function picture(file, aspect, ready) {
  const [c, x] = sheet(8, 8);
  x.fillStyle = '#c9bfa8';
  x.fillRect(0, 0, 8, 8);
  const t = texture(c);
  const image = new Image();
  image.onload = () => {
    t.dispose();
    t.image = image;
    t.needsUpdate = true;
    ready();
  };
  image.src = `img/${file}`;
  return { texture: t, aspect };
}

/**
 * Hangs a picture `width` wide with its middle at (x, y). `mat` is the border
 * inside the frame; a canvas stands off its mount, a print lies flat behind it.
 * `slot` is its box in the studio's list, for when it is no longer on the wall.
 */
export function hang({ put, material, scene }, name, { texture, aspect }, width, x, y, { frame, frameWidth: f, mat, mount, canvas = 0, tint, slot }) {
  const g = new THREE.Group();
  const uSelf = { value: slot };
  const height = width / aspect;
  const W = width + mat * 2;
  const H = height + mat * 2;
  const wood = material('bark', { color: frame, roughness: 0.42 }, { uSelf });
  const bar = (len, bx, by, turn) => put(plankGeometry(len, f, 0.24, 0.02), wood, bx, by, 0.26, g).rotation.set(Math.PI / 2, turn, 0);
  for (const s of [-1, 1]) {
    bar(W + f * 2, 0, s * (H + f) / 2, 0);
    bar(H, s * (W + f) / 2, 0, Math.PI / 2);
  }
  put(new THREE.PlaneGeometry(W, H), material('print', { color: mount, roughness: 0.95 }, { uCanvas: { value: canvas }, uSelf }), 0, 0, 0.06, g);
  if (canvas) put(new THREE.BoxGeometry(width, height, 0.1), material('plain', { color: '#cfc6b4', roughness: 0.8 }, { uSelf }), 0, 0, 0.11, g);
  put(new THREE.PlaneGeometry(width, height), material('print', { map: texture, color: tint, roughness: canvas ? 0.5 : 0.8 }, { uCanvas: { value: 0 }, uSelf }), 0, 0, canvas ? 0.163 : 0.065, g);
  // brown paper over the back, for whoever sees that side
  put(new THREE.BoxGeometry(W + f, H + f, 0.03), material('print', { color: '#8a6f4d', roughness: 0.95 }, { uCanvas: { value: 1 }, uSelf }), 0, 0, 0.03, g);
  g.position.set(x, y, 0);
  scene.add(g);
  const half = new THREE.Vector3(W / 2 + f, H / 2 + f, 0.12);
  return {
    name,
    object: g,
    slot,
    half,
    middle: new THREE.Vector3(0, 0, 0.14), // of its thickness
    home: { at: g.position.clone(), turn: g.quaternion.clone() },
    nail: new THREE.Vector3(0, half.y - 0.35, 0),
    colour: new THREE.Color(frame),
    // somewhere to sit, toward the right of the top edge, looking across the room
    perch: { at: new THREE.Vector3(x + half.x * 0.4, y + half.y, 0.2), facing: -1.36 },
  };
}
