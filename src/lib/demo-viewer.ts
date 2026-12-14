export interface DemoPreview {
  key: string;
  title: string;
  owner: string;
  url: string;
  guideUrl: string;
  php: string;
}

export function openDemo(demo: DemoPreview, trigger: HTMLElement) {
  document.dispatchEvent(new CustomEvent('folio:open-demo', { detail: { demo, trigger } }));
}

export function initializeDemoViewer(dialog: HTMLDialogElement) {
  const close = dialog.querySelector<HTMLButtonElement>('.viewer-close')!;
  const reset = dialog.querySelector<HTMLButtonElement>('.viewer-reset')!;
  const copy = dialog.querySelector<HTMLButtonElement>('.viewer-copy')!;
  const tabs = [...dialog.querySelectorAll<HTMLButtonElement>('[role=tab]')];
  const preview = dialog.querySelector<HTMLElement>('#viewer-preview')!;
  const source = dialog.querySelector<HTMLElement>('#viewer-code')!;
  const code = source.querySelector('code')!;
  let active: { demo: DemoPreview; trigger: HTMLElement; x: number; y: number } | undefined;
  let returnPending = false;

  function selectTab(index: number) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    preview.hidden = index !== 0;
    source.hidden = index !== 1;
    reset.hidden = index !== 0;
  }

  function mount() {
    if (!active) return;
    const { demo } = active;
    const frame = document.createElement('iframe');
    frame.title = demo.title + ' live preview';
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument;
      if (!doc || !doc.getElementById('demo')) return;
      // Helpers and native form fields sometimes render without registering a Bootstrap AssetBundle.
      if (demo.key.startsWith('bootstrap6/') && !doc.querySelector('link[href$="/bootstrap.min.css"]')) {
        const sheet = doc.createElement('link');
        sheet.rel = 'stylesheet';
        sheet.href = new URL('../assets/npm-bootstrap-dist-css/bootstrap.min.css', frame.src).href;
        doc.head.prepend(sheet);
      }
      doc.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !event.defaultPrevented &&
          !doc.querySelector('dialog[open], [popover]:popover-open, .dropdown-menu.show, .offcanvas.show, .modal.show')) {
          event.preventDefault();
          requestClose();
        }
      });
    }, { once: true });
    frame.src = demo.url;
    preview.replaceChildren(frame);
  }

  function display(demo: DemoPreview, trigger: HTMLElement) {
    if (active) return;
    active = { demo, trigger, x: window.scrollX, y: window.scrollY };
    dialog.querySelector('[data-owner]')!.textContent = demo.owner;
    dialog.querySelector('#viewer-title')!.textContent = demo.title;
    dialog.querySelector<HTMLAnchorElement>('.viewer-guide')!.href = demo.guideUrl;
    code.textContent = demo.php;
    copy.textContent = 'Copy PHP';
    tabs[1].hidden = !demo.php;
    selectTab(0);
    document.documentElement.classList.add('folio-viewer-open');
    dialog.showModal();
    close.focus({ preventScroll: true });
    mount();
  }

  function finish() {
    if (!active) return;
    const { trigger, x, y } = active;
    active = undefined;
    dialog.close();
    preview.replaceChildren();
    document.documentElement.classList.remove('folio-viewer-open');
    if (trigger.isConnected) trigger.focus({ preventScroll: true });
    window.scrollTo({ left: x, top: y, behavior: 'instant' });
  }

  function requestClose() {
    if (!active || returnPending) return;
    if (history.state?.folioDemo) {
      returnPending = true;
      history.back();
    } else {
      const url = new URL(location.href);
      url.searchParams.delete('demo');
      history.replaceState(history.state, '', url);
      finish();
    }
  }

  function syncFromLocation() {
    returnPending = false;
    const key = new URL(location.href).searchParams.get('demo');
    if (active?.demo.key !== key) finish();
    if (key && !active) document.dispatchEvent(new CustomEvent('folio:resolve-demo', { detail: key }));
  }

  document.addEventListener('folio:open-demo', (event) => {
    const { demo, trigger } = (event as CustomEvent<{ demo: DemoPreview; trigger: HTMLElement }>).detail;
    if (active || new URL(demo.url, location.href).origin !== location.origin) return;
    const url = new URL(location.href);
    if (url.searchParams.get('demo') !== demo.key) {
      url.searchParams.set('demo', demo.key);
      history.pushState({ ...history.state, folioDemo: demo.key }, '', url);
    }
    display(demo, trigger);
  });
  window.addEventListener('popstate', syncFromLocation);
  close.onclick = requestClose;
  reset.onclick = mount;
  dialog.addEventListener('cancel', event => { event.preventDefault(); requestClose(); });
  const outside = (ev: MouseEvent) => {
    const r = dialog.getBoundingClientRect();
    return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', ev => { pressedOutside = ev.target === dialog && outside(ev); });
  dialog.addEventListener('click', ev => {
    if (pressedOutside && ev.target === dialog && outside(ev)) requestClose();
    pressedOutside = false;
  });
  tabs.forEach((tab, i) => {
    tab.onclick = () => selectTab(i);
    tab.onkeydown = event => {
      const index = ({ ArrowLeft: 1 - i, ArrowRight: 1 - i, Home: 0, End: 1 } as Record<string, number>)[event.key];
      if (index === undefined || tabs[index].hidden) return;
      event.preventDefault(); tabs[index].focus(); selectTab(index);
    };
  });
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent ?? '');
      copy.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection?.removeAllRanges(); selection?.addRange(range);
      copy.textContent = document.execCommand('copy') ? 'Copied' : 'PHP selected';
    }
  };
  // The gallery and package widgets bind their resolve listeners before this event on direct visits.
  if (document.readyState === 'complete') queueMicrotask(syncFromLocation);
  else window.addEventListener('load', syncFromLocation, { once: true });
}
