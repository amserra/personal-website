# Project pages

Status: approved 2026-12-29, then revised with Alexandre on the design canvas the same day

Canvas: https://claude.ai/artifact/Cmw7tvwAT3gu6oZKTpgLcu, page "Project pages (proposed)"

## Why

The resume lists three projects in a few bullets each. Alexandre wants to explain them properly, with screenshots, and to show the ones that are no longer live through a demo or a video.

## Goals

- One lasting page per project, in English and Portuguese: what it was, screenshots, an optional video.
- A project that is offline is still worth visiting.
- Pages are reached from the resume and the home page.

## Non-goals

- A projects tab, or an index page at `/projects/`. That address returns the 404 page until there is an index.
- Bringing finished projects back online.
- Generated social cards for projects. They use the site's default image for now.

## Approaches

1. **Project pages without a tab (chosen by Alexandre).** Undated, can be updated, and a tab can be added later without changing URLs. Costs a new page type in both languages.
2. **A blog post per project.** Almost no code, but dated and pushed down the list by newer posts.
3. **Expanded resume entries.** One place for everything, but it clutters a page meant for skimming.

## Decided by Alexandre

- Project pages, no tab.
- They explain the project and include screenshots.
- Projects that are no longer live get a demo or a video.
- Home page order: intro, newsletter, "Things I've built", latest writing. The newsletter stays where it is.
- On the resume, each project with a page has a visible "See screenshots and video" link as well as its linked name.
- The project title is the size of a section page title (`display-l`), so the video doesn't overpower it.

## Proposed (correct anything here)

### Page

```
Sep 2019 — Jun 2025 · no longer live
SportsIn
Sports events aggregator
Flutter, Django, React
-----------------------------------
[ video, if there is one ]
Text, with screenshots where they belong
-----------------------------------
Back to the resume
```

A live project shows a "visit" link in place of "no longer live". The resume tab is highlighted, since that is where the page belongs.

### Addresses

`/projects/sportsin/` and `/pt/projetos/sportsin/`. The last part is the same in both languages, so the language switch, `hreflang` and sitemap work with the existing route rules. Every project needs both translations; the build fails if one is missing.

### Content

- Text: `src/content/projects/<locale>/<project>.mdx`, with a summary, an optional live URL, an optional video and a draft flag.
- Name, description, period and tech come from `resume.ts`, so they are stated once. Each project there gets an id that matches its page's filename.
- The text needs Alexandre's own account. Nothing gets invented to fill a page.

### Links in

- Resume: when a project's page is published, its name becomes a link and a "See screenshots and video →" link appears under its tech list. A project without a video says "See screenshots →". The PDF is unchanged.
- Home: a short "Things I've built" list between the newsletter and the latest writing, showing only published projects. It is hidden while there are none.

### Screenshots

In `src/images/projects/<project>/`, so Astro optimises them. Wide ones fill the column; phone screenshots sit side by side, so one does not fill the screen. Each has alt text and an optional caption, in both languages.

### Video

- An MP4 (H.264) hosted on the site in `public/videos/projects/`, about a minute long. Cloudflare's limit is 25 MiB per file; aim for under 10 MB, since the file also lives in git.
- Has a poster image and controls, never plays by itself, and downloads nothing until play is pressed.
- Silent, so one recording serves both languages. The text next to it says what it shows.

### Order

Build the page type first, with SportsIn as the first project, then Prazus and HandOnVitals as their material is ready. Unfinished pages stay as drafts and are not linked.

## Needed from Alexandre

For each project: screenshots, a recording if wanted, and rough notes on why it was built, how it worked and what happened to it.

## Left to the builder

Component names, exact spacing within the existing tokens, and updates to `CLAUDE.md`, `docs/components.md` and `public/llms.txt`.

## Done when

- `pnpm build` and `pnpm check` are clean.
- Pages work in both languages and themes, and at 390px wide with no horizontal overflow.
- The language switch goes to the same project.
- Drafts appear nowhere: no page, link or sitemap entry.
- All four PDF variants are unchanged.
