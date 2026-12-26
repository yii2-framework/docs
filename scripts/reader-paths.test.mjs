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

test("the installer entry page links each guide and is linked from the hub and the sidebar", () => {
  const page = read("create-application.md");
  for (const target of [
    "development-tools/installer/index.md",
    "development-tools/installer/installation.md",
    "development-tools/installer/usage.md",
    "development-tools/starter/index.md",
    "development-tools/starter/configuration.md#database-configuration",
    "development-tools/starter-frontend/index.md",
    "development-tools/starter-runtime/index.md",
    "development-tools/docker/index.md",
    "extensions/scaffold/index.md",
  ]) {
    assert.ok(page.includes("](" + target + ")"), target);
  }
  assert.match(page, /runtime\/db\.sqlite/);
  assert.ok(page.includes("curl -fsSL https://raw.githubusercontent.com/yii2-framework/installer/main/install.sh | sh"));
  assert.ok(page.includes("yii-installer new my-app"));
  assert.ok(read("documentation.md").includes("](create-application.md)"));
  const config = readFileSync(new URL("../astro.config.mjs", import.meta.url), "utf8");
  assert.match(config, /label: "Development tools",\s+items: \[\s+\/\/[^\n]*\n\s+\{ label: "Create an application", slug: "create-application" \}/);
});

test("the scaffold page links the layer guides and follows the installer page in the hub and the sidebar", () => {
  const page = read("change-application.md");
  for (const target of [
    "create-application.md",
    "development-tools/starter-frontend/index.md",
    "development-tools/starter-runtime/index.md",
    "development-tools/starter/scaffold.md",
    "extensions/scaffold/console.md#add",
    "extensions/scaffold/console.md#prune",
    "extensions/scaffold/console.md#status",
  ]) {
    assert.ok(page.includes("](" + target + ")"), target);
  }
  assert.ok(page.includes("vendor/bin/scaffold status --exit-code"));
  assert.ok(read("create-application.md").includes("](change-application.md)"));
  assert.ok(read("documentation.md").includes("](change-application.md)"));
  const config = readFileSync(new URL("../astro.config.mjs", import.meta.url), "utf8");
  assert.match(config, /slug: "create-application" \},\s+\{ label: "Change an application", slug: "change-application" \}/);
});

test("the HTTP benchmark is reachable from the task index and development tools", () => {
  const page = read("benchmark.md");
  for (const target of [
    "extensions/psr-bridge/index.md",
    "extensions/road-runner/index.md",
    "extensions/franken-php/index.md",
    "extensions/debug/index.md",
    "development-tools/docker/index.md",
    "change-application.md#change-the-web-server",
    "guide/tutorial-performance-tuning.md",
  ]) {
    assert.ok(page.includes("](" + target + ")"), target);
  }
  assert.ok(read("documentation.md").includes("](benchmark.md)"));
  assert.ok(read("change-application.md").includes("](benchmark.md)"));
  const config = readFileSync(new URL("../astro.config.mjs", import.meta.url), "utf8");
  assert.match(config, /slug: "change-application" \},\s+\{ label: "Compare HTTP runtimes", slug: "benchmark" \}/);
});

test("the front page starts with the installer section, in the HTML home and in the Markdown version", () => {
  const home = readFileSync(new URL("../src/components/portal/Home.astro", import.meta.url), "utf8");
  const start = home.indexOf('<section aria-labelledby="start-title">');
  assert.ok(start > 0 && start < home.indexOf('<section aria-labelledby="live-examples-title">'));
  const section = home.slice(start, home.indexOf("</section>", start));
  assert.ok(section.includes('local("/create-application/")'));
  assert.ok(section.includes('local("/media/installer/images/yii-installer-new.mp4")'));
  assert.match(section, /<video class="start-video" controls preload="metadata"/);
  assert.doesNotMatch(section, /autoplay/);
  const mdx = read("index.mdx");
  const markdown = mdx.slice(mdx.indexOf("## Start a Yii 22.0 application"), mdx.indexOf("## Live examples"));
  assert.ok(mdx.indexOf("## Start a Yii 22.0 application") > 0 && markdown.length > 0);
  for (const command of [
    "curl -fsSL https://raw.githubusercontent.com/yii2-framework/installer/main/install.sh | sh",
    "yii-installer new my-app",
  ]) {
    assert.ok(section.includes(command), command);
    assert.ok(markdown.includes("\n" + command + "\n"), command);
    assert.ok(read("create-application.md").includes("\n" + command + "\n"), command);
  }
  assert.ok(markdown.includes("](create-application.md)"));
});
