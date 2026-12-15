import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { slug } from "github-slugger";
import { guideShortcuts } from "../src/lib/guide-search.mjs";
import { SITE_LOCALES } from "../src/lib/navigation.mjs";
import { DOCS_VERSION } from "../src/site-meta.mjs";

const docs = new URL("../src/content/docs/", import.meta.url);
const read = path => readFileSync(new URL(path, docs), "utf8");
const destinations = (query, language = "en") =>
  guideShortcuts(query, "/library/", language).map(item => item.href);

test("installation shortcuts resolve to the actual Composer section under the configured base", () => {
  const install = "/library/guide/start-installation/";
  const chapter = read("guide/start-installation.md");
  const headings = [...chapter.matchAll(/^#{2,6} (.+)$/gm)]
    .map(match => slug(match[1].replace(/<[^>]+>/g, "").trim()));

  const aliases = [...chapter.matchAll(/<span id="([^"]+)"><\/span>/g)].map(match => match[1]);
  const ids = [...headings, ...aliases];
  assert.equal(new Set(ids).size, ids.length, "heading IDs and aliases must be unique");
  for (const id of ["installing-yii", "installing-from-composer", "installing-via-composer", "verifying-installation"]) {
    assert.ok(ids.includes(id), id);
  }

  assert.deepEqual(destinations("  InStall  "), [install]);
  assert.deepEqual(destinations("yii " + DOCS_VERSION), ["/library/guide/", install]);
  for (const query of ["Composer  create-project", "install Yii", "install Yii " + DOCS_VERSION]) {
    const [href] = destinations(query);
    const [page, anchor] = href.split("#");
    assert.equal(page, install);
    assert.ok(headings.includes(anchor), anchor);
  }
  assert.ok(chapter.includes("yiisoft/yii2-app-basic:^" + DOCS_VERSION));
});

test("guide shortcuts do not take over package, symbol, archive or translated searches", () => {
  for (const query of ["", "install FilePond", "Yii", "yii\\grid\\GridView", "InstalledPackages", "Yii 2.0", "install yii 2.0"]) {
    assert.deepEqual(destinations(query), [], query);
  }
  for (const language of SITE_LOCALES) {
    assert.deepEqual(destinations("install", language), []);
  }
});

test("the current guide and the end of Getting Started stay in the current edition", () => {
  const hub = read("documentation.md").split("## Start with your task")[0];
  for (const page of ["guide/index.md", "guide/start-installation.md", "guide/start-workflow.md", "api/index.md"]) {
    assert.ok(hub.includes("](" + page + ")"), page);
  }
  const guide = read("guide/index.md");
  const next = read("guide/start-looking-ahead.md");
  assert.doesNotMatch(guide + next, /\/doc-2\.0\//);
  assert.match(guide, /\]\(intro-upgrade-from-v2\.md\)/);
  assert.match(guide, /\]\(intro-whats-new\.md\)/);
  assert.match(next, /\]\(index\.md\)/);
  assert.match(next, /\]\(\.\.\/api\/index\.md\)/);
});

test("the Yii 1.1 migration keeps its edition and offers the current upgrade path", () => {
  for (const code of ["", ...SITE_LOCALES]) {
    const prefix = code ? code + "/" : "";
    const path = prefix + "guide/intro-upgrade-from-v1.md";
    if (code && !existsSync(new URL(path, docs))) continue;
    const chapter = read(path);
    assert.match(chapter, /^frameworkVersion: "2\.0"$/m, path);
    const destination = (code ? "../../guide/" : "") + "intro-upgrade-from-v2.md";
    assert.ok(chapter.includes("](" + destination + ")"), path);
  }
});
