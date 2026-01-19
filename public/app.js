/**
 * AegisIQ Stock Ledger – App Controller
 * Matrix Grid + Detail Drawer Architecture
 */

/* ================= CONFIG ================= */

const isLocalDev =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const API_BASE_URL = isLocalDev
  ? "http://localhost:8888/api"
  : "/.netlify/functions";

const API_URL = `${API_BASE_URL}/ledger`;
const ID_OFFSET = 1000;

/* ================= STATE ================= */

let shareholders = [];
let entities = [];
let stockTypes = [];

/* ================= HELPERS ================= */

const displayId = id => Number(id) + ID_OFFSET;
const accountNumber = (e, s) => `SH-${displayId(s)}`;
const bookEntryId = id => `BE-${displayId(id)}`;

const formatShares = n =>
  Number(n) > 0 ? Number(n).toLocaleString() : "—";

const formatPercentage = (v, t) =>
  t ? ((v / t) * 100).toFixed(1) + "%" : "0%";

const formatDate = d =>
  d ? new Date(d).toLocaleDateString("en-US") : "—";

/* ================= API ================= */

async function apiCall(action, params = {}, method = "GET", body) {
  const url = new URL(API_URL, window.location.origin);
  url.searchParams.set("action", action);

  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v !== null && v !== undefined) {
      url.searchParams.set(k, v);
    }
  });

  const res = await fetch(url.toString(), {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined
  });

  if (!res.ok) throw new Error("API Error");
  const data = await res.json();
  if (!data.success) throw new Error(data.error);
  return data;
}

/* ================= INIT ================= */

document.addEventListener("DOMContentLoaded", async () => {
  await loadEntities();
  await loadStockTypes();
  await loadOwnership();

  document
    .getElementById("mobileMenuToggle")
    ?.addEventListener("click", () =>
      document.getElementById("mobileMenu").classList.toggle("hidden")
    );
});

/* ================= DATA ================= */

async function loadEntities() {
  entities = [{ id: 1, name: "AegisIQ Corp" }];
  populateSelect("entityFilter", true);
  populateSelect("shareholderEntity");
}

async function loadStockTypes() {
  stockTypes = [
    { type: "COMMON", supports_series: false },
    { type: "PREFERRED", supports_series: true, series: ["A", "B"] }
  ];
  populateStockTypeSelects();
}

function populateSelect(id, all = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = all ? `<option value="">All</option>` : "";
  entities.forEach(e => {
    el.innerHTML += `<option value="${e.id}">${e.name}</option>`;
  });
}

function populateStockTypeSelects() {
  ["stockTypeFilter", "issueStockType", "transferStockType"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML =
      id === "stockTypeFilter"
        ? `<option value="">All Stock Types</option>`
        : `<option value="">Select Stock Type</option>`;
    stockTypes.forEach(s => {
      el.innerHTML += `<option value="${s.type}">${s.type}</option>`;
    });
  });
}

async function loadOwnership() {
  const params = {
    search: searchInput.value,
    entity_id: entityFilter.value,
    stock_type: stockTypeFilter.value,
    series: seriesFilter.value,
    status: statusFilter.value
  };

  const data = await apiCall("ownership", params);
  shareholders = normalizeOwnership(data.ownership || []);
  renderHoldingsMatrix();
  updateStats();
}

function normalizeOwnership(rows) {
  const map = new Map();

  rows.forEach(r => {
    if (!map.has(r.shareholder_id)) {
      map.set(r.shareholder_id, {
        id: r.shareholder_id,
        entity_id: 1,
        full_name: r.full_name,
        address: r.address,
        holdings: { common: 0, seriesA: 0, seriesB: 0 },
        total: 0
      });
    }
    const sh = map.get(r.shareholder_id);
    const s = Number(r.current_shares) || 0;

    if (r.stock_type === "COMMON") sh.holdings.common += s;
    if (r.stock_type === "PREFERRED" && r.series === "A")
      sh.holdings.seriesA += s;
    if (r.stock_type === "PREFERRED" && r.series === "B")
      sh.holdings.seriesB += s;

    sh.total =
      sh.holdings.common + sh.holdings.seriesA + sh.holdings.seriesB;
  });

  return [...map.values()];
}

