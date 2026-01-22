/**
 * AegisIQ Stock Ledger – Unified Frontend Controller
 * Database-driven grid with dynamic columns from entity_stock_types + entity_stock_series
 * Two-pane detail drawer with expandable holdings
 * Role-based access control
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
  token: null,
  entities: [],
  stockTypes: [],
  stockSeries: [],
  gridColumns: [],
  visibleColumns: [], // Columns that have data (for hiding empty columns)
  gridData: [],
  columnTotals: {},
  grandTotal: 0,
  expandedRows: new Set(),
  filters: {
    entityId: null,
    stockTypeId: null,
    seriesId: null,
    status: '',
    search: ''
  }
};

/* ================= AUTH HELPERS ================= */
function getAuthToken() {
  return localStorage.getItem('auth_token');
}

function getCurrentUser() {
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
}

function isSuperAdmin() {
  const user = getCurrentUser();
  return user?.role === 'SUPER_ADMIN';
}

function isAdmin() {
  const user = getCurrentUser();
  return user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
}

function logout() {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
}

/* ================= API HELPER ================= */
async function apiCall(path, options = {}) {
  const token = getAuthToken();
  
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
  });

  // Handle session expiry
  if (res.status === 401) {
    logout();
    return null;
  }

  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.error || 'API Error');
  }
  return data;
}

/* ================= INITIALIZATION ================= */
document.addEventListener('DOMContentLoaded', initApp);

async function initApp() {
  // Auth guard - redirect if not logged in
  const token = getAuthToken();
  const user = getCurrentUser();
  
  if (!token || !user) {
    window.location.href = 'login.html';
    return;
  }

  state.token = token;
  state.user = user;
  state.filters.entityId = user.entity_id;

  // Update UI with user info
  updateUserDisplay();
  setupRoleBasedUI();
  setupUserDropdown();

  try {
    // Load initial data in parallel
    await Promise.all([
      loadEntities(),
      loadStockTypes()
    ]);
    
    // Load ownership data (grid)
    await loadOwnership();
  } catch (error) {
    console.error('Init error:', error);
    showError('Failed to load application data');
  }
}

/* ================= USER DISPLAY ================= */
function updateUserDisplay() {
  const user = state.user;
  if (!user) return;

  // User avatar initials
  const avatar = document.getElementById('userAvatar');
  if (avatar) {
    const initials = (user.full_name || user.email || 'U')
      .split(' ')
      .map(n => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
    avatar.textContent = initials;
  }

  // User name
  const userName = document.getElementById('userName');
  if (userName) userName.textContent = user.full_name || user.email;

  // Dropdown info
  const userEmail = document.getElementById('userEmail');
  if (userEmail) userEmail.textContent = user.email;
  
  const userRole = document.getElementById('userRole');
  if (userRole) userRole.textContent = user.role;
}

function setupRoleBasedUI() {
  // Entity filter - only show for SUPER_ADMIN
  const entityFilter = document.getElementById('entityFilter');
  const entityFilterWrapper = entityFilter?.parentElement;
  
  if (!isSuperAdmin() && entityFilter) {
    entityFilter.style.display = 'none';
  }

  // Admin button
  const adminButton = document.getElementById('adminButton');
  if (adminButton) {
    adminButton.classList.toggle('hidden', !isAdmin());
  }

  // Add shareholder button - only for admin
  const addShareholderBtn = document.querySelector('[onclick="openCreateShareholderModal()"]');
  if (addShareholderBtn && !isAdmin()) {
    addShareholderBtn.style.display = 'none';
  }
}

/* ================= USER DROPDOWN ================= */
function setupUserDropdown() {
  const userDropdown = document.getElementById('userDropdown');
  const userTrigger = document.getElementById('userTrigger');
  
  if (userTrigger && userDropdown) {
    userTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      userDropdown.classList.toggle('open');
    });
    
    document.addEventListener('click', (e) => {
      if (!userDropdown.contains(e.target)) {
        userDropdown.classList.remove('open');
      }
    });
  }
}

/* ================= ENTITIES ================= */
async function loadEntities() {
  try {
    const data = await apiCall('/entities?action=list');
    state.entities = data.entities || [];
    
    // Populate entity filter (only for SUPER_ADMIN)
    if (isSuperAdmin()) {
      const entityFilter = document.getElementById('entityFilter');
      if (entityFilter) {
        entityFilter.innerHTML = '<option value="">All Entities</option>';
        state.entities.forEach(entity => {
          const opt = document.createElement('option');
          opt.value = entity.id;
          opt.textContent = entity.name;
          if (entity.id === state.filters.entityId) opt.selected = true;
          entityFilter.appendChild(opt);
        });
      }
    }
    
    // Load entity info for header
    await loadEntityInfo();
  } catch (error) {
    console.error('Error loading entities:', error);
  }
}

