import { favorites } from "../state/favorites.js";
import { apiAddress } from "../core/auth.js";
import { openScenario } from "../screens/scenario.js";

const HEART_SVG = `
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 20s-7-4.5-9.5-9C1 8 1.8 4.8 4.8 3.6 7 2.7 9.4 3.4 12 6c2.6-2.6 5-3.3 7.2-2.4 3 1.2 3.8 4.4 2.3 7.4C19 15.5 12 20 12 20z"/>
  </svg>`;

function createThumb(set) {
  const thumb = document.createElement("div");
  thumb.className = "thumb scenario-thumb";
  const image = new Image();
  image.loading = "lazy";
  image.alt = set.title;
  image.src = apiAddress("/scenarios/" + set.id + "/cover?v=" + set.version);
  thumb.appendChild(image);
  return thumb;
}

function createFavButton(set) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "fav-btn" + (favorites.has(set.id) ? " is-fav" : "");
  btn.setAttribute("aria-label", "В избранное");
  btn.innerHTML = HEART_SVG;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (favorites.has(set.id)) favorites.delete(set.id);
    else favorites.add(set.id);
    btn.classList.toggle("is-fav");
  });
  return btn;
}

export function renderCard(set, { compact = false } = {}) {
  const card = document.createElement("div");
  card.className = compact ? "card card--compact" : "card";


  const thumb = createThumb(set);
  thumb.appendChild(createFavButton(set));

  const title = document.createElement("div");
  title.className = "card-title";
  title.textContent = set.title;

  card.appendChild(thumb);
  card.appendChild(title);
  if (set.media_type === "video") {
    const type = document.createElement("span");
    type.className = "field-help";
    type.textContent = "Видео";
    card.appendChild(type);
  }
  const open = document.createElement("button");
  open.type = "button";
  open.className = "card-open";
  open.setAttribute("aria-label", "Открыть сценарий " + set.title);
  open.onclick = () => openScenario(set);
  thumb.appendChild(open);
  return card;
}