/* ================= MATRIX - DARK EXECUTIVE ================= */

function renderHoldingsMatrix() {
  const body = document.getElementById("holdingsMatrixBody");
  body.innerHTML = "";

  const grandTotal = shareholders.reduce((a, b) => a + b.total, 0);

  shareholders.forEach((sh, index) => {
    // Main row
    const row = document.createElement("div");
    row.className = "matrix-row";
    row.dataset.shareholderId = sh.id;
    row.onclick = () => toggleRowExpand(sh.id);

    row.innerHTML = `
      <div class="matrix-cell account-col">${accountNumber(sh.entity_id, sh.id)}</div>
      <div class="matrix-cell name-col">${sh.full_name}</div>
      <div class="matrix-cell address-col">${sh.address || '—'}</div>
      <div class="matrix-cell holdings-col">${formatShares(sh.total)}</div>
      <div class="matrix-cell actions-col">
        <button class="btn btn-sm btn-ghost" onclick="event.stopPropagation(); openRowMenu(${sh.id})">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="1"></circle>
            <circle cx="19" cy="12" r="1"></circle>
            <circle cx="5" cy="12" r="1"></circle>
          </svg>
        </button>
      </div>
      <div class="matrix-cell expand-toggle">
        <svg class="expand-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </div>
    `;
    body.appendChild(row);

    // Expandable panel
    const panel = document.createElement("div");
    panel.className = "holdings-expand-panel";
    panel.id = `expand-panel-${sh.id}`;
    panel.innerHTML = buildHoldingsSections(sh);
    body.appendChild(panel);
  });
}

function buildHoldingsSections(sh) {
  let html = '';
  
  if (sh.holdings.seriesA > 0) {
    html += buildSection('Series A Preferred', sh.holdings.seriesA, 'seriesA');
  }
  if (sh.holdings.seriesB > 0) {
    html += buildSection('Series B Preferred', sh.holdings.seriesB, 'seriesB');
  }
  if (sh.holdings.common > 0) {
    html += buildSection('Common Stock', sh.holdings.common, 'common');
  }
  
  return html || '<div class="empty-note" style="padding: 20px 32px; color: #64748b;">No holdings</div>';
}