async function loadEntityInfo() {
  const entityId = state.filters.entityId || state.user.entity_id;
  
  try {
    const data = await apiCall(`/entities?action=get&entityId=${entityId}`);
    const entity = data.entity;
    
    if (entity) {
      // Update header
      const entityName = document.getElementById('entityName');
      if (entityName) entityName.textContent = entity.name || entity.legal_name;
      
      const entityIdEl = document.getElementById('entityId');
      if (entityIdEl) entityIdEl.textContent = entity.id;
      
      const entityAddress = document.getElementById('entityAddress');
      if (entityAddress) {
        const addressParts = [entity.address, entity.city, entity.state, entity.zip_code, entity.country].filter(Boolean);
        entityAddress.textContent = addressParts.join(', ') || 'N/A';
      }
      
      const entityEmail = document.getElementById('entityEmail');
      if (entityEmail) entityEmail.textContent = entity.email || 'N/A';
      
      const entityPhone = document.getElementById('entityPhone');
      if (entityPhone) entityPhone.textContent = entity.phone || 'N/A';
    }
  } catch (error) {
    console.error('Error loading entity info:', error);
  }
}

/* ================= STOCK TYPES & SERIES ================= */
async function loadStockTypes() {
  const entityId = state.filters.entityId || state.user.entity_id;
  
  try {
    const data = await apiCall(`/stockTypes?action=list-types&entity_id=${entityId}`);
    state.stockTypes = (data.stock_types || []).filter(t => t.is_active);
    
    // Populate stock type filter
    const stockTypeFilter = document.getElementById('stockTypeFilter');
    if (stockTypeFilter) {
      stockTypeFilter.innerHTML = '<option value="">All Stock Types</option>';
      state.stockTypes.forEach(st => {
        const opt = document.createElement('option');
        opt.value = st.id;
        opt.textContent = st.display_name;
        opt.dataset.supportsSeries = st.supports_series;
        stockTypeFilter.appendChild(opt);
      });
    }
    
    // Reset series filter
    const seriesFilter = document.getElementById('seriesFilter');
    if (seriesFilter) {
      seriesFilter.innerHTML = '<option value="">All Series</option>';
      seriesFilter.disabled = true;
    }
  } catch (error) {
    console.error('Error loading stock types:', error);
  }
}

async function handleStockTypeChange() {
  const stockTypeFilter = document.getElementById('stockTypeFilter');
  const seriesFilter = document.getElementById('seriesFilter');
  
  const selectedId = stockTypeFilter.value;
  state.filters.stockTypeId = selectedId || null;
  
  const selectedOption = stockTypeFilter.options[stockTypeFilter.selectedIndex];
  const supportsSeries = selectedOption?.dataset.supportsSeries === 'true';
  
  if (!selectedId || !supportsSeries) {
    seriesFilter.innerHTML = '<option value="">All Series</option>';
    seriesFilter.disabled = true;
    state.filters.seriesId = null;
    await applyFilters();
    return;
  }
  
  try {
    const data = await apiCall(`/stockTypes?action=list-series&entity_stock_type_id=${selectedId}`);
    state.stockSeries = (data.series || []).filter(s => s.is_active);
    
    seriesFilter.innerHTML = '<option value="">All Series</option>';
    state.stockSeries.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.series;
      seriesFilter.appendChild(opt);
    });
    seriesFilter.disabled = false;
  } catch (error) {
    console.error('Error loading series:', error);
    seriesFilter.innerHTML = '<option value="">All Series</option>';
    seriesFilter.disabled = true;
  }
  
  await applyFilters();
}

