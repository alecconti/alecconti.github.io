// Counts visits on the real site only: Vercel Web Analytics for pages and
// referrers, Alec's Google Analytics for those and for which books get opened.
const script = (src) => document.head.append(Object.assign(document.createElement('script'), { src, async: true }));

if (location.hostname === 'alecconti.vercel.app') {
  window.va = window.va || function va() { (window.vaq = window.vaq || []).push(arguments); };
  script('/_vercel/insights/script.js');

  const id = 'G-NF19P93MPX';
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', id);
  script(`https://www.googletagmanager.com/gtag/js?id=${id}`);
}

/** One event per book opened, so it's clear which ones people read. */
export const opened = (title) => window.gtag?.('event', 'open_book', { book: title });
