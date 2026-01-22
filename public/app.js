/**
 * AegisIQ Stock Ledger – Unified Frontend Controller
 * Uses entity_stock_types + entity_stock_series
 */

const isLocalDev =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const API_BASE_URL = isLocalDev
  ? "http://localhost:8888/api"
  : "/.netlify/functions";

/* ================= GLOBAL STATE ================= */
const state = {
  user: null,
  entityId: null,
  stockTypes: [],
  stockSeries: [],
};

/* ================= API HELPER ================= */
async function api(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(state.user?.token
        ? { Authorization: `Bearer ${state.user.token}` }
        : {}),
    },
    ...options,
  });

  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.error || "API Error");
  }
  return data;
}

/* ================= INIT ================= */
async function initApp() {
  await loadCurrentUser();
  await loadStockTypes();
}

async function loadCurrentUser() {
  // assume user already logged in
  const me = await api("/auth?action=me");
  state.user = me.user;
  state.entityId = me.user.entity_id;
}

/* ================= STOCK TYPES ================= */

async function loadStockTypes() {
  const res = await api(
    `/stockTypes?action=list-types&entity_id=${state.entityId}`
  );
  state.stockTypes = res.stock_types.filter(t => t.is_active);
  renderStockTypeDropdown();
}

function renderStockTypeDropdown() {
  const ddl = document.getElementById("stockType");
  ddl.innerHTML = `<option value="">Select Stock Type</option>`;

  state.stockTypes.forEach(t => {
    const opt = document.createElement("option");
    opt.value = t.id; // IMPORTANT: ID, not text
    opt.textContent = t.display_name;
    opt.dataset.supportsSeries = t.supports_series;
    ddl.appendChild(opt);
  });
}

async function onStockTypeChange() {
  const ddl = document.getElementById("stockType");
  const selectedId = ddl.value;
  const supportsSeries =
    ddl.options[ddl.selectedIndex]?.dataset.supportsSeries === "true";

  const seriesDdl = document.getElementById("stockSeries");

  if (!selectedId || !supportsSeries) {
    seriesDdl.innerHTML = "";
    seriesDdl.disabled = true;
    return;
  }

  const res = await api(
    `/stockTypes?action=list-series&entity_stock_type_id=${selectedId}`
  );

  state.stockSeries = res.series.filter(s => s.is_active);

  seriesDdl.innerHTML = `<option value="">Select Series</option>`;
  state.stockSeries.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.id; // ID
    opt.textContent = s.series;
    seriesDdl.appendChild(opt);
  });

  seriesDdl.disabled = false;
}

/* ================= ISSUE SHARES ================= */

async function issueShares() {
  const payload = {
    shareholder_id: Number(document.getElementById("shareholder").value),
    transaction_date: document.getElementById("date").value,
    entity_stock_type_id: Number(
      document.getElementById("stockType").value
    ),
    entity_stock_series_id: document.getElementById("stockSeries").value
      ? Number(document.getElementById("stockSeries").value)
      : null,
    shares: Number(document.getElementById("shares").value),
    certificate_number: document.getElementById("cert").value || null,
    notes: document.getElementById("notes").value || null,
  };

  await api("/ledger?action=issue-shares", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  alert("Shares issued successfully");
}

/* ================= EVENT WIRES ================= */

document
  .getElementById("stockType")
  .addEventListener("change", onStockTypeChange);

document
  .getElementById("issueBtn")
  .addEventListener("click", issueShares);

initApp();
