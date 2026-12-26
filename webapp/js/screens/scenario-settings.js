const FORMATS = ["3:4", "1:1", "4:3", "9:16", "16:9"];

function addRow(list, title, markup) {
  const row = document.createElement("fieldset");
  row.className = "scenario-settings";
  row.innerHTML = markup;
  const legend = document.createElement("legend");
  legend.textContent = title;
  row.prepend(legend);
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "catalog-button";
  remove.textContent = "Убрать";
  remove.onclick = () => row.remove();
  row.appendChild(remove);
  list.appendChild(row);
  return row;
}

export function setupScenarioSettings(form, item) {
  const fields = form.querySelector(".scenario-fields");
  const shots = form.querySelector(".scenario-shots");
  const formats = form.querySelector(".scenario-formats");
  const mediaType = form.elements.media_type;
  const duration = form.elements.duration;
  const settings = item?.settings ?? {
    formats: [item?.aspect_ratio ?? "3:4"],
    fields: [{ key: "photos", kind: "photo", label: "Исходные фотографии", required: true,
      count: item?.photo_count ?? 1 }],
    shots: [],
  };

  function addField(field = { kind: "photo", required: true }) {
    if (fields.children.length >= 12) return;
    const row = addRow(fields, "Поле для пользователя", `
      <label>Название поля <input data-label required maxlength="100" placeholder="Фото женщины"></label>
      <label>Тип поля
        <select data-kind><option value="photo">Загрузка фото</option><option value="choice">Выбор варианта</option></select>
      </label>
      <label data-photo>Количество фотографий <input data-count type="number" min="1" max="6" value="1"></label>
      <label data-choice>Варианты, по одному на строку
        <textarea data-options rows="3" maxlength="1000" placeholder="Слева&#10;Справа"></textarea>
      </label>
      <label class="inline-option"><input data-required type="checkbox"> Обязательное поле</label>
    `);
    row.dataset.key = field.key ?? "field_" + crypto.randomUUID().replaceAll("-", "");
    row.querySelector("[data-label]").value = field.label ?? "";
    row.querySelector("[data-required]").checked = field.required;
    const kind = row.querySelector("[data-kind]");
    const count = row.querySelector("[data-count]");
    const options = row.querySelector("[data-options]");
    kind.value = field.kind;
    count.value = field.count ?? 1;
    options.value = field.options?.join("\n") ?? "";
    function syncKind() {
      const photo = kind.value === "photo";
      row.querySelector("[data-photo]").hidden = !photo;
      row.querySelector("[data-choice]").hidden = photo;
      count.disabled = !photo;
      count.required = photo;
      options.disabled = photo;
      options.required = !photo;
    }
    kind.onchange = syncKind;
    syncKind();
  }

  function addShot(shot = {}) {
    if (shots.children.length >= 8) return;
    const row = addRow(shots, "Вариант результата", `
      <label>Название кадра <input data-label required maxlength="100" placeholder="Общий план"></label>
      <label>Дополнительная инструкция для модели
        <textarea data-prompt rows="3" maxlength="2000"></textarea>
      </label>
    `);
    row.querySelector("[data-label]").value = shot.label ?? "";
    row.querySelector("[data-prompt]").value = shot.prompt ?? "";
  }

  for (const format of [...settings.formats, ...FORMATS.filter(value => !settings.formats.includes(value))]) {
    const label = document.createElement("label");
    label.className = "inline-option";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = format;
    checkbox.checked = settings.formats.includes(format);
    label.append(checkbox, format);
    formats.appendChild(label);
  }

  settings.fields.forEach(addField);
  settings.shots.forEach(addShot);
  form.querySelector(".add-field").onclick = () => addField();
  form.querySelector(".add-shot").onclick = () => addShot();
  duration.value = settings.duration ?? "";
  function syncDuration() {
    duration.disabled = mediaType.value !== "video";
    duration.closest("label").hidden = duration.disabled;
  }
  mediaType.onchange = syncDuration;
  syncDuration();

  return () => {
    const selected = [...formats.querySelectorAll("input:checked")].map(input => input.value);
    if (!selected.length) throw new Error("Выберите хотя бы один формат результата.");
    return {
      formats: selected,
      duration: duration.disabled || !duration.value ? null : Number(duration.value),
      fields: [...fields.children].map(row => {
        const kind = row.querySelector("[data-kind]").value;
        const field = {
          key: row.dataset.key,
          kind,
          label: row.querySelector("[data-label]").value,
          required: row.querySelector("[data-required]").checked,
        };
        if (kind === "photo") return { ...field, count: Number(row.querySelector("[data-count]").value) };
        const options = row.querySelector("[data-options]").value.split("\n").map(value => value.trim()).filter(Boolean);
        if (new Set(options).size !== options.length || options.length < 2 || options.length > 12 ||
            options.some(value => value.length > 80)) {
          throw new Error("Для поля «" + field.label + "» укажите от 2 до 12 разных вариантов до 80 символов.");
        }
        return { ...field, options };
      }),
      shots: [...shots.children].map(row => ({
        label: row.querySelector("[data-label]").value,
        prompt: row.querySelector("[data-prompt]").value,
      })),
    };
  };
}
