const STORAGE_KEY = "task-board.tasks";
const STATUSES = ["todo", "doing", "done"];
const PRIORITY_LABELS = { low: "נמוכה", medium: "בינונית", high: "גבוהה" };

let tasks = load();
let filter = "";

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    /* storage unavailable – keep in memory only */
  }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function addTask(title, priority) {
  tasks.push({ id: uid(), title, priority, status: "todo", createdAt: Date.now() });
  commit();
}

function updateTask(id, changes) {
  tasks = tasks.map((t) => (t.id === id ? { ...t, ...changes } : t));
  commit();
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  commit();
}

function shift(id, step) {
  const task = tasks.find((t) => t.id === id);
  const idx = STATUSES.indexOf(task.status) + step;
  if (idx >= 0 && idx < STATUSES.length) updateTask(id, { status: STATUSES[idx] });
}

function commit() {
  save();
  render();
}

function render() {
  const tpl = document.getElementById("card-template");
  const q = filter.trim().toLowerCase();

  document.querySelectorAll(".column").forEach((col) => {
    const status = col.dataset.status;
    const list = col.querySelector(".list");
    const items = tasks.filter(
      (t) => t.status === status && (!q || t.title.toLowerCase().includes(q))
    );

    list.replaceChildren(
      ...items.map((task) => {
        const card = tpl.content.firstElementChild.cloneNode(true);
        card.dataset.id = task.id;
        card.dataset.status = task.status;
        const badge = card.querySelector(".badge");
        badge.textContent = PRIORITY_LABELS[task.priority];
        badge.classList.add(task.priority);
        card.querySelector(".title").textContent = task.title;
        card.querySelector(".move-back").disabled = status === "todo";
        card.querySelector(".move-next").disabled = status === "done";
        return card;
      })
    );
    col.querySelector(".count").textContent = items.length;
  });
}

function startEdit(card) {
  const id = card.dataset.id;
  const titleEl = card.querySelector(".title");
  const input = document.createElement("input");
  input.className = "edit-input";
  input.value = titleEl.textContent;
  titleEl.replaceWith(input);
  input.focus();

  const finish = (keep) => {
    const value = input.value.trim();
    if (keep && value) updateTask(id, { title: value });
    else render();
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") finish(true);
    if (e.key === "Escape") finish(false);
  });
  input.addEventListener("blur", () => finish(true), { once: true });
}

// --- Events ---
document.getElementById("add-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const titleInput = document.getElementById("task-title");
  const title = titleInput.value.trim();
  if (!title) return;
  addTask(title, document.getElementById("task-priority").value);
  titleInput.value = "";
  titleInput.focus();
});

document.getElementById("search").addEventListener("input", (e) => {
  filter = e.target.value;
  render();
});

document.querySelector(".board").addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (!card) return;
  const id = card.dataset.id;
  if (e.target.matches(".delete")) {
    if (confirm("למחוק את המשימה?")) deleteTask(id);
  } else if (e.target.matches(".move-next")) shift(id, 1);
  else if (e.target.matches(".move-back")) shift(id, -1);
});

document.querySelector(".board").addEventListener("dblclick", (e) => {
  if (e.target.matches(".title")) startEdit(e.target.closest(".card"));
});

// Drag & drop between columns
document.querySelector(".board").addEventListener("dragstart", (e) => {
  const card = e.target.closest(".card");
  if (!card) return;
  card.classList.add("dragging");
  e.dataTransfer.setData("text/plain", card.dataset.id);
});

document.querySelector(".board").addEventListener("dragend", (e) => {
  e.target.closest(".card")?.classList.remove("dragging");
});

document.querySelectorAll(".column").forEach((col) => {
  col.addEventListener("dragover", (e) => {
    e.preventDefault();
    col.classList.add("drag-over");
  });
  col.addEventListener("dragleave", () => col.classList.remove("drag-over"));
  col.addEventListener("drop", (e) => {
    e.preventDefault();
    col.classList.remove("drag-over");
    const id = e.dataTransfer.getData("text/plain");
    if (id) updateTask(id, { status: col.dataset.status });
  });
});

render();
