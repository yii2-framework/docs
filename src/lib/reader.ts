import { getEntry } from "astro:content";
import type { StarlightRouteData } from "@astrojs/starlight/route-data";

type Entry = StarlightRouteData["sidebar"][number];
type Group = Extract<Entry, { type: "group" }>;

const titles = new Map<string, Promise<string | undefined>>();

function sectionTitle(slug: string) {
  let title = titles.get(slug);
  if (!title) {
    title = getEntry("docs", slug).then(entry => entry?.data.title);
    titles.set(slug, title);
  }
  return title;
}

function chapterGroup(entries: Entry[], pathname: string) {
  let current: Group | undefined;
  let matchedLength = 0;

  function visit(items: Entry[], group?: Group) {
    for (const item of items) {
      if (item.type === "group") {
        visit(item.entries, item);
      } else if (item.isCurrent) {
        current = group;
        matchedLength = Infinity;
      } else if (item.href.startsWith("/") && item.href.length > matchedLength &&
        pathname.startsWith(item.href.replace(/\/?$/, "/"))) {
        // A class page has no sidebar entry of its own. Use its closest namespace.
        current = group;
        matchedLength = item.href.length;
      }
    }
  }

  visit(entries);
  return current;
}

export async function readerContext(route: StarlightRouteData, pathname: string) {
  const slug = route.locale && route.id.startsWith(route.locale + "/")
    ? route.id.slice(route.locale.length + 1)
    : route.id;
  const parts = slug.split("/");
  const area = parts[0];
  let scope = "documentation";
  if (area === "package-guides") {
    scope = parts.slice(0, 3).join("/");
  } else if (area === "extensions" || area === "development-tools") {
    scope = parts.slice(0, parts[2] === "reference" ? 3 : 2).join("/");
  } else if (["guide", "api", "cookbook", "internals", "project"].includes(area)) {
    scope = area;
  }

  const contentLocale = route.entryMeta.locale;
  const title = scope === "guide" && !contentLocale ? "Framework guide" :
    await sectionTitle(contentLocale ? contentLocale + "/" + scope : scope);
  return {
    group: chapterGroup(route.sidebar, pathname),
    scopeTitle: title || route.siteTitle,
    scopeHref: route.siteTitleHref.replace(/\/?$/, "/") + scope + "/",
    isScopeRoot: slug === scope,
  };
}
