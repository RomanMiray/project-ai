import { favorites } from "../state/favorites.js";
import { renderCatalog } from "./catalog.js";

export function renderFavorites() {
  renderCatalog("Любимые", { ids: [...favorites] });
}
