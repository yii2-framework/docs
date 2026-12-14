/* eslint-disable n/no-missing-import */
import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { publishedOrigin } from "./site-meta.mjs";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";

const schema = docsSchema({
  extend: z.object({
    frameworkVersion: z.string().optional(),
    // Exported descriptions can contain documentation links. Keep them local in a preview.
    description: z.string().transform((value) => {
      if (!process.env.FOLIO_PREVIEW_ORIGIN) return value;
      const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
      return value.replaceAll("](" + publishedOrigin + base, "](" + base);
    }).optional(),
  }),
});

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema }),
};
