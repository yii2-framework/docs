// Read the generated summary cells so the filter uses the same names and links as the static reference.
const reference = document.querySelector(".reader-document.api-reference");

for (const summary of reference?.querySelectorAll(".api-summary") ?? []) {
  const table = summary.querySelector("table");
  const heading = summary.previousElementSibling?.querySelector("h2");
  if (!table?.tBodies[0] || !heading) continue;

  const members = Array.from(table.tBodies[0].rows, (row) => ({
    row,
    name: row.cells[0].querySelector("code")?.textContent.toLowerCase() ?? "",
  }));
  if (members.length < 2) continue;

  const kind = heading.textContent.trim().toLowerCase();
  const controls = document.createElement("div");
  controls.className = "api-member-filter";
  const label = document.createElement("label");
  label.textContent = "Filter " + kind;
  const input = document.createElement("input");
  input.type = "search";
  input.placeholder = "Member name";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.id = "filter-" + heading.id;
  label.htmlFor = input.id;
  table.id = "summary-" + heading.id;
  input.setAttribute("aria-controls", table.id);
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  controls.append(label, input, status);
  summary.prepend(controls);

  function filter() {
    const query = input.value.trim().toLowerCase();
    let count = 0;
    for (const { row, name } of members) {
      row.hidden = !name.includes(query);
      if (!row.hidden) count++;
    }
    status.textContent = query
      ? count + " of " + members.length + " " + kind
      : members.length + " " + kind;
  }
  input.addEventListener("input", filter);
  filter();

  // A direct link may point to an inherited member whose anchor is in a summary row.
  window.addEventListener("hashchange", () => {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !table.contains(target) || !target.closest("tr[hidden]"))
      return;
    input.value = "";
    filter();
    target.scrollIntoView();
  });
}

// PHPDoc examples may have an unlabelled fence. The generated signatures already wrap.
for (const pre of reference?.querySelectorAll(
  ".expressive-code pre:not(.wrap)",
) ?? []) {
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = window.matchMedia("(max-width: 50rem)").matches;
  const control = document.createElement("label");
  control.className = "api-example-wrap";
  control.append(input, "Wrap lines");
  pre.closest(".expressive-code").before(control);
  function wrap() {
    pre.classList.toggle("wrap", input.checked);
  }
  input.addEventListener("change", wrap);
  wrap();
}
