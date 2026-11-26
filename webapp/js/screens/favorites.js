import { PHOTOSETS } from "../data/photosets.js";
import { WARDROBE_LOOKS } from "../data/wardrobe-looks.js";
import { favorites } from "../state/favorites.js";
import { renderCard } from "../components/card.js";

export function renderFavorites() {
  const content = document.getElementById("content");
  content.innerHTML = "";

  const section = document.createElement("section");
  section.className = "section";

  const title = document.createElement("h2");
  title.className = "section-title";
  title.textContent = "Любимые";
  section.appendChild(title);

  const items = [...PHOTOSETS, ...WARDROBE_LOOKS].filter(item => favorites.has(item.id));

  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Пока ничего не добавлено в любимые";
    section.appendChild(empty);
  } else {
    const grid = document.createElement("div");
    grid.className = "grid";
    items.forEach(item => grid.appendChild(renderCard(item)));
    section.appendChild(grid);
  }

  content.appendChild(section);
}
