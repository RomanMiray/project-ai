import { setupScenarioSettings } from "./scenario-settings.js";
import { adminRequest, authorizedOptions, requestResponse } from "../core/auth.js";
import { profileState } from "./profile/state.js";

function showImage(blob, image) {
  const reader = new FileReader();
  reader.onload = () => {
    if (image.isConnected) {
      image.src = reader.result;
      image.hidden = false;
    }
  };
  reader.readAsDataURL(blob);
}

function createEditor(item, onSaved, onCancel) {
  const form = document.createElement("form");
  form.className = "scenario-form";
  // This markup is static. All saved content is assigned through value/textContent.
  form.innerHTML = `
    <h2 class="section-title"></h2>
    <label>Название
      <input name="title" required maxlength="120" placeholder="В машине с букетом из ста роз">
    </label>
    <label>Описание для пользователя
      <textarea name="description" rows="3" maxlength="2000" placeholder="Как будет выглядеть фотография"></textarea>
    </label>
    <div class="form-columns">
      <label>Категория
        <input name="category" required maxlength="60" placeholder="Романтика">
      </label>
      <label>Раздел каталога
        <select name="section"><option value="new">Новинки</option><option value="popular">Популярное</option></select>
      </label>
    </div>
    <label>Обложка
      <input name="cover" type="file" accept="image/jpeg,image/png,image/webp">
      <span class="field-help">JPG, PNG или WebP до 8 МБ. Выберите пример результата.</span>
    </label>
    <img class="admin-preview" alt="Предпросмотр обложки" hidden>
    <label>Инструкция для нейросети
      <textarea name="prompt" required rows="6" maxlength="12000"
        placeholder="Используй людей с загруженных фотографий, сохрани их внешность. Семейный портрет на фоне Эйфелевой башни, мягкий вечерний свет…"></textarea>
      <span class="field-help">Эта инструкция доступна только администраторам.</span>
    </label>
    <div class="form-columns">
      <label>Тип результата
        <select name="media_type"><option value="photo">Фото</option><option value="video">Видео</option></select>
      </label>
      <label>Длительность видео, сек.
        <input name="duration" type="number" min="1" max="120" placeholder="По умолчанию модели">
      </label>
    </div>
    <div class="form-columns">
      <label>Провайдер нейросети <input name="provider" maxlength="100" placeholder="Например, fal"></label>
      <label>Модель <input name="model" maxlength="150" placeholder="Идентификатор модели"></label>
    </div>
    <fieldset class="scenario-settings scenario-formats"><legend>Форматы результата</legend></fieldset>
    <section class="scenario-settings">
      <h3>Поля для пользователя</h3>
      <div class="scenario-fields"></div>
      <button class="catalog-button add-field" type="button">Добавить поле</button>
    </section>
    <section class="scenario-settings">
      <h3>Варианты результата</h3>
      <div class="scenario-shots"></div>
      <button class="catalog-button add-shot" type="button">Добавить кадр</button>
    </section>
    <label>Видимость
      <select name="published"><option value="false">Черновик</option><option value="true">Опубликован</option></select>
    </label>
    <p class="form-status" role="status" aria-live="polite"></p>
    <div class="form-actions">
      <button class="catalog-button primary" type="submit">Сохранить</button>
      <button class="catalog-button cancel" type="button">Отмена</button>
    </div>
  `;
  form.querySelector("h2").textContent = item ? "Редактирование сценария" : "Новый сценарий";
  const fields = form.elements;
  const status = form.querySelector(".form-status");
  const submit = form.querySelector('[type="submit"]');
  const cancel = form.querySelector(".cancel");
  const preview = form.querySelector(".admin-preview");
  const scenarioId = item?.id || crypto.randomUUID();
  fields.cover.required = !item;
  if (item) {
    for (const name of ["title", "description", "category", "section", "prompt", "media_type", "provider", "model", "published"]) {
      fields[name].value = String(item[name] ?? fields[name].value);
    }
    requestResponse("/admin/scenarios/" + item.id + "/cover", authorizedOptions())
      .then(response => response.blob())
      .then(blob => showImage(blob, preview))
      .catch(() => { status.textContent = "Не удалось загрузить текущую обложку."; });
  }
  const readSettings = setupScenarioSettings(form, item);
  fields.cover.onchange = () => {
    const file = fields.cover.files[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      status.textContent = "Обложка должна быть меньше 8 МБ.";
      fields.cover.value = "";
      return;
    }
    status.textContent = "";
    showImage(file, preview);
  };
  cancel.onclick = onCancel;
  form.onsubmit = async event => {
    event.preventDefault();
    if (!form.reportValidity() || submit.disabled) return;
    let settings;
    try {
      settings = readSettings();
      if (Boolean(fields.provider.value.trim()) !== Boolean(fields.model.value.trim())) {
        throw new Error("Укажите провайдера и модель вместе.");
      }
    } catch (error) {
      status.textContent = error.message;
      return;
    }
    const values = {
      id: scenarioId,
      version: item?.version || 1,
      title: fields.title.value,
      description: fields.description.value,
      category: fields.category.value,
      section: fields.section.value,
      prompt: fields.prompt.value,
      media_type: fields.media_type.value,
      provider: fields.provider.value,
      model: fields.model.value,
      settings,
      published: fields.published.value === "true",
    };
    const body = new FormData();
    body.set("data", JSON.stringify(values));
    if (fields.cover.files[0]) body.set("cover", fields.cover.files[0]);
    submit.disabled = true;
    cancel.disabled = true;
    status.textContent = "Сохраняем…";
    try {
      const path = "/admin/scenarios" + (item ? "/" + item.id : "");
      await adminRequest(path, { method: item ? "PUT" : "POST", body });
      if (form.isConnected) onSaved(values.published);
    } catch (error) {
      status.textContent = error.message;
    } finally {
      submit.disabled = false;
      cancel.disabled = false;
    }
  };
  return form;
}

