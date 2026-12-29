# Project Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give each project a lasting page in English and Portuguese, with screenshots and an optional video, reached from the resume and the home page.

**Architecture:** A `projects` content collection holds the story; `resume.ts` stays the source for name, description, period and tech, joined by an `id`. Pure rules live in `project-rules.ts` (no Astro imports, so Node can test them); `projects.ts` does the collection work. Both locales render one shared view, as every other page does.

**Tech Stack:** Astro 7, MDX, Tailwind 4, zod, Node's built-in test runner. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-29-project-pages-design.md`

**Visual reference:** the design canvas, https://claude.ai/artifact/Cmw7tvwAT3gu6oZKTpgLcu, page "Project pages (proposed)". Where it and this plan disagree on spacing, follow the canvas.

## Global Constraints

- pnpm only. `pnpm check` stays at 0 errors, 0 warnings.
- No projects tab and no index page at `/projects/`.
- URLs: `/projects/<id>/` and `/pt/projetos/<id>/`, same `<id>` in both. Internal links go through `withLocale`.
- Every project exists in both locales; the build fails otherwise.
- Never invent project facts. Draft text may only restate `resume.ts`.
- Images in `src/images/projects/<id>/`; videos in `public/videos/projects/`, MP4, at most 25 MiB.
- Videos: controls, poster, `preload="none"`, no autoplay.
- Existing colour tokens and type classes only. `display-*`/`body-*` classes don't work through Tailwind variants.
- Sentence case, no emoji, no exclamation marks. PT copy is European Portuguese.
- The CV PDF does not change.

## Review Focus

1. A project published in one language only: the build fails and names the project and locale (Task 1).
2. A page whose filename matches no resume project: the build fails and names it, rather than rendering without a title (Task 1).
3. A video that is missing or over 25 MiB: the build fails with the file name, rather than the deploy failing or the player being dead (Task 1).
4. Every project still a draft: no home heading, resume link, page or sitemap entry (Task 4).
5. A tall phone screenshot: at 390px it sits two to a row without overflow (Task 3).

---

### Task 1: Project data and rules

**Files:**
- Create: `src/lib/project-rules.ts`, `src/lib/projects.ts`, `tests/project-rules.test.ts`, `src/content/projects/{en,pt}/sportsin.mdx`
- Modify: `src/content.config.ts`, `src/lib/resume.ts`, `src/lib/routes.ts`, `package.json`

**Interfaces:**
- Produces, in `project-rules.ts`:
  - `MAX_VIDEO_BYTES = 25 * 1024 * 1024`
  - `projectErrors(published: Record<Locale, string[]>, resumeIds: Record<Locale, string[]>): string[]`
  - `videoError(file: string, bytes: number | undefined): string | undefined`
- Produces, in `projects.ts`:
  - `interface Project { id: string; href: string; page: CollectionEntry<"projects">; entry: Entry }`
  - `getProjects(locale: Locale): Promise<Project[]>`: published only, in resume order; throws the joined rule errors.
- `Entry` in `resume.ts` gains `id?: string`.

- [ ] **Step 1: Write the failing tests** in `tests/project-rules.test.ts` (`node:test`, `node:assert/strict`)

```ts
const ids = { en: ["prazus", "sportsin"], pt: ["prazus", "sportsin"] };

test("accepts a project in both locales", () =>
  assert.deepEqual(projectErrors({ en: ["sportsin"], pt: ["sportsin"] }, ids), []));
test("names a missing translation", () =>
  assert.deepEqual(projectErrors({ en: ["sportsin"], pt: [] }, ids),
    ['Project "sportsin" is published in en but not in pt.']));
test("names a page with no resume entry", () =>
  assert.deepEqual(projectErrors({ en: ["nope"], pt: ["nope"] }, ids),
    ['Project "nope" has no en entry in resume.ts.', 'Project "nope" has no pt entry in resume.ts.']));
test("checks the video file", () => {
  assert.equal(videoError("a.mp4", 1000), undefined);
  assert.equal(videoError("a.mp4", MAX_VIDEO_BYTES), undefined);
  assert.equal(videoError("a.mp4", undefined), "Video a.mp4 is not in public/videos/projects/.");
  assert.equal(videoError("a.mp4", MAX_VIDEO_BYTES + 1), "Video a.mp4 is over Cloudflare's 25 MiB limit.");
});
test("project routes translate both ways", () => {
  assert.equal(localizePath("/projects/sportsin", "pt"), "/pt/projetos/sportsin/");
  assert.deepEqual(stripLocale("/pt/projetos/sportsin/"), { locale: "pt", path: "/projects/sportsin" });
});
```

