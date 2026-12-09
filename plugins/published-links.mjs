import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { contentPathToSlug, pageUrl } from './markdown-links.mjs';

/** Index only imported guide files. A repository, commit, PHP source file or edit link keeps its original destination. */
export function importedGuideSlugs(directory) {
  const links = new Map();

  for (const file of globSync('{extensions,development-tools}/*/*.md', { cwd: directory })) {
    const body = readFileSync(path.join(directory, file), 'utf8');
    const header = /^---\r?\n([\s\S]*?)\r?\n---/.exec(body)?.[1];
    const editUrl = /^editUrl: "(https:\/\/github\.com\/[^/]+\/[^/]+\/edit\/[^"]+\.md)"$/m.exec(header ?? '')?.[1];

    if (editUrl) {
      links.set(editUrl.replace('/edit/', '/blob/'), contentPathToSlug(file.split(path.sep).join('/')));
    }
  }

  // The contributor guides still cite these copies of the same articles in the framework repository.
  // Look up the actual translated source; versioned guides, commit links and other upstream files stay external.
  for (const file of globSync('{internals,*/internals}/{core-code-style,getting-started,git-workflow}.md', { cwd: directory })) {
    const slug = contentPathToSlug(file.split(path.sep).join('/'));
    const parts = slug.split('/');
    const locale = parts.length === 3 ? parts[0] : '';
    const upstream = { 'pt-br': 'pt-BR', 'sr-latn': 'sr-Latn', 'zh-cn': 'zh-CN' }[locale] ?? locale;
    const folder = upstream ? 'internals-' + upstream : 'internals';
    links.set('https://github.com/yiisoft/yii2/blob/master/docs/' + folder + '/' + parts.at(-1) + '.md', slug);
  }
  return links;
}

/** Rebase published resources and exact copies of imported guides to this site's deployment. */
export function publishedHref(href, base, published, imported, destination = pageUrl) {
  if (/^(?:https?:)?\/\//i.test(href)) {
    if (!URL.canParse(href, published)) return null;
    const url = new URL(href, published);
    if (url.username || url.password) return null;
    const suffix = href.match(/[?#].*$/)?.[0] ?? '';
    if (published && url.origin === published.origin) {
      const prefix = published.pathname.replace(/\/+$/, '');
      if (url.pathname === prefix || url.pathname.startsWith(prefix + '/')) {
        const resource = url.pathname.slice(prefix.length).replace(/^\/+/, '');
        return pageUrl('', base) + resource + suffix;
      }
    }
    const slug = imported.get(url.origin + url.pathname);
    return slug === undefined ? null : destination(slug, base) + suffix;
  }
  return null;
}
