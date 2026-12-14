// Short names and their fully qualified forms use the same small, static JSON file.
export const SYMBOL_BUCKETS = 128;

function shortName(name) {
  return name.slice(name.lastIndexOf("\\") + 1);
}

export function symbolBucket(name) {
  let bucket = 0;
  for (const letter of shortName(name).toLowerCase()) {
    bucket = (bucket * 31 + letter.charCodeAt(0)) % SYMBOL_BUCKETS;
  }
  return String(bucket);
}

export function parseSymbol(query) {
  const match = /^(\\?[\p{L}_][\p{L}\p{N}_]*(?:\\[\p{L}_][\p{L}\p{N}_]*)*)(?:::(\$[\p{L}_][\p{L}\p{N}_]*|[\p{L}_][\p{L}\p{N}_]*(?:\(\))?))?$/u.exec(query.trim());
  if (!match) return null;
  return {
    type: match[1].replace(/^\\/, "").toLowerCase(),
    qualified: match[1].includes("\\"),
    member: match[2],
  };
}

// PHP type and method names are case-insensitive. Properties, constants and enum cases retain their case.
function matchingMember(members, member) {
  if (Object.hasOwn(members, member)) return member;
  if (member.startsWith("$")) return;
  const method = (member.endsWith("()") ? member : member + "()").toLowerCase();
  return Object.keys(members).find(key => key.endsWith("()") && key.toLowerCase() === method);
}

export function exactSymbols(bucket, query, base) {
  const matches = [];
  for (const [name, { slug, members }] of Object.entries(bucket)) {
    const candidate = query.qualified ? name : shortName(name);
    if (candidate.toLowerCase() !== query.type) continue;
    if (!query.member) {
      matches.push({ label: name, href: base + slug + "/" });
      continue;
    }
    const member = matchingMember(members, query.member);
    if (!member) continue;
    const target = members[member];
    const path = target.startsWith("#") ? slug + "/" + target : target;
    matches.push({ label: name + "::" + member, href: base + path });
  }
  return matches.sort((a, b) => a.label.localeCompare(b.label, "en"));
}