export function renderAdmin() {
  const content = document.getElementById("content");
  if (!profileState.user?.is_admin) return;
  const page = document.createElement("section");
  page.className = "section admin-page";
  page.innerHTML = `
    <div class="admin-heading">
      <h1 class="section-title">Сценарии</h1>
      <button class="catalog-button primary add-scenario" type="button">Добавить сценарий</button>
    </div>
    <p class="form-status admin-notice" role="status" aria-live="polite"></p>
    <div class="admin-editor"></div>
    <div class="admin-catalog">
      <input class="admin-search" type="search" maxlength="120" placeholder="Найти сценарий" aria-label="Поиск сценариев в админке">
      <div class="admin-list"></div>
      <p class="empty-state list-status" role="status"></p>
      <button class="catalog-button load-more" type="button" hidden>Показать ещё</button>
    </div>
  `;
  content.replaceChildren(page);
  const editor = page.querySelector(".admin-editor");
  const catalog = page.querySelector(".admin-catalog");
  const list = page.querySelector(".admin-list");
  const status = page.querySelector(".list-status");
  const notice = page.querySelector(".admin-notice");
  const more = page.querySelector(".load-more");
  const search = page.querySelector(".admin-search");
  const add = page.querySelector(".add-scenario");
  let offset = 0;
  let generation = 0;

  function closeEditor() {
    editor.replaceChildren();
    catalog.hidden = false;
    add.hidden = false;
  }
  function edit(item = null) {
    notice.textContent = "";
    catalog.hidden = true;
    add.hidden = true;
    editor.replaceChildren(createEditor(item, published => {
      closeEditor();
      notice.textContent = published ? "Сценарий сохранён и опубликован в каталоге." : "Черновик сохранён.";
      reload();
    }, closeEditor));
    content.scrollTop = 0;
  }
  add.onclick = () => edit();
  function appendRow(item) {
    const row = document.createElement("article");
    row.className = "admin-row";
    const text = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = item.title;
    const detail = document.createElement("p");
    detail.textContent = item.category + " · " + (item.published ? "Опубликован" : "Черновик");
    text.append(title, detail);
    const button = document.createElement("button");
    button.className = "catalog-button";
    button.textContent = "Редактировать";
    button.onclick = () => edit(item);
    row.append(text, button);
    list.appendChild(row);
  }
  async function load(version) {
    more.disabled = true;
    status.textContent = "Загружаем…";
    try {
      const params = new URLSearchParams({ q: search.value.trim(), offset, limit: 20 });
      const result = await adminRequest("/admin/scenarios?" + params);
      if (!page.isConnected || version !== generation) return;
      result.items.forEach(appendRow);
      offset += result.items.length;
      status.textContent = offset ? "" : "Сценариев пока нет. Добавьте первую карточку.";
      more.hidden = !result.has_more;
      more.textContent = "Показать ещё";
    } catch (error) {
      if (version !== generation) return;
      status.textContent = error.message;
      more.hidden = false;
      more.textContent = "Повторить";
    } finally {
      if (version === generation) more.disabled = false;
    }
  }
  function reload() {
    offset = 0;
    generation += 1;
    list.replaceChildren();
    load(generation);
  }
  let timer;
  search.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (page.isConnected) reload(); }, 250);
  };
  more.onclick = () => load(generation);
  reload();
}