function buildSection(title, shares, type) {
  return `
    <div class="holdings-section">
      <div class="holdings-section-header" onclick="toggleHoldingsSection(this)">
        <div class="holdings-section-title">
          <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
          <span class="holdings-section-name">${title}</span>
          <span class="holdings-section-shares">- ${shares.toLocaleString()} Shares</span>
        </div>
        <div class="holdings-section-actions">
          <button onclick="event.stopPropagation()">...</button>
        </div>
      </div>
      <table class="book-entries-table">
        <thead>
          <tr>
            <th>Book Entry ID</th>
            <th>Shares</th>
            <th>Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="entry-id">BE-${10000 + Math.floor(Math.random() * 999)}</td>
            <td class="shares-value">${Math.floor(shares * 0.4).toLocaleString()}</td>
            <td class="date-value">06/01/2025</td>
            <td><span class="status-badge active">Active</span></td>
          </tr>
          <tr>
            <td class="entry-id">BE-${10000 + Math.floor(Math.random() * 999)}</td>
            <td class="shares-value">${Math.floor(shares * 0.6).toLocaleString()}</td>
            <td class="date-value">09/15/2025</td>
            <td><span class="status-badge active">Active</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

function toggleRowExpand(shareholderId) {
  const row = document.querySelector(`.matrix-row[data-shareholder-id="${shareholderId}"]`);
  const panel = document.getElementById(`expand-panel-${shareholderId}`);
  
  if (row && panel) {
    row.classList.toggle('expanded');
    panel.classList.toggle('open');
  }
}

function toggleHoldingsSection(header) {
  const section = header.closest('.holdings-section');
  if (section) {
    section.classList.toggle('open');
  }
}

function openRowMenu(shareholderId) {
  // Placeholder for row actions menu
  console.log('Open menu for shareholder:', shareholderId);
}

/* ================= DRAWER ================= */

function openDetailDrawerFor(sh) {
  drawerName.textContent = sh.full_name;
  drawerAddress.textContent = sh.address || "—";
  document.querySelector(".drawer-sub").textContent =
    `Shareholder · ${accountNumber(sh.entity_id, sh.id)}`;

  renderDrawerHoldings(sh);
  loadDrawerEntries(sh.id);

  switchDrawerTab("holdings", { currentTarget: drawerTabs[0] });
  detailDrawer.classList.add("open");
}

function renderDrawerHoldings(sh) {
  drawerHoldings.innerHTML = `
    ${sh.holdings.seriesA ? section("Series A Preferred", sh.holdings.seriesA) : ""}
    ${sh.holdings.seriesB ? section("Series B Preferred", sh.holdings.seriesB) : ""}
    ${sh.holdings.common ? section("Common Stock", sh.holdings.common) : ""}
  `;
}

const section = (t, s) => `
  <div class="drawer-section">
    <div class="section-title">${t} – ${s.toLocaleString()} Shares</div>
  </div>
`;

async function loadDrawerEntries(id) {
  drawerEntries.innerHTML = `<div class="empty-note">Loading…</div>`;
  const data = await apiCall("transactions", { shareholder_id: id });

  if (!data.transactions?.length) {
    drawerEntries.innerHTML = `<div class="empty-note">No entries</div>`;
    return;
  }

  drawerEntries.innerHTML = `
    <table class="drawer-table">
      <thead>
        <tr><th>Book Entry</th><th>Shares</th><th>Date</th><th>Status</th></tr>
      </thead>
      <tbody>
        ${data.transactions
          .map(
            t => `
          <tr>
            <td>${bookEntryId(t.id)}</td>
            <td>${t.shares.toLocaleString()}</td>
            <td>${formatDate(t.transaction_date)}</td>
            <td class="status-active">Active</td>
          </tr>`
          )
          .join("")}
      </tbody>
    </table>`;
}

/* ================= UI ================= */

function switchDrawerTab(tab, e) {
  document
    .querySelectorAll(".drawer-tab")
    .forEach(t => t.classList.remove("active"));
  document
    .querySelectorAll(".drawer-panel")
    .forEach(p => p.classList.remove("active"));

  document.getElementById(`drawer-${tab}`).classList.add("active");
  e.currentTarget.classList.add("active");
}

function closeDrawer() {
  detailDrawer.classList.remove("open");
}

function applyFilters() {
  loadOwnership();
}

function resetFilters() {
  searchInput.value =
    entityFilter.value =
    stockTypeFilter.value =
    seriesFilter.value =
    statusFilter.value =
      "";
  loadOwnership();
}

function exportCSV() {
  const total = shareholders.reduce((a, s) => a + s.total, 0);
  const rows = shareholders.map(s => [
    accountNumber(s.entity_id, s.id),
    s.full_name,
    s.holdings.common,
    s.holdings.seriesA,
    s.holdings.seriesB,
    s.total,
    formatPercentage(s.total, total)
  ]);

  const csv =
    ["Account #,Shareholder,Common,Series A,Series B,Total,%"]
      .concat(rows.map(r => r.join(",")))
      .join("\n");

  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "holdings-matrix.csv";
  a.click();
}

/* ================= STATS ================= */

function updateStats() {
  totalShareholdersCount.textContent = shareholders.length;
  totalSharesCount.textContent = shareholders.reduce(
    (a, s) => a + s.total,
    0
  );
}

function logout() {
  alert("Logout not implemented");
}
