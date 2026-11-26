import { PHOTO_GROUPS } from "../data/photo-groups.js";
import { PHOTOSETS } from "../data/photosets.js";
import { renderCard } from "../components/card.js";

function buildSections() {
  const content = document.getElementById("content");
  content.innerHTML = "";
  PHOTO_GROUPS.forEach(group => {
    const section = document.createElement("section");
    section.className = "section";

    const title = document.createElement("h2");
    title.className = "section-title";
    title.textContent = group.title;
    if (group.emoji) {
      const emoji = document.createElement("span");
      emoji.className = "fire";
      emoji.textContent = ` ${group.emoji}`;
      title.appendChild(emoji);
    }

    const grid = document.createElement("div");
    grid.className = "grid";
    grid.id = `grid-${group.id}`;

    section.appendChild(title);
    section.appendChild(grid);
    content.appendChild(section);
  });
}

// filter: "all" or a category id
function fillGrids(filter = "all") {
  PHOTO_GROUPS.forEach(group => {
    const container = document.getElementById(`grid-${group.id}`);
    container.innerHTML = "";
    const sets = PHOTOSETS.filter(s => s.group === group.id);
    const filtered = filter === "all" ? sets : sets.filter(s => s.categories.includes(filter));
    filtered.forEach(set => container.appendChild(renderCard(set)));
  });
}

export function renderHome() {
  buildSections();
  fillGrids();
}
