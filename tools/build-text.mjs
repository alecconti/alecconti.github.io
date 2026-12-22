// Writes the plain versions of the site from js/books.js, so people without
// WebGL, search engines and agents read the same words as the books hold.
//
//   node tools/build-text.mjs
//
// Makes read.html, llms.txt and sitemap.xml. Run it after editing a book.
import { writeFileSync } from 'node:fs';
import { STATIC_BOOKS, SECTIONS, LEXICON_FEED, esc } from '../js/books.js';

const SITE = 'https://alecconti.vercel.app';
const SUMMARY = 'J. Alec Conti is a Quantitative Analyst at PNC in Pittsburgh who builds AI agents and statistical models. B.S. in Computer Science, Penn State, 2025.';
const out = (name, text) => writeFileSync(new URL(`../${name}`, import.meta.url), text);

const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'J. Alec Conti',
  alternateName: 'Alec Conti',
  url: `${SITE}/`,
  jobTitle: 'Quantitative Analyst',
  worksFor: { '@type': 'Organization', name: 'PNC' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Pennsylvania State University' },
  homeLocation: { '@type': 'City', name: 'Pittsburgh' },
  knowsAbout: ['AI agents', 'Agent orchestration', 'Statistical modeling', 'Survival analysis', 'Data engineering', 'Python'],
  sameAs: ['https://linkedin.com/in/alecconti', 'https://github.com/alecconti'],
};

/** The books use a small, known set of tags, so these few rules cover them. */
function markdown(html) {
  return html
    .replace(/<h2>(.*?)<\/h2>/g, '\n### $1\n\n')
    .replace(/<h3>(.*?)<\/h3>/g, '\n#### $1\n\n')
    .replace(/<p class="item">(.*?)<\/p>/g, '- $1')
    .replace(/<p class="tags">(.*?)<\/p>/g, (_, t) => t.replace(/<\/span><span>/g, ', '))
    .replace(/<div class="entry"><p>(.*?)<\/p><p>(.*?)<\/p><\/div>/g, '- $1: $2')
    .replace(/<\/p>/g, '\n\n')
    .replace(/<a href="(.*?)".*?>(.*?)<\/a>/g, '[$2]($1)')
    .replace(/<\/?strong>/g, '**').replace(/<\/?em>/g, '*')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

const text = [
  '# J. Alec Conti', '', `> ${SUMMARY}`, '',
  `This is the text of ${SITE}, a personal site drawn as Alec's room, with a bookshelf to read from. Each section below is one book. The same text as a web page: ${SITE}/read.html`,
];
const pages = [];
for (const book of STATIC_BOOKS) {
  const blocks = book.blocks();
  text.push('', `## ${book.title}: ${book.subtitle}`, '', `${SITE}/#${book.id}`, '');
  text.push(...blocks.map((x) => markdown(x.html)));
  const body = blocks.map((x) => x.html).join('\n')
    .replace(/<(\/?)h3>/g, '<$1h4>').replace(/<(\/?)h2>/g, '<$1h3>')
    .replace(/(?:<p class="item">.*?<\/p>\n?)+/g, (run) => `<ul>\n${run.trim().replace(/<p class="item">(.*?)<\/p>/g, '<li>$1</li>')}\n</ul>\n`)
    .replace(/<p class="tags">(.*?)<\/p>/g, (_, t) => `<p class="tags">${t.replace(/<\/span><span>/g, ', ').replace(/<\/?span>/g, '')}</p>`);
  pages.push(`<article id="${book.id}">\n<h2>${esc(book.title)}</h2>\n<p class="sub">${esc(book.subtitle)}</p>\n${body}\n</article>`);
}
const live = `The notebooks on the shelf (${SECTIONS.notebooks.split(' · ')[0].toLowerCase()}, reading now, finished) change as Alec saves things in Lexicon. They are available as JSON`;
text.push('', '## Notebooks', '', `${live}: ${LEXICON_FEED}`, '');
out('llms.txt', text.join('\n').replace(/^(- .*)\n(?!- |\n)/gm, '$1\n\n').replace(/\n{3,}/g, '\n\n'));

out('read.html', `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <script>
    // the old address forwards here, keeping whichever page or book the link was for
    if (location.hostname === 'alecconti.github.io') location.replace('https://alecconti.vercel.app' + location.pathname + location.search + location.hash);
  </script>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>J. Alec Conti · Plain text</title>
  <meta name="description" content="${esc(SUMMARY)}">
  <link rel="canonical" href="${SITE}/read.html">
  <link rel="alternate" type="text/markdown" href="llms.txt" title="Markdown">
  <script type="application/ld+json">${JSON.stringify(person)}</script>
  <script type="module" src="js/visits.js"></script>
  <style>
    :root { color-scheme: light dark; --ink: #23211d; --soft: #5a5348; --paper: #f7f3ea; --link: #22379a; }
    @media (prefers-color-scheme: dark) { :root { --ink: #ece5d8; --soft: #b3a995; --paper: #1f1c19; --link: #a9b8ff; } }
    body { margin: 0; background: var(--paper); color: var(--ink); font: 1.125rem/1.55 "Iowan Old Style", Georgia, serif; }
    main { max-width: 38rem; margin: 0 auto; padding: 3.5rem 1.25rem 6rem; }
    h1 { font-size: 2.5rem; font-weight: 400; line-height: 1.1; letter-spacing: -.02em; margin: 0 0 .5rem; }
    h2 { font-size: 1.75rem; font-weight: 400; line-height: 1.2; letter-spacing: -.01em; margin: 5rem 0 0; }
    h3 { font-size: 1.25rem; font-weight: 600; line-height: 1.3; margin: 2.25rem 0 .25rem; }
    h4 { font-size: 1rem; font-weight: 600; margin: 1.25rem 0 0; }
    p { margin: .75rem 0; text-wrap: pretty; }
    ul { margin: .75rem 0; padding-left: 1.1rem; } li { margin: .4rem 0; }
    .sub, .meta, .tags { color: var(--soft); font-size: 1rem; }
    .sub { margin-top: .2rem; } .entry { display: flex; gap: 1rem; } .entry p { margin: .2rem 0; } .entry p:first-child { width: 6rem; flex: none; }
    nav { line-height: 2; } a { color: var(--link); text-underline-offset: .15em; }
  </style>
</head>
<body>
<main>
<h1>J. Alec Conti</h1>
<p>${esc(SUMMARY)}</p>
<nav aria-label="Books">${STATIC_BOOKS.map((x) => `<a href="#${x.id}">${esc(x.title)}</a>`).join(' · ')} · <a href="./">The bookshelf</a></nav>
${pages.join('\n\n')}
<article id="notebooks">
<h2>Notebooks</h2>
<p>${esc(live)}: <a href="${LEXICON_FEED}">public feed</a>.</p>
</article>
</main>
</body>
</html>
`);

const today = new Date().toISOString().slice(0, 10);
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', 'read.html'].map((x) => `  <url><loc>${SITE}/${x}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
