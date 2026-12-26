import { profileIcon } from "../../icons/profile-icons.js";

export function openSpendingHistory() {
  const panel = document.createElement("dialog");
  panel.className = "modal-sheet spending-history";
  panel.setAttribute("aria-labelledby", "spending-history-title");
  panel.innerHTML = `
    <div class="modal-header">
      <h2 class="modal-title" id="spending-history-title">История расходов</h2>
      <button type="button" class="modal-close" aria-label="Закрыть">${profileIcon("close")}</button>
    </div>
    <p class="empty-state">Расходов пока нет.</p>
  `;
  panel.querySelector("button").onclick = () => panel.close();
  panel.addEventListener("click", event => {
    if (event.target !== panel) return;
    const rect = panel.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) panel.close();
  });
  panel.addEventListener("close", () => panel.remove(), { once: true });
  document.body.appendChild(panel);
  panel.showModal();
}
