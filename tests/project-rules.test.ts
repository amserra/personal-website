import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_VIDEO_BYTES, mismatchErrors, projectErrors, videoError } from "../src/lib/project-rules.ts";
import { localizePath, stripLocale } from "../src/lib/routes.ts";

const ids = { en: ["prazus", "sportsin"], pt: ["prazus", "sportsin"] };

test("accepts a project in both locales", () =>
  assert.deepEqual(projectErrors({ en: ["sportsin"], pt: ["sportsin"] }, ids), []));

test("names a missing translation", () =>
  assert.deepEqual(projectErrors({ en: ["sportsin"], pt: [] }, ids), [
    'Project "sportsin" is published in en but not in pt.',
  ]));

test("names a page with no resume entry", () =>
  assert.deepEqual(projectErrors({ en: ["nope"], pt: ["nope"] }, ids), [
    'Project "nope" has no en entry in resume.ts.',
    'Project "nope" has no pt entry in resume.ts.',
  ]));

test("checks the video file", () => {
  assert.equal(videoError("a.mp4", 1000), undefined);
  assert.equal(videoError("a.mp4", MAX_VIDEO_BYTES), undefined);
  assert.equal(videoError("a.mp4", undefined), "Video a.mp4 is not in public/videos/projects/.");
  assert.equal(videoError("a.mp4", MAX_VIDEO_BYTES + 1), "Video a.mp4 is over Cloudflare's 25 MiB limit.");
});

test("names what differs between a project's two languages", () => {
  const live = { url: "https://example.com", video: { file: "a.mp4" } };
  assert.deepEqual(mismatchErrors("prazus", live, { ...live }), []);
  assert.deepEqual(mismatchErrors("prazus", {}, {}), []);
  assert.deepEqual(mismatchErrors("prazus", live, {}), [
    'Project "prazus" has a different url in en and pt.',
    'Project "prazus" has a different video file in en and pt.',
  ]);
  assert.deepEqual(mismatchErrors("prazus", { prototype: true }, { prototype: false }), [
    'Project "prazus" is a prototype in only one of en and pt.',
  ]);
});

test("project routes translate both ways", () => {
  assert.equal(localizePath("/projects/sportsin", "pt"), "/pt/projetos/sportsin/");
  assert.deepEqual(stripLocale("/pt/projetos/sportsin/"), { locale: "pt", path: "/projects/sportsin" });
});