- [ ] **Step 2:** Add the script `"test": "node --experimental-strip-types --test tests/*.test.ts"`. Run `pnpm test`. Expected: FAIL, module `project-rules.ts` not found. Import with relative paths and `.ts` extensions; if `astro check` objects, set `allowImportingTsExtensions: true` in `tsconfig.json`.
- [ ] **Step 3:** Implement `project-rules.ts`, and add `projects: "projetos"` to the `pt` entry of `SECTION_SLUGS`. Run `pnpm test`. Expected: 5 pass.
- [ ] **Step 4:** Add `id` to the PROJECTS entries in both locales: `prazus`, `handonvitals`, `sportsin`.
- [ ] **Step 5:** Add the `projects` collection, with the same `generateId` as `blog`. Its base is `process.env.PROJECTS_DIR ?? "./src/content/projects"`; the variable exists only so Task 2's test can build fixtures. Schema, using the `({ image }) =>` form:

```ts
summary: z.string(),
url: z.url().optional(),           // present means live
video: z.object({
  file: z.string().regex(/^[a-z0-9-]+\.mp4$/),
  poster: image(),
  label: z.string(),               // what the recording shows, for screen readers
}).optional(),
draft: z.boolean().default(false),
```

- [ ] **Step 6:** Implement `getProjects`. Read file sizes from `public/videos/projects/` with `node:fs`.
- [ ] **Step 7:** Create both `sportsin.mdx` drafts (`draft: true`): the summary and a one-paragraph body restate the two SportsIn resume bullets in that language.
- [ ] **Step 8:** Run `pnpm test && pnpm check && pnpm build`. Expected: all clean, and no `dist/projects`.
- [ ] **Step 9:** Commit: `add project content collection and rules`.

### Task 2: The page

**Files:**
- Create: `src/components/Prose.astro`, `src/components/views/ProjectPage.astro`, `src/pages/projects/[slug].astro`, `src/pages/pt/projetos/[slug].astro`, `tests/projects-build.test.ts`, `tests/fixtures/projects/{en,pt}/sportsin.mdx`
- Modify: `src/components/views/BlogPost.astro`, `src/lib/site.ts`

**Interfaces:**
- Consumes: `getProjects`, `Project`.
- Produces: `Prose.astro` (default slot, no props); `ProjectPage.astro` with `Props { project: Project }`; `UI[locale].projects`:

| Key | en | pt |
|---|---|---|
| `notLive` | no longer live | já não está online |
| `visit` | `(name) => "Visit " + name` | `(name) => "Visitar " + name` |
| `backToResume` | ← back to the resume | ← voltar ao currículo |
| `homeHeading` | Things I've built | Coisas que construí |
| `seeWithVideo` | See screenshots and video → | Ver capturas de ecrã e vídeo → |
| `seeScreenshots` | See screenshots → | Ver capturas de ecrã → |

- [ ] **Step 1: Write the failing test.** Fixtures are published, have no `url`, and have the summaries `Fixture summary` and `Resumo de teste`. The test runs `pnpm exec astro build --outDir <temp dir>` once with `PROJECTS_DIR=./tests/fixtures/projects`, then asserts:
  - `projects/sportsin/index.html` contains `Sports events aggregator`, `Sep 2019 — Jun 2025`, `no longer live`, `hreflang="pt-PT"` and `/pt/projetos/sportsin/`
  - `pt/projetos/sportsin/index.html` contains `Agregador de eventos desportivos`, `já não está online` and `/projects/sportsin/`
  - `sitemap-0.xml` contains both URLs
  - `projects/index.html` does not exist
- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL, page file missing.
- [ ] **Step 3:** Move the prose wrapper `<div>` and its class list from `BlogPost.astro` into `Prose.astro` unchanged, and use it there.
- [ ] **Step 4:** Add the UI strings, then build `ProjectPage.astro` in the spec's order: period and status (`meta`), name (`display-l` h1), description, tech list styled as in `ResumeSection`, `Separator`, `Prose` with the content, back link styled as in `BlogPost`. With a `url`, an outline `ButtonLink` labelled `visit(name)` replaces the status. Pass `active="resume"`, title `<name> — Alexandre Serra` and the summary as description to `Base`.
- [ ] **Step 5:** Add the two route files, in the shape of the blog's `[...slug].astro`.
- [ ] **Step 6:** Run `pnpm test && pnpm check && pnpm build`. Expected: clean. Compare a blog post before and after: no visual change.
- [ ] **Step 7:** Commit: `add project pages`.

### Task 3: Screenshots and video

**Files:**
- Create: `src/components/Screenshots.astro`, `src/components/ProjectVideo.astro`
- Modify: `src/components/views/ProjectPage.astro`, both fixtures, `tests/projects-build.test.ts`

