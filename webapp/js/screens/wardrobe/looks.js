import { WARDROBE_LOOKS } from "../../data/wardrobe-looks.js";
import { renderCard } from "../../components/card.js";
import { wardrobeState } from "./state.js";

export function renderLooksGrid() {
  const grid = document.getElementById("grid-looks");
  if (!grid) return;
  grid.innerHTML = "";
  WARDROBE_LOOKS
    .filter(look => look.gender === wardrobeState.gender)
    .forEach(look => grid.appendChild(renderCard(look, { compact: true })));
}

export function createLooksSection() {
  const section = document.createElement("section");
  section.className = "section";

  const title = document.createElement("h2");
  title.className = "section-title section-title--label";
  title.textContent = "Готовые образы";
  section.appendChild(title);

  const grid = document.createElement("div");
  grid.className = "grid";
  grid.id = "grid-looks";
  section.appendChild(grid);

  return section;
}
