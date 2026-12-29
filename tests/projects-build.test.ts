// Builds the real site with the fixture projects and reads the HTML it ships.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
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

let out: string;
const read = (file: string) => readFileSync(join(out, file), "utf8");

before(() => {
  out = build("./tests/fixtures/projects");
});
after(() => rmSync(out, { recursive: true, force: true }));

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
  assert.equal(existsSync(join(out, "projects/index.html")), false));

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
    "Video missing.mp4 is not in public/videos/projects/.",
  );
});