**Interfaces:**
- `Screenshots.astro`: `Props { images: { src: ImageMetadata; alt: string; caption?: string }[] }`, imported directly in a project's MDX.
- `ProjectVideo.astro`: `Props { file: string; poster: ImageMetadata; label: string }`, rendered by `ProjectPage` above the prose when `video` is set.

- [ ] **Step 1:** Make the fixtures use `<Screenshots>` with two portrait images (`@/images/portrait.jpeg` twice, or a generated one if it isn't taller than wide) and one landscape photo from `src/images/photos/`, each with the alt `Fixture shot` and a caption. Assert the English page contains `alt="Fixture shot"` three times, `<figcaption`, and `data-shape="tall"` twice.
- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `Screenshots`: one `<figure data-shape="tall|wide">` per image, tall when height exceeds width. Grid of two columns, three from `sm`; wide figures span the full row. Use Astro's `Image`, a `border-border` edge, and captions styled as in `Me.astro`. `Prose` sets `[&_img]:my-8`, so the image needs `my-0!`.
- [ ] **Step 4:** Implement `ProjectVideo`: `<video controls playsinline preload="none">` with `aria-label={label}`, the poster through `getImage`, source `/videos/projects/<file>`, and width and height from the poster so the page doesn't jump. Cap its height at `70vh` for phone recordings.
- [ ] **Step 5:** Run `pnpm test && pnpm check`. Expected: clean.
- [ ] **Step 6:** Look at it: run the dev server with `PROJECTS_DIR=./tests/fixtures/projects`, both locales, both themes, at 390px and desktop. Check `scrollWidth <= innerWidth`. For the video, temporarily point a fixture at any local MP4, confirm nothing downloads before play, then remove both.
- [ ] **Step 7:** Commit: `add screenshots and video to project pages`.

### Task 4: Links in, and docs

**Files:**
- Modify: `src/components/ResumeSection.astro`, `src/components/views/Resume.astro`, `src/components/views/Home.astro`, `tests/projects-build.test.ts`, `CLAUDE.md`, `docs/components.md`, `public/llms.txt`

**Interfaces:**
- Consumes: `getProjects`; `homeHeading`, `seeWithVideo` and `seeScreenshots` from `UI[locale].projects`.
- `ResumeSection` gains `links?: Record<string, { href: string; label: string }>`, keyed by entry id.

- [ ] **Step 1: Write the failing tests.** Fixture build: `resume/index.html` and `index.html` link to `/projects/sportsin/`, their PT versions to `/pt/projetos/sportsin/`, and home contains `Things I've built` (allow for an escaped apostrophe) before `Latest writing`. The fixtures have no video, so the resumes contain `See screenshots →` and `Ver capturas de ecrã →`, and not `See screenshots and video →`. Second build with the real content directory, skipped once any real project is published: neither page contains `/projects/`, home lacks the heading, and the sitemap has no `/projects/`.
- [ ] **Step 2:** Run `pnpm test`. Expected: the fixture assertions FAIL.
- [ ] **Step 3:** In `ResumeSection`, wrap `entry.role` in a link when `links` has its id: `text-foreground`, underlined, `hover:text-primary-strong`, with the site's focus outline. Under the tech list, add a second link to the same `href` showing `label`, styled like the back link in `BlogPost`. `Resume.astro` passes `links` to the projects section only, with `seeWithVideo` as the label when the project has a video and `seeScreenshots` when it doesn't.
- [ ] **Step 4:** In `Home.astro`, add the section between `Subscribe` and latest writing: the same `meta` heading and rule, and rows with the hover treatment of `PostRow` showing name and summary. Render nothing when the list is empty.
- [ ] **Step 5:** Update the docs. `CLAUDE.md`: content tree, `pnpm test`, how to add a project, the 25 MiB limit. `docs/components.md`: `Prose` path, `Screenshots`, `ProjectVideo`, the `ResumeSection` link. `llms.txt`: one line on project pages, only once one is published.
- [ ] **Step 6:** Run `pnpm test && pnpm check && pnpm build`. Expected: clean, still 27 pages while SportsIn is a draft. Download all four CVs (en/pt × professional/full) and compare them with ones from `master`: same text, still one page.
- [ ] **Step 7:** With fixtures, click from home and resume to the project, switch language, and go back, in both locales.
- [ ] **Step 8:** Commit: `link project pages from the resume and home`.

---

## After this plan

Publishing SportsIn needs Alexandre's screenshots, notes and optional recording. Then: replace the draft text in both languages, add the media, remove `draft: true`, and add the `llms.txt` line.
