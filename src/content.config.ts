import { defineCollection } from "astro:content";
import { z } from "zod";
import { glob } from "astro/loaders";

const blog = defineCollection({
  // Entry id is "<locale>/<filename>", and that filename is what pairs a post
  // with its translation. Without this, a `slug` in the frontmatter would
  // replace the id and break the pairing.
  loader: glob({
    pattern: "**/*.mdx",
    base: "./src/content/blog",
    generateId: ({ entry }) => entry.replace(/\.mdx$/, ""),
  }),
  schema: z.object({
    title: z.string(),
    // The post's URL segment. Optional: defaults to the filename. Set it on a
    // translation whose URL should be in its own language.
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).optional(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    summary: z.string(),
    // The four subject filters on the blog tab. Nothing else is allowed —
    // file a post under the closest of the four rather than adding a fifth.
    category: z.enum(["software", "travel", "personal", "history"]),
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  // Entry id is "<locale>/<id>", where <id> matches an entry in resume.ts and is
  // the URL segment in both locales. PROJECTS_DIR exists so the build test can
  // use its own fixtures.
  loader: glob({
    pattern: "**/*.mdx",
    base: process.env.PROJECTS_DIR ?? "./src/content/projects",
    generateId: ({ entry }) => entry.replace(/\.mdx$/, ""),
  }),
  schema: ({ image }) =>
    z.object({
      summary: z.string(),
      // Present means the project is live; without it the page says it no longer is,
      // or that it was a prototype.
      url: z.url().optional(),
      prototype: z.boolean().default(false),
      video: z
        .object({
          // A file in public/videos/projects/, at most 25 MiB.
          file: z.string().regex(/^[a-z0-9-]+\.mp4$/),
          poster: image(),
          // What the recording shows: the visible caption and the player's name.
          label: z.string(),
        })
        .optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { blog, projects };
