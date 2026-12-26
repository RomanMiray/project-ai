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
  const settings = item.settings ?? {
    formats: [item.aspect_ratio],
    fields: [{ kind: "photo", label: "Исходные фотографии", count: item.photo_count, required: true }],
    shots: [],
  };
  const details = document.createElement("p");
  details.textContent = item.media_type === "video" ? "Видео" : "Фото";
  if (settings.duration) details.textContent += ` · ${settings.duration} сек.`;

  const inputs = document.createElement("div");
  inputs.className = "scenario-form scenario-inputs";
  const formatLabel = document.createElement("label");
  const format = document.createElement("select");
  settings.formats.forEach(value => format.add(new Option(value, value)));
  formatLabel.append("Формат результата", format);
  inputs.appendChild(formatLabel);
  for (const field of settings.fields) {
    const label = document.createElement("label");
    label.append(field.label + (field.required ? "" : " (необязательно)"));
    if (field.kind === "choice") {
      const select = document.createElement("select");
      select.add(new Option("Выберите вариант", ""));
      field.options.forEach(value => select.add(new Option(value, value)));
      label.appendChild(select);
    } else {
      const hint = document.createElement("span");
      hint.className = "field-help";
      hint.textContent = `Количество фотографий — ${field.count}`;
      label.appendChild(hint);
    }
    inputs.appendChild(label);
  }

  if (settings.shots.length) {
    const heading = document.createElement("h3");
    heading.textContent = "Кадры в результате";
    const list = document.createElement("ul");
    for (const shot of settings.shots) {
      const entry = document.createElement("li");
      entry.textContent = shot.label;
      list.appendChild(entry);
    }
    inputs.append(heading, list);
  }
  const status = document.createElement("p");
  status.textContent = "Загрузка фотографий и генерация пока недоступны.";
  dialog.append(close, image, title, text, details, inputs, status);
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  document.body.appendChild(dialog);
  dialog.showModal();
}
