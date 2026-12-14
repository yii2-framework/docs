import { getCollection } from "astro:content";
import { SITE_LOCALES } from "./navigation.mjs";
import { indexReadingLanguages } from "./reading-languages.mjs";

let indexed: Promise<Map<string, Map<string, string>>> | undefined;

export function readingLanguages() {
  indexed ??= getCollection("docs").then(entries => indexReadingLanguages(entries, ["en", ...SITE_LOCALES]));
  return indexed;
}
