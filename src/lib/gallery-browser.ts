import { openDemo } from './demo-viewer';

export function initializeGallery(root: HTMLElement) {
  const query = root.querySelector<HTMLInputElement>('#demo-query')!;
  const owner = root.querySelector<HTMLSelectElement>('#demo-package')!;
  const refine = root.querySelector<HTMLElement>('.gallery-refine')!;
  const task = refine.querySelector<HTMLSelectElement>('#demo-topic')!;
  const labels = new Map([...task.options].map(option => [option, option.text] as const));
  const overview = root.querySelector<HTMLElement>('[data-overview]')!;
  const results = root.querySelector<HTMLElement>('[data-results]')!;
  const cards = [...overview.querySelectorAll<HTMLButtonElement>('[data-topic]')];
  const groups = [...results.querySelectorAll<HTMLElement>('[data-group]')];
  const more = results.querySelector<HTMLButtonElement>('.gallery-more')!;
  const widen = results.querySelector<HTMLButtonElement>('[data-search-all-tasks]')!;
  const heading = results.querySelector('h2')!;
  const qty = results.querySelector('[data-count]')!;
  const note = root.querySelector<HTMLElement>('.gallery-status')!;
  const anchors = [...root.querySelectorAll<HTMLAnchorElement>('a[data-demo-key]')];
  const links = new Map([...results.querySelectorAll<HTMLAnchorElement>('a[data-demo-key]')]
    .map(link => [link.dataset.demoKey!, link]));
  const pageSize = 6;
  let limit = pageSize;

  function readLocation() {
    const params = new URLSearchParams(location.search);
    query.value = params.get('q') ?? '';
    owner.value = params.get('package') ?? '';
    if (owner.selectedIndex < 0) owner.value = '';
    task.value = params.get('topic') ?? '';
    if (task.selectedIndex < 0) task.value = '';
    limit = history.state?.galleryLimit ?? pageSize;
  }

  function viewUrl() {
    const url = new URL(location.href);
    for (const [key, value] of [['topic', task.value], ['q', query.value], ['package', owner.value]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    return url;
  }

  const searchWords = () => query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);

  function render(reveal?: HTMLElement) {
    const words = searchWords();
    const topic = task.value;
    const selected = cards.find(card => card.dataset.topic === topic);
    const url = viewUrl();
    for (const anchor of anchors) {
      url.searchParams.set('demo', anchor.dataset.demoKey!);
      anchor.href = url.href;
    }
    overview.hidden = Boolean(selected || words.length || owner.value);
    results.hidden = !overview.hidden;
    refine.hidden = results.hidden;
    if (results.hidden) {
      note.textContent = '';
      return;
    }

    let found = 0;
    let acrossTasks = 0;
    const matching: HTMLElement[] = [];
    // Count every task against the package and text, before applying the selected task.
    const counts = new Map<string, number>();
    for (const group of groups) {
      const inPackage = !owner.value || group.dataset.package === owner.value;
      const key = group.dataset.topicKey!;
      const inTopic = !topic || key === topic;
      let matches = 0;
      for (const entry of group.querySelectorAll<HTMLElement>('[data-entry]')) {
        const hit = inPackage && words.every(word => entry.dataset.match!.includes(word));
        if (hit) {
          acrossTasks++;
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
        entry.hidden = !hit || !inTopic;
        if (!entry.hidden) matches++;
      }
      group.hidden = true;
      if (matches) matching.push(group);
      found += matches;
    }
    for (const [option, title] of labels) {
      const count = option.value ? counts.get(option.value) ?? 0 : acrossTasks;
      option.text = title + ' (' + count + ')';
      // Keep a zero-result selection available so the reader can undo it.
      option.hidden = option.disabled = Boolean(option.value && option.value !== topic && !count);
    }
    if (reveal) {
      const page = Math.ceil((matching.indexOf(reveal) + 1) / pageSize);
      limit = Math.max(limit, page * pageSize);
    }
    for (const group of matching.slice(0, limit)) group.hidden = false;
    heading.textContent = selected?.querySelector('strong')?.textContent ||
      (owner.value && !words.length ? owner.selectedOptions[0].text : 'Matching examples');
    results.querySelector('[data-description]')!.textContent = selected?.querySelector('strong + span')?.textContent || '';
    qty.textContent = found + (found === 1 ? ' example' : ' examples');
    note.textContent = qty.textContent + ' in ' + matching.length + (matching.length === 1 ? ' component.' : ' components.');
    results.querySelector<HTMLElement>('.gallery-empty')!.hidden = found > 0;
    widen.hidden = found > 0 || !topic || acrossTasks === 0;
    if (!widen.hidden) widen.textContent = 'Search all tasks (' + acrossTasks + (acrossTasks === 1 ? ' example)' : ' examples)');
    more.hidden = matching.length <= limit;
    if (!more.hidden) more.textContent = 'Show ' + Math.min(matching.length - limit, pageSize) + ' more components';
  }

  function changeView(replace = false) {
    limit = pageSize;
    const url = viewUrl();
    if (url.href !== location.href) history[replace ? 'replaceState' : 'pushState']({ galleryLimit: limit }, '', url);
    render();
  }

  query.addEventListener('input', () => changeView(true));
  owner.addEventListener('change', () => changeView());
  cards.forEach(card => card.onclick = () => {
    task.value = card.dataset.topic!;
    changeView();
    heading.focus();
  });
  task.addEventListener('change', () => {
    changeView();
    if (refine.hidden) overview.querySelector('h2')!.focus();
  });
  refine.querySelector<HTMLButtonElement>('.gallery-back')!.onclick = () => {
    task.value = ''; query.value = ''; owner.value = '';
    changeView();
    overview.querySelector('h2')!.focus();
  };
  widen.onclick = () => {
    task.value = '';
    changeView();
    heading.focus();
  };
  more.onclick = () => {
    const shown = groups.filter(group => !group.hidden).length;
    limit += pageSize;
    history.replaceState({ ...history.state, galleryLimit: limit }, '');
    render();
    groups.filter(group => !group.hidden)[shown]?.querySelector<HTMLElement>('[data-entry]:not([hidden]) a')?.focus();
  };

  function launch(key: string, opener?: HTMLElement) {
    const source = links.get(key);
    if (!source) return;
    if (!opener) {
      // A shared link has no opener or saved scroll. Reveal its result before the viewer records the return point.
      readLocation();
      const group = source.closest<HTMLElement>('[data-group]')!;
      const entry = source.closest<HTMLElement>('[data-entry]')!;
      if (task.value !== group.dataset.topicKey) task.value = '';
      if (owner.value && owner.value !== group.dataset.package) owner.value = '';
      if (!searchWords().every(word => entry.dataset.match!.includes(word))) query.value = '';
      if (!task.value && !owner.value && !query.value.trim()) task.value = group.dataset.topicKey!;
      render(group);
      history.replaceState({ ...history.state, galleryLimit: limit }, '', viewUrl());
      source.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    openDemo({
      key, title: source.dataset.title!, owner: source.dataset.owner!, url: source.dataset.demoUrl!,
      guideUrl: source.dataset.guideUrl!,
      php: source.parentElement!.querySelector('template')!.content.textContent ?? '',
    }, opener ?? source);
  }
  root.addEventListener('click', ev => {
    const item = (ev.target as Element).closest<HTMLAnchorElement>('a[data-demo-key]');
    if (item && !ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
      ev.preventDefault();
      launch(item.dataset.demoKey!, item);
    }
  });
  document.addEventListener('folio:resolve-demo', ev => launch((ev as CustomEvent<string>).detail));
  const restore = () => { readLocation(); render(); };
  window.addEventListener('popstate', restore);
  restore();
}
