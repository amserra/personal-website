// A project's story lives in src/content/projects/<locale>/<id>.mdx. Its name,
// description, period and tech come from the resume.ts entry with the same id.

import { statSync } from "node:fs";
import { getCollection, type CollectionEntry } from "astro:content";
import { mismatchErrors, projectErrors, videoError } from "@/lib/project-rules";
import { PROJECTS, type Entry } from "@/lib/resume";
import { LOCALES, withLocale, type Locale } from "@/lib/site";

export interface Project {
  id: string;
  href: string;
  page: CollectionEntry<"projects">;
  entry: Entry;
}

const byLocale = <T>(value: (locale: Locale) => T) =>
  Object.fromEntries(LOCALES.map((locale) => [locale, value(locale)])) as Record<Locale, T>;

/** Published projects in one locale, in resume order. Throws when a page breaks a rule. */
export async function getProjects(locale: Locale): Promise<Project[]> {
  const pages = await getCollection("projects", ({ data }) => !data.draft);

  const published = byLocale((l) =>
    pages.filter((p) => p.id.startsWith(`${l}/`)).map((p) => p.id.slice(l.length + 1)),
  );
  const resumeIds = byLocale((l) => PROJECTS[l].flatMap((entry) => entry.id ?? []));
  const videos = new Set(pages.flatMap((p) => p.data.video?.file ?? []));
  const errors = [
    ...projectErrors(published, resumeIds),
    ...published.en.flatMap((id) => {
      const [en, pt] = ["en", "pt"].map((l) => pages.find((p) => p.id === `${l}/${id}`));
      return en && pt ? mismatchErrors(id, en.data, pt.data) : [];
    }),
    ...[...videos].flatMap(
      (file) =>
        videoError(file, statSync(`public/videos/projects/${file}`, { throwIfNoEntry: false })?.size) ?? [],
    ),
  ];
  if (errors.length) throw new Error(errors.join("\n"));

  return PROJECTS[locale].flatMap((entry) => {
    const page = pages.find((p) => p.id === `${locale}/${entry.id}`);
    if (!entry.id || !page) return [];
    return { id: entry.id, href: withLocale(`/projects/${entry.id}`, locale), page, entry };
  });
}
