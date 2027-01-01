// Builds the real site with the fixture projects and reads the HTML it ships.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function build(projectsDir: string) {
  const out = mkdtempSync(join(tmpdir(), "projects-build-"));
  execFileSync("pnpm", ["exec", "astro", "build", "--outDir", out], {
    env: { ...process.env, PROJECTS_DIR: projectsDir },
    stdio: "pipe",
  });
  return out;
}

const includes = (html: string, ...parts: string[]) => {
  for (const part of parts) assert.ok(html.includes(part), `missing: ${part}`);
};

let out: string | undefined;
const read = (file: string) => readFileSync(join(out!, file), "utf8");

before(() => {
  out = build("./tests/fixtures/projects");
});
after(() => {
  // `out` is undefined when the first build fails; the sync below must still run.
  if (out) rmSync(out, { recursive: true, force: true });
  // The builds share .astro/ with `pnpm dev`; put the real content back, or a
  // running dev server can't render project pages until it restarts.
  execFileSync("pnpm", ["exec", "astro", "sync"], { stdio: "pipe" });
});

test("the English page shows the resume facts, status and translation", () =>
  includes(
    read("projects/sportsin/index.html"),
    "Fixture text.",
    'content="Fixture summary"',
    "Sports events aggregator",
    "Sep 2019 — Jun 2025",
    "no longer live",
    'hreflang="pt-PT"',
    "/pt/projetos/sportsin/",
  ));

test("the Portuguese page is translated and links back", () =>
  includes(
    read("pt/projetos/sportsin/index.html"),
    "Texto de teste.",
    "Agregador de eventos desportivos",
    "já não está online",
    "/projects/sportsin/",
  ));

test("a prototype is labelled as one, not as no longer live", () => {
  const en = read("projects/rivercure/index.html");
  const pt = read("pt/projetos/rivercure/index.html");
  includes(en, "<span>prototype</span>");
  includes(pt, "<span>protótipo</span>");
  assert.ok(!en.includes("no longer live"));
  assert.ok(!pt.includes("já não está online"));
});

test("screenshots carry alt text, captions and their shape", () => {
  const html = read("projects/sportsin/index.html");
  const count = (part: string) => html.split(part).length - 1;
  assert.equal(count('alt="Fixture shot"'), 3);
  assert.equal(count("<figcaption"), 3);
  assert.equal(count('data-shape="tall"'), 2);
  assert.equal(count('data-shape="wide"'), 1);
});

test("the sitemap lists both pages", () =>
  includes(
    read("sitemap-0.xml"),
    "<loc>https://alexandreserra.com/projects/sportsin/</loc>",
    "<loc>https://alexandreserra.com/pt/projetos/sportsin/</loc>",
  ));

test("there is no projects index", () =>
  assert.equal(existsSync(join(out!, "projects/index.html")), false));

test("a project that breaks the rules fails the build, by name", () => {
  let output = "";
  try {
    rmSync(build("./tests/fixtures/broken"), { recursive: true, force: true });
  } catch (error) {
    const { stdout, stderr } = error as { stdout: Buffer; stderr: Buffer };
    output = `${stdout}${stderr}`;
  }
  includes(
    output,
    'Project "prazus" is published in en but not in pt.',
    'Project "nope" has no pt entry in resume.ts.',
    'Project "nope" has a different url in en and pt.',
    "Video missing.mp4 is not in public/videos/projects/.",
  );
});

test("the resume and home link to the project in each language", () => {
  const cases = [
    ["resume/index.html", "/projects/sportsin/"],
    ["index.html", "/projects/sportsin/"],
    ["pt/curriculo/index.html", "/pt/projetos/sportsin/"],
    ["pt/index.html", "/pt/projetos/sportsin/"],
  ];
  for (const [file, href] of cases) includes(read(file), `href="${href}"`);
});

test("the resume promises a video only when there is one", () => {
  includes(read("resume/index.html"), "See screenshots →");
  includes(read("pt/curriculo/index.html"), "Ver capturas de ecrã →");
  assert.ok(!read("resume/index.html").includes("See screenshots and video →"));
});

test("a role and a degree link to the project they led to", () => {
  const cases = [
    ["resume/index.html", "/projects/", "Research Collaborator", "Master(&#39;|')s degree in informatics engineering", "See"],
    ["pt/curriculo/index.html", "/pt/projetos/", "Colaborador de investigação", "Mestrado em engenharia informática", "Ver"],
  ];
  for (const [file, base, role, degree, see] of cases) {
    const html = read(file);
    for (const [name, id, title] of [["RiverCure", "rivercure", role], ["Maestro", "maestro", degree]]) {
      assert.match(html, new RegExp(`href="${base}${id}/"[^>]*>\\s*${title}`), `${file}: ${title}`);
      assert.match(html, new RegExp(`href="${base}${id}/"[^>]*>\\s*${see} ${name} →`), `${file}: ${name}`);
    }
  }
});

test("home lists projects before the latest writing", () => {
  const html = read("index.html");
  const heading = html.search(/Things I(&#39;|')ve built/);
  assert.ok(heading > 0, "heading missing");
  assert.ok(heading < html.indexOf("Latest writing"));
  includes(html, "Fixture summary");
});

// Only meaningful while every real project is a draft.
const realProjects = "./src/content/projects";
const drafts = [
  ["en", "projects"],
  ["pt", "projetos"],
].flatMap(([locale, section]) =>
  readdirSync(join(realProjects, locale))
    .filter((file) => /^draft:\s*true\s*$/m.test(readFileSync(join(realProjects, locale, file), "utf8")))
    .map((file) => `${section}/${file.replace(/\.mdx$/, "")}/`),
);

test("drafts appear nowhere", { skip: drafts.length === 0 && "every project is published" }, () => {
  const real = build(realProjects);
  try {
    const pages = ["index.html", "resume/index.html", "pt/index.html", "pt/curriculo/index.html", "sitemap-0.xml"];
    for (const draft of drafts) {
      for (const file of pages) {
        assert.ok(!readFileSync(join(real, file), "utf8").includes(`/${draft}`), `${file} links to ${draft}`);
      }
      assert.equal(existsSync(join(real, draft)), false, draft);
      assert.equal(existsSync(join(real, "pt", draft)), false, draft);
    }
  } finally {
    rmSync(real, { recursive: true, force: true });
  }
});
