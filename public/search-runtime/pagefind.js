// Pagefind 1.6 selects its primary index and stemming engine from the document language.
const pageLanguage = document.documentElement.lang.toLowerCase();
let language = pageLanguage;
let settings = {};
const engines = new Map();

export function setLanguage(selected) {
  language = selected.toLowerCase();
}

export function options(config) {
  settings = { ...settings, ...config };
}

// A same-origin document lets Pagefind detect a different language without changing
// the reader's URL, document language or keyboard focus. Load only the chosen indexes.
function localizedEngine(lang) {
  const frame = document.createElement("iframe");
  frame.hidden = true;
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  document.body.append(frame);
  const doc = frame.contentDocument;
  doc.documentElement.lang = lang;
  const script = doc.createElement("script");
  script.type = "module";
  script.src = new URL("./language-engine.js", import.meta.url).href;
  return new Promise((resolve, reject) => {
    script.onload = () => resolve(frame.contentWindow.docsSearchEngine);
    script.onerror = () => {
      frame.remove();
      reject(Error("Could not load the search engine for " + lang));
    };
    doc.head.append(script);
  });
}

function engine() {
  const lang = language;
  if (!engines.has(lang)) {
    const instance = lang === pageLanguage ? import("../pagefind/pagefind.js") : localizedEngine(lang);
    engines.set(lang, instance.then(async api => {
      await api.options(settings);
      return api;
    }).catch(error => {
      engines.delete(lang);
      throw error;
    }));
  }
  return engines.get(lang);
}

export async function filters() { return (await engine()).filters(); }
export async function preload(...args) { return (await engine()).preload(...args); }
export async function search(...args) { return (await engine()).search(...args); }
