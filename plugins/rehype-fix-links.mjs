import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { visit } from 'unist-util-visit';
import { pageUrl, resolveMarkdownLink } from './markdown-links.mjs';

import { importedGuideSlugs, publishedHref } from './published-links.mjs';

const CONTENT_DIR = fileURLToPath(new URL('../src/content/docs/', import.meta.url));

/** Resolve a browser link without changing its language, query or fragment. */
export function resolveMarkdownHref(href, sourceRelative, base, published, imported = new Map()) {
  const hosted = publishedHref(href, base, published, imported);
  if (hosted !== null) return hosted;
  const target = resolveMarkdownLink(href, sourceRelative);
  return target === null ? null : pageUrl(target.slug, base) + target.suffix;
}

let imports;

/**
 * Rewrite Markdown and raw anchor links before rehype-raw parses the document.
 *
 * @param {{ base?: string, publishedUrl?: string }} [options]
 */
export function rehypeFixLinks(options = {}) {
  const base = options.base ?? '/';
  const published = options.publishedUrl ? new URL(options.publishedUrl) : undefined;
  imports ??= importedGuideSlugs(CONTENT_DIR);

  return (tree, file) => {
    if (!file.path) return;
    const source = path.relative(CONTENT_DIR, file.path).split(path.sep).join('/');
    if (source.startsWith('../') || path.isAbsolute(source)) return;
    const resolve = (href) => resolveMarkdownHref(href, source, base, published, imports) ?? href;

    visit(tree, (node) => {
      if (node.type === 'element' && node.tagName === 'a' && typeof node.properties?.href === 'string') {
        node.properties.href = resolve(node.properties.href);
      } else if (node.type === 'raw' && /<a\s/i.test(node.value)) {
        node.value = node.value.replace(/<a\s(?:[^>"']|"[^"]*"|'[^']*')*>/gi, (tag) =>
          tag.replace(/(\shref\s*=\s*)(["'])(.*?)\2/i, (_, prefix, quote, href) =>
            prefix + quote + resolve(href) + quote));
      }
    });
  };
}
