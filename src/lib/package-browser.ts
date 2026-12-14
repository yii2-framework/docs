import {
  filterKeys,
  filtersUrl,
  matchesFilters,
  normalizeFilters,
} from "./catalog-filter.mjs";

const root = document.querySelector<HTMLElement>("[data-package-catalog]");
if (root) {
  const form = root.querySelector<HTMLFormElement>("[data-filter-form]")!;
  const topics = root.querySelector<HTMLElement>("[data-topics]")!;
  const results = root.querySelector<HTMLElement>("[data-results]")!;
  const browse = root.querySelector<HTMLAnchorElement>("[data-browse]")!;
  const all = root.querySelector<HTMLAnchorElement>("[data-all]")!;
  const topicHeading = root.querySelector<HTMLElement>("[data-topic-heading]")!;
  const resultHeading = root.querySelector<HTMLElement>(
    "[data-result-heading]",
  )!;
  const extra = form.querySelector<HTMLDetailsElement>("details")!;
  const matches = form.querySelector<HTMLElement>("[data-filter-matches]")!;
  const filterCount = matches.querySelector<HTMLElement>("[data-filter-count]")!;
  const show = matches.querySelector<HTMLButtonElement>("[data-show-results]")!;
  const reset = form.querySelector<HTMLButtonElement>("[type=reset]")!;
  const controls = Object.fromEntries(
    filterKeys.map((key) => [
      key,
      form.elements.namedItem(key) as HTMLInputElement | HTMLSelectElement,
    ]),
  );
  const groups = [
    ...root.querySelectorAll<HTMLElement>("[data-result-group]"),
  ].map((element) => {
    const id = element.dataset.resultGroup!;
    const card = root!.querySelector<HTMLAnchorElement>(
      '[data-topic="' + id + '"]',
    )!;
    return {
      id,
      element,
      card,
      items: [...element.querySelectorAll<HTMLElement>("[data-record]")].map(
        (item) => ({ item, record: JSON.parse(item.dataset.record!) }),
      ),
    };
  });
  const packageCount = (n: number) => n + (n === 1 ? " package" : " packages");
  const firstResult = () => results.querySelector<HTMLAnchorElement>(
    "[data-result-group]:not([hidden]) li:not([hidden]) .fp-row",
  );

  function render(restoreControls = true) {
    const url = new URL(location.href);
    const filters = normalizeFilters(url.searchParams);
    if (restoreControls) {
      const tag = controls.tag as HTMLSelectElement;
      tag.querySelector("option[data-temporary]")?.remove();
      if (
        filters.tag &&
        !Array.from(tag.options).some((o) => o.value === filters.tag)
      ) {
        const option = new Option(filters.tag, filters.tag);
        option.dataset.temporary = "";
        tag.add(option);
      }
      for (const key of filterKeys) controls[key].value = filters[key];
    }
    const chosenTopic =
      !filters.q && groups.find((g) => url.hash === "#topic-" + g.id);
    const advanced = ["ecosystem", "docs", "relationship", "tag"].some(
      (k) => filters[k],
    );
    if (advanced) extra.open = true;
    const showResults = Boolean(
      chosenTopic ||
      filters.q ||
      advanced ||
      url.searchParams.get("view") === "all",
    );
    const familyText = filters.family
      ? (controls.family as HTMLSelectElement).selectedOptions[0]?.textContent
      : "all collections";
    const browseUrl = filtersUrl(url, { family: filters.family });
    browseUrl.searchParams.delete("view");
    browseUrl.hash = "";
    browse.href = browseUrl.href;
    const allUrl = new URL(browseUrl);
    allUrl.searchParams.set("view", "all");
    all.href = allUrl.href;
    let count = 0,
      topicCount = 0;
    for (const group of groups) {
      let total = 0;
      for (const { item, record } of group.items) {
        item.hidden = !matchesFilters(record, filters);
        if (!item.hidden) total++;
      }
      group.card.hidden = total === 0;
      group.card.querySelector("[data-count]")!.textContent = String(total);
      const topicUrl = new URL(browseUrl);
      topicUrl.hash = "topic-" + group.id;
      group.card.href = topicUrl.href;
      group.element.hidden =
        total === 0 || Boolean(chosenTopic && chosenTopic.id !== group.id);
      group.element.querySelector<HTMLElement>("h3")!.hidden =
        Boolean(chosenTopic);
      if (total > 0) topicCount++;
      if (!group.element.hidden) count += total;
    }
    all.textContent = "View " + packageCount(count) + " ›";
    root!.querySelector("[data-topic-total]")!.textContent =
      packageCount(count) +
      " in " +
      familyText +
      " · " +
      topicCount +
      (topicCount === 1 ? " topic" : " topics");
    resultHeading.textContent = chosenTopic
      ? chosenTopic.element.dataset.title!
      : filters.q || advanced
        ? "Search results"
        : "All packages";
    root!.querySelector("[data-result-total]")!.textContent =
      packageCount(count) + " in " + familyText;
    topics.hidden = showResults;
    results.hidden = !showResults;
    matches.hidden = !showResults;
    filterCount.textContent = packageCount(count);
    show.hidden = count === 0;
    const onlyName = count === 1 && firstResult()?.querySelector(".fp-identity strong")?.textContent;
    show.textContent = onlyName ? "Show " + onlyName : "View results";
    root!.querySelector<HTMLElement>("[data-empty]")!.hidden = count !== 0;
    reset.hidden = !filterKeys.some((key) => filters[key]);
  }

  function changeView(url: URL, replace = false, restoreControls = false) {
    if (url.href !== location.href)
      history[replace ? "replaceState" : "pushState"]({}, "", url);
    render(restoreControls);
  }

  form.oninput = (event) => {
    if (!(event.target instanceof HTMLInputElement)) return;
    const filters = Object.fromEntries(
      filterKeys.map((key) => [key, controls[key].value]),
    );
    changeView(filtersUrl(location.href, filters), true);
  };
  form.onchange = () => {
    const filters = Object.fromEntries(
      filterKeys.map((key) => [key, controls[key].value]),
    );
    changeView(filtersUrl(location.href, filters));
  };
  form.onsubmit = (event) => event.preventDefault();
  show.onclick = () => {
    extra.open = false;
    const target = firstResult() || resultHeading;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
  };
  form.onreset = (event) => {
    event.preventDefault();
    const url = filtersUrl(location.href, {});
    url.hash = "";
    url.searchParams.delete("view");
    history.pushState({}, "", url);
    extra.open = false;
    render();
    controls.q.focus();
  };
  root
    .querySelector("[data-clear]")!
    .addEventListener("click", () => form.reset());

  root.addEventListener("click", (event) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link =
      event.target instanceof Element &&
      event.target.closest<HTMLAnchorElement>("a");
    if (!link) return;
    if (link.matches(".fp-row")) {
      const returnPoint = {
        url: location.href,
        target: link.href,
        y: window.scrollY,
      };
      history.replaceState({ ...history.state, folioPackage: returnPoint }, "");
      try {
        sessionStorage.setItem(
          "folio-package-return",
          JSON.stringify(returnPoint),
        );
      } catch {}
    } else if (link.matches("[data-topic],[data-browse],[data-all]")) {
      event.preventDefault();
      changeView(new URL(link.href), false, true);
      const heading = topics.hidden ? resultHeading : topicHeading;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: "nearest" });
    }
  });
  window.addEventListener("popstate", () => render());
  function restorePosition() {
    let point = history.state?.folioPackage;
    if (!point)
      try {
        const saved = JSON.parse(
          sessionStorage.getItem("folio-package-return") || "null",
        );
        if (saved && saved.target === document.referrer) point = saved;
      } catch {}
    if (point?.url !== location.href) return;
    const link = [...root!.querySelectorAll<HTMLAnchorElement>(".fp-row")].find(
      (a) => a.href === point.target,
    );
    if (!link || link.closest<HTMLElement>("li")?.hidden) return;
    requestAnimationFrame(() => {
      link.focus({ preventScroll: true });
      window.scrollTo(0, point.y);
    });
  }
  render();
  form.hidden = false;
  window.addEventListener("pageshow", restorePosition);
}
