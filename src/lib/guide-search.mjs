import { DOCS_VERSION } from "../site-meta.mjs";

// Match whole requests only. Package names, PHP symbols and other releases belong to normal search.
export function guideShortcuts(value, base, language) {
  if (language !== "en") return [];
  const term = value.trim().toLowerCase().replace(/\s+/g, " ");
  const version = "yii " + DOCS_VERSION;
  const guide = base + "guide/";
  const install = {
    label: "Install Yii " + DOCS_VERSION + " with Composer",
    href: guide + "start-installation/",
  };

  if (term === version || term === version + " guide" || term === "yii guide") {
    return [{ label: "The Definitive Guide to Yii " + DOCS_VERSION, href: guide }, install];
  }
  if (["install", "installation", "getting started", "yii install", "yii2-app-basic", "yiisoft/yii2-app-basic"].includes(term)) {
    return [install];
  }
  if (["composer create-project", "install yii", "install " + version, version + " installation"].includes(term)) {
    return [{ label: "Yii " + DOCS_VERSION + " installation commands", href: install.href + "#create-and-run-the-app" }];
  }
  return [];
}
