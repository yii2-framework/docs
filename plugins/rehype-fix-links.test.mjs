import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { importedGuideSlugs, publishedHref } from './published-links.mjs';
import { markdownUrl } from './markdown-links.mjs';
import { rehypeFixLinks, resolveMarkdownHref } from './rehype-fix-links.mjs';

const published = new URL('https://yii2-framework.github.io/docs/');
const source = 'ja/guide/start-databases.md';
const resolve = (href) => resolveMarkdownHref(href, source, '/preview', published);

test('published and source-relative links retain the selected language, search and fragment', () => {
  assert.equal(resolve('input-forms.md?view=all#form'), '/preview/ja/guide/input-forms/?view=all#form');
  assert.equal(resolve(published + 'es/guide/start-hello/?a=b#x'), '/preview/es/guide/start-hello/?a=b#x');
  assert.equal(resolve('//yii2-framework.github.io/docs?lang=ja'), '/preview/?lang=ja');
  for (const file of ['api/yii/web/request/index.md', 'skills/a/SKILL.md', 'reference/yii2.json', 'llms.txt']) {
    assert.equal(resolve(published + file), '/preview/' + file);
  }
  for (const href of ['#top', '?view=all', 'mailto:example@example.org', '//example.org/docs/page',
    'https://yii2-framework.github.io/docs-archive/page/', 'https://yii2-framework.github.io/other/',
    'https://yii2-framework.github.io.example.org/docs/', 'https://example.org\\@yii2-framework.github.io/docs/']) {
    assert.equal(resolve(href), null);
  }
});

test('only imported guide files at their synced source revision become local reading links', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'yii-guide-links-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(path.join(dir, 'extensions', 'example'), { recursive: true });
  const repo = 'https://github.com/example/example/';
  writeFileSync(path.join(dir, 'extensions', 'example', 'getting-started.md'),
    '---\neditUrl: "' + repo + 'edit/main/docs/index.md"\n---\n');
  mkdirSync(path.join(dir, 'ru', 'internals'), { recursive: true });
  writeFileSync(path.join(dir, 'ru', 'internals', 'git-workflow.md'), '# Git');
  const guideLinks = importedGuideSlugs(dir);
  const upstream = 'https://github.com/yiisoft/yii2/blob/';
  const framework = (url) => publishedHref(upstream + url, '/docs', published, guideLinks);
  assert.equal(framework('master/docs/internals-ru/git-workflow.md'), '/docs/ru/internals/git-workflow/');
  assert.equal(framework('2.0.55/docs/internals-ru/git-workflow.md'), null);
  assert.equal(framework('master/docs/internals-es/git-workflow.md'), null);
  const link = (href) => resolveMarkdownHref(repo + href, source, '/docs', published, guideLinks);
  assert.equal(link('blob/main/docs/index.md?mode=full#examples'), '/docs/extensions/example/getting-started/?mode=full#examples');
  assert.equal(publishedHref(repo + 'blob/main/docs/index.md#examples', '/docs', published, guideLinks, markdownUrl),
    '/docs/extensions/example/getting-started/index.md#examples');
  for (const external of ['blob/1.0/docs/index.md', 'edit/main/docs/index.md', 'tree/main/docs',
    'blob/main/docs/missing.md', 'blob/main/src/Widget.php', 'issues/1']) {
    assert.equal(link(external), null);
  }
});

test('the HTML transform rewrites anchors, including single-quoted raw links, without altering code or metadata', () => {
  const href = published + 'es/guide/start-hello/';
  const tree = { type: 'root', children: [
    { type: 'element', tagName: 'a', properties: { href }, children: [] },
    { type: 'raw', value: "<a class='go' href = '" + href + "'>Guide</a><link href='" + href + "'>" },
    { type: 'element', tagName: 'code', children: [{ type: 'text', value: href }] },
  ] };
  const file = { path: fileURLToPath(new URL('../src/content/docs/' + source, import.meta.url)) };
  rehypeFixLinks({ base: '/preview', publishedUrl: published.href })(tree, file);
  assert.equal(tree.children[0].properties.href, '/preview/es/guide/start-hello/');
  assert.equal(tree.children[1].value, "<a class='go' href = '/preview/es/guide/start-hello/'>Guide</a><link href='" + href + "'>");
  assert.equal(tree.children[2].children[0].value, href);
});
