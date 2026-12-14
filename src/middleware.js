import { FALLBACK_REDIRECT_PREFIX } from "../plugins/fallback-redirect.mjs";
import { defineMiddleware } from "astro:middleware";
import { getRouteBySlugParam } from "virtual:yii-docs/starlight-routes";

export const onRequest = defineMiddleware((context, next) => {
  if (context.routePattern !== "/[...slug]") return next();

  const route = getRouteBySlugParam(context.params.slug);
  if (!route?.isFallback) return next();

  // Starlight normalizes the English home entry to the empty slug.
  const target = new URL(context.site ?? context.url);
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  target.pathname = base + "/" + (route.entry.id ? route.entry.id + "/" : "");
  target.search = target.hash = "";
  const escape = (value) =>
    value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
  const path = escape(target.pathname);
  const language = context.params.slug.split("/", 1)[0];
  // The destination explains a missing translation even on a first visit with no saved preference.
  const languageJSON = JSON.stringify(language).replaceAll("<", "\\u003c");

  // Pages serves static HTML. Keep deep links on the current host, including their query and fragment.
  const html = `${FALLBACK_REDIRECT_PREFIX}<head>
<meta charset="utf-8"><title>English documentation</title>
<meta name="robots" content="noindex"><link rel="canonical" href="${escape(target.href)}">
<script>const path=new URL(document.querySelector('link[rel="canonical"]').href).pathname;try{sessionStorage.setItem('docs-reading-fallback',JSON.stringify({language:${languageJSON},path}))}catch{}location.replace(path+location.search+location.hash)</script>
<meta http-equiv="refresh" content="0;url=${path}">
</head><body data-pagefind-ignore="all"><a href="${path}">Continue to the English documentation</a></body></html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
});
