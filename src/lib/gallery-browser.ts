import { openDemo } from './demo-viewer';

export function initializeGallery(root: HTMLElement) {
  const query = root.querySelector<HTMLInputElement>('#demo-query')!;
  const owner = root.querySelector<HTMLSelectElement>('#demo-package')!;
  const overview = root.querySelector<HTMLElement>('[data-overview]')!;
  const results = root.querySelector<HTMLElement>('[data-results]')!;
  const cards = [...overview.querySelectorAll<HTMLButtonElement>('[data-topic]')];
  const groups = [...results.querySelectorAll<HTMLElement>('[data-group]')];
  const more = results.querySelector<HTMLButtonElement>('.gallery-more')!;
  const heading = results.querySelector('h2')!;
  const qty = results.querySelector('[data-count]')!;
  const note = root.querySelector<HTMLElement>('.gallery-status')!;
  const links = new Map([...results.querySelectorAll<HTMLAnchorElement>('a[data-demo-key]')]
    .map(link => [link.dataset.demoKey!, link]));
  // With scripting enabled, copying a link or opening a new tab also opens the same viewer.
  // The server-rendered href remains a usable standalone example without JavaScript.
  for (const anchor of root.querySelectorAll<HTMLAnchorElement>('a[data-demo-key]')) {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('demo', anchor.dataset.demoKey!);
    anchor.href = url.href;
  }
  const params = new URLSearchParams(location.search);
  query.value = params.get('q') ?? '';
  owner.value = params.get('package') ?? '';
  let topic = cards.find(c => c.dataset.topic === params.get('topic'))?.dataset.topic ?? '';
  let limit = 6;

  function render() {
    const words = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const selected = cards.find(card => card.dataset.topic === topic);
    const tileView = !selected && !words.length && !owner.value;
    overview.hidden = !tileView;
    results.hidden = tileView;
    if (tileView) return;
    let found = 0, groupCount = 0;
    for (const group of groups) {
      const inScope = (!topic || group.dataset.topicKey === topic) &&
        (!owner.value || group.dataset.package === owner.value);
      let matches = 0;
      for (const entry of group.querySelectorAll<HTMLElement>('[data-entry]')) {
        entry.hidden = !inScope || !words.every(word => entry.dataset.match!.includes(word));
        if (!entry.hidden) matches++;
      }
      group.hidden = !matches || groupCount >= limit;
      if (matches) groupCount++;
      found += matches;
    }
    heading.textContent = selected?.querySelector('strong')?.textContent || 'Matching examples';
    results.querySelector('[data-description]')!.textContent = selected?.querySelector('strong + span')?.textContent || '';
    qty.textContent = found + (found === 1 ? ' example' : ' examples');
    note.textContent = qty.textContent + ' in ' + groupCount + (groupCount === 1 ? ' component.' : ' components.');
    results.querySelector<HTMLElement>('.gallery-empty')!.hidden = found > 0;
    more.hidden = groupCount <= limit;
    if (!more.hidden) more.textContent = 'Show ' + Math.min(groupCount - limit, 6) + ' more components';
  }

  function update() {
    const url = new URL(location.href);
    for (const [key,value] of [['topic',topic],['q',query.value],['package',owner.value]]) {
      if (value) url.searchParams.set(key,value); else url.searchParams.delete(key);
    }
    history.replaceState(history.state,'',url);
    render();
  }

  query.addEventListener('input', () => { limit = 6; update(); });
  owner.addEventListener('change', () => { limit = 6; update(); });
  cards.forEach(card => card.onclick = () => {
    topic = card.dataset.topic!; limit = 6;
    update(); heading.focus();
  });
  results.querySelector<HTMLButtonElement>('.gallery-back')!.onclick = () => {
    topic = ''; query.value = ''; owner.value = ''; limit = 6;
    update(); overview.querySelector('h2')!.focus();
  };
  more.onclick = () => {
    const shown = groups.filter(group => !group.hidden).length;
    limit += 6; render();
    groups.filter(group => !group.hidden)[shown]?.querySelector<HTMLElement>('[data-entry]:not([hidden]) a')?.focus();
  };

  function launch(key: string, opener?: HTMLElement) {
    const source = links.get(key);
    if (!source) return;
    const trigger = opener ?? (source.getClientRects().length ? source : query);
    openDemo({
      key, title: source.dataset.title!, owner: source.dataset.owner!, url: source.dataset.demoUrl!,
      php: source.parentElement!.querySelector('template')!.content.textContent ?? '',
    }, trigger);
  }
  root.addEventListener('click', ev => {
    const item = (ev.target as Element).closest<HTMLAnchorElement>('a[data-demo-key]');
    if (item && !ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
      ev.preventDefault(); launch(item.dataset.demoKey!, item);
    }
  });
  document.addEventListener('folio:resolve-demo', ev => launch((ev as CustomEvent<string>).detail));
  render();
}
