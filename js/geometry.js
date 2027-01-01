// How a case-bound book is put together: two boards with rounded edges and a
// French groove at the joint, a rounded spine, a block of pages with a hollow
// fore-edge, and headbands. Everything is a closed profile swept along the
// height of the book, with exact normals so the flats stay flat.
import * as THREE from './vendor/three.module.min.js';

export const BOARD = 0.044; // board thickness
export const SQUARE = 0.045; // how far the boards overhang the pages
export const JOINT = 0.085; // width of the groove beside the spine
const EDGE = 0.013;

export const bulge = (T) => Math.min(0.115, T * 0.2);

/**
 * Sweeps a closed profile (counter-clockwise in x,z seen from above) along y.
 * Each point: { x, z, nx, nz, part }. uv is in world units: distance along the
 * profile, and height, so woven cloth keeps its scale on every book.
 */
function sweep(profile, height, r, capPart = 0) {
  const pos = [];
  const nor = [];
  const uv = [];
  const part = [];
  const idx = [];
  const n = profile.length;
  const along = [0];
  for (let i = 1; i <= n; i++) {
    const a = profile[i - 1];
    const b = profile[i % n];
    along.push(along[i - 1] + Math.hypot(b.x - a.x, b.z - a.z));
  }
  const steps = r > 0 ? 4 : 0;
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((1 - i / Math.max(1, steps)) * Math.PI) / 2;
    if (steps) rings.push({ y: -height / 2 + r * (1 - Math.sin(a)), inset: r * (1 - Math.cos(a)), ny: -Math.sin(a), k: Math.cos(a) });
  }
  if (!steps) rings.push({ y: -height / 2, inset: 0, ny: 0, k: 1 });
  for (const ring of rings.slice().reverse()) rings.push({ ...ring, y: -ring.y, ny: -ring.ny });

  for (const ring of rings) {
    for (let i = 0; i <= n; i++) {
      const p = profile[i % n];
      pos.push(p.x - p.nx * ring.inset, ring.y, p.z - p.nz * ring.inset);
      nor.push(p.nx * ring.k, ring.ny, p.nz * ring.k);
      uv.push(along[i], ring.y + height / 2);
      part.push(p.part ?? 0);
    }
  }
  const row = n + 1;
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * row + i;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
  const contour = profile.map((p) => new THREE.Vector2(p.x - p.nx * r, p.z - p.nz * r));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  for (const top of [false, true]) {
    const base = pos.length / 3;
    for (const c of contour) {
      pos.push(c.x, top ? height / 2 : -height / 2, c.y);
      nor.push(0, top ? 1 : -1, 0);
      uv.push(c.x, c.y);
      part.push(capPart);
    }
    for (const [a, b, c] of tris) {
      const A = contour[a];
      const B = contour[b];
      const C = contour[c];
      const up = (B.y - A.y) * (C.x - A.x) - (B.x - A.x) * (C.y - A.y) > 0;
      if (up === top) idx.push(base + a, base + b, base + c);
      else idx.push(base + a, base + c, base + b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  g.setIndex(idx);
  return fixWinding(g);
}

/** Point every triangle the way its normals already point. */
function fixWinding(g) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const idx = g.index.array;
  const [a, b, c, m] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(p, idx[i]);
    b.fromBufferAttribute(p, idx[i + 1]);
    c.fromBufferAttribute(p, idx[i + 2]);
    m.fromBufferAttribute(n, idx[i]).add(new THREE.Vector3().fromBufferAttribute(n, idx[i + 1])).add(new THREE.Vector3().fromBufferAttribute(n, idx[i + 2]));
    if (b.sub(a).cross(c.sub(a)).dot(m) < 0) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  }
  return g;
}

const arc = (cx, cz, r, a0, a1, steps, part) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / steps;
    return { x: cx + r * Math.cos(a), z: cz + r * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a), part };
  });

