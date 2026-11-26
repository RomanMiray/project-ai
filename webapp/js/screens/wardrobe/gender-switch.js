import { wardrobeIcon } from "../../icons/wardrobe-icons.js";
import { GENDER_OPTIONS } from "./config.js";
import { wardrobeState } from "./state.js";
import { renderLooksGrid } from "./looks.js";

export function createGenderSection() {
  const section = document.createElement("section");
  section.className = "section";

  const row = document.createElement("div");
  row.className = "gender-row";

  const segmented = document.createElement("div");
  segmented.className = "segmented";
  GENDER_OPTIONS.forEach(opt => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "segmented-btn" + (opt.id === wardrobeState.gender ? " active" : "");
    btn.textContent = opt.title;
    btn.addEventListener("click", () => {
      wardrobeState.gender = opt.id;
      segmented.querySelectorAll(".segmented-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderLooksGrid();
    });
    segmented.appendChild(btn);
  });

  const helpBtn = document.createElement("button");
  helpBtn.type = "button";
  helpBtn.className = "how-it-works-btn";
  helpBtn.innerHTML = `${wardrobeIcon("question")}<span>Как это работает?</span>`;
  // TODO: open an explainer sheet
  helpBtn.addEventListener("click", () => console.log("Open wardrobe explainer"));

  row.appendChild(segmented);
  row.appendChild(helpBtn);
  section.appendChild(row);
  return section;
}
