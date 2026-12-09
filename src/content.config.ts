/* eslint-disable n/no-missing-import */
import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { publishedOrigin } from "./site-meta.mjs";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";

// Exported page descriptions precede the rendered Markdown body. A preview keeps their documentation links local too.
const schema = process.env.FOLIO_PREVIEW_ORIGIN
  ? docsSchema({
      extend: z.object({
        description: z.string().transform((value) => {
          const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
          return value.replaceAll("](" + publishedOrigin + base, "](" + base);
        }).optional(),
      }),
    })
  : docsSchema();

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema }),
};
