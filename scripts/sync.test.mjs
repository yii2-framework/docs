// Self-tests of scripts/sync.mjs: `npm run test:sync` (`node --test scripts/sync.test.mjs`).

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { describe as summary, repeatsOpening } from "./lib/description.mjs";
import {
  convertPage,
  gitRemote,
  linkRewriter,
  missingOrderPages,
  packageNameMismatch,
  packagePages,
  packageSection,
  validateManifest,
} from "./sync.mjs";

const work = mkdtempSync(path.join(tmpdir(), "sync-test-"));

after(() => rmSync(work, { recursive: true, force: true }));

/** Creates a package directory with the given `composer.json` contents (`null` for none). */
function fakePackage(name, composer) {
  const dir = path.join(work, name);

  mkdirSync(dir, { recursive: true });
  if (composer !== null) {
    writeFileSync(path.join(dir, "composer.json"), composer);
  }

  return dir;
}

describe("packageNameMismatch", () => {
  test("matching name", () => {
    const dir = fakePackage(
      "match",
      JSON.stringify({ name: "yii2-extensions/bootstrap6" }),
    );

    assert.equal(packageNameMismatch(dir, "yii2-extensions/bootstrap6"), null);
  });

  test("template sources", () => {
    const dir = fakePackage(
      "template",
      JSON.stringify({ name: "yii2-extensions/template" }),
    );

    assert.equal(
      packageNameMismatch(dir, "yii2-extensions/bootstrap6"),
      "yii2-extensions/template",
    );
  });

  test("missing and invalid composer.json", () => {
    assert.equal(
      packageNameMismatch(fakePackage("none", null), "a/b"),
      "(no composer.json)",
    );
    assert.equal(
      packageNameMismatch(fakePackage("invalid", "{"), "a/b"),
      "(invalid composer.json)",
    );
  });
});

describe("validateManifest", () => {
  const valid = {
    name: "demo",
    title: "Demo",
    repo: "https://github.com/o/demo",
    ref: "main",
    docsDir: "docs",
    srcDir: "src",
    namespace: "o\\demo",
    localPath: "../demo",
    packagist: "o/demo",
  };

  test("accepts a complete entry", () => {
    assert.deepEqual(validateManifest([valid], "packages.json"), [valid]);
  });

  test("reports every missing key", () => {
    const { ref, packagist, ...partial } = valid;

    assert.throws(
      () => validateManifest([partial], "packages.json"),
      /"ref".*\n.*"packagist"/,
    );
  });

  test("a framework entry needs no docsDir; an unknown type is rejected", () => {
    const { docsDir, ...framework } = { ...valid, type: "framework" };

    assert.equal(docsDir, "docs");
    assert.deepEqual(validateManifest([framework], "packages.json"), [
      framework,
    ]);
    assert.throws(
      () => validateManifest([{ ...valid, type: "library" }], "packages.json"),
      /"type" must be one of/,
    );
    assert.throws(
      () =>
        validateManifest([{ ...framework, type: undefined }], "packages.json"),
      /"docsDir"/,
    );
  });

  test("rejects duplicates and an empty manifest", () => {
    assert.throws(
      () => validateManifest([valid, valid], "packages.json"),
      /duplicate name "demo"/,
    );
    assert.throws(
      () => validateManifest([], "packages.json"),
      /non-empty array/,
    );
  });

  test("accepts the known statuses only", () => {
    const template = { ...valid, status: "template" };

    assert.deepEqual(validateManifest([template], "packages.json"), [template]);
    assert.throws(
      () => validateManifest([{ ...valid, status: "draft" }], "packages.json"),
      /"status" must be one of/,
    );
  });
});