/** A board hinged at x = 0. part 1 is the outside face, 2 the inside. */
export function boardGeometry(W, H, mirrored) {
  const h = BOARD / 2;
  const r = EDGE;
  const pts = [];
  const dip = BOARD * 0.62;
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const x = (JOINT * i) / N;
    const z = h - (dip * (1 - Math.cos((2 * Math.PI * i) / N))) / 2;
    const dz = -((dip * Math.PI) / JOINT) * Math.sin((2 * Math.PI * i) / N);
    const l = Math.hypot(1, dz);
    pts.push({ x, z, nx: -dz / l, nz: 1 / l, part: 1 });
  }
  pts.push(...arc(W - r, h - r, r, Math.PI / 2, 0, 5, 1));
  pts.push(...arc(W - r, -h + r, r, 0, -Math.PI / 2, 5, 2));
  pts.push({ x: 0, z: -h, nx: 0, nz: -1, part: 2 });
  const g = sweep(pts, H, r * 0.9);
  if (mirrored) {
    g.scale(1, 1, -1); // turns the normals too, but not the winding
    fixWinding(g);
  }
  return g;
}

/** A flat slab with softened edges. Its top is at y = 0. */
export function plankGeometry(length, depth, thickness, r = Math.min(0.016, thickness * 0.4)) {
  const x = length / 2 - r;
  const z = depth / 2 - r;
  const q = Math.PI / 2;
  const g = sweep([...arc(x, z, r, q, 0, 5), ...arc(x, -z, r, 0, -q, 5), ...arc(-x, -z, r, -q, -2 * q, 5), ...arc(-x, z, r, -2 * q, -3 * q, 5)], thickness, r * 0.95);
  return g.translate(0, -thickness / 2, 0);
}

function arcOf(T, b) {
  // circle through (0, ±T/2) and (-b, 0)
  const R = (T * T) / 4 / (2 * b) + b / 2;
  return { R, cx: R - b, half: Math.asin(Math.min(1, T / 2 / R)) };
}

/** The rounded back. part 1 is the outside, measured from the back board to the front. */
export function spineGeometry(T, H) {
  const b = bulge(T);
  const { R, cx, half } = arcOf(T, b);
  const t = 0.026;
  const outer = arc(cx, 0, R, Math.PI + half, Math.PI - half, 28, 1);
  const inner = arc(cx, 0, R - t, Math.PI - half, Math.PI + half, 28, 0).map((p) => ({ ...p, nx: -p.nx, nz: -p.nz }));
  return { geometry: sweep([...outer, ...inner], H, 0.0115), length: 2 * half * R };
}

/** The sewn pages: convex at the spine, hollow at the fore-edge. */
export function pagesGeometry(W, H, T) {
  const b = bulge(T);
  const t = T - BOARD * 2;
  const back = arcOf(t, b * 0.86);
  const front = arcOf(t, b * 0.5);
  const right = W - SQUARE;
  const pts = [
    ...arc(back.cx, 0, back.R, Math.PI + back.half, Math.PI - back.half, 20, 0),
    { x: 0.001, z: t / 2, nx: 0, nz: 1, part: 3 },
    { x: right, z: t / 2, nx: 0, nz: 1, part: 3 },
    ...arc(right + front.cx, 0, front.R, Math.PI - front.half, Math.PI + front.half, 20, 0).map((p) => ({ ...p, nx: -p.nx, nz: -p.nz })),
    { x: right, z: -t / 2, nx: 0, nz: -1, part: 3 },
    { x: 0.001, z: -t / 2, nx: 0, nz: -1, part: 3 },
  ];
  return sweep(pts, H - SQUARE * 2, 0);
}

/** Striped silk sewn over the ends of the spine. */
export function headbandGeometry(T) {
  const t = T - BOARD * 2;
  const { R, cx, half } = arcOf(t, bulge(T) * 0.86);
  const pts = arc(cx + 0.012, 0, R, Math.PI - half, Math.PI + half, 16).map((p) => new THREE.Vector3(p.x, 0, p.z));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.017, 8);
}

