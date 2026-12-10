import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import sitemap from "@astrojs/sitemap";
import {
  FALLBACK_REDIRECT_PREFIX,
  fallbackSitemapOptions,
} from "./fallback-redirect.mjs";

test("sitemap retains real translations and removes redirect locations and alternates", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "docs-fallback-sitemap-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const config = {
    base: "/docs",
    site: "https://example.test",
    outDir: pathToFileURL(dir + "/"),
    build: { format: "directory" },
  };
  const locales = {
    root: { lang: "en" },
    "pt-br": { lang: "pt-BR" },
    fr: { lang: "fr" },
  };
  const pages = [
    ["guide/", "<!doctype html><html lang=en>"],
    ["pt-br/guide/", '<!doctype html><html lang="pt-BR">'],
    ["fr/guide/", FALLBACK_REDIRECT_PREFIX + "<head></head>"],
    ["fr/custom/", '<html lang="fr"><p>' + FALLBACK_REDIRECT_PREFIX],
  ];
  for (const [pathname, html] of pages) {
    mkdirSync(join(dir, pathname), { recursive: true });
    writeFileSync(join(dir, pathname, "index.html"), html);
  }
  const { hooks } = sitemap(fallbackSitemapOptions(config, locales));
  await hooks["astro:config:done"]({ config });
  await hooks["astro:routes:resolved"]({ routes: [] });
  await hooks["astro:build:done"]({
    dir: config.outDir,
    pages: pages.map(([pathname]) => ({ pathname })),
    logger: { info() {} },
  });
  const xml = readFileSync(join(dir, "sitemap-0.xml"), "utf8");
  assert.doesNotMatch(xml, /fr\/guide\//);
  assert.match(xml, /<loc>https:\/\/example\.test\/docs\/fr\/custom\/<\/loc>/);
  for (const [lang, pathname] of [
    ["en", "guide/"],
    ["pt-BR", "pt-br/guide/"],
  ]) {
    const url = config.site + config.base + "/" + pathname;
    assert.ok(xml.includes(`<loc>${url}</loc>`));
    assert.ok(xml.includes(`hreflang="${lang}" href="${url}"`));
  }
});
