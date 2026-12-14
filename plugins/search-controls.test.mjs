import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { transform } from "@astrojs/compiler-rs";
import { searchControls } from "./search-controls.mjs";

const plugin = searchControls();
test("resolves the dependency in Starlight's compiled browser script only", () => {
  const id = fileURLToPath(import.meta.resolve("@astrojs/starlight/components/Search.astro"));
  const compiled = transform(readFileSync(id, "utf8"), { filename: id });
  assert.ok(compiled.scripts.some(script => script.code.includes("@pagefind/default-ui")));
  assert.match(plugin.resolveId("@pagefind/default-ui", id + "?astro&type=script&index=0&lang.ts"),
    /scoped-search-ui\.mjs$/);
  assert.equal(plugin.resolveId("@pagefind/default-ui", "/src/lib/scoped-search-ui.mjs"), undefined);
});

test("wraps just the compiled import of the copy controls, leaving the title and print configuration intact", () => {
  const id = fileURLToPath(import.meta.resolve("starlight-llm-actions/overrides/PageTitle.astro"));
  const compiled = transform(readFileSync(id, "utf8"), { filename: id });
  assert.match(compiled.code, /from ["']\.\.\/components\/PageActions\.astro["']/);
  assert.match(plugin.resolveId("../components/PageActions.astro", id), /SearchIgnoredPageActions\.astro$/);
  assert.equal(plugin.resolveId("starlight-llm-actions/components/PageActions.astro", id), undefined);
});
