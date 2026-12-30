// The pages of an open book: laid out to fit, and turned one leaf at a time.
import { esc } from './books.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLIP_MS = calm ? 0 : 860;
const FADE_MS = calm ? 0 : 140; // as in shelf.css
const STRIPS = 12;

export class Reader {
  constructor(root, { onClose }) {
    this.root = root;
    this.onClose = onClose;
    this.spread = root.querySelector('.spread');
    this.left = root.querySelector('.page.left');
    this.right = root.querySelector('.page.right');
    this.leaf = root.querySelector('.leaf');
    this.casts = [root.querySelector('.cast.left'), root.querySelector('.cast.right')];
    this.counter = root.querySelector('.counter');
    this.measure = root.querySelector('.measure');
    this.pages = [];
    this.at = 0;
    this.busy = false;
    this.isOpen = false;
    this.single = false;

    root.querySelector('.next').addEventListener('click', () => this.next());
    root.querySelector('.prev').addEventListener('click', () => this.prev());
    root.querySelector('.close').addEventListener('click', () => this.onClose());
    this.right.addEventListener('click', (e) => !e.target.closest('a') && this.next());
    this.left.addEventListener('click', (e) => !e.target.closest('a') && this.prev());
    // one finger, sideways: two are zooming, and a zoomed page is being moved about
    let from = null;
    const one = (e) => e.touches.length === 1 && !(window.visualViewport?.scale > 1.01);
    this.spread.addEventListener('touchstart', (e) => (from = one(e) ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null), { passive: true });
    this.spread.addEventListener('touchcancel', () => (from = null));
    this.spread.addEventListener('touchend', (e) => {
      if (!from) return;
      const dx = e.changedTouches[0].clientX - from.x;
      const dy = e.changedTouches[0].clientY - from.y;
      from = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) dx < 0 ? this.next() : this.prev();
    });
  }

  /** rect is where the open book sits on screen: both pages, or one page on a phone. */
  open(book, rect, single) {
    this.book = book;
    this.single = single;
    this.from = document.activeElement;
    clearTimeout(this.leaving);
    this.isOpen = true;
    this.root.inert = false;
    this.root.hidden = false;
    this.place(rect);
    this.pages = this.paginate(book);
    this.at = single ? 1 : 0;
    this.render();
    requestAnimationFrame(() => this.isOpen && this.root.classList.add('shown'));
    this.root.querySelector('.next').focus({ preventScroll: true });
  }

  /** Lays the pages out again after a resize, keeping roughly the same place. */
  relayout(rect, single) {
    if (!this.isOpen) return;
    const ratio = this.at / Math.max(1, this.pages.length);
    this.single = single;
    this.place(rect);
    this.pages = this.paginate(this.book);
    let at = Math.round(ratio * this.pages.length);
    if (!single) at -= at % 2;
    this.at = Math.max(0, Math.min(at, this.pages.length - 1));
    this.render();
  }

  close() {
    this.isOpen = false;
    this.root.classList.remove('shown');
    this.root.inert = true;
    this.leaving = setTimeout(() => (this.root.hidden = true), FADE_MS);
    if (this.from?.matches('.list-spine')) this.from.focus({ preventScroll: true }); // back to the list, for a keyboard
  }

  place(rect) {
    const pageW = this.single ? rect.width : rect.width / 2;
    Object.assign(this.spread.style, {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
    });
    this.pageW = pageW;
    this.root.style.setProperty('--pw', `${pageW}px`);
    this.root.style.setProperty('--ph', `${rect.height}px`);
    this.root.classList.toggle('single', this.single);
    this.measure.style.width = `${pageW}px`;
    this.measure.style.height = `${rect.height}px`;
  }

  paginate(book) {
    const pages = [];
    pages.push({ cls: 'spec', html: specPage(book) });
    pages.push({ cls: 'title', html: titlePage(book) });

    const body = this.measure.querySelector('.body');
    body.innerHTML = '';
    const over = () => body.scrollHeight > body.clientHeight + 1;
    const used = () => (body.lastElementChild.getBoundingClientRect().bottom - body.getBoundingClientRect().top) / body.clientHeight;
    const flush = () => {
      if (body.childElementCount) pages.push({ cls: 'text', html: body.innerHTML });
      body.innerHTML = '';
    };
    for (const block of book.blocks()) {
      // chapters start a page, except on a phone when the one before is hardly begun
      if (block.breakBefore && body.childElementCount && !(this.single && used() < 0.42)) flush();
      const holder = document.createElement('template');
      holder.innerHTML = block.html;
      const together = [...holder.content.children];
      body.append(...together);
      if (!over()) continue;
      // it goes on the next page, with any heading that would be left without its text
      while (together[0].previousElementSibling?.matches('h2, h3, h2 + .meta')) together.unshift(together[0].previousElementSibling);
      together.forEach((el) => el.remove());
      flush();
      body.append(...together);
      while (over()) {
        const rest = split(body.lastElementChild, over); // longer than a page by itself
        if (!rest) break;
        flush();
        body.append(rest);
      }
    }
    flush();
    pages.push({ cls: 'end', html: `<div class="fin"><span>❧</span><p>Fin.</p></div>` });
    if (pages.length % 2) pages.push({ cls: 'blank', html: '' });
    return pages;
  }

  pageHtml(index) {
    const page = this.pages[index];
    if (!page) return '';
    const folio = index >= 2 && page.cls === 'text' ? `<span class="folio">${index - 1}</span>` : '';
    return `<div class="body ${page.cls}">${page.html}</div>${folio}`;
  }

  render() {
    if (this.single) {
      this.right.innerHTML = this.pageHtml(this.at);
      this.left.innerHTML = '';
    } else {
      this.left.innerHTML = this.pageHtml(this.at);
      this.right.innerHTML = this.pageHtml(this.at + 1);
    }
    const last = this.single ? this.pages.length - 1 : this.pages.length - 2;
    this.root.querySelector('.prev').disabled = this.at <= 0;
    this.root.querySelector('.next').disabled = this.at >= last;
    const shown = this.single ? `${this.at + 1}` : `${this.at + 1}–${this.at + 2}`;
    this.counter.textContent = `${shown} of ${this.pages.length}`;
    this.spread.style.setProperty('--read', (this.at / Math.max(1, last)).toFixed(3));
  }

  /** Builds the leaf: `front` faces you at angle 0, `back` once it has turned. */
  buildLeaf(front, back) {
    const pw = this.pageW;
    const w = pw / STRIPS;
    this.leaf.innerHTML = '';
    let parent = this.leaf;
    const strips = [];
    for (let i = 0; i < STRIPS; i++) {
      const strip = document.createElement('div');
      strip.className = 'strip';
      strip.style.cssText = `width:${w}px;left:${i ? w : this.single ? 0 : pw}px;transform-origin:0 50%`;
      const face = (cls, side, html, x) =>
        `<div class="face ${cls}"><div class="sheet page ${side}" style="left:${x}px">${html}</div><div class="shade"></div></div>`;
      strip.innerHTML = face('front', 'right', front, -i * w) + face('back', 'left', back, -(pw - (i + 1) * w));
      parent.append(strip);
      parent = strip;
      strips.push({ el: strip, shades: strip.querySelectorAll('.shade') });
    }
    return strips;
  }

  /** Bends the leaf. t = 0 lies on the right, 1 on the left. */
  bend(strips, t) {
    const swing = -180 * t;
    // the free edge trails behind the hand, most in the middle of the turn
    const curl = Math.sin(Math.PI * t) * 74;
    let total = 0;
    strips.forEach(({ el, shades }, i) => {
      const u = (i + 0.5) / STRIPS;
      const want = swing + curl * (u * 1.5 - 0.5);
      const angle = Math.max(-180, Math.min(0, want));
      el.style.transform = `rotateY(${(angle - total).toFixed(3)}deg)`;
      total = angle;
      const lean = Math.sin((-angle * Math.PI) / 180); // 1 when edge-on
      shades[0].style.opacity = (lean * 0.34).toFixed(3);
      shades[1].style.opacity = (lean * 0.2).toFixed(3);
    });
    const lift = Math.sin(Math.PI * t);
    this.casts[0].style.opacity = (lift * Math.min(1, t * 1.6) * 0.8).toFixed(3);
    this.casts[1].style.opacity = (lift * Math.min(1, (1 - t) * 1.6) * 0.8).toFixed(3);
  }

  async flip(dir) {
    if (this.busy) {
      this.waiting = dir; // an impatient reader: finish this leaf quickly, then turn the next
      return;
    }
    const step = this.single ? 1 : 2;
    const last = this.single ? this.pages.length - 1 : this.pages.length - 2;
    const to = this.at + dir * step;
    if (to < 0 || to > last) return;
    if (!FLIP_MS) {
      this.at = to;
      this.render();
      return;
    }
    this.busy = true;
    this.waiting = 0;
    const low = Math.min(this.at, to);
    const front = this.pageHtml(this.single ? low : low + 1);
    const back = this.single ? '' : this.pageHtml(low + 2);
    const strips = this.buildLeaf(front, back);
    this.bend(strips, dir > 0 ? 0 : 1);
    this.leaf.hidden = false;
    // what the leaf uncovers
    if (dir > 0) this.right.innerHTML = this.pageHtml(this.single ? to : to + 1);
    else if (!this.single) this.left.innerHTML = this.pageHtml(to);
    const book = this.book;
    await new Promise((done) => {
      let k = 0;
      let before = performance.now();
      const frame = (now) => {
        k = Math.min(1, k + Math.max(0, now - before) / (this.waiting ? FLIP_MS / 4 : FLIP_MS));
        before = now;
        const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        this.bend(strips, dir > 0 ? e : 1 - e);
        if (k < 1 && this.isOpen && this.book === book) requestAnimationFrame(frame);
        else done();
      };
      requestAnimationFrame(frame);
    });
    this.leaf.hidden = true;
    this.leaf.innerHTML = '';
    this.casts.forEach((c) => (c.style.opacity = 0));
    this.busy = false;
    if (!this.isOpen || this.book !== book) return;
    this.at = to;
    this.render();
    if (this.waiting) this.flip(this.waiting);
  }

  next() {
    return this.flip(1);
  }

  prev() {
    return this.flip(-1);
  }
}

