# Working on this site

A 3D room in plain HTML, CSS and JavaScript. No framework, no dependencies to install, no build step. `README.md` explains the room, the files and how to change a book.

This file is public, like everything else in the repo. Never put keys or private details in it.

## Deploying

- **`main` is the live site.** Every push to `main` goes straight to https://alecconti.vercel.app. Nothing else does.
- **Start from `main`, and aim pull requests at `main`.** Work merged into any other branch never goes live. This has happened: three pull requests went into `revert-1-new-website` and had to be rescued.
- **Every other branch gets its own preview link** from Vercel when it is pushed.
- Don't push to `main`, merge, roll back, or change Vercel settings or domains unless Alec asks for it.

The Vercel project is `alecconti`, in the team `alec24`. Deploys come from git, so push a branch instead of running `vercel deploy` or `/deploy`.

After a push:

1. Find the deployment for your commit with the Vercel connector, and wait for `READY`. If it failed, read its build log.
2. Open the preview link and check the change there. If the network blocks it, use the connector's `web_fetch_vercel_url`.
3. Give Alec the preview link.

After a merge to `main`, check the production deployment the same way, then open https://alecconti.vercel.app.

## Before pushing

- Run `python3 -m http.server 8000` and look at the change in a browser, at desktop and phone sizes. In a cloud session with no graphics card, give the room about 25 seconds to draw before a screenshot.
- The Lexicon feed is blocked on localhost, so the notebooks can't load their live pages there. That error is expected. Check them on the preview.
- If you edited `js/books.js`, run `node tools/build-text.mjs` and commit what it changes. Never edit `read.html`, `llms.txt` or `sitemap.xml` by hand.

## Other places this touches

- `vercel.json` passes `/shelf.json` through to Lexicon, which is a separate repo and Vercel project. If the notebooks are empty on the live site, check Lexicon's `/api/public/shelf` first.
