import { lookupOrder } from "./yii-links.mjs";
import { SYMBOL_BUCKETS, symbolBucket } from "../src/lib/symbol-search.mjs";

/** Use the same defining type and fragment as PHP links in the rendered guides. */
export function buildSymbolBuckets(map) {
  const buckets = Array.from({ length: SYMBOL_BUCKETS }, () => Object.create(null));
  for (const [name, { slug }] of Object.entries(map.types)) {
    const members = Object.create(null);
    for (const owner of lookupOrder(map, name)) {
      const definition = map.types[owner];
      if (!definition) continue;
      for (const [member, anchor] of Object.entries(definition.members)) {
        if (!Object.hasOwn(members, member)) {
          members[member] = (owner === name ? "" : definition.slug + "/") + "#" + anchor;
        }
      }
    }
    buckets[symbolBucket(name)][name] = { slug, members };
  }
  return buckets;
}
