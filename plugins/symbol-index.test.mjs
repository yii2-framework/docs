import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSymbolBuckets } from "./symbol-index.mjs";
import { exactSymbols, parseSymbol, symbolBucket } from "../src/lib/symbol-search.mjs";

const records = {
  "yii\\db\\ActiveRecord": {
    slug: "api/yii/db/activerecord", extends: "yii\\db\\BaseActiveRecord",
    members: { "find()": "method-find", "$db": "property-db" },
  },
  "yii\\db\\BaseActiveRecord": {
    slug: "api/yii/db/baseactiverecord",
    members: { "save()": "method-save", EVENT_INIT: "event-EVENT_INIT" },
  },
  "extension\\ActiveRecord": {
    slug: "extensions/example/reference/activerecord",
    members: { "find()": "method-find" },
  },
  "extension\\State": {
    slug: "extensions/example/reference/state", members: { Ready: "case-Ready" },
  },
};
const buckets = buildSymbolBuckets({ types: records });
function search(value) {
  const query = parseSymbol(value);
  return query ? exactSymbols(buckets[symbolBucket(query.type)], query, "/docs/") : [];
}

test("fully qualified types, methods and inherited declarations use generated routes and anchors", () => {
  assert.equal(search("\\yii\\db\\ActiveRecord")[0].href, "/docs/api/yii/db/activerecord/");
  assert.equal(search("yii\\db\\activerecord::FIND()")[0].href, "/docs/api/yii/db/activerecord/#method-find");
  assert.deepEqual(search("ActiveRecord::save()"), [{
    label: "yii\\db\\ActiveRecord::save()", href: "/docs/api/yii/db/baseactiverecord/#method-save",
  }]);
});

test("ambiguous short names list every namespace and exact member", () => {
  assert.equal(search("ActiveRecord").length, 2);
  assert.deepEqual(search("ActiveRecord::find").map(result => result.label),
    ["extension\\ActiveRecord::find()", "yii\\db\\ActiveRecord::find()"]);
  assert.deepEqual(search("\\ActiveRecord"), []);
});

test("property, event and enum spelling stays case-sensitive", () => {
  assert.equal(search("ActiveRecord::$db")[0].href, "/docs/api/yii/db/activerecord/#property-db");
  assert.equal(search("ActiveRecord::EVENT_INIT")[0].href, "/docs/api/yii/db/baseactiverecord/#event-EVENT_INIT");
  assert.equal(search("State::Ready")[0].href, "/docs/extensions/example/reference/state/#case-Ready");
  assert.deepEqual(search("State::ready"), []);
  assert.deepEqual(search("ActiveRecord::$DB"), []);
});

test("prose, partial methods and unknown identifiers leave full-text search in charge", () => {
  for (const value of ["Active Record", "yii\\db\\", "ActiveRecord::", "ActiveRecord::$db()", ""]) {
    assert.equal(parseSymbol(value), null);
  }
  for (const value of ["Missing", "ActiveRecord::unknown()", "State::constructor"]) {
    assert.deepEqual(search(value), []);
  }
});
