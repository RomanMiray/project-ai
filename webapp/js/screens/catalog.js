import { revealInOrder } from "../core/entrance.js";
import { request } from "../core/auth.js";
import { renderCard } from "../components/card.js";
import { PHOTO_GROUPS } from "../data/photo-groups.js";

function catalogSection(title, filters, { horizontal = false } = {}) {
  const section = document.createElement("section");
  section.className = "section catalog-section";
  const heading = document.createElement("h2");
  heading.className = "section-title";
  heading.textContent = title;
  const grid = document.createElement("div");
  grid.className = horizontal ? "grid" : "catalog-grid";
  const status = document.createElement("p");
  status.className = "empty-state";
  status.setAttribute("role", "status");
  const more = document.createElement("button");
  more.className = "catalog-button";
  more.textContent = "Показать ещё";
  more.hidden = true;
  section.append(heading, grid, status, more);

  let offset = 0;
  let busy = false;
  async function load() {
    if (busy) return;
    busy = true;
    more.disabled = true;
    status.textContent = "Загружаем сценарии…";
    try {
      const query = new URLSearchParams({ ...filters, offset, limit: 24 });
      const result = await request("/scenarios?" + query);
      if (!section.isConnected) return;
      const cards = result.items.map(item => renderCard(item));
      grid.append(...cards);
      if (!section.getAnimations?.().length) {
        revealInOrder(cards, { step: 42, duration: 420 });
      }
      offset += result.items.length;
      status.textContent = offset ? "" : "Сценариев пока нет.";
      more.hidden = !result.has_more;
      more.textContent = "Показать ещё";
    } catch (error) {
      status.textContent = error.message;
      more.hidden = false;
      more.textContent = "Повторить";
    } finally {
      busy = false;
      more.disabled = false;
    }
  }
  more.onclick = load;
  return { section, load };
}

export function renderCatalog(title, { sections = false, ids = null } = {}) {
  const content = document.getElementById("content");
  const page = document.createElement("div");
  const results = document.createElement("div");
  content.replaceChildren(page);
  if (ids !== null && ids.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state catalog-empty";
    empty.textContent = "Пока ничего не добавлено в любимые";
    page.appendChild(empty);
    return;
  }
  const filters = {};
  if (ids !== null) filters.ids = ids.join(",");
  if (sections) {
    page.appendChild(results);
    for (const group of PHOTO_GROUPS) {
      const block = catalogSection(group.title, { section: group.id }, { horizontal: true });
      results.appendChild(block.section);
      block.load();
    }
    return;
  }

  const search = document.createElement("input");
  search.type = "search";
  search.placeholder = "Найти сценарий";
  search.maxLength = 120;
  search.setAttribute("aria-label", "Поиск сценариев");
  const category = document.createElement("select");
  category.setAttribute("aria-label", "Категория");
  category.add(new Option("Все категории", ""));
  const toolbar = document.createElement("div");
  toolbar.className = "catalog-toolbar";
  toolbar.append(search, category);
  page.append(toolbar, results);

  function reload() {
    filters.q = search.value.trim();
    filters.category = category.value;
    const block = catalogSection(title, filters);
    results.replaceChildren(block.section);
    block.load();
  }
  let timer;
  search.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (page.isConnected) reload(); }, 250);
  };
  category.onchange = reload;
  reload();
  request("/scenarios/categories").then(categories => {
    if (page.isConnected) categories.forEach(value => category.add(new Option(value, value)));
  }).catch(() => { /* The catalog request already displays connection failures. */ });
}
