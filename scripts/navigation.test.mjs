import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  NAVIGATION,
  SITE_LOCALES,
  currentNavigation,
} from "../src/lib/navigation.mjs";

test("documentation areas, including translations, mark Documentation as current", () => {
  for (const path of [
    "/docs/documentation/",
    "/docs/guide/start-installation/",
    "/docs/api/yii/base/widget/",
    "/docs/extensions/filepond/",
    "/docs/package-guides/php-forge/vite/",
    "/docs/development-tools/docker/testing/",
    "/docs/cookbook/",
    "/docs/project/ai-agents/",
    "/docs/internals/",
    "/docs/ecosystems/yii3/",
    "/docs/ja/guide/start-hello/",
    "/docs/pt-br/guide/",
  ]) {
    assert.equal(currentNavigation(path, "/docs/"), "documentation/", path);
  }
});

test("packages and examples mark their directory; general pages mark the library", () => {
  assert.equal(
    currentNavigation("/docs/packages/yii2-extensions/filepond/", "/docs/"),
    "packages/",
  );
  assert.equal(currentNavigation("/docs/packages/", "/docs"), "packages/");
  assert.equal(currentNavigation("/docs/examples/", "/docs/"), "examples/");
  for (const path of ["", "ja/", "about/", "projects/", "contribute"]) {
    assert.equal(currentNavigation("/docs/" + path, "/docs/"), "");
  }
});

test("other pages mark no item", () => {
  for (const path of ["/docs/guidelines/", "/elsewhere/guide/"]) {
    assert.equal(currentNavigation(path, "/docs/"), null, path);
  }
  assert.deepEqual(
    NAVIGATION.map(({ label }) => label),
    ["Library", "Documentation", "Examples", "Packages"],
  );
});

test("the locale list matches the locales of astro.config.mjs", () => {
  const config = readFileSync(
    new URL("../astro.config.mjs", import.meta.url),
    "utf8",
  );
  const block = /const locales = \{([\s\S]*?)\n\};/.exec(config)?.[1] ?? "";
  const keys = [...block.matchAll(/^\s+"?([a-z-]+)"?:/gm)]
    .map((match) => match[1])
    .filter((key) => key !== "root");

  assert.deepEqual([...SITE_LOCALES], keys);
});
