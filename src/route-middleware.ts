/* eslint-disable n/no-missing-import -- Astro virtual modules and sibling .mjs files are resolved by Vite. */
import { defineRouteMiddleware } from "@astrojs/starlight/route-data";
import { getCollection } from "astro:content";
import { isReferenceRoute } from "../plugins/reference-id.mjs";
import {
  buildDate,
  DOCS_VERSION,
  PROJECT_NAME,
  isFrameworkDocumentation,
} from "./site-meta.mjs";

type SidebarEntry =
  | { type: "link"; label: string; href: string; isCurrent: boolean }
  | { type: "group"; label: string; entries: SidebarEntry[] };

/** The package catalog is a single Astro route shared by all Starlight languages. */
function useSharedCatalog(entries: SidebarEntry[], localized: string, catalog: string) {
  for (const entry of entries) {
    if (entry.type === "group") {
      useSharedCatalog(entry.entries, localized, catalog);
    } else if (entry.href === localized) {
      entry.href = catalog;
    }
  }
}

/** Returns the chain of sidebar entries that leads to the current page, outermost first. */
function currentPath(entries: SidebarEntry[]): SidebarEntry[] | null {
  for (const entry of entries) {
    if (entry.type === "link" && entry.isCurrent) {
      return [entry];
    }

    if (entry.type === "group") {
      const inner = currentPath(entry.entries);

      if (inner) {
        return [entry, ...inner];
      }
    }
  }

  return null;
}

/** Returns the first link of a sidebar group, used as the URL of its breadcrumb item. */
function firstLink(entry: SidebarEntry): string | undefined {
  if (entry.type === "link") {
    return entry.href;
  }

  for (const child of entry.entries) {
    const href = firstLink(child);

    if (href) {
      return href;
    }
  }

  return undefined;
}

let entryTitles: Promise<Map<string, string>> | undefined;

/** Returns the titles of all `docs` entries by id (loaded once per build; `getEntry` would warn for a miss). */
function docsTitles(): Promise<Map<string, string>> {
  entryTitles ??= getCollection("docs").then(
    (entries) => new Map(entries.map((entry) => [entry.id, entry.data.title])),
  );

  return entryTitles;
}

/** Serializes JSON for an inline `<script>`: `<` is escaped so the content cannot close the element. */
function scriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/**
 * Adds the Open Graph image, version metadata and JSON-LD (`TechArticle` and `BreadcrumbList`) to every page head.
 */
export const onRequest = defineRouteMiddleware(async (context) => {
  const route = context.locals.starlightRoute;
  const site = context.site ?? new URL(context.url.origin);
  const homeUrl = new URL(import.meta.env.BASE_URL.replace(/\/?$/, "/"), site)
    .href;
  const pageUrl = new URL(context.url.pathname, site).href;
  const date = buildDate();
  const framework = isFrameworkDocumentation(route.id, route.locale);
  const { title, description, frameworkVersion = DOCS_VERSION } = route.entry.data;
  const modified = route.lastUpdated
    ? route.lastUpdated.toISOString().slice(0, 10)
    : date;

  if (route.locale) {
    const catalog = new URL("packages/", homeUrl).pathname;
    const localized = new URL(`${route.locale}/packages/`, homeUrl).pathname;
    useSharedCatalog(route.sidebar, localized, catalog);
    for (const entry of [route.pagination.prev, route.pagination.next]) {
      if (entry?.href === localized) entry.href = catalog;
    }
  }

  // Keep the optional setup skill in the sidebar without interrupting the course in either direction.
  for (const direction of ["next", "prev"] as const) {
    const link = route.pagination[direction];
    if (!link?.href.endsWith("/guide/skills/yii2-framework/")) continue;

    const chapter = direction === "next" ? "guide/start-workflow" : "guide/start-installation";
    const titles = await docsTitles();
    const localized = route.locale && `${route.locale}/${chapter}`;
    const id = localized && titles.has(localized) ? localized : chapter;
    route.pagination[direction] = {
      ...link,
      href: new URL(id + "/", homeUrl).pathname,
      label: titles.get(id) ?? chapter,
    };
  }

  const trail = currentPath(route.sidebar as SidebarEntry[]) ?? [];
  const crumbs = [
    { name: PROJECT_NAME, item: homeUrl },
    ...trail.map((entry, index) => ({
      name: entry.label,
      item:
        index === trail.length - 1
          ? pageUrl
          : new URL(firstLink(entry) ?? pageUrl, site).href,
    })),
  ];

  if (trail.length === 0 && pageUrl !== homeUrl) {
    // API reference type pages are not in the sidebar: their trail is the chain of namespace pages above them.
    if (isReferenceRoute(route.id, route.locale)) {
      const titles = await docsTitles();
      const parts = route.entry.id.split("/");

      for (let length = 1; length < parts.length; length++) {
        const id = parts.slice(0, length).join("/");
        const name = titles.get(id);

        if (name !== undefined) {
          crumbs.push({
            name,
            item: new URL(`${id}/`, homeUrl).href,
          });
        }
      }
    }

    crumbs.push({ name: title, item: pageUrl });
  }

  const graph = [
    {
      "@type": "TechArticle",
      headline: title,
      ...(description ? { description } : {}),
      inLanguage: route.entryMeta.lang,
      url: pageUrl,
      ...(framework ? { version: frameworkVersion } : {}),
      dateModified: modified,
      isPartOf: { "@type": "WebSite", name: PROJECT_NAME, url: homeUrl },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: crumb.item,
      })),
    },
  ];

  // Open Graph image: generated for English pages (src/pages/og); translations use the image of the English slug.
  const { id } = route.entry;
  const unprefixed =
    route.locale && (id === route.locale || id.startsWith(`${route.locale}/`))
      ? id.slice(route.locale.length + 1)
      : id;
  const englishId = unprefixed === "" ? "index" : unprefixed;

  const documents = await docsTitles();

  // A translation can share the English social card only when it describes the same edition.
  if (route.entry.id !== "404" && documents.has(englishId) && frameworkVersion === DOCS_VERSION) {
    const image = new URL(`og/${englishId}.png`, homeUrl).href;

    route.head.push(
      { tag: "meta", attrs: { property: "og:image", content: image } },
      {
        tag: "meta",
        attrs: { property: "og:image:width", content: "1200" },
      },
      {
        tag: "meta",
        attrs: { property: "og:image:height", content: "630" },
      },
      { tag: "meta", attrs: { name: "twitter:image", content: image } },
    );
  }

  // Only real translations are language alternates. The language picker can still use fallback URLs.
  const reference = isReferenceRoute(route.id, route.locale);
  const collectionPage = documents.has(route.entry.id || "index");
  route.head = route.head.filter(({ tag, attrs }) => {
    if (tag !== "link" || attrs?.rel !== "alternate" || typeof attrs.hreflang !== "string") return true;
    if (reference) return false;
    if (!collectionPage || typeof attrs.href !== "string" || !attrs.href.startsWith(homeUrl)) return true;

    const id = decodeURI(attrs.href.slice(homeUrl.length)).replace(/\/$/, "");
    return documents.has(id || "index");
  });

  route.head.push(
    ...(framework
      ? [
          {
            tag: "meta" as const,
            attrs: { name: "docs:version", content: frameworkVersion },
          },
        ]
      : []),
    { tag: "meta", attrs: { name: "docs:build-date", content: date } },
    {
      tag: "script",
      attrs: { type: "application/ld+json" },
      content: scriptJson({
        "@context": "https://schema.org",
        "@graph": graph,
      }),
    },
  );
});
