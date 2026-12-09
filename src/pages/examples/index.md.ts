import { loadDemoGallery, topics } from '../../lib/demo-gallery.mjs';

export const prerender = true;

export function GET() {
  const demos = loadDemoGallery();
  const lines = ['# Live examples', '', 'Explore rendered Yii2 examples by task. Each link opens the live example and its PHP source.', ''];
  for (const topic of topics) {
    const matches = demos.filter(demo => demo.topic === topic.id);
    if (!matches.length) continue;
    lines.push('## ' + topic.title, '', topic.description, '');
    for (const demo of matches) {
      const title = [demo.group, demo.variant].filter(Boolean).join(' · ');
      lines.push('- [' + title + '](./?demo=' + encodeURIComponent(demo.key) + ') — ' + demo.owner);
    }
    lines.push('');
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
