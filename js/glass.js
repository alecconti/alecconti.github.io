// The buttons are lenses. Safari can blur what is behind an element but not
// bend it, so the room is bent where it is drawn instead: the page keeps the
// words and the bright rim, and the last step of the picture (develop, in
// studio.js) refracts whatever lies under each pane.
import { PANES } from './studio.js';

/** Whether this colour, as the browser reports it, is a light one. */
const light = (color) => {
  const [r, g, b] = color.match(/[\d.]+/g).map(Number);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 128;
};

export function createGlass(studio, stage, elements) {
  const { uPane, uShow, uPoints, uTint } = studio.glass;
  const panes = elements.slice(0, PANES);
  document.documentElement.classList.add('lens');
  const usual = uTint.value.clone();
  const smoked = usual.clone().set(0.03, 0.022, 0.016, 0.94);
  let was = '';
  return {
    /** Follows the buttons as they press, fade and come and go; true if any did. */
    step() {
      const room = stage.getBoundingClientRect();
      uPoints.value.set(room.width, room.height);
      panes.forEach((el, i) => {
        const r = el.getBoundingClientRect(); // all zero when it isn't there
        uPane.value[i].set(r.left - room.left + r.width / 2, r.top - room.top + r.height / 2, r.width / 2, r.height / 2);
        uShow.value[i] = r.width ? +getComputedStyle(el.parentElement).opacity : 0;
      });
      // a browser's night mode can turn the words pale, and pale words need dark glass
      const pale = usual.x > 0.5 && light(getComputedStyle(panes[0]).color);
      uTint.value.copy(pale ? smoked : usual);
      const now = panes.map((_, i) => `${uPane.value[i].toArray().map((n) => n.toFixed(2))},${uShow.value[i].toFixed(3)}`).join() + pale;
      if (now === was) return false;
      was = now;
      return true;
    },
  };
}
