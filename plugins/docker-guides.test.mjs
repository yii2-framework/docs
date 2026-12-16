import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { ExpressiveCode } from "@astrojs/starlight/expressive-code";
import { select, selectAll } from "hast-util-select";
import rehypeParse from "rehype-parse";
import { unified } from "unified";
import { dockerTestSections, movedDockerSections } from "../src/lib/docker-sections.mjs";
import { caddyfile } from "./caddyfile.mjs";
import { rehypeDockerTables } from "./rehype-docker-tables.mjs";

const root = "development-tools/docker";
const docs = fileURLToPath(new URL("../src/content/docs/", import.meta.url));

test("old Docker fragments resolve per page, including the two FrankenPHP sections", () => {
  const groups = ["", "/configuration", "/examples", "/testing"].map((slug) =>
    movedDockerSections(root + slug, "/preview/"),
  );
  assert.deepEqual(groups.map((links) => links.length), [16, 17, 3, 2]);
  const base = "/preview/development-tools/docker/";
  const github = "https://github.com/yii2-extensions/docker-images/blob/";
  for (const group of groups) {
    assert.equal(new Set(group.map(({ fragment }) => fragment)).size, group.length);
    for (const { href, label, fragment } of group) {
      assert.ok(label);
      if (fragment === "known-failures") {
        assert.equal(href, github + "v2.10.0/docs/testing.md#known-failures");
      } else if (fragment.startsWith("upgrading-from-")) {
        assert.ok(href.startsWith(github) && href.endsWith("/UPGRADE.md#" + fragment));
      } else {
        assert.ok(href.startsWith(base));
      }
    }
  }
  const destinations = groups.map((group) => Object.fromEntries(group.map((item) => [item.fragment, item.href])));
  assert.equal(destinations[0].frankenphp, base + "frankenphp/#quick-start");
  assert.equal(destinations[1].frankenphp, base + "frankenphp/#variables");
  assert.equal(destinations[1]["frankenphp-1"], base + "stopping/#frankenphp");
  assert.equal(destinations[2].frankenphp, base + "frankenphp/#check-a-running-container");
  assert.equal(destinations[3]["what-each-test-checks"], base + "testing/#test-files");
  assert.deepEqual(movedDockerSections("extensions/docker", "/"), []);
  assert.deepEqual(movedDockerSections(root + "/frankenphp", "/"), []);
});

function tables(page, html) {
  const parser = unified().use(rehypeParse, { fragment: true });
  const tree = parser.parse(html);
  rehypeDockerTables()(tree, { path: path.join(docs, page + ".md") });
  return tree;
}

test("only Docker tables get named, focusable scroll regions with intact headers and variables", () => {
  const table = "<table><thead><tr><th>Variable</th></tr></thead>" +
    "<tbody><tr><td><code>FRANKENPHP_MODE</code></td></tr></tbody></table>";
  const html = table + '<h2 id="variables">Variables</h2>' + table;
  const tree = tables(root + "/frankenphp", html);
  const regions = selectAll(".docker-table", tree);
  assert.deepEqual(regions.map((node) => node.properties.ariaLabelledBy), ["_top", "variables"]);
  for (const region of regions) {
    assert.equal(region.properties.role, "region");
    assert.equal(region.properties.tabIndex, 0);
    assert.equal(select("table th", region).children[0].value, "Variable");
    assert.equal(select("table td code", region).children[0].value, "FRANKENPHP_MODE");
  }
  assert.equal(selectAll(".docker-table", tables("extensions/docker/testing", html)).length, 0);
});

test("the 15 old test headings target their matching rows regardless of order", () => {
  const files = [...dockerTestSections.keys()].reverse();
  const html = '<h3 id="test-files">Test files</h3><table><tbody>' +
    files.map((name) => '<tr><td><code>' + name + '</code></td><td>Subject</td></tr>').join("") +
    '<tr><td>Other</td></tr></tbody></table>';
  const rows = selectAll("tr[id]", tables(root + "/testing", html));
  assert.equal(rows.length, 15);
  assert.equal(new Set(rows.map((row) => row.properties.id)).size, 15);
  for (const [index, row] of rows.entries()) {
    assert.equal(row.properties.id, dockerTestSections.get(files[index]));
    assert.equal(row.properties.tabIndex, -1);
  }
  assert.equal(rows[0].properties.id, "frankenphpbats-the-frankenphp-flavor-in-its-classic-and-worker-modes");
  assert.equal(selectAll("tr[id]", tables(root + "/examples", html)).length, 0);
});

test("Caddyfile syntax highlighting keeps the language and copyable code intact", async () => {
  const code = '# Health check\n@health {\n    path {$HEALTHCHECK_PATH}\n}\nrespond @health "OK" 200';
  const renderer = new ExpressiveCode({ shiki: { langs: [caddyfile] } });
  const { renderedGroupAst: tree } = await renderer.render({ code, language: "caddyfile" });
  assert.equal(select("pre", tree).properties.dataLanguage, "caddyfile");
  assert.equal(select("button", tree).properties.dataCode.replaceAll("\x7f", "\n"), code);
  const styles = new Map(selectAll("span[style]", tree).map((node) => [node.children[0].value, node.properties.style]));
  for (const token of ["# Health check", "@health", "respond", '"OK"', "{$HEALTHCHECK_PATH}"]) {
    assert.ok(styles.has(token), token);
    assert.notEqual(styles.get(token), styles.get("}"), token);
  }
});
