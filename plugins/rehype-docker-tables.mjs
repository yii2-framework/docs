import path from "node:path";
import { fileURLToPath } from "node:url";
import { select, selectAll } from "hast-util-select";
import { SKIP, visit } from "unist-util-visit";
import { dockerTestSections } from "../src/lib/docker-sections.mjs";

const directory = fileURLToPath(new URL("../src/content/docs/development-tools/docker/", import.meta.url));

// Let a wide table scroll independently, with a keyboard focus stop and a name
// from its nearest section. Preserve the native table and column headings.
export function rehypeDockerTables() {
  return (tree, file) => {
    if (!file.path || path.dirname(file.path) !== path.resolve(directory)) return;
    let heading = "_top";
    visit(tree, "element", (node, index, parent) => {
      if (/^h[2-6]$/.test(node.tagName) && node.properties.id) heading = node.properties.id;
      if (node.tagName !== "table" || !parent || index === undefined) return;

      if (path.basename(file.path) === "testing.md" && heading === "test-files") {
        for (const row of selectAll("tbody > tr", node)) {
          const filename = select("td:first-child code", row)?.children[0]?.value;
          const id = dockerTestSections.get(filename);
          if (id) Object.assign(row.properties, { id, tabIndex: -1 });
        }
      }
      parent.children[index] = {
        type: "element",
        tagName: "div",
        properties: {
          className: ["docker-table"],
          role: "region",
          ariaLabelledBy: heading,
          tabIndex: 0,
        },
        children: [node],
      };
      return SKIP;
    });
  };
}
