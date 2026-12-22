// Counts visits with Alec's own Google Analytics property. Off when run locally.
if (location.hostname === 'alecconti.github.io') {
  const id = 'G-NF19P93MPX';
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', id);
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.append(tag);
}

/** One event per book opened, so it's clear which ones people read. */
export const opened = (title) => window.gtag?.('event', 'open_book', { book: title });