/** Cuts an element after the last word that fits on the page, and returns the rest of it. */
function split(el, over) {
  const texts = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) texts.push(walk.currentNode);
  const ends = texts.flatMap((node) => [...node.data.matchAll(/\s+/g)].map((m) => [node, m.index]));
  const part = (from, to) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    if (from) range.setStart(...from);
    if (to) range.setEnd(...to);
    const copy = el.cloneNode();
    copy.append(range.cloneContents());
    return copy;
  };
  const shown = el.cloneNode(true);
  el.replaceWith(shown);
  let [low, high] = [0, ends.length];
  while (low < high) {
    const mid = (low + high) >> 1;
    shown.replaceChildren(...part(null, ends[mid]).childNodes);
    if (over()) high = mid;
    else low = mid + 1;
  }
  if (!low) {
    shown.replaceWith(el);
    return null;
  }
  const cut = ends[low - 1];
  shown.replaceChildren(...part(null, cut).childNodes);
  shown.classList.add('to-be-continued');
  const rest = part(cut, null);
  rest.classList.add('continued');
  return rest;
}

function specPage(book) {
  const rows = Object.entries(book.spec ?? {})
    .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
    .join('');
  return `
    <h2 class="spec-head">This edition</h2>
    <dl class="spec-list">${rows}</dl>
    <p class="imprint">${book.live ? 'Printed live from Lexicon each time the book is opened.' : 'From the shelf of J. Alec Conti.'}</p>`;
}

function titlePage(book) {
  return `
    <div class="title-block">
      <h1>${esc(book.title)}</h1>
      ${book.subtitle ? `<p class="subtitle">${esc(book.subtitle)}</p>` : ''}
      ${book.title === 'J. Alec Conti' || book.byline === book.subtitle ? '' : `<p class="by">${esc(book.byline || 'J. Alec Conti')}</p>`}
    </div>
    <p class="press">${esc(book.press || (book.byline ? 'Notes by J. Alec Conti' : 'alecconti.vercel.app'))}</p>`;
}
