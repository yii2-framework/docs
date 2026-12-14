import { getCollection } from "astro:content";
import { DOCS_VERSION } from "../site-meta.mjs";
import { readingLanguages } from "../lib/reading-language-data";
import { languageDestination } from "../lib/reading-languages.mjs";

/** A single shared index of actual translations; downloaded when a reader selects or has saved a language. */
export async function GET() {
  const data = await readingLanguages();
  const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
  const versioned = await getCollection("docs", ({ data }) => Boolean(data.frameworkVersion));
  const pages = Object.fromEntries([...data].map(([code, entries]) => {
    const { guide, alternatives } = languageDestination(data, code, "", base);
    const prefix = code === "en" ? "" : code + "/";
    const editions = Object.fromEntries(versioned.filter(entry => entry.id.startsWith(prefix) && entries.has(entry.id.slice(prefix.length)))
      .map(entry => [entry.id.slice(prefix.length), { version: entry.data.frameworkVersion, title: entry.data.title }]));
    return [code, { pages: code === "en" ? [] : [...entries.keys()], guide, alternatives, editions }];
  }));
  return Response.json({ currentEdition: DOCS_VERSION, languages: pages });
}
