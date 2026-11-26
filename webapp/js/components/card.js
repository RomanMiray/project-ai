import { favorites } from "../state/favorites.js";
import { hueFromId } from "../utils/hue.js";

const HEART_SVG = `
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 20s-7-4.5-9.5-9C1 8 1.8 4.8 4.8 3.6 7 2.7 9.4 3.4 12 6c2.6-2.6 5-3.3 7.2-2.4 3 1.2 3.8 4.4 2.3 7.4C19 15.5 12 20 12 20z"/>
  </svg>`;

// 2x2 placeholder thumbnail, tinted by the item id
function createThumb(set) {
  const hue = hueFromId(set.id);
  const thumb = document.createElement("div");
  thumb.className = "thumb";
  for (let i = 0; i < 4; i++) {
    const photo = document.createElement("div");
    photo.className = "photo";
    const h = (hue + i * 12) % 360;
    photo.style.background = `linear-gradient(160deg, hsl(${h} 45% ${22 + i * 4}%), hsl(${h + 20} 35% ${12 + i * 3}%))`;
    thumb.appendChild(photo);
  }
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
  if (set.categories) card.dataset.categories = set.categories.join(" ");

  const thumb = createThumb(set);
  thumb.appendChild(createFavButton(set));

  const title = document.createElement("div");
  title.className = "card-title";
  title.textContent = set.title;

  card.appendChild(thumb);
  card.appendChild(title);
  card.addEventListener("click", () => console.log("Open photoset:", set.title));
  return card;
}
