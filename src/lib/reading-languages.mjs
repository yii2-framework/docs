/** Index only real content entries; generated language fallbacks never appear in this collection. */
export function indexReadingLanguages(entries, languageCodes) {
  const translations = new Map(languageCodes.map(code => [code, new Map()]));
  for (const { id, data } of entries) {
    const [first, ...rest] = id.split("/");
    const translated = first !== "en" && translations.has(first);
    const language = translated ? first : "en";
    const slug = translated ? rest.join("/") : id;
    translations.get(language)?.set(slug === "index" ? "" : slug, data.title);
  }
  return translations;
}

/** The exact page takes precedence. A language without a guide index offers its actual translated pages. */
export function languageDestination(translations, language, slug, base) {
  const pages = translations.get(language);
  const url = id => base + (language === "en" ? "" : language + "/") + (id ? id + "/" : "");
  const discovery = slug === "" || slug === "documentation";
  const exact = pages?.has(slug) || (language === "en" && discovery);
  const alternatives = pages?.has("guide")
    ? [{ title: pages.get("guide"), url: url("guide") }]
    : [...(pages ?? [])].sort(([a], [b]) => a.localeCompare(b))
        .map(([id, title]) => ({ title, url: url(id) }));
  return {
    page: exact ? url(slug) : null,
    guide: pages?.has("guide") ? url("guide") : null,
    alternatives,
  };
}

/** Localize ordinary English guide links when the selected language actually has that page.
 * Keep authored localized destinations, external references, file downloads, search and fragment intact.
 */
export function translatedHref(href, pageUrl, base, language, slugs) {
  if (!href || href.startsWith("#") || href.startsWith("?") || language === "en") return null;
  const url = new URL(href, pageUrl);
  if (url.origin !== new URL(pageUrl).origin || !url.pathname.startsWith(base)) return null;
  const slug = url.pathname.slice(base.length).replace(/\/$/, "");
  // The discovery cover and guide CTA promise the English Yii 22.0 edition.
  // The language picker links directly to each language's own guide index.
  if (!slug || slug === "guide" || !slugs.has(slug)) return null;
  url.pathname = base + language + "/" + slug + "/";
  return url.pathname + url.search + url.hash;
}
