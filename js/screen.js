// Fills the whole screen on an iPhone or iPad. Safari there lets a page show
// behind its status bar and toolbar only if it scrolls: anything fixed in place
// is cut off, and the bars get a flat colour instead. So the room is laid out
// taller than the window by `bleed` at each end, and the page is kept scrolled
// to where the window sits in the middle. Everywhere else the bleed is nothing.
const root = document.documentElement;
const MOST = 120; // points; the tallest bar, with some to spare
const wanted = CSS.supports('-webkit-touch-callout', 'none'); // only WebKit on a touch screen has it

export const screenFill = { bleed: 0 };

const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;

/** How much of the screen the window doesn't get. These screens report the same size whichever way up they are held. */
function hidden() {
  const sides = [screen.width, screen.height];
  const tall = innerHeight >= innerWidth ? Math.max(...sides) : Math.min(...sides);
  return Math.min(MOST, Math.max(0, Math.round(tall - innerHeight)));
}

function pin() {
  if (!zoomed() && Math.abs(scrollY - screenFill.bleed) > 0.5) scrollTo({ top: screenFill.bleed, behavior: 'instant' });
}

/** Starts filling the screen, and calls `changed` whenever the window does. */
export function fillScreen(changed) {
  if (!wanted) return;
  const lay = () => {
    if (zoomed()) return; // somebody is looking closer, and the window hasn't changed
    screenFill.bleed = hidden();
    root.style.setProperty('--bleed', `${screenFill.bleed}px`);
    root.style.setProperty('--window', `${innerHeight}px`);
    pin();
    changed();
  };
  history.scrollRestoration = 'manual';
  root.classList.add('behind-bars');
  addEventListener('resize', lay);
  addEventListener('pageshow', pin);
  addEventListener('scroll', pin, { passive: true });
  window.visualViewport?.addEventListener('resize', () => root.classList.toggle('zoomed', zoomed()));
  lay();
}
