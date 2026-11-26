import { wardrobeIcon } from "../../icons/wardrobe-icons.js";

export function createTryOnSection() {
  const section = document.createElement("section");
  section.className = "section";

  const card = document.createElement("button");
  card.type = "button";
  card.className = "try-on-card";
  card.innerHTML = `
    <span class="try-on-icon">${wardrobeIcon("person")}</span>
    <span class="try-on-text">
      <span class="try-on-title">Примерить на себя</span>
      <span class="try-on-subtitle">Добавьте фото в полный рост — и примеряйте любые образы</span>
    </span>
    <span class="try-on-arrow">${wardrobeIcon("arrow")}</span>
  `;

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";
  fileInput.hidden = true;
  fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (file) console.log("Photo selected:", file.name);
    // TODO: preview and upload the photo
  });

  card.addEventListener("click", () => fileInput.click());
  section.appendChild(card);
  section.appendChild(fileInput);
  return section;
}
