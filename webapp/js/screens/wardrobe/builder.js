import { wardrobeIcon } from "../../icons/wardrobe-icons.js";
import { WARDROBE_PARTS } from "./config.js";
import { wardrobeState } from "./state.js";

export function createBuilderSection() {
  const section = document.createElement("section");
  section.className = "section";

  const title = document.createElement("h2");
  title.className = "section-title";
  title.textContent = "Собрать образ";
  section.appendChild(title);

  const box = document.createElement("div");
  box.className = "builder-box";

  const grid = document.createElement("div");
  grid.className = "builder-grid";
  WARDROBE_PARTS.forEach(part => {
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "builder-slot" + (part.id === wardrobeState.part ? " active" : "");
    slot.innerHTML = `
      <span class="builder-icon">${wardrobeIcon(part.icon)}</span>
      <span class="builder-label">${part.title}</span>
    `;
    slot.addEventListener("click", () => {
      wardrobeState.part = part.id;
      grid.querySelectorAll(".builder-slot").forEach(s => s.classList.remove("active"));
      slot.classList.add("active");
      console.log("Outfit part selected:", part.id);
      // TODO: open the item list for this part
    });
    grid.appendChild(slot);
  });

  box.appendChild(grid);
  section.appendChild(box);
  return section;
}
