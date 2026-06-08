// ===== Liga Barrial - Registro de jugadores =====
// Almacenamiento en localStorage, sin dependencias externas.

const STORAGE_KEY = "ligaBarrial.players";

/** @type {Array} */
let players = load();

// --- Elementos del DOM ---
const form = document.getElementById("playerForm");
const els = {
  id: document.getElementById("playerId"),
  name: document.getElementById("name"),
  document: document.getElementById("document"),
  age: document.getElementById("age"),
  position: document.getElementById("position"),
  number: document.getElementById("number"),
  team: document.getElementById("team"),
  phone: document.getElementById("phone"),
};
const formTitle = document.getElementById("formTitle");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const tbody = document.getElementById("playersBody");
const emptyState = document.getElementById("emptyState");
const tableEl = document.getElementById("playersTable");
const search = document.getElementById("search");
const filterPosition = document.getElementById("filterPosition");
const filterTeam = document.getElementById("filterTeam");
const teamList = document.getElementById("teamList");
const exportBtn = document.getElementById("exportBtn");
const statTotal = document.getElementById("statTotal");
const statTeams = document.getElementById("statTeams");
const statAvgAge = document.getElementById("statAvgAge");

// --- Persistencia ---
function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(players));
}

// --- Utilidades ---
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

// --- Formulario: registrar / actualizar ---
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!validate()) return;

  const data = {
    name: els.name.value.trim(),
    document: els.document.value.trim(),
    age: Number(els.age.value),
    position: els.position.value,
    number: els.number.value ? Number(els.number.value) : null,
    team: els.team.value.trim(),
    phone: els.phone.value.trim(),
  };

  const editingId = els.id.value;
  if (editingId) {
    const i = players.findIndex((p) => p.id === editingId);
    if (i !== -1) players[i] = { ...players[i], ...data };
  } else {
    players.push({ id: uid(), ...data });
  }

  save();
  resetForm();
  render();
});

function validate() {
  let ok = true;
  const required = [els.name, els.age, els.position, els.team];
  required.forEach((el) => {
    if (!el.value.trim()) {
      el.classList.add("invalid");
      ok = false;
    } else {
      el.classList.remove("invalid");
    }
  });
  return ok;
}

cancelBtn.addEventListener("click", resetForm);

function resetForm() {
  form.reset();
  els.id.value = "";
  formTitle.textContent = "Registrar jugador";
  submitBtn.textContent = "Registrar";
  cancelBtn.hidden = true;
  [els.name, els.age, els.position, els.team].forEach((el) => el.classList.remove("invalid"));
}

// --- Editar ---
function editPlayer(id) {
  const p = players.find((x) => x.id === id);
  if (!p) return;
  els.id.value = p.id;
  els.name.value = p.name;
  els.document.value = p.document || "";
  els.age.value = p.age;
  els.position.value = p.position;
  els.number.value = p.number ?? "";
  els.team.value = p.team;
  els.phone.value = p.phone || "";
  formTitle.textContent = "Editar jugador";
  submitBtn.textContent = "Guardar cambios";
  cancelBtn.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// --- Eliminar ---
function deletePlayer(id) {
  const p = players.find((x) => x.id === id);
  if (!p) return;
  if (!confirm(`¿Eliminar a "${p.name}"?`)) return;
  players = players.filter((x) => x.id !== id);
  save();
  render();
}

// --- Filtros ---
function getFiltered() {
  const q = search.value.trim().toLowerCase();
  const pos = filterPosition.value;
  const team = filterTeam.value;
  return players.filter((p) => {
    const matchesQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.team.toLowerCase().includes(q) ||
      (p.document || "").toLowerCase().includes(q);
    const matchesPos = !pos || p.position === pos;
    const matchesTeam = !team || p.team === team;
    return matchesQ && matchesPos && matchesTeam;
  });
}

[search, filterPosition, filterTeam].forEach((el) =>
  el.addEventListener("input", renderTable)
);

// --- Render ---
function render() {
  renderStats();
  renderTeamOptions();
  renderTable();
}

function renderStats() {
  statTotal.textContent = players.length;
  const teams = new Set(players.map((p) => p.team).filter(Boolean));
  statTeams.textContent = teams.size;
  const avg = players.length
    ? Math.round(players.reduce((s, p) => s + (p.age || 0), 0) / players.length)
    : 0;
  statAvgAge.textContent = avg;
}

function renderTeamOptions() {
  const teams = [...new Set(players.map((p) => p.team).filter(Boolean))].sort();
  // Filtro por equipo (preservando selección)
  const current = filterTeam.value;
  filterTeam.innerHTML =
    '<option value="">Todos los equipos</option>' +
    teams.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("");
  if (teams.includes(current)) filterTeam.value = current;
  // Datalist de autocompletado
  teamList.innerHTML = teams.map((t) => `<option value="${escapeHtml(t)}"></option>`).join("");
}

function renderTable() {
  const rows = getFiltered();
  if (rows.length === 0) {
    tbody.innerHTML = "";
    tableEl.style.display = players.length === 0 ? "none" : "table";
    emptyState.style.display = "block";
    emptyState.querySelector("p").textContent =
      players.length === 0
        ? "Todavía no hay jugadores registrados."
        : "Ningún jugador coincide con la búsqueda.";
    return;
  }
  emptyState.style.display = "none";
  tableEl.style.display = "table";

  tbody.innerHTML = rows
    .map((p) => {
      const jersey = p.number != null ? `<span class="jersey">${p.number}</span>` : "—";
      return `
      <tr>
        <td>${jersey}</td>
        <td>
          <strong>${escapeHtml(p.name)}</strong>
          ${p.document ? `<br><small style="color:#6b7280">${escapeHtml(p.document)}</small>` : ""}
        </td>
        <td>${p.age ?? "—"}</td>
        <td><span class="badge">${escapeHtml(p.position)}</span></td>
        <td>${escapeHtml(p.team)}</td>
        <td>${escapeHtml(p.phone || "—")}</td>
        <td class="col-actions">
          <button class="icon-btn" title="Editar" data-edit="${p.id}">✏️</button>
          <button class="icon-btn delete" title="Eliminar" data-delete="${p.id}">🗑️</button>
        </td>
      </tr>`;
    })
    .join("");
}

// Delegación de eventos para acciones de la tabla
tbody.addEventListener("click", (e) => {
  const editId = e.target.getAttribute("data-edit");
  const delId = e.target.getAttribute("data-delete");
  if (editId) editPlayer(editId);
  if (delId) deletePlayer(delId);
});

// --- Exportar CSV ---
exportBtn.addEventListener("click", () => {
  if (players.length === 0) {
    alert("No hay jugadores para exportar.");
    return;
  }
  const headers = ["Nombre", "Documento", "Edad", "Posicion", "Dorsal", "Equipo", "Telefono"];
  const lines = players.map((p) =>
    [p.name, p.document, p.age, p.position, p.number ?? "", p.team, p.phone]
      .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
      .join(",")
  );
  const csv = [headers.join(","), ...lines].join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "jugadores-liga-barrial.csv";
  a.click();
  URL.revokeObjectURL(url);
});

// Quitar marca de inválido al escribir
Object.values(els).forEach((el) =>
  el.addEventListener("input", () => el.classList.remove("invalid"))
);

// Inicializar
render();
