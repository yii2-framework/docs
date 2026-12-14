/** A published section can have a translated heading ID and an authored, language-independent alias. */
function findSectionTarget(doc: Document, id: string) {
  const target = doc.getElementById(id) ?? [...doc.getElementsByName(id)].find(el => el.tagName === "A");
  return target?.closest("main") ? target : null;
}

export function readingSection() {
  if (!location.hash) return null;
  let id = location.hash.slice(1);
  try { id = decodeURIComponent(id); } catch { /* A literal percent may belong to the ID. */ }
  const target = findSectionTarget(document, id);
  if (!target) return { title: id, ids: [] };
  const heading = target.closest("h1, h2, h3, h4, h5, h6");
  if (!heading) return { title: id, ids: [id] };
  const aliases = [...heading.querySelectorAll("[id], a[name]")].map(el => el.id || el.getAttribute("name")!);
  return { title: heading.textContent?.trim() || id, ids: [...new Set([...aliases, heading.id, id].filter(Boolean))] };
}

/** Only carry a fragment when the compiled destination has that ID or an alias of the source heading. */
export async function translatedSection(path: string, section: NonNullable<ReturnType<typeof readingSection>>) {
  if (!section.ids.length) return null;
  try {
    const response = await fetch(path, { headers: { Accept: "text/html" } });
    if (!response.ok || new URL(response.url).pathname !== path) return null;
    const doc = new DOMParser().parseFromString(await response.text(), "text/html");
    for (const id of section.ids) {
      const target = findSectionTarget(doc, id);
      if (target) {
        const heading = target.closest("h1, h2, h3, h4, h5, h6");
        return "#" + encodeURIComponent(heading?.id || id);
      }
    }
  } catch { /* The reader can still choose to open the chapter from the beginning. */ }
  return null;
}
