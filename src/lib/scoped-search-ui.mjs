import { PagefindUI as DefaultUI } from "@pagefind/default-ui";

export class PagefindUI extends DefaultUI {
  constructor(options) {
    const root = document.querySelector(options.element);
    const picker = document.querySelector("#search-language-template").content.cloneNode(true);
    const select = picker.querySelector("select");
    const runtime = options.baseUrl.replace(/\/?$/, "/") + "search-runtime/";
    const upstreamResult = options.processResult;
    super({
      ...options,
      bundlePath: runtime,
      processResult(result) {
        upstreamResult?.(result);
        // Starlight's H1 identifies the same location as the page. Show its excerpt once,
        // followed by the genuine section matches Pagefind found.
        const summary = result.meta?.summary;
        delete result.meta.summary;
        const top = result.sub_results?.find(section => section.url === result.url + "#_top");
        if (top) {
          if (summary) {
            const text = document.createElement("span");
            text.textContent = summary;
            result.excerpt = text.innerHTML;
          } else {
            result.excerpt = top.excerpt;
          }
          result.sub_results = [{ ...top, url: result.url },
            ...result.sub_results.filter(section => section !== top && section.url !== result.url)];
        }
      },
    });
    const drawer = root.querySelector(".pagefind-ui__drawer");
    drawer.before(picker);
    select.addEventListener("change", async () => {
      const api = await import(/* @vite-ignore */ runtime + "pagefind.js");
      api.setLanguage(select.value);
      // The public filter API re-runs the current query, including an unchanged search string.
      this.triggerFilters({});
    });
  }
}
