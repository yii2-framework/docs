import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { snippetHash } from '../../plugins/remark-demos.mjs';
import { PROJECT_ROOT } from './hosting.mjs';
import taxonomy from '../data/demo-topics.json' with { type: 'json' };

export const topics = taxonomy.topics;

function phpSnippets(file) {
  if (!existsSync(file)) return new Map();
  const snippets = new Map();
  const lines = readFileSync(file, 'utf8').replace(/\r\n?/g, '\n').split('\n');
  const fence = String.fromCharCode(96).repeat(3);
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() !== fence + 'php') continue;
    const start = ++i;
    while (i < lines.length && lines[i].trim() !== fence) i++;
    const php = lines.slice(start, i).join('\n');
    snippets.set(snippetHash(php), php);
  }
  return snippets;
}

/** Uses the exact rendered catalog for this build. Editorial metadata only groups and labels its entries. */
export function loadDemoGallery(root = PROJECT_ROOT) {
  const packages = JSON.parse(readFileSync(path.join(root, 'packages.json'), 'utf8'));
  const sourcesFile = path.join(root, '.cache/sources.json');
  const sources = existsSync(sourcesFile) ? JSON.parse(readFileSync(sourcesFile, 'utf8')).packages : {};
  const entries = [];
  for (const pkg of packages.filter(p => p.demos)) {
    const file = path.join(root, '.cache/demos', pkg.name + '.json');
    if (!existsSync(file)) continue;
    const catalog = JSON.parse(readFileSync(file, 'utf8'));
    const checkouts = [sources[pkg.name]?.dir, pkg.localPath].filter(Boolean);
    const candidates = [
      ...checkouts.map(dir => path.resolve(root, dir, catalog.source)),
      path.join(root, 'src/content/docs/extensions', pkg.name, 'examples.md'),
    ];
    const snippets = new Map([...new Set(candidates)].flatMap(file => [...phpSnippets(file)]));
    for (const demo of catalog.demos) {
      if (demo.status !== 'rendered' || !demo.page) continue;
      const key = pkg.name + '/' + demo.slug;
      const editorial = taxonomy.items[key] ?? {};
      const php = snippets.get(demo.hash);
      if (php === undefined) throw new Error('Missing matching PHP source for rendered demo ' + key);
      entries.push({
        key, guide: `extensions/${pkg.name}/examples/#example-${demo.slug}`, package: pkg.name, owner: pkg.title, title: demo.title, href: demo.page, php,
        group: editorial.group ?? demo.title, topic: editorial.topic ?? 'integration',
        variant: editorial.variant ?? (demo.number > 1 ? 'Example ' + demo.number : ''),
        keywords: editorial.keywords ?? '',
      });
    }
  }
  const order = new Map(Object.keys(taxonomy.items).map((key, i) => [key, i]));
  return entries.sort((a, b) => (order.get(a.key) ?? Infinity) - (order.get(b.key) ?? Infinity));
}
