import assert from "node:assert/strict";
import test from "node:test";
import { indexReadingLanguages, languageDestination, translatedHref } from "../src/lib/reading-languages.mjs";

const entries = [
  ["", "Library"], ["guide", "Framework guide"], ["guide/start-hello", "Saying Hello"],
  ["es/guide", "Guía"], ["es/guide/start-hello", "Decir Hola"],
  ["fa/internals/code-style", "Code style"], ["sr-latn/internals/translation", "Translation"],
  ["sr-latn/internals/git", "Git"],
].map(([id,title]) => ({ id, data: { title } }));
const index = indexReadingLanguages(entries, ["en", "es", "fa", "sr-latn"]);

test("language options distinguish exact translations, real guides and languages with only selected pages", () => {
  const dest = (code,slug) => languageDestination(index,code,slug,"/docs/");
  assert.equal(dest("es","guide/start-hello").page,"/docs/es/guide/start-hello/");
  assert.equal(dest("es","documentation").page,null);
  assert.equal(dest("es","documentation").guide,"/docs/es/guide/");
  assert.equal(dest("fa","").guide,null);
  assert.deepEqual(dest("fa","").alternatives,[{title:"Code style",url:"/docs/fa/internals/code-style/"}]);
  assert.equal(dest("sr-latn","guide").alternatives.length,2);
  assert.equal(dest("en","").page,"/docs/");
});

test("saved language changes only matching same-site reading links and retains query and fragment", () => {
  const base = "/docs/";
  const use = href => translatedHref(href, "http://localhost/docs/documentation/", base, "es", index.get("es"));
  assert.equal(use("../guide/start-hello/?view=chapter#ancla"),"/docs/es/guide/start-hello/?view=chapter#ancla");
  for (const href of ["/docs/guide/", "/docs/fr/guide/start-hello/", "/docs/api/", "/unrelated/guide/", "/docs/guide/start-installation/", "https://example.com/docs/guide/", "#current","?search=test"]) {
    assert.equal(use(href),null,href);
  }
  assert.equal(translatedHref("/docs/guide/","http://localhost/docs/",base,"en",index.get("en")),null);
});
