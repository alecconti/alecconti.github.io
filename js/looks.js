// The light in the room. Try one with ?look=lamplight or ?look=night.
// Directions point from the bookshelf toward the light.
export const LOOKS = {
  // Late morning: sun through a tall window behind you, to the right.
  morning: {
    wall: '#94764f',
    bounce: [0.95, 0.86, 0.74], // sunlight coming back up off the floor
    lamp: 9, // what the floor lamp adds, and how bright its glass is
    globe: 0.62,
    through: [0.16, 0.15, 0.13], // daylight coming through the curtains
    sun: { dir: [6.2, 6.4, 9.5], color: '#ffe8c9', intensity: 4.4, size: 0.022 },
    window: 0.86,
    outside: [3.2, 3.5, 3.9],
    env: { sky: [1.0, 0.985, 0.96], panel: [7.5, 7.2, 6.6], rim: [1.6, 1.75, 2.0], floor: [0.40, 0.35, 0.30], intensity: 0.74 },
    exposure: 1.0,
    vignette: 0.16,
    dim: 0.6,
  },
  // The ceiling light, as in the photograph the room was modelled on.
  lamplight: {
    wall: '#94764f',
    bounce: [0.85, 0.74, 0.6],
    lamp: 14,
    globe: 1.6,
    through: [0, 0, 0],
    sun: { dir: [3.6, 10, 8.2], color: '#ffe9cf', intensity: 2.6, size: 0.075 },
    window: 0,
    outside: [0.10, 0.16, 0.34],
    env: { sky: [1.0, 0.96, 0.90], panel: [4.6, 4.2, 3.6], rim: [2.0, 1.9, 1.8], floor: [0.40, 0.34, 0.28], intensity: 0.8 },
    exposure: 1.0,
    vignette: 0.2,
    dim: 0.62,
  },
  // The floor lamp and one warm light by the shelf, the rest of the room gone quiet.
  night: {
    wall: '#94764f',
    bounce: [0.10, 0.065, 0.04],
    lamp: 26,
    globe: 1.7,
    through: [0, 0, 0],
    sun: { dir: [3.2, 7.4, 7.6], color: '#ffbf7c', intensity: 4.4, size: 0.055 },
    window: -1,
    outside: [0.012, 0.016, 0.035],
    env: { sky: [0.17, 0.17, 0.20], panel: [4.4, 2.9, 1.7], rim: [0.5, 0.75, 1.3], floor: [0.10, 0.075, 0.055], intensity: 0.75 },
    exposure: 1.1,
    vignette: 0.42,
    dim: 0.55,
    dark: true,
  },
};

export function chooseLook() {
  const asked = new URLSearchParams(location.search).get('look');
  return LOOKS[asked] ? asked : 'morning';
}
