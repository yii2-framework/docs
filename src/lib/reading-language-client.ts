import { readingSection, translatedSection } from "./reading-section";
import { translatedHref } from "./reading-languages.mjs";

type Reading = { title: string; url: string };
type Language = { pages: string[]; guide: string | null; alternatives: Reading[]; editions: Record<string, {version: string; title: string}> };
type Catalog = { currentEdition: string; languages: Record<string, Language> };
const preferenceKey = "docs-reading-language";
const fallbackKey = "docs-reading-fallback";

function savedLanguage() {
  try { return localStorage.getItem(preferenceKey); } catch { return null; }
}

function remember(code: string) {
  try { localStorage.setItem(preferenceKey, code); } catch { /* Storage can be disabled. */ }
}

function fallbackLanguage(path: string) {
  try {
    const item = sessionStorage.getItem(fallbackKey);
    sessionStorage.removeItem(fallbackKey);
    if (item) {
      const fallback = JSON.parse(item);
      if (fallback.path === path) return String(fallback.language);
    }
  } catch { /* The language selector still works without storage. */ }
  return null;
}

const host = document.querySelector<HTMLElement>("folio-reading-language");
if (host) setup(host);

function setup(host: HTMLElement) {
  // Starlight also renders the picker in the mobile chapter drawer. Both control this page's reading language.
  const selects = [...document.querySelectorAll<HTMLSelectElement>("folio-reading-language select")];
  const select = selects[0];
  const syncSelectors = (code: string) => { for (const control of selects) control.value = code; };
  const notice = host.querySelector<HTMLElement>("[data-language-notice]")!;
  const list = notice.querySelector("ul")!;
  const message = notice.querySelector("p")!;
  const { base = "/", current = "en", slug = "", english } = host.dataset;
  const discovery = !slug || slug === "documentation";
  const names = new Map([...select.options].map(option => [option.value, option.text]));
  const originalLinks = new Map<HTMLAnchorElement, string>();
  const requested = fallbackLanguage(location.pathname);
  let requestedLanguage = names.has(requested ?? "") ? requested : null;
  let latest = 0;
  let index: Promise<Catalog> | undefined;

  function catalog() {
    index ??= fetch(base + "reading-languages.json").then(response => {
      if (!response.ok) throw new Error("Reading language index unavailable");
      return response.json();
    }).catch(error => { index = undefined; throw error; });
    return index;
  }

  function show(text: string, links: Reading[], focus = false) {
    // Keep the native splash and reader panels in their normal document order.
    const title = document.querySelector<HTMLElement>("main #_top");
    const container = title?.closest(".sl-container") ?? document.querySelector("main");
    if (!container) return;
    const hubActions = slug === "documentation"
      ? document.querySelector<HTMLAnchorElement>('main .sl-markdown-content a[href="' + base + 'api/"]')?.closest("ul")
      : null;
    if (hubActions) hubActions.after(notice);
    else container.prepend(notice);
    message.textContent = text;
    list.replaceChildren(...links.map(link => {
      const item = document.createElement("li");
      const anchor = document.createElement("a");
      anchor.href = link.url;
      anchor.textContent = link.title;
      item.append(anchor);
      return item;
    }));
    notice.hidden = false;
    if (focus) {
      const menu = host.closest("details");
      if (menu) menu.open = false;
      const sidebar = document.querySelector<HTMLElement>("#starlight__sidebar:popover-open");
      if (sidebar) {
        // Starlight removes inert from the article in its popover toggle handler.
        sidebar.addEventListener("toggle", () => notice.focus(), { once: true });
        sidebar.hidePopover();
      } else {
        notice.focus();
      }
    }
  }

  function applyDiscoveryLinks(language: string, pages: Set<string>) {
    for (const [anchor, href] of originalLinks) anchor.setAttribute("href", href);
    originalLinks.clear();
    // Preserve editorial links within articles and explicit choices such as “Yii 22.0 in English”.
    if (!discovery || current !== "en" || language === "en") return;
    for (const anchor of document.querySelectorAll<HTMLAnchorElement>("main a[href]:not([hreflang])")) {
      if (notice.contains(anchor)) continue;
      const original = anchor.getAttribute("href")!;
      const href = translatedHref(original, location.href, base, language, pages);
      if (href) {
        originalLinks.set(anchor, original);
        anchor.setAttribute("href", href);
      }
    }
  }

  async function apply(language: string, selected: boolean) {
    const sequence = ++latest;
    syncSelectors(language);
    notice.hidden = true;
    if (language === current) {
      applyDiscoveryLinks("en", new Set());
      return;
    }
    try {
      const all = await catalog();
      const data = all.languages[language];
      if (sequence !== latest || !data) return;
      const pages = new Set(data.pages);
      const present = language === "en" ? english === "true" : pages.has(slug);
      const edition = data.editions[slug];
      const sameEdition = (host.dataset.edition || all.currentEdition) === (edition?.version || all.currentEdition);
      const exact = present && sameEdition;
      const path = base + (language === "en" ? "" : language + "/") + (slug ? slug + "/" : "");
      const target = exact || (language === "en" && present) ? path : discovery ? data.guide : null;
      const section = present ? readingSection() : null;
      const fragment = section ? await translatedSection(path, section) : "";
      if (sequence !== latest) return;
      const sectionNote = section && fragment === null
        ? " A matching section for “" + section.title + "” could not be found in the other edition."
        : "";
      const counterpart = path + location.search + (fragment ?? "");
      if (selected && target) {
        if (sectionNote) {
          show(sectionNote.trim(), [{ title: "Open the chapter in " + names.get(language) + " from the beginning", url: counterpart }], true);
        } else {
          location.assign(target === path ? counterpart : target + location.search);
        }
        return;
      }
      // An earlier edition is a separate choice, even when the article slugs match.
      for (const [id, item] of Object.entries(data.editions)) {
        if (item.version !== all.currentEdition) pages.delete(id);
      }
      applyDiscoveryLinks(language, pages);
      const name = names.get(language)!;
      if (present && !sameEdition) {
        const currentEdition = host.dataset.edition || all.currentEdition;
        const otherEdition = edition?.version || all.currentEdition;
        show("You are reading the Yii " + currentEdition + " edition in " + names.get(current) +
          ". The " + name + " chapter covers Yii " + otherEdition + "." + sectionNote, [
          { title: (edition?.title || "Read the Yii " + otherEdition + " chapter in " + name) +
              (sectionNote ? " (chapter start)" : ""), url: counterpart },
          ...data.alternatives.filter(link => link.url !== path),
        ], selected);
        return;
      }
      const text = exact
        ? "You are reading this page in " + names.get(current) + "."
        : "This page is available in " + names.get(current) + ". There is no " + name + " version of this page.";
      const links = exact
        ? [{ title: "Read this page in " + name, url: counterpart }]
        : data.alternatives;
      const invitation = exact ? "" : data.guide ? " Explore the guide in " + name + "." : " Available reading in " + name + ":";
      show(text + sectionNote + invitation, links, selected);
    } catch {
      if (sequence !== latest) return;
      show("The language list could not be loaded. Choose the language again to retry.", [], selected);
      syncSelectors(current);
    }
  }

  function restore() {
    const preferred = requestedLanguage ?? savedLanguage();
    void apply(preferred && names.has(preferred) ? preferred : current, false);
  }
  for (const control of selects) {
    control.addEventListener("change", () => {
      requestedLanguage = null;
      remember(control.value);
      void apply(control.value, true);
    });
  }
  // Published chapter links between editions also carry the current section when a reader follows them.
  document.addEventListener("click", async event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("main .sl-markdown-content a[href]") : null;
    if (!link || link.target || notice.contains(link) || !slug || !location.hash) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.hash || url.pathname === location.pathname) return;
    const other = [...names.keys()].find(code => code !== current &&
      url.pathname === base + (code === "en" ? "" : code + "/") + slug + "/");
    const section = other && readingSection();
    if (!section) return;
    event.preventDefault();
    const sequence = ++latest;
    const fragment = await translatedSection(url.pathname, section);
    if (sequence !== latest) return;
    const destination = url.pathname + (url.search || location.search);
    if (fragment) location.assign(destination + fragment);
    else show("A matching section for “" + section.title + "” could not be found in the other edition.",
      [{ title: "Open the chapter in " + names.get(other!) + " from the beginning", url: destination }], true);
  });
  window.addEventListener("hashchange", restore);
  window.addEventListener("pageshow", event => { if (event.persisted) restore(); });
  restore();
}
