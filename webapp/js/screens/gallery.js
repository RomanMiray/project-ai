import { PHOTOSETS } from "../data/photosets.js";
import { renderCard } from "../components/card.js";

export function renderGallery() {
  const content = document.getElementById("content");
  content.innerHTML = "";

  const section = document.createElement("section");
  section.className = "section";

  const title = document.createElement("h2");
  title.className = "section-title";
  title.textContent = "Галерея";
  section.appendChild(title);

  if (PHOTOSETS.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Галерея пока пуста";
    section.appendChild(empty);
  } else {
    const grid = document.createElement("div");
    grid.className = "grid";
    PHOTOSETS.forEach(item => grid.appendChild(renderCard(item)));
    section.appendChild(grid);
  }

  content.appendChild(section);
}
