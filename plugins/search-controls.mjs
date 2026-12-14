import { fileURLToPath } from "node:url";

const searchUI = fileURLToPath(new URL("../src/lib/scoped-search-ui.mjs", import.meta.url));
const pageActions = fileURLToPath(new URL("../src/components/SearchIgnoredPageActions.astro", import.meta.url));

/** Replace only these two imports. Astro compiles its templates and the hoisted browser script separately. */
export function searchControls() {
  return {
    name: "docs:scoped-search",
    enforce: "pre",
    resolveId(source, importer = "") {
      const file = importer.split("?")[0].replaceAll("\\", "/");
      if (source === "@pagefind/default-ui" && file.endsWith("/@astrojs/starlight/dist/components/Search.astro")) {
        return searchUI;
      }
      if (source === "../components/PageActions.astro" &&
        file.endsWith("/starlight-llm-actions/dist/overrides/PageTitle.astro")) {
        return pageActions;
      }
    },
  };
}
