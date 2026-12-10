import { closeSync, openSync, readSync } from "node:fs";

export const FALLBACK_REDIRECT_PREFIX =
  '<!doctype html><html lang="en" data-fallback-redirect>';

/**
 * Filters the built HTML before the sitemap constructs its hreflang groups.
 * Genuine translations and custom pages do not need a Markdown counterpart.
 */
export function fallbackSitemapOptions({ site, base, outDir }, locales) {
  const siteBase = new URL(base.replace(/\/?$/, "/"), site).href;
  const marker = Buffer.from(FALLBACK_REDIRECT_PREFIX);
  const prefix = Buffer.alloc(marker.length);
  return {
    i18n: {
      defaultLocale: "root",
      locales: Object.fromEntries(
        Object.entries(locales).map(([key, { lang }]) => [key, lang]),
      ),
    },
    filter(page) {
      if (!page.startsWith(siteBase)) return true;
      const relative = page.slice(siteBase.length);
      if (!Object.hasOwn(locales, relative.split("/", 1)[0])) return true;
      const file = new URL(relative.replace(/\/?$/, "/index.html"), outDir);
      let fd;
      try {
        fd = openSync(file, "r");
        const count = readSync(fd, prefix, 0, prefix.length, 0);
        return count !== marker.length || !prefix.equals(marker);
      } catch (error) {
        if (error.code === "ENOENT" || error.code === "ENOTDIR") return true;
        throw error;
      } finally {
        if (fd !== undefined) closeSync(fd);
      }
    },
  };
}