/* ================= OWNERSHIP GRID ================= */
async function loadOwnership() {
  const entityId = isSuperAdmin() && state.filters.entityId 
    ? state.filters.entityId 
    : state.user.entity_id;
  
  let url = `/reports?action=ownership-report&entity_id=${entityId}`;
  
  if (state.filters.stockTypeId) {
    url += `&entity_stock_type_id=${state.filters.stockTypeId}`;
  }
  if (state.filters.seriesId) {
    url += `&entity_stock_series_id=${state.filters.seriesId}`;
  }
  if (state.filters.status) {
    url += `&status=${state.filters.status}`;
  }
  
  try {
    const data = await apiCall(url);
    const report = data.report;
    
    state.gridColumns = report.columns || [];
    state.gridData = report.shareholders || [];
    state.columnTotals = report.column_totals || {};
    state.grandTotal = report.grand_total || 0;
    state.expandedRows.clear();
    
    // Determine visible columns (only those with data)
    calculateVisibleColumns();
    
    // Update stats
    const totalShareholdersCount = document.getElementById('totalShareholdersCount');
    if (totalShareholdersCount) totalShareholdersCount.textContent = report.total_shareholders || 0;
    
    const totalSharesCount = document.getElementById('totalSharesCount');
    if (totalSharesCount) totalSharesCount.textContent = formatNumber(state.grandTotal);
    
    // Render the grid
    renderGrid();
  } catch (error) {
    console.error('Error loading ownership:', error);
    showError('Failed to load ownership data');
  }
}

function calculateVisibleColumns() {
  // Show only columns that have at least one shareholder with holdings
  state.visibleColumns = state.gridColumns.filter(col => {
    return state.gridData.some(sh => (sh.holdings[col.id] || 0) > 0);
  });
}