describe("gitRemote", () => {
  test("keeps an explicit HTTPS repository on HTTPS with command-local configuration", () => {
    assert.deepEqual(gitRemote("https://github.com/o/demo"), {
      options: [
        "-c",
        "url.https://github.com/o/demo/.insteadOf=https://github.com/o/demo/",
      ],
      url: "https://github.com/o/demo/",
    });
  });

  test("leaves non-HTTPS repositories unchanged", () => {
    assert.deepEqual(gitRemote("file:///tmp/demo"), {
      options: [],
      url: "file:///tmp/demo",
    });
  });
});

describe("packagePages", () => {
  test("keeps README and docs/index as separate linked pages", () => {
    const pages = packagePages("docs", ["index.md", "usage.md"]);
    assert.equal(pages.get("README.md"), "index.md");
    assert.equal(pages.get("docs/index.md"), "getting-started.md");
    const rewrite = linkRewriter({
      sourceDir: fakePackage("index-links", null),
      blobBase: "https://github.com/o/demo",
      ref: "main",
      docsDir: "docs",
      pages,
      images: new Set(),
    });
    assert.equal(
      rewrite("docs/index.md#installation", "README.md"),
      "getting-started.md#installation",
    );
    assert.equal(rewrite("../README.md", "docs/index.md"), "index.md");
  });

  test("rejects a conflicting getting-started page", () => {
    assert.throws(
      () => packagePages("docs", ["index.md", "getting-started.md"]),
      /conflicts/,
    );
  });
});

describe("linkRewriter", () => {
  const dir = fakePackage("links", null);
  const rewrite = linkRewriter({
    sourceDir: dir,
    blobBase: "https://github.com/o/demo",
    ref: "main",
    docsDir: "docs",
    pages: new Map([
      ["README.md", "index.md"],
      ["docs/installation.md", "installation.md"],
    ]),
    images: new Set(["docs/svgs/features.svg"]),
  });

  test("links between synced pages stay relative", () => {
    assert.equal(
      rewrite("docs/installation.md#requirements", "README.md"),
      "installation.md#requirements",
    );
    assert.equal(rewrite("../README.md", "docs/installation.md"), "index.md");
  });

  test("images point next to the page", () => {
    assert.equal(
      rewrite("./docs/svgs/features.svg", "README.md"),
      "./svgs/features.svg",
    );
  });

  test("repository images outside the copied docs directory use raw image URLs", () => {
    assert.equal(
      rewrite("images/preview.png", "README.md"),
      "https://github.com/o/demo/raw/main/images/preview.png",
    );
    assert.equal(
      rewrite(
        "../images/preview.svg?version=2#preview",
        "docs/installation.md",
      ),
      "https://github.com/o/demo/raw/main/images/preview.svg?version=2#preview",
    );
  });

  test("other files become GitHub URLs at ref; absolute URLs are kept", () => {
    assert.equal(
      rewrite("../src/Alert.php", "docs/installation.md"),
      "https://github.com/o/demo/blob/main/src/Alert.php",
    );
    assert.equal(
      rewrite("LICENSE", "README.md"),
      "https://github.com/o/demo/blob/main/LICENSE",
    );
    assert.equal(
      rewrite("https://example.com/x.md", "README.md"),
      "https://example.com/x.md",
    );
    assert.equal(rewrite("#top", "README.md"), "#top");
  });
});

