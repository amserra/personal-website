// Pure rules for project pages, with no Astro imports, so Node can test them.
// projects.ts applies them: a broken rule fails the build.

import type { Locale } from "@/lib/routes";

/** Cloudflare refuses static files over this size. */
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

/** Every published project needs a page in both locales and an entry in resume.ts. */
export function projectErrors(
  published: Record<Locale, string[]>,
  resumeIds: Record<Locale, string[]>,
): string[] {
  const errors: string[] = [];
  for (const [locale, other] of [["en", "pt"], ["pt", "en"]] as const) {
    for (const id of published[locale]) {
      if (!published[other].includes(id))
        errors.push(`Project "${id}" is published in ${locale} but not in ${other}.`);
      if (!resumeIds[locale].includes(id))
        errors.push(`Project "${id}" has no ${locale} entry in resume.ts.`);
    }
  }
  return errors;
}

/** `bytes` is the file's size, or undefined when it doesn't exist. */
export function videoError(file: string, bytes: number | undefined): string | undefined {
  if (bytes === undefined) return `Video ${file} is not in public/videos/projects/.`;
  if (bytes > MAX_VIDEO_BYTES) return `Video ${file} is over Cloudflare's 25 MiB limit.`;
}

interface Shared {
  url?: string;
  prototype?: boolean;
  video?: { file: string };
}

/** Whether a project is live or a prototype, and its recording, are facts: both languages must agree. */
export function mismatchErrors(id: string, en: Shared, pt: Shared): string[] {
  const errors: string[] = [];
  if (en.url !== pt.url) errors.push(`Project "${id}" has a different url in en and pt.`);
  if (en.prototype !== pt.prototype)
    errors.push(`Project "${id}" is a prototype in only one of en and pt.`);
  if (en.video?.file !== pt.video?.file)
    errors.push(`Project "${id}" has a different video file in en and pt.`);
  return errors;
}
