// The artwork stamped on each cover, and the raw materials: woven cloth, oak,
// plaster and paper. Materials are baked once on the GPU; nothing is a photo.
import * as THREE from './vendor/three.module.min.js';

const SERIF = '"Newsreader", "Iowan Old Style", Georgia, serif';

/* ---------- Stamped artwork (white on black: where the foil goes) ---------- */

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(4, Math.round(w));
  c.height = Math.max(4, Math.round(h));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = ctx.strokeStyle = '#fff';
  return [c, ctx];
}

function track(ctx, px) {
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`;
}

function fit(ctx, text, style, size, maxWidth, tracking = 0, face = SERIF) {
  let s = size;
  for (; s > 10; s -= 1) {
    ctx.font = `${style} ${s}px ${face}`;
    track(ctx, s * tracking);
    if (ctx.measureText(text).width <= maxWidth) break;
  }
  return s;
}

function wrap(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function stamp(c, renderer) {
  const t = new THREE.CanvasTexture(c);
  t.format = THREE.RedFormat; // coverage only, a quarter of the memory
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

const EMBLEMS = {
  /** A pair of earbuds, facing each other. */
  earbuds(ctx, x, y, s) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(x + side * s * 0.62, y);
      ctx.scale(side, 1);
      ctx.rotate(0.1);
      ctx.beginPath();
      ctx.ellipse(-s * 0.06, -s * 0.5, s * 0.36, s * 0.42, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(s * 0.05, -s * 0.62, s * 0.23, s * 1.5, s * 0.115);
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.ellipse(-s * 0.17, -s * 0.52, s * 0.085, s * 0.18, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(s * 0.0, s * 0.72, s * 0.32, s * 0.028);
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    }
  },
  /** Five dots, three filled: how well an idea has stuck. */
  recall(ctx, x, y, s) {
    ctx.lineWidth = s * 0.06;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(x + (i - 2) * s * 0.52, y, s * (i < 3 ? 0.18 : 0.15), 0, Math.PI * 2);
      if (i < 3) ctx.fill();
      else ctx.stroke();
    }
  },
  /** A corner of a when-are-you-free grid: the times that work are filled in. */
  grid(ctx, x, y, s) {
    const cell = s * 0.5;
    const line = s * 0.045;
    ctx.lineWidth = line;
    ['010', '111', '010'].forEach((row, j) => [...row].forEach((free, i) => {
      const inset = free === '1' ? 0 : line / 2;
      ctx.beginPath();
      ctx.roundRect(x + (i - 1) * s * 0.64 - cell / 2 + inset, y + (j - 1) * s * 0.64 - cell / 2 + inset, cell - inset * 2, cell - inset * 2, s * 0.09);
      free === '1' ? ctx.fill() : ctx.stroke();
    }));
  },
  mark(ctx, x, y, s) {
    ctx.lineWidth = s * 0.07;
    ctx.beginPath();
    ctx.arc(x, y, s * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  },
};

export function coverArt(book, renderer) {
  const PX = 420;
  const [c, ctx] = canvas(book.width * PX, book.height * PX);
  const { width: W, height: H } = c;
  const mid = W * 0.525; // optical centre, clear of the joint
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const big = Math.round(W * (book.title.length < 6 ? 0.24 : 0.135));
  let size = fit(ctx, book.title, 500, big, W * 0.72, -0.015);
  let lines = [book.title];
  if (size < W * 0.095) {
    size = Math.round(W * 0.115);
    ctx.font = `500 ${size}px ${SERIF}`;
    lines = wrap(ctx, book.title, W * 0.7).slice(0, 3);
  }
  track(ctx, -size * 0.015);
  const y = H * 0.25;
  lines.forEach((line, i) => ctx.fillText(line, mid, y + i * size * 1.06));
  if (book.subtitle) {
    const s = fit(ctx, book.subtitle, 'italic 400', Math.round(W * 0.056), W * 0.72);
    ctx.fillText(book.subtitle, mid, y + (lines.length - 1) * size * 1.06 + s * 2.1);
  }
  EMBLEMS[book.emblem ?? 'mark'](ctx, mid, H * (book.emblem ? 0.63 : 0.7), W * (book.emblem ? 0.2 : 0.075));
  const by = (book.byline || 'J. Alec Conti').toUpperCase();
  fit(ctx, by, 500, Math.round(W * 0.036), W * 0.72, 0.14);
  if (book.title !== 'J. Alec Conti') ctx.fillText(by, mid, H * 0.9);
  // the stamp sits inside the cover, so its border row must stay empty
  return stamp(c, renderer);
}

export function spineArt(book, length, renderer) {
  const PX = 560;
  const [c, ctx] = canvas(length * PX, book.height * PX);
  const { width: T, height: H } = c;
  const rule = (y, h) => ctx.fillRect(T * 0.13, y, T * 0.74, h);
  rule(H * 0.062, 4);
  rule(H * 0.062 + 9, 1.6);
  rule(H * 0.938 - 9, 1.6);
  rule(H * 0.938, 4);

  // Titles run from head to tail, as on English-language books.
  ctx.translate(T / 2, H * 0.105);
  ctx.rotate(Math.PI / 2);
  ctx.textBaseline = 'alphabetic';
  const title = book.title.toUpperCase();
  const roomy = T > 190 && book.subtitle;
  const size = fit(ctx, title, 500, Math.round(Math.min(T * 0.37, 92)), H * 0.62, 0.07);
  ctx.fillText(title, 0, roomy ? size * 0.1 : size * 0.33);
  if (roomy) {
    const s = fit(ctx, book.subtitle, 'italic 400', Math.round(size * 0.46), H * 0.62);
    ctx.fillText(book.subtitle, size * 0.04, size * 0.1 + s * 1.5);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const e = Math.min(T * 0.32, 62);
  if (book.emblem) EMBLEMS[book.emblem](ctx, T / 2, H * 0.875, e * 0.62);
  else EMBLEMS.mark(ctx, T / 2, H * 0.882, e * 0.75);
  return stamp(c, renderer);
}

/** A trade paperback or jacket: author, title, no rules and no gilt. */
export function printedSpine(book, length, renderer) {
  const PX = 420;
  const [c, ctx] = canvas(length * PX, book.height * PX);
  const { width: T, height: H } = c;
  const face = book.sans ? '"Helvetica Neue", Arial, sans-serif' : SERIF;
  ctx.translate(T / 2, 0);
  ctx.rotate(Math.PI / 2);
  ctx.textBaseline = 'middle';
  const set = (text, style, size, max, x, align, spacing = 0) => {
    let s = size;
    do {
      ctx.font = `${style} ${s}px ${face}`;
      track(ctx, s * spacing);
      s -= 1;
    } while (s > 9 && ctx.measureText(text).width > max);
    ctx.textAlign = align;
    ctx.fillText(text, x, T * 0.02);
  };
  const cap = Math.min(T * 0.52, 78);
  set(book.byline, book.sans ? '400' : 'italic 400', Math.round(cap * 0.52), H * 0.25, H * 0.05, 'left');
  set(book.sans ? book.title.toUpperCase() : book.title, book.sans ? '700' : '500', Math.round(cap), H * 0.56, H * 0.62, 'center', book.sans ? 0.03 : 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath();
  ctx.ellipse(T / 2, H * 0.955, Math.min(T * 0.16, 15), Math.min(T * 0.2, 20), 0, 0, 7);
  ctx.fill();
  return stamp(c, renderer);
}

/* ---------- Printed paperbacks: a picture in colour, front and spine ---------- */

const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';

/** The same picture every time: a small seeded random. */
const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** Summer clouds, worked out at a third of the size: they are soft anyway. */
function sky(ctx, w, h) {
  const [cw, ch] = [Math.ceil(w / 3), Math.ceil(h / 3)];
  const small = document.createElement('canvas');
  small.width = cw;
  small.height = ch;
  const pen = small.getContext('2d');
  const img = pen.createImageData(cw, ch);
  const rand = dice(1996);
  const grid = Float32Array.from({ length: 4096 }, rand);
  const at = (x, y) => grid[((y & 63) << 6) | (x & 63)];
  const noise = (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    let [f, g] = [x - i, y - j];
    f *= f * (3 - 2 * f);
    g *= g * (3 - 2 * g);
    return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
  };
  const cloud = (x, y) => {
    let [s, a] = [0, 0.5];
    for (let o = 0; o < 6; o++, x = x * 2.03 + 11, y = y * 2.03 + 7, a /= 2) s += a * noise(x, y);
    return s;
  };
  const ease = (a, b, t) => (t = Math.max(0, Math.min(1, (t - a) / (b - a)))) * t * (3 - 2 * t);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const [u, v] = [(x / 385) * 5.2 + 3, (y / 385) * 7.4 + 1];
      const d = cloud(u, v);
      const cover = ease(0.47, 0.66, d);
      const shade = ease(-0.06, 0.12, d - cloud(u + 0.12, v - 0.3)) * 0.75 + 0.25; // lit from above
      const deep = y / ch;
      const blue = [38 + deep * 62, 116 + deep * 50, 196 + deep * 22];
      const white = [196 + shade * 58, 210 + shade * 44, 228 + shade * 26];
      const k = (y * cw + x) * 4;
      for (let c = 0; c < 3; c++) img.data[k + c] = blue[c] + (white[c] - blue[c]) * cover;
      img.data[k + 3] = 255;
    }
  }
  pen.putImageData(img, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, w, h);
}

/** A loose bunch of violets: leaves underneath, flowers crowding the middle. */
function violets(ctx, cx, cy, r, count) {
  const rand = dice(1878);
  const spot = (reach) => {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * reach;
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, a];
  };
  const inks = ['#6f4fa3', '#8a68bd', '#5a3b8c', '#a083cf', '#7b52a8'];
  ctx.lineWidth = r * 0.018;
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + rand() * 0.3;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.64);
    ctx.rotate(a + Math.PI / 2 + (rand() - 0.5) * 0.7);
    const s = r * (0.3 + rand() * 0.12);
    ctx.fillStyle = ['#2f5136', '#3f6844', '#26432d'][i % 3];
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.15);
    ctx.bezierCurveTo(s * 0.9, -s * 0.5, s * 0.95, s * 0.6, s * 0.12, s * 0.7);
    ctx.lineTo(0, s * 0.45);
    ctx.lineTo(-s * 0.12, s * 0.7);
    ctx.bezierCurveTo(-s * 0.95, s * 0.6, -s * 0.9, -s * 0.5, 0, -s * 1.15);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190, 212, 170, .35)';
    ctx.beginPath();
    ctx.moveTo(0, s * 0.45);
    ctx.lineTo(0, -s * 0.95);
    for (const [y, x] of [[0.1, 0.5], [-0.3, 0.42]]) for (const side of [-1, 1]) {
      ctx.moveTo(0, s * (y + 0.2));
      ctx.lineTo(side * s * x, s * (y - 0.15));
    }
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < count; i++) {
    const [x, y] = spot(r * 0.78 * (1 - (i / count) * 0.35));
    const s = r * (0.13 + rand() * 0.05);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 1.5);
    ctx.shadowColor = 'rgba(25, 10, 35, .55)';
    ctx.shadowBlur = s * 0.5;
    ctx.fillStyle = inks[i % inks.length];
    // two petals up, two to the sides, a broad one below
    for (const [turn, long, wide] of [[-0.42, 1, 0.5], [0.42, 1, 0.5], [-1.5, 0.9, 0.42], [1.5, 0.9, 0.42], [Math.PI, 1.05, 0.62]]) {
      ctx.save();
      ctx.rotate(turn);
      ctx.beginPath();
      ctx.ellipse(0, -s * long * 0.55, s * wide, s * long * 0.6, 0, 0, 7);
      ctx.fill();
      ctx.restore();
    }
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(45, 20, 75, .6)';
    ctx.beginPath();
    for (const lean of [-0.22, 0, 0.22]) {
      ctx.moveTo(0, s * 0.12);
      ctx.lineTo(s * lean * 1.4, s * 0.75);
    }
    ctx.stroke();
    ctx.fillStyle = '#f0c84a';
    ctx.beginPath();
    ctx.arc(0, s * 0.06, s * 0.15, 0, 7);
    ctx.fill();
    ctx.restore();
  }
}

const COVERS = {
  sky: {
    ground: sky,
    front(ctx, w, h, book) {
      const mid = w * 0.525;
      const words = book.title.toUpperCase().split(' ');
      const size = Math.min(...words.map((t) => fit(ctx, t, 800, Math.round(w * 0.3), w * 0.78, -0.02, SANS)));
      ctx.font = `800 ${size}px ${SANS}`;
      track(ctx, -size * 0.02);
      words.forEach((t, i) => ctx.fillText(t, mid, h * 0.2 + i * size * 0.98));
      fit(ctx, 'a novel', 'italic 400', Math.round(w * 0.075), w * 0.5);
      ctx.fillText('a novel', mid, h * 0.2 + size * 1.62);
      fit(ctx, book.byline, 700, Math.round(w * 0.09), w * 0.78, 0, SANS);
      ctx.fillText(book.byline, mid, h * 0.92);
    },
  },
  violets: {
    ground(ctx, w, h) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#5b3960');
      g.addColorStop(1, '#3a2140');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    front(ctx, w, h, book) {
      const mid = w * 0.525;
      violets(ctx, mid, h * 0.65, w * 0.4, 64);
      ctx.fillStyle = book.foil;
      fit(ctx, book.byline.toUpperCase(), 500, Math.round(w * 0.06), w * 0.7, 0.16);
      ctx.fillText(book.byline.toUpperCase(), mid, h * 0.1);
      book.title.split(' ').forEach((t, i) => {
        fit(ctx, t, 500, Math.round(w * 0.2), w * 0.8, -0.015);
        ctx.fillText(t, mid, h * (0.21 + i * 0.115));
      });
    },
  },
};

/** The front and the spine of one of the favorites. */
export function paperbackArt(book, length, renderer) {
  const PX = 420;
  const design = COVERS[book.cover];
  const page = (w, h, draw) => {
    const [c, ctx] = canvas(w * PX, h * PX);
    design.ground(ctx, c.width, c.height);
    ctx.fillStyle = book.foil;
    ctx.textAlign = 'center';
    draw(ctx, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  return {
    front: page(book.width, book.height, (ctx, w, h) => design.front(ctx, w, h, book)),
    spine: page(length, book.height, (ctx, w, h) => {
      const face = book.cover === 'sky' ? SANS : SERIF;
      const bold = book.cover === 'sky';
      const title = bold ? book.title.toUpperCase() : book.title;
      ctx.translate(w / 2, 0);
      ctx.rotate(Math.PI / 2);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      fit(ctx, title, bold ? 800 : 500, Math.round(w * 0.5), h * (bold ? 0.56 : 0.54), bold ? 0 : 0.01, face);
      ctx.fillText(title, h * 0.05, w * 0.03);
      ctx.textAlign = 'right';
      fit(ctx, book.byline, bold ? 700 : 'italic 400', Math.round(w * 0.27), h * 0.31, 0, face);
      ctx.fillText(book.byline, h * 0.95, w * 0.03);
    }),
  };
}

/** A printed card for the edge of a shelf. */
export function shelfCard(text) {
  const [c, ctx] = canvas(1000, 200);
  ctx.fillStyle = '#f6efdf';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = ctx.strokeStyle = '#2b2622';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fit(ctx, text, 500, 112, 940);
  ctx.fillText(text, 500, 106);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, aspect: 5 };
}

export function headbandTexture(a, b) {
  const [c, ctx] = canvas(64, 8);
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, 64, 8);
  ctx.fillStyle = b;
  for (let x = 0; x < 64; x += 16) ctx.fillRect(x, 0, 8, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 1);
  return t;
}

/* ---------- Raw materials, baked on the GPU ---------- */

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 57.31); }
  float vnoise(vec2 p, vec2 period) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    #define C(o) hash(mod(i + o, period) + 7.0)
    return mix(mix(C(vec2(0,0)), C(vec2(1,0)), f.x), mix(C(vec2(0,1)), C(vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 uv, vec2 freq, int oct) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < oct; i++) { s += a * vnoise(uv * freq, freq); freq *= 2.0; a *= 0.5; }
    return s;
  }`;

const BAKES = {
  // r: height of the weave, g: how each thread took the dye, b: loose fibre
  cloth: /* glsl */ `
    vec4 bake(vec2 uv) {
      const float N = 64.0;
      vec2 wob = vec2(vnoise(uv * vec2(32., 8.), vec2(32., 8.)), vnoise(uv * vec2(8., 32.), vec2(8., 32.))) - 0.5;
      vec2 g = uv * N + wob * 0.35;
      vec2 c = mod(floor(g), N), f = fract(g);
      bool warp = mod(c.x + c.y, 2.0) < 1.0;
      float id = warp ? c.x : c.y + 91.0;
      float across = warp ? f.x : f.y, down = warp ? f.y : f.x;
      float slub = vnoise(vec2(id * 3.0, (warp ? uv.y : uv.x) * 12.0), vec2(1024., 12.));
      float w = mix(0.86, 1.0, slub);
      float t = clamp(abs(across * 2.0 - 1.0) / w, 0.0, 1.0);
      float h = sqrt(max(0.0, 1.0 - t * t)) * (0.55 + 0.45 * sin(3.14159 * down));
      float twist = vnoise(vec2(across * 3.0 + down * 2.0, id) + c * 5.0, vec2(320.));
      h *= 0.82 + 0.18 * twist;
      float dye = hash(vec2(id, 3.0)) * 0.6 + slub * 0.4;
      return vec4(h, dye, twist, 1.0);
    }`,
  // rgb: colour of rift-sawn white oak, a: height
  oak: /* glsl */ `
    vec4 bake(vec2 uv) {
      float drift = fbm(uv, vec2(2., 3.), 4);
      float v = uv.y + (drift - 0.5) * 0.035;
      float bands = fbm(vec2(uv.x, v), vec2(1., 26.), 3);
      float ring = fract(v * 34.0 + bands * 2.6);
      float late = smoothstep(0.35, 0.95, ring) * (1.0 - smoothstep(0.95, 1.0, ring));
      float streak = fbm(vec2(uv.x, v), vec2(4., 260.), 3);
      float fine = vnoise(vec2(uv.x * 14., v * 900.), vec2(14., 900.));
      float pore = smoothstep(0.70, 0.86, vnoise(vec2(uv.x * 46., v * 620.), vec2(46., 620.))) * (0.35 + 0.65 * (1.0 - late));
      float fleck = smoothstep(0.74, 0.9, vnoise(vec2(uv.x * 60., v * 110.), vec2(60., 110.))) * 0.5;
      float board = fbm(uv, vec2(1., 5.), 2);
      vec3 pale = vec3(0.655, 0.500, 0.345), deep = vec3(0.440, 0.300, 0.180);
      vec3 col = mix(pale, deep, clamp(late * 0.42 + (streak - 0.45) * 0.75 + (board - 0.4) * 0.35, 0.0, 1.0));
      col *= 0.95 + 0.1 * fine;
      col = mix(col, vec3(0.70, 0.56, 0.41), fleck * 0.35);
      col = mix(col, vec3(0.20, 0.125, 0.07), pore * 0.42);
      return vec4(col, 0.75 - pore * 0.6 + (fine - 0.5) * 0.12 - late * 0.08);
    }`,
  // grasscloth. r: height of the reeds, g: how each took the dye, b: knots, a: sheen
  grass: /* glsl */ `
    vec4 bake(vec2 uv) {
      const float N = 72.0;
      float v = uv.y * N + (vnoise(vec2(uv.y * 36.0, 0.5), vec2(36., 4.)) - 0.5) * 1.5 + (vnoise(uv * vec2(5., 72.), vec2(5., 72.)) - 0.5) * 0.7;
      float row = mod(floor(v), N), f = fract(v);
      float w = mix(0.62, 1.0, hash(vec2(row, 2.0)));
      float t = clamp(abs(f * 2.0 - 1.0) / w, 0.0, 1.0);
      float fibre = vnoise(uv * vec2(20., 560.), vec2(20., 560.)) * 0.6 + vnoise(uv * vec2(60., 280.), vec2(60., 280.)) * 0.4;
      float h = sqrt(max(0.0, 1.0 - t * t)) * (0.78 + 0.22 * fibre);
      float tone = hash(vec2(row, 5.0)) * 0.55 + vnoise(vec2(uv.x * 7.0, row + 0.5), vec2(7., 72.)) * 0.45;
      float knot = smoothstep(0.84, 0.95, vnoise(vec2(uv.x * 26.0, row + 0.5), vec2(26., 72.))) * (1.0 - t * t);
      // cotton threads hold the reeds together
      float warp = 1.0 - smoothstep(0.02, 0.07, abs(fract(uv.x * 14.0 + (fibre - 0.5) * 0.03) - 0.5));
      return vec4(mix(h, h * 0.7, warp * 0.7), clamp(tone + (fibre - 0.5) * 0.3, 0.0, 1.0), knot, fibre);
    }`,
  // r: trowelled height, g: slow mottling
  plaster: /* glsl */ `
    vec4 bake(vec2 uv) {
      float a = fbm(uv + 0.03 * fbm(uv, vec2(4.), 3), vec2(9., 7.), 6);
      float grit = vnoise(uv * 420., vec2(420.));
      return vec4(a * 0.86 + grit * 0.14, fbm(uv + 0.31, vec2(3.), 4), grit, 1.0);
    }`,
  // r: individual sheets across x, wandering a little along y; g: signatures
  sheets: /* glsl */ `
    vec4 bake(vec2 uv) {
      float x = uv.x + (vnoise(uv * vec2(6., 4.), vec2(6., 4.)) - 0.5) * 0.006;
      float s = vnoise(vec2(x * 190., uv.y * 2.), vec2(190., 2.)) * 0.55 + vnoise(vec2(x * 90., uv.y * 3.), vec2(90., 3.)) * 0.45;
      float sig = vnoise(vec2(x * 22., 0.0), vec2(22., 1.));
      return vec4(s, sig, vnoise(uv * vec2(300., 40.), vec2(300., 40.)), 1.0);
    }`,
};

export function bakeMaterials(renderer) {
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  scene.add(quad);
  const out = {};
  const sizes = { cloth: [512, 512], oak: [2048, 1024], plaster: [1024, 1024], grass: [1024, 1024], sheets: [1024, 256] };
  for (const [name, src] of Object.entries(BAKES)) {
    const rt = new THREE.WebGLRenderTarget(...sizes[name], {
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: true,
      depthBuffer: false,
      anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    });
    quad.material = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `precision highp float; varying vec2 vUv; ${NOISE} ${src} void main() { gl_FragColor = bake(vUv); }`,
      blending: THREE.NoBlending,
      depthTest: false,
    });
    renderer.setRenderTarget(rt);
    renderer.render(scene, cam);
    quad.material.dispose();
    out[name] = rt.texture;
  }
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  return out;
}
