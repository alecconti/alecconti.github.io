// What hangs on the wall, and the note on the cactus.
import * as THREE from './vendor/three.module.min.js';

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

let seed = 11;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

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

export function greeting(text) {
  const [c, x] = sheet(2048, 420);
  x.fillStyle = '#000';
  x.fillRect(0, 0, 2048, 420);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  let size = 380;
  do x.font = `400 ${(size -= 4)}px "Newsreader", "Iowan Old Style", Georgia, serif`;
  while (x.measureText(text).width > 1990);
  x.fillText(text, 1024, 300);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return { texture: t, aspect: 2048 / 420 };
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
