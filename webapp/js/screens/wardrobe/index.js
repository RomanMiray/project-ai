import { createGenderSection } from "./gender-switch.js";
import { createTryOnSection } from "./try-on.js";
import { createBuilderSection } from "./builder.js";
import { createLooksSection, renderLooksGrid } from "./looks.js";

export function renderWardrobe() {
  const content = document.getElementById("content");
  content.innerHTML = "";

  content.appendChild(createGenderSection());
  content.appendChild(createTryOnSection());
  content.appendChild(createBuilderSection());
  content.appendChild(createLooksSection());

  renderLooksGrid();
}