describe("convertPage", () => {
  const options = {
    sourceFile: "docs/guide.md",
    fallbackTitle: null,
    packageTitle: "Demo",
    rewrite: (href) => href,
    order: 1,
    label: null,
    editUrl: "https://github.com/o/demo/edit/main/docs/guide.md",
    generatedFrom: "https://github.com/o/demo@main",
    extra: null,
  };

  test("title from the first H1, alerts become asides, badges are dropped", () => {
    const page = convertPage(
      [
        "# Guide",
        "",
        "[![Build](https://img.shields.io/badge/build-passing-green.svg)](https://ci.example.com)",
        "",
        "Installs the demo package with Composer.",
        "",
        "> [!WARNING]",
        "> Alpha release.",
        "",
        "```php",
        "# not a title",
        "```",
      ].join("\n"),
      options,
    );

    assert.match(page, /^---\n# Generated by scripts\/sync\.mjs/);
    assert.match(page, /\ntitle: "Guide"\n/);
    assert.match(
      page,
      /\ndescription: "Installs the demo package with Composer\."\n/,
    );
    assert.match(page, /\n:::caution\nAlpha release\.\n:::\n/);
    assert.match(page, /\n# not a title\n/);
    assert.doesNotMatch(page, /shields\.io|\n# Guide/);
  });

  test("the page title is plain text but inline code and links in the body survive", () => {
    const opening = "Run `frankenphp` with [Caddy](https://caddyserver.com/).";
    const page = convertPage("# The `frankenphp` flavor\n\n" + opening, options);
    assert.match(page, /\ntitle: "The frankenphp flavor"\n/);
    assert.ok(page.includes(opening));
  });

  test("suppress generated leads when the opening has Markdown or was shortened", () => {
    const first = "The `fpm` flavor serves PHP behind [nginx](https://nginx.org/).";
    const long = "The `frankenphp` flavor runs [FrankenPHP](https://frankenphp.dev/) " +
      "in the application directory ".repeat(8) + "under `tini`.";
    const introduction = "The `cli` flavor supports these commands:";
    for (const opening of [first, long, introduction]) {
      assert.equal(repeatsOpening(opening + "\n\nNext paragraph.", summary(opening)), true);
    }
    assert.ok(summary(long).endsWith("..."));
    assert.equal(repeatsOpening(first, "Choose a production image."), false);
    assert.equal(repeatsOpening("Short.\n\n" + first, summary(first)), false);
  });

  test("Packagist (poser) and StyleCI badges are dropped with their section", () => {
    const page = convertPage(
      [
        "# Guide",
        "",
        "Installs the demo package with Composer.",
        "",
        "## Quality code",
        "",
        "[![Latest Stable Version](https://poser.pugx.org/o/demo/v)](https://github.com/o/demo/releases)",
        "[![StyleCI](https://github.styleci.io/repos/711867018/shield?branch=main)](https://github.styleci.io/repos/1)",
        "",
        "## Next",
        "",
        "Read on.",
      ].join("\n"),
      options,
    );

    assert.doesNotMatch(page, /poser\.pugx\.org|styleci|## Quality code/);
    assert.match(page, /\n## Next\n\nRead on\.\n/);
  });
});

describe("packageSection", () => {
  const base = "https://github.com/o/demo";

  test("a published package links Packagist and the changelog", () => {
    const lines = packageSection(
      { packagist: "o/demo", status: "published" },
      base,
      "main",
      true,
    );

    assert.ok(
      lines.includes(
        "- Composer package: [o/demo](https://packagist.org/packages/o/demo).",
      ),
    );
    assert.ok(
      lines.includes(
        "- Changelog: [CHANGELOG.md](https://github.com/o/demo/blob/main/CHANGELOG.md).",
      ),
    );
  });

  test('a template repository links "Use this template" instead of Packagist', () => {
    const lines = packageSection(
      { packagist: "o/demo", status: "template" },
      base,
      "main",
      false,
    );

    assert.ok(
      lines.includes(
        "- Template repository: [create a package from it](https://github.com/o/demo/generate) on GitHub.",
      ),
    );
    assert.ok(!lines.some((line) => line.includes("packagist.org")));
    assert.ok(!lines.some((line) => line.includes("CHANGELOG.md")));
  });
});

describe("missingOrderPages", () => {
  test("lists the ordered pages without a guide file", () => {
    assert.deepEqual(
      missingOrderPages(
        ["installation", "development", "testing"],
        ["installation.md", "Testing.md", "examples.md"],
      ),
      ["development"],
    );
  });

  test("returns nothing when every ordered page exists", () => {
    assert.deepEqual(
      missingOrderPages(["installation"], ["installation.md", "examples.md"]),
      [],
    );
  });
});