function renderGrid() {
  const container = document.getElementById('holdingsMatrixBody');
  if (!container) return;
  
  // Apply search filter
  let filteredData = state.gridData;
  if (state.filters.search) {
    const search = state.filters.search.toLowerCase();
    filteredData = filteredData.filter(sh => 
      (sh.full_name || '').toLowerCase().includes(search) ||
      (sh.external_id || '').toLowerCase().includes(search) ||
      String(sh.shareholder_id).includes(search)
    );
  }
  
  // Calculate column count for grid template
  const numCols = 3 + state.visibleColumns.length + 3; // account#, name, address, [dynamic], total, %, actions
  
  // Render header
  renderGridHeader();
  
  // Render body
  if (filteredData.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
          <circle cx="9" cy="7" r="4"></circle>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
        </svg>
        <span>No shareholders found</span>
      </div>
    `;
    renderGridFooter();
    return;
  }
  
  let html = '';
  filteredData.forEach((sh, idx) => {
    const isExpanded = state.expandedRows.has(sh.shareholder_id);
    html += renderShareholderRow(sh, idx, isExpanded);
    if (isExpanded) {
      html += renderDetailPanel(sh);
    }
  });
  
  container.innerHTML = html;
  renderGridFooter();
}

function renderGridHeader() {
  const header = document.getElementById('matrixHeader');
  if (!header) return;
  
  let html = `
    <div class="grid-cell cell-expand"></div>
    <div class="grid-cell cell-account">Account #</div>
    <div class="grid-cell cell-name">Shareholder Name</div>
    <div class="grid-cell cell-address">Address</div>
  `;
  
  // Dynamic columns from DB (only visible ones with data)
  state.visibleColumns.forEach(col => {
    html += `<div class="grid-cell cell-shares" title="${col.stock_type}${col.series ? ' ' + col.series : ''}">${col.header}</div>`;
  });
  
  html += `
    <div class="grid-cell cell-total">Total</div>
    <div class="grid-cell cell-pct">%</div>
    <div class="grid-cell cell-actions">Actions</div>
  `;
  
  header.innerHTML = html;
}

function renderShareholderRow(sh, idx, isExpanded) {
  const address = [sh.address, sh.city, sh.state, sh.zip_code].filter(Boolean).join(', ');
  const pct = state.grandTotal > 0 ? ((sh.total_shares / state.grandTotal) * 100).toFixed(2) : '0.00';
  const expandedClass = isExpanded ? 'expanded' : '';
  const rowClass = idx % 2 === 0 ? 'row-even' : 'row-odd';
  
  let html = `<div class="grid-row ${rowClass} ${expandedClass}" data-shareholder-id="${sh.shareholder_id}">`;
  
  // Expand toggle
  html += `
    <div class="grid-cell cell-expand">
      <button class="expand-btn" onclick="toggleRow(${sh.shareholder_id})">
        <svg class="chevron-icon ${isExpanded ? 'rotated' : ''}" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </button>
    </div>
  `;
  
  html += `<div class="grid-cell cell-account">${escapeHtml(sh.external_id || String(sh.shareholder_id))}</div>`;
  html += `<div class="grid-cell cell-name">${escapeHtml(sh.full_name)}</div>`;
  html += `<div class="grid-cell cell-address" title="${escapeHtml(address)}">${escapeHtml(truncate(address, 25))}</div>`;
  
  // Dynamic holdings columns (only visible ones)
  state.visibleColumns.forEach(col => {
    const shares = sh.holdings[col.id] || 0;
    html += `<div class="grid-cell cell-shares">${shares > 0 ? formatNumber(shares) : '-'}</div>`;
  });
  
  html += `<div class="grid-cell cell-total">${formatNumber(sh.total_shares)}</div>`;
  html += `<div class="grid-cell cell-pct">${pct}%</div>`;
  
  // Actions
  html += `<div class="grid-cell cell-actions">`;
  html += `<button class="btn-icon" onclick="viewShareholder(${sh.shareholder_id})" title="View Details">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
  </button>`;
  if (isAdmin()) {
    html += `<button class="btn-icon" onclick="editShareholder(${sh.shareholder_id})" title="Edit">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
      </svg>
    </button>`;
  }
  html += `</div>`;
  html += `</div>`;
  
  return html;
}

function renderDetailPanel(sh) {
  // Group holdings by stock type
  const holdingsByType = {};
  
  state.gridColumns.forEach(col => {
    const shares = sh.holdings[col.id] || 0;
    if (shares > 0) {
      const typeKey = col.entity_stock_type_id;
      if (!holdingsByType[typeKey]) {
        holdingsByType[typeKey] = {
          stock_type: col.stock_type,
          display_name: col.display_name,
          supports_series: col.supports_series,
          series: [],
          total: 0
        };
      }
      holdingsByType[typeKey].series.push({
        id: col.id,
        series: col.series,
        shares: shares
      });
      holdingsByType[typeKey].total += shares;
    }
  });
  
  let html = `<div class="detail-panel" data-detail-for="${sh.shareholder_id}">`;
  html += `<div class="detail-content">`;
  
  // Two-pane layout
  html += `<div class="detail-grid">`;
  
  // Left pane - Shareholder info
  html += `
    <div class="detail-pane info-pane">
      <h4 class="pane-title">Shareholder Information</h4>
      <div class="info-grid">
        <div class="info-row">
          <span class="info-label">Account #</span>
          <span class="info-value">${escapeHtml(sh.external_id || String(sh.shareholder_id))}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Name</span>
          <span class="info-value">${escapeHtml(sh.full_name)}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Type</span>
          <span class="info-value">${escapeHtml(sh.shareholder_type || 'Individual')}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Address</span>
          <span class="info-value">${escapeHtml([sh.address, sh.city, sh.state, sh.zip_code].filter(Boolean).join(', ') || 'N/A')}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Email</span>
          <span class="info-value">${escapeHtml(sh.email || 'N/A')}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Phone</span>
          <span class="info-value">${escapeHtml(sh.phone || 'N/A')}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Tax ID</span>
          <span class="info-value">${escapeHtml(sh.tax_id || 'N/A')}</span>
        </div>
      </div>
    </div>
  `;
  
  // Right pane - Holdings breakdown
  html += `
    <div class="detail-pane holdings-pane">
      <h4 class="pane-title">Holdings Breakdown</h4>
      <div class="holdings-list">
  `;
  
  Object.values(holdingsByType).forEach(holding => {
    html += `
      <div class="holding-type-section">
        <div class="holding-type-header">
          <span class="holding-type-name">${escapeHtml(holding.display_name)}</span>
          <span class="holding-type-total">${formatNumber(holding.total)}</span>
        </div>
    `;
    
    if (holding.supports_series && holding.series.length > 0) {
      html += `<div class="holding-series-list">`;
      holding.series.forEach(s => {
        html += `
          <div class="holding-series-row">
            <span class="series-name">Series ${escapeHtml(s.series)}</span>
            <span class="series-shares">${formatNumber(s.shares)}</span>
          </div>
        `;
      });
      html += `</div>`;
    }
    
    html += `</div>`;
  });
  
  html += `
      </div>
      <div class="holdings-summary">
        <span class="summary-label">Total Shares</span>
        <span class="summary-value">${formatNumber(sh.total_shares)}</span>
      </div>
    </div>
  `;
  
  html += `</div>`; // detail-grid
  html += `</div>`; // detail-content
  html += `</div>`; // detail-panel
  
  return html;
}

function renderGridFooter() {
  const footer = document.getElementById('matrixFooter');
  if (!footer) return;
  
  let html = `
    <div class="grid-cell cell-expand"></div>
    <div class="grid-cell cell-account"></div>
    <div class="grid-cell cell-name"><strong>TOTALS</strong></div>
    <div class="grid-cell cell-address"></div>
  `;
  
  // Column totals (only visible columns)
  state.visibleColumns.forEach(col => {
    const total = state.columnTotals[col.id] || 0;
    html += `<div class="grid-cell cell-shares"><strong>${formatNumber(total)}</strong></div>`;
  });
  
  html += `
    <div class="grid-cell cell-total"><strong>${formatNumber(state.grandTotal)}</strong></div>
    <div class="grid-cell cell-pct"><strong>100%</strong></div>
    <div class="grid-cell cell-actions"></div>
  `;
  
  footer.innerHTML = html;
}

function toggleRow(shareholderId) {
  if (state.expandedRows.has(shareholderId)) {
    state.expandedRows.delete(shareholderId);
  } else {
    state.expandedRows.add(shareholderId);
  }
  renderGrid();
}

/* ================= FILTERS ================= */
async function applyFilters() {
  // Get filter values
  const entityFilter = document.getElementById('entityFilter');
  const stockTypeFilter = document.getElementById('stockTypeFilter');
  const seriesFilter = document.getElementById('seriesFilter');
  const statusFilter = document.getElementById('statusFilter');
  const searchInput = document.getElementById('searchInput');
  
  if (isSuperAdmin() && entityFilter) {
    const newEntityId = entityFilter.value || state.user.entity_id;
    if (newEntityId !== state.filters.entityId) {
      state.filters.entityId = newEntityId;
      // Entity changed - reload stock types and entity info
      await loadStockTypes();
      await loadEntityInfo();
    }
  }
  
  state.filters.stockTypeId = stockTypeFilter?.value || null;
  state.filters.seriesId = seriesFilter?.value || null;
  state.filters.status = statusFilter?.value || '';
  state.filters.search = searchInput?.value || '';
  
  // Reload ownership data
  await loadOwnership();
}

function resetFilters() {
  const entityFilter = document.getElementById('entityFilter');
  const stockTypeFilter = document.getElementById('stockTypeFilter');
  const seriesFilter = document.getElementById('seriesFilter');
  const statusFilter = document.getElementById('statusFilter');
  const searchInput = document.getElementById('searchInput');
  
  // Reset to user's entity
  state.filters.entityId = state.user.entity_id;
  state.filters.stockTypeId = null;
  state.filters.seriesId = null;
  state.filters.status = '';
  state.filters.search = '';
  
  if (entityFilter) entityFilter.value = isSuperAdmin() ? '' : state.user.entity_id;
  if (stockTypeFilter) stockTypeFilter.value = '';
  if (seriesFilter) {
    seriesFilter.value = '';
    seriesFilter.disabled = true;
  }
  if (statusFilter) statusFilter.value = '';
  if (searchInput) searchInput.value = '';
  
  loadOwnership();
}

/* ================= EXPORT ================= */
async function exportCSV() {
  const entityId = isSuperAdmin() && state.filters.entityId 
    ? state.filters.entityId 
    : state.user.entity_id;
  
  let url = `${API_BASE_URL}/reports?action=ownership-report&entity_id=${entityId}&format=csv`;
  
  if (state.filters.stockTypeId) url += `&entity_stock_type_id=${state.filters.stockTypeId}`;
  if (state.filters.seriesId) url += `&entity_stock_series_id=${state.filters.seriesId}`;
  if (state.filters.status) url += `&status=${state.filters.status}`;
  
  const token = getAuthToken();
  
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    if (!res.ok) throw new Error('Export failed');
    
    const blob = await res.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `ownership_report_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(downloadUrl);
  } catch (error) {
    console.error('Export error:', error);
    showError('Failed to export CSV');
  }
}

/* ================= SHAREHOLDER ACTIONS ================= */
function viewShareholder(id) {
  console.log('View shareholder:', id);
  // TODO: Open shareholder detail modal
}

function editShareholder(id) {
  console.log('Edit shareholder:', id);
  // TODO: Open edit shareholder modal
}

function openCreateShareholderModal() {
  console.log('Create shareholder');
  // TODO: Open create shareholder modal
}

/* ================= MOBILE MENU ================= */
document.addEventListener('DOMContentLoaded', () => {
  const mobileMenuToggle = document.getElementById('mobileMenuToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  
  if (mobileMenuToggle && mobileMenu) {
    mobileMenuToggle.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });
  }
});

/* ================= UTILITY FUNCTIONS ================= */
function formatNumber(n) {
  if (n === null || n === undefined) return '0';
  return Number(n).toLocaleString('en-US', { maximumFractionDigits: 4 });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncate(str, len) {
  if (!str) return '';
  return str.length > len ? str.substring(0, len) + '...' : str;
}

function showError(message) {
  console.error(message);
  // TODO: Show toast notification
  alert(message);
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
