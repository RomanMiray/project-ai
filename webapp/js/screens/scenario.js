import { apiAddress } from "../core/auth.js";

export function openScenario(item) {
  const previous = document.querySelector(".scenario-dialog");
  previous?.close();
  previous?.remove();
  const dialog = document.createElement("dialog");
  dialog.className = "scenario-dialog";
  const close = document.createElement("button");
  close.className = "catalog-button";
  close.textContent = "Закрыть";
  close.onclick = () => dialog.close();
  const image = new Image();
  image.src = apiAddress("/scenarios/" + item.id + "/cover?v=" + item.version);
  image.alt = item.title;
  const title = document.createElement("h2");
  title.textContent = item.title;
  const text = document.createElement("p");
  text.textContent = item.description;
  const requirements = document.createElement("p");
  requirements.className = "empty-state";
  requirements.textContent = `Фотографий для сценария — ${item.photo_count}. Формат — ${item.aspect_ratio}.`;
  const status = document.createElement("p");
  status.textContent = "Генерация по этому сценарию скоро появится.";
  dialog.append(close, image, title, text, requirements, status);
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  document.body.appendChild(dialog);
  dialog.showModal();
}
