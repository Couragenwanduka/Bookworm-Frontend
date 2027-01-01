# Bookworm Web

A cozy reading room for public-domain books. Pick a spine off the shelf, read
in type that is kind to your eyes, and keep highlights and notes that stay
anchored to the text.

A ground-up rebuild of a 2023 bootcamp project, by Courage Nwanduka.

This repo is the Next.js reading app. It talks to the Go API in
[Bookworm_Backend](https://github.com/Couragenwanduka/Bookworm_Backend), reached through `/api/*` rewrites.

## Stack

| Part | Choice |
|---|---|
| API | Go 1.27, `net/http`, pgx, PostgreSQL |
| Books | Project Gutenberg via Gutendex; EPUBs parsed into chapters and paragraph blocks |
| Web | Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind 4 |

## Highlights and notes

Select text in the reader to highlight it in one of three colours or add a
note. Each highlight stores the block id, character offsets **and** the quoted
text; if the offsets ever drift, the quote finds the passage again
(`src/lib/anchor.ts`). Highlights, notes and your reading place live
in IndexedDB, so they work offline and without an account; the notebook
(`/notebook`) collects them by book.

## Reading companion

In the reader, **Companion** opens a panel that can give you "the story so far"
or answer a question about the page (select a passage and choose **Ask** to ask
about those lines). It runs on Claude (`claude-opus-5-6`) and sees only the
chapters you have reached, so it cannot spoil what comes next. Every answer cites
the lines it used, and each citation links back to that paragraph.

Limits, cost and credentials live in the API; see [Bookworm_Backend](https://github.com/Couragenwanduka/Bookworm_Backend).

## Read aloud

The reader's Listen button uses the browser's own voices (Web Speech API), so it
costs nothing and works offline. It reads a paragraph at a time from the first
paragraph on screen, in pieces of whole sentences (Chrome stops long
utterances), and highlights the paragraph being read.

## Sharing a shelf

Shelves live on the device, so "Share my shelf" saves a snapshot on the server
(`shared_shelves`, one per reader) behind a random link. The public page shows
only the books on the chosen shelves, never notes, progress or email, and is
kept out of search engines. Sharing again keeps the link; stopping deletes it.

## Run it locally

Needs Node 22 and [the API](https://github.com/Couragenwanduka/Bookworm_Backend) running on 127.0.0.1:8080 (set `API_URL`
otherwise; see `.env.example`).

```bash
npm install
npm run dev                      # http://localhost:3000
```

## Deploy

On Vercel's free Hobby plan: import this repo as a project named
`bookworm-reading-room`; no settings needed. On Vercel it proxies to the API at
`bookworm-reading-room-api.onrender.com` (set `API_URL` to change that). The
full guide is in [Bookworm_Backend's DEPLOY.md](https://github.com/Couragenwanduka/Bookworm_Backend/blob/main/DEPLOY.md).

## Tests

```bash
npm run typecheck && npm run lint && npm test && npm run build
```