/** A satin ribbon: out of the tail of the pages and over the edge of the stack below. */
export function ribbonGeometry(W, H, drop) {
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(W * 0.3, -H / 2 + 0.2, 0),
    new THREE.Vector3(W * 0.3, -H / 2 - 0.03, 0.004),
    new THREE.Vector3(W * 0.29, -H / 2 - 0.1, -0.05),
    new THREE.Vector3(W * 0.28, -H / 2 - 0.115, -drop * 0.6),
    new THREE.Vector3(W * 0.26, -H / 2 - 0.13, -drop),
  ]);
  const N = 32;
  const pos = [];
  const uv = [];
  const idx = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    path.getPointAt(i / N, p);
    for (const s of [-1, 0, 1]) {
      pos.push(p.x + s * 0.034, p.y - (s ? 0 : 0.004), p.z + (i === N && !s ? 0.03 : 0));
      uv.push((s + 1) / 2, i / N);
    }
    if (i < N) {
      const a = i * 3;
      idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Several geometries as one, so they cost a single draw. All must carry the same attributes. */
export function merged(list) {
  const g = new THREE.BufferGeometry();
  for (const [name, { itemSize }] of Object.entries(list[0].attributes)) {
    const all = new Float32Array(list.reduce((n, part) => n + part.attributes[name].array.length, 0));
    let at = 0;
    for (const part of list) {
      all.set(part.attributes[name].array, at);
      at += part.attributes[name].array.length;
    }
    g.setAttribute(name, new THREE.BufferAttribute(all, itemSize));
  }
  const index = [];
  let from = 0;
  for (const part of list) {
    for (const i of part.index.array) index.push(i + from);
    from += part.attributes.position.count;
  }
  g.setIndex(index);
  return g;
}

/**
 * A moulding, run along x with its back to the wall at z = 0. The profile is a
 * list of smooth stretches of [out, up] points, from the bottom edge to the top;
 * where one stretch ends and the next begins there is a crisp edge.
 */
export function mouldingGeometry(profile, length) {
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  let run = 0;
  for (const pts of profile) {
    const first = pos.length / 3;
    pts.forEach(([out, up], i) => {
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      if (i) run += Math.hypot(out - pts[i - 1][0], up - pts[i - 1][1]);
      for (const s of [-1, 1]) {
        pos.push((s * length) / 2, up, out);
        nor.push(0, -(b[0] - a[0]) / l, (b[1] - a[1]) / l);
        uv.push((s * length) / 2, run);
      }
      if (i) {
        const k = first + i * 2;
        idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    });
  }
  return built(pos, uv, idx, nor);
}

/** A grid of points bent into a surface. at(u, v) gives [x, y, z] and, if it likes, how much light gets there. */
export function sheetGeometry(columns, rows, at, [du, dv] = [1, 1]) {
  const pos = [];
  const uv = [];
  const part = [];
  const idx = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const [x, y, z, lit = 1] = at(i / columns, j / rows);
      pos.push(x, y, z);
      uv.push((i / columns) * du, (j / rows) * dv);
      part.push(lit);
      if (!i || !j) continue;
      const k = j * (columns + 1) + i;
      idx.push(k - columns - 2, k - columns - 1, k - 1, k - columns - 1, k, k - 1);
    }
  }
  const g = built(pos, uv, idx);
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  return g;
}

/** Something turned on a lathe, from [radius, height] points. Repeat a point for a crisp edge. */
export function turnedGeometry(points, segments = 64) {
  const g = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1));
  return g;
}

function built(pos, uv, idx, nor) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  else g.computeVertexNormals();
  return g;
}

/** Part of a circle as [out, up] points, for profiles. Angles in quarter turns. */
export const bend = (x, y, r, from, to, steps = 8) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 2;
    return [x + r * Math.cos(a), y + r * Math.sin(a)];
  });
