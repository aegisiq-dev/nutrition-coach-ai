/**
 * AegisIQ Stock Ledger - Admin Panel Logic
 * Manages entities, users, shareholders, stock types, and series
 */

const AdminApp = {
  // State
  state: {
    user: null,
    entities: [],
    users: [],
    shareholders: [],
    stockTypes: [],
    selectedEntityId: null,
    currentTab: 'shareholders',
    expandedStockTypes: new Set(),
    isSubmitting: false // Prevent double submissions
  },

  /* =====================================================
     INITIALIZATION
  ===================================================== */
  async init() {
    // Check auth and admin role
    if (!Auth.requireAdmin()) return;
    
    this.state.user = Auth.getUser();
    if (!this.state.user) {
      Auth.logout();
      return;
    }
    this.state.selectedEntityId = this.state.user.entity_id;
    
    // Initialize session timeout management
    if (typeof Session !== 'undefined') {
      Session.init();
    }
    
    // Setup UI immediately (before API calls)
    UI.updateUserDisplay(this.state.user);
    UI.setupUserDropdown();
    UI.setupMobileMenu();
    this.setupRoleBasedUI();
    
    // Load entities first, then load initial tab data
    try {
      await this.loadEntities();
    } catch (error) {
      console.error('Failed to load entities:', error);
      UI.toast('Failed to load entities', 'error');
    }
    
    // Load data for the default tab regardless of entity load outcome
    try {
      await this.loadInitialData();
    } catch (error) {
      console.error('Failed to load initial data:', error);
      UI.toast('Failed to load initial data', 'error');
    }
  },

  setupRoleBasedUI() {
    // Show entities tab only for super admins
    const entitiesTab = document.getElementById('entitiesTab');
    if (entitiesTab && Auth.isSuperAdmin()) {
      entitiesTab.style.display = 'flex';
    }
    
    // Show super admin option in user role dropdown
    const superAdminOption = document.getElementById('superAdminOption');
    if (superAdminOption && Auth.isSuperAdmin()) {
      superAdminOption.style.display = 'block';
    }
    
    // Entity filter is always visible for all admin users
  },

  /* =====================================================
     TAB NAVIGATION
  ===================================================== */
  switchTab(tabName) {
    this.state.currentTab = tabName;
    
    // Update tab buttons
    document.querySelectorAll('.admin-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.tab === tabName);
    });
    
    // Update tab panels
    document.querySelectorAll('.tab-panel').forEach(panel => {
      panel.classList.toggle('active', panel.id === `panel-${tabName}`);
    });
    
    // Show/hide entity filter (only for shareholders and stock-types)
    const filterBar = document.getElementById('adminEntityFilterBar');
    if (filterBar) {
      filterBar.style.display = (tabName === 'shareholders' || tabName === 'stock-types') ? 'flex' : 'none';
    }
    
    // Always load data for the selected tab
    if (tabName === 'shareholders') {
      this.loadShareholders();
    } else if (tabName === 'stock-types') {
      this.loadStockTypes();
    } else if (tabName === 'users') {
      this.loadUsers();
    } else if (tabName === 'entities') {
      this.renderEntitiesTable();
    }
  },

  /* =====================================================
     DATA LOADING
  ===================================================== */
  async loadEntities() {
    try {
      console.log('loadEntities: fetching from API...');
      // Include inactive entities so SUPER_ADMIN can see all
      const data = await API.get('/entities?action=list&include_inactive=true');
      if (!data) {
        console.warn('loadEntities: null response (possible auth issue)');
        UI.toast('Session expired. Please log in again.', 'error');
        return;
      }
      this.state.entities = data.entities || [];
      console.log('loadEntities: received', this.state.entities.length, 'entities');

      // Auto-select entity if none is set or current doesn't match
      if (this.state.entities.length > 0) {
        const match = this.state.entities.find(e => String(e.id) === String(this.state.selectedEntityId));
        if (!match) {
          // selectedEntityId is null/undefined or doesn't match any entity — pick the first
          this.state.selectedEntityId = this.state.entities[0].id;
          console.log('loadEntities: auto-selected entity', this.state.selectedEntityId);
        }
      }

      // Populate entity filter dropdown
      this.populateEntityDropdowns();
    } catch (error) {
      console.error('Error loading entities:', error);
      UI.toast('Failed to load entities: ' + (error.message || 'Unknown error'), 'error');
    }
  },

  /**
   * Populate all entity-related dropdowns on the page
   */
  populateEntityDropdowns() {
    const entityFilter = document.getElementById('adminEntityFilter');
    const userEntitySelect = document.getElementById('userEntityId');

    if (entityFilter) {
      entityFilter.innerHTML = '<option value="">Select Entity</option>';
      this.state.entities.forEach(entity => {
        const opt = document.createElement('option');
        opt.value = entity.id;
        opt.textContent = entity.name;
        if (String(entity.id) === String(this.state.selectedEntityId)) opt.selected = true;
        entityFilter.appendChild(opt);
      });
    }

    if (userEntitySelect) {
      userEntitySelect.innerHTML = '<option value="">Select entity...</option>';
      this.state.entities.forEach(entity => {
        const opt = document.createElement('option');
        opt.value = entity.id;
        opt.textContent = entity.name;
        userEntitySelect.appendChild(opt);
      });
    }
  },

  async loadInitialData() {
    if (this.state.selectedEntityId) {
      console.log('loadInitialData: loading data for entity', this.state.selectedEntityId);
      // Load data for the default tab (shareholders)
      await this.loadShareholders();
    } else {
      console.warn('loadInitialData: no entity selected, showing empty state');
      this.renderEmptyShareholders();
    }
  },

  handleEntityChange() {
    const select = document.getElementById('adminEntityFilter');
    if (!select) return;
    
    const newEntityId = select.value;
    if (!newEntityId) {
      // User picked "Select Entity" placeholder — clear data
      this.state.selectedEntityId = null;
      this.state.shareholders = [];
      this.state.stockTypes = [];
      this.renderEmptyShareholders();
      return;
    }

    this.state.selectedEntityId = newEntityId;
    console.log('handleEntityChange: switched to entity', newEntityId);
    
    // Reset cached data so tabs reload fresh
    this.state.shareholders = [];
    this.state.stockTypes = [];
    
    // Reload data for current tab
    if (this.state.currentTab === 'shareholders') {
      this.loadShareholders();
    } else if (this.state.currentTab === 'stock-types') {
      this.loadStockTypes();
    }
  },

  /* =====================================================
     SHAREHOLDERS (NEW - Moved from app.js)
  ===================================================== */
  async loadShareholders() {
    if (!this.state.selectedEntityId) {
      this.renderEmptyShareholders();
      return;
    }

    const container = document.getElementById('shareholdersTable');
    UI.showLoader(container, 'Loading shareholders...');

    try {
      const data = await API.get(`/shareholders?action=list&entity_id=${this.state.selectedEntityId}&include_inactive=true`);

      // API.request returns null on 401 (and triggers logout). If we got here with null,
      // make sure the UI doesn't get stuck in a loader.
      if (!data) {
        container.innerHTML = '<div class="empty-state"><span>Session expired. Please log in again.</span></div>';
        return;
      }

      this.state.shareholders = Array.isArray(data.shareholders) ? data.shareholders : [];
      this.renderShareholdersTable();
    } catch (error) {
      console.error('Error loading shareholders:', error);
      const msg = (error && error.message) ? error.message : 'Unknown error';
      container.innerHTML = `<div class="empty-state"><span>Failed to load shareholders: ${UI.escapeHtml(msg)}</span></div>`;
    }
  },

  renderEmptyShareholders() {
    const container = document.getElementById('shareholdersTable');
    container.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
          <circle cx="9" cy="7" r="4"></circle>
        </svg>
        <span>Select an entity to view shareholders</span>
      </div>
    `;
  },

  renderShareholdersTable() {
    const container = document.getElementById('shareholdersTable');
    
    if (this.state.shareholders.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
          </svg>
          <span>No shareholders found. Add your first shareholder.</span>
        </div>
      `;
      return;
    }
    
    let html = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Account #</th>
            <th>Name</th>
            <th>Email</th>
            <th>Type</th>
            <th>Status</th>
            <th style="width: 100px;">Actions</th>
          </tr>
        </thead>
        <tbody>
    `;
    
    this.state.shareholders.forEach(sh => {
      html += `
        <tr>
          <td class="mono">${UI.escapeHtml(sh.external_id || sh.id)}</td>
          <td>${UI.escapeHtml(sh.full_name)}</td>
          <td class="mono">${UI.escapeHtml(sh.email || '—')}</td>
          <td><span class="type-badge ${(sh.shareholder_type || 'individual').toLowerCase()}">${sh.shareholder_type || 'INDIVIDUAL'}</span></td>
          <td>
            <span class="status-badge ${sh.is_active ? 'active' : 'inactive'}">
              <span class="dot"></span>
              ${sh.is_active ? 'Active' : 'Inactive'}
            </span>
          </td>
          <td>
            <div class="table-actions">
              <button class="btn-table edit" onclick="AdminApp.editShareholder(${sh.id})" title="Edit">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
  },

  openCreateShareholderModal() {
    if (!this.state.selectedEntityId) {
      UI.toast('Please select an entity first', 'warning');
      return;
    }
    
    document.getElementById('shareholderModalTitle').textContent = 'Add Shareholder';
    document.getElementById('shareholderForm').reset();
    document.getElementById('shareholderId').value = '';
    document.getElementById('shareholderActive').checked = true;
    this.state.isSubmitting = false;
    UI.openModal('shareholderModal');
  },

  editShareholder(id) {
    const sh = this.state.shareholders.find(s => s.id === id);
    if (!sh) return;
    
    document.getElementById('shareholderModalTitle').textContent = 'Edit Shareholder';
    document.getElementById('shareholderId').value = sh.id;
    document.getElementById('shareholderFullName').value = sh.full_name || '';
    document.getElementById('shareholderExternalId').value = sh.external_id || '';
    document.getElementById('shareholderEmail').value = sh.email || '';
    document.getElementById('shareholderPhone').value = sh.phone || '';
    document.getElementById('shareholderAddress').value = sh.address || '';
    document.getElementById('shareholderCity').value = sh.city || '';
    document.getElementById('shareholderState').value = sh.state || '';
    document.getElementById('shareholderZipCode').value = sh.zip_code || '';
    document.getElementById('shareholderType').value = sh.shareholder_type || 'INDIVIDUAL';
    document.getElementById('shareholderTaxId').value = sh.tax_id || '';
    document.getElementById('shareholderActive').checked = sh.is_active;
    
    this.state.isSubmitting = false;
    UI.openModal('shareholderModal');
  },

  async handleShareholderSubmit(event) {
    event.preventDefault();
    
    // Prevent double submission
    if (this.state.isSubmitting) return;
    this.state.isSubmitting = true;
    
    const submitBtn = document.getElementById('shareholderSubmitBtn');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    
    const id = document.getElementById('shareholderId').value;
    const isEdit = !!id;
    
    const payload = {
      full_name: document.getElementById('shareholderFullName').value,
      external_id: document.getElementById('shareholderExternalId').value || null,
      email: document.getElementById('shareholderEmail').value || null,
      phone: document.getElementById('shareholderPhone').value || null,
      address: document.getElementById('shareholderAddress').value || null,
      city: document.getElementById('shareholderCity').value || null,
      state: document.getElementById('shareholderState').value || null,
      zip_code: document.getElementById('shareholderZipCode').value || null,
      shareholder_type: document.getElementById('shareholderType').value,
      tax_id: document.getElementById('shareholderTaxId').value || null,
      is_active: document.getElementById('shareholderActive').checked,
      entity_id: this.state.selectedEntityId
    };
    
    if (isEdit) payload.id = id;
    
    try {
      if (isEdit) {
        await API.put('/shareholders?action=update', payload);
      } else {
        await API.post('/shareholders?action=create', payload);
      }
      
      UI.closeModal('shareholderModal');
      UI.toast(isEdit ? 'Shareholder updated' : 'Shareholder created', 'success');
      await this.loadShareholders();
    } catch (error) {
      UI.toast(error.message || 'Failed to save shareholder', 'error');
    } finally {
      this.state.isSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save Shareholder';
      }
    }
  },

  /* =====================================================
     STOCK TYPES
  ===================================================== */
  async loadStockTypes() {
    if (!this.state.selectedEntityId) {
      this.renderEmptyStockTypes();
      return;
    }
    
    const container = document.getElementById('stockTypesTable');
    UI.showLoader(container, 'Loading stock types...');
    
    try {
      const data = await API.get(`/stockTypes?action=list-types&entity_id=${this.state.selectedEntityId}`);
      if (!data) return;
      this.state.stockTypes = data.stock_types || [];
      
      // Load series for each stock type in parallel
      const seriesPromises = this.state.stockTypes
        .filter(st => st.supports_series)
        .map(async (st) => {
          try {
            const seriesData = await API.get(`/stockTypes?action=list-series&entity_stock_type_id=${st.id}`);
            st.series = (seriesData && seriesData.series) || [];
          } catch {
            st.series = [];
          }
        });
      await Promise.all(seriesPromises);
      
      this.renderStockTypesTable();
    } catch (error) {
      console.error('Error loading stock types:', error);
      container.innerHTML = '<div class="empty-state"><span>Failed to load stock types</span></div>';
    }
  },

  renderEmptyStockTypes() {
    const container = document.getElementById('stockTypesTable');
    container.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <line x1="12" y1="20" x2="12" y2="10"></line>
          <line x1="18" y1="20" x2="18" y2="4"></line>
          <line x1="6" y1="20" x2="6" y2="16"></line>
        </svg>
        <span>Select an entity to view stock types</span>
      </div>
    `;
  },

  renderStockTypesTable() {
    const container = document.getElementById('stockTypesTable');
    
    if (this.state.stockTypes.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <line x1="12" y1="20" x2="12" y2="10"></line>
            <line x1="18" y1="20" x2="18" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="16"></line>
          </svg>
          <span>No stock types found. Add your first stock type.</span>
        </div>
      `;
      return;
    }
    
    let html = `
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 40px;"></th>
            <th>Stock Type</th>
            <th>Display Name</th>
            <th>Supports Series</th>
            <th>Status</th>
            <th style="width: 100px;">Actions</th>
          </tr>
        </thead>
        <tbody>
    `;
    
    this.state.stockTypes.forEach(st => {
      const isExpanded = this.state.expandedStockTypes.has(st.id);
      const hasSeries = st.supports_series && st.series && st.series.length > 0;
      
      html += `
        <tr class="stock-type-row ${isExpanded ? 'expanded' : ''}" ${st.supports_series ? `onclick="AdminApp.toggleStockTypeRow(${st.id})"` : ''}>
          <td>
            ${st.supports_series ? `
              <svg class="expand-icon ${isExpanded ? 'rotated' : ''}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            ` : ''}
          </td>
          <td><span class="mono">${UI.escapeHtml(st.stock_type)}</span></td>
          <td>${UI.escapeHtml(st.display_name)}</td>
          <td>
            ${st.supports_series ? 
              `<span class="supports-series-badge">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                Yes ${hasSeries ? `(${st.series.length})` : ''}
              </span>` : 
              '<span class="text-muted">No</span>'
            }
          </td>
          <td>
            <span class="status-badge ${st.is_active ? 'active' : 'inactive'}">
              <span class="dot"></span>
              ${st.is_active ? 'Active' : 'Inactive'}
            </span>
          </td>
          <td onclick="event.stopPropagation()">
            <div class="table-actions">
              <button class="btn-table edit" onclick="AdminApp.editStockType(${st.id})" title="Edit">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
              ${st.supports_series ? `
                <button class="btn-table" onclick="AdminApp.openAddSeriesModal(${st.id})" title="Add Series">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                </button>
              ` : ''}
            </div>
          </td>
        </tr>
      `;
      
      // Series detail row - always present but hidden if not expanded
      if (st.supports_series) {
        html += `
          <tr class="series-detail-row ${isExpanded ? 'visible' : ''}" id="series-row-${st.id}">
            <td colspan="6">
              <div class="series-detail-content">
                <div class="series-detail-header">
                  <h4>Series for ${UI.escapeHtml(st.display_name)}</h4>
                </div>
                ${st.series && st.series.length > 0 ? `
                  <div class="series-grid">
                    ${st.series.map(s => `
                      <div class="series-item ${s.is_active ? '' : 'inactive'}">
                        <span class="series-name">Series ${UI.escapeHtml(s.series)}</span>
                        <div class="series-actions">
                          <button class="btn-table edit" onclick="AdminApp.editSeries(${s.id}, ${st.id})" title="Edit">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                          </button>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : `
                  <div class="empty-state" style="padding: 20px;">
                    <span>No series defined. Click "Add Series" to create one.</span>
                  </div>
                `}
              </div>
            </td>
          </tr>
        `;
      }
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
  },

  toggleStockTypeRow(stockTypeId) {
    const st = this.state.stockTypes.find(s => s.id === stockTypeId);
    if (!st || !st.supports_series) return;
    
    if (this.state.expandedStockTypes.has(stockTypeId)) {
      this.state.expandedStockTypes.delete(stockTypeId);
    } else {
      this.state.expandedStockTypes.add(stockTypeId);
    }
    
    this.renderStockTypesTable();
  },

  /* =====================================================
     STOCK TYPE MODALS
  ===================================================== */
  openCreateStockTypeModal() {
    if (!this.state.selectedEntityId) {
      UI.toast('Please select an entity first', 'warning');
      return;
    }
    
    document.getElementById('stockTypeModalTitle').textContent = 'Add Stock Type';
    document.getElementById('stockTypeForm').reset();
    document.getElementById('stockTypeId').value = '';
    document.getElementById('stockTypeActive').checked = true;
    this.state.isSubmitting = false;
    UI.openModal('stockTypeModal');
  },

  editStockType(id) {
    const st = this.state.stockTypes.find(s => s.id === id);
    if (!st) return;
    
    document.getElementById('stockTypeModalTitle').textContent = 'Edit Stock Type';
    document.getElementById('stockTypeId').value = st.id;
    document.getElementById('stockTypeCode').value = st.stock_type;
    document.getElementById('stockTypeDisplayName').value = st.display_name;
    document.getElementById('stockTypeActive').checked = st.is_active;
    
    this.state.isSubmitting = false;
    UI.openModal('stockTypeModal');
  },

  async handleStockTypeSubmit(event) {
    event.preventDefault();
    
    // Prevent double submission
    if (this.state.isSubmitting) return;
    this.state.isSubmitting = true;
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    
    const id = document.getElementById('stockTypeId').value;
    const isEdit = !!id;
    
    const payload = {
      entity_id: this.state.selectedEntityId,
      stock_type: document.getElementById('stockTypeCode').value,
      display_name: document.getElementById('stockTypeDisplayName').value,
      is_active: document.getElementById('stockTypeActive').checked
    };
    
    if (isEdit) payload.id = id;
    
    try {
      if (isEdit) {
        await API.put('/stockTypes?action=update-type', payload);
      } else {
        await API.post('/stockTypes?action=create-type', payload);
      }
      
      UI.closeModal('stockTypeModal');
      UI.toast(isEdit ? 'Stock type updated' : 'Stock type created', 'success');
      await this.loadStockTypes();
    } catch (error) {
      UI.toast(error.message || 'Failed to save stock type', 'error');
    } finally {
      this.state.isSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save Stock Type';
      }
    }
  },

  /* =====================================================
     SERIES MODALS
  ===================================================== */
  openAddSeriesModal(stockTypeId) {
    document.getElementById('seriesModalTitle').textContent = 'Add Series';
    document.getElementById('seriesForm').reset();
    document.getElementById('seriesId').value = '';
    document.getElementById('seriesStockTypeId').value = stockTypeId;
    document.getElementById('seriesActive').checked = true;
    this.state.isSubmitting = false;
    UI.openModal('seriesModal');
  },

  editSeries(seriesId, stockTypeId) {
    const st = this.state.stockTypes.find(s => s.id === stockTypeId);
    if (!st) return;
    
    const series = st.series.find(s => s.id === seriesId);
    if (!series) return;
    
    document.getElementById('seriesModalTitle').textContent = 'Edit Series';
    document.getElementById('seriesId').value = series.id;
    document.getElementById('seriesStockTypeId').value = stockTypeId;
    document.getElementById('seriesName').value = series.series;
    document.getElementById('seriesActive').checked = series.is_active;
    
    this.state.isSubmitting = false;
    UI.openModal('seriesModal');
  },

  async handleSeriesSubmit(event) {
    event.preventDefault();
    
    // Prevent double submission
    if (this.state.isSubmitting) return;
    this.state.isSubmitting = true;
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    
    const id = document.getElementById('seriesId').value;
    const isEdit = !!id;
    
    const payload = {
      entity_stock_type_id: document.getElementById('seriesStockTypeId').value,
      series: document.getElementById('seriesName').value,
      is_active: document.getElementById('seriesActive').checked
    };
    
    if (isEdit) payload.id = id;
    
    try {
      if (isEdit) {
        await API.put('/stockTypes?action=update-series', payload);
      } else {
        await API.post('/stockTypes?action=create-series', payload);
      }
      
      UI.closeModal('seriesModal');
      UI.toast(isEdit ? 'Series updated' : 'Series created', 'success');
      await this.loadStockTypes();
    } catch (error) {
      UI.toast(error.message || 'Failed to save series', 'error');
    } finally {
      this.state.isSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save Series';
      }
    }
  },

  /* =====================================================
     USERS
  ===================================================== */
  async loadUsers() {
    const container = document.getElementById('usersTable');
    UI.showLoader(container, 'Loading users...');

    try {
      const data = await API.get('/users?action=list');

      if (!data) {
        container.innerHTML = '<div class="empty-state"><span>Session expired. Please log in again.</span></div>';
        return;
      }

      this.state.users = Array.isArray(data.users) ? data.users : [];
      this.renderUsersTable();
    } catch (error) {
      console.error('Error loading users:', error);
      const msg = (error && error.message) ? error.message : 'Unknown error';
      container.innerHTML = `<div class="empty-state"><span>Failed to load users: ${UI.escapeHtml(msg)}</span></div>`;
    }
  },

  renderUsersTable() {
    const container = document.getElementById('usersTable');
    
    if (this.state.users.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
          </svg>
          <span>No users found.</span>
        </div>
      `;
      return;
    }
    
    let html = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Entity</th>
            <th>Status</th>
            <th style="width: 100px;">Actions</th>
          </tr>
        </thead>
        <tbody>
    `;
    
    this.state.users.forEach(user => {
      const entity = this.state.entities.find(e => e.id === user.entity_id);
      
      html += `
        <tr>
          <td>${UI.escapeHtml(user.full_name)}</td>
          <td class="mono">${UI.escapeHtml(user.email)}</td>
          <td><span class="role-badge ${user.role.toLowerCase()}">${user.role}</span></td>
          <td>${entity ? UI.escapeHtml(entity.name) : '—'}</td>
          <td>
            <span class="status-badge ${user.is_active ? 'active' : 'inactive'}">
              <span class="dot"></span>
              ${user.is_active ? 'Active' : 'Inactive'}
            </span>
          </td>
          <td>
            <div class="table-actions">
              <button class="btn-table edit" onclick="AdminApp.editUser(${user.id})" title="Edit">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
  },

  openCreateUserModal() {
    document.getElementById('userModalTitle').textContent = 'Add User';
    document.getElementById('userForm').reset();
    document.getElementById('userId').value = '';
    document.getElementById('userActive').checked = true;
    document.getElementById('passwordRow').style.display = 'block';
    document.getElementById('userPassword').required = true;
    
    // Set default entity
    if (!Auth.isSuperAdmin()) {
      document.getElementById('userEntityId').value = this.state.user.entity_id;
    }
    
    this.state.isSubmitting = false;
    UI.openModal('userModal');
  },

  editUser(id) {
    const user = this.state.users.find(u => u.id === id);
    if (!user) return;
    
    document.getElementById('userModalTitle').textContent = 'Edit User';
    document.getElementById('userId').value = user.id;
    document.getElementById('userFullName').value = user.full_name;
    document.getElementById('userEmail').value = user.email;
    document.getElementById('userRole').value = user.role;
    document.getElementById('userEntityId').value = user.entity_id;
    document.getElementById('userActive').checked = user.is_active;
    
    // Password is optional when editing
    document.getElementById('passwordRow').style.display = 'block';
    document.getElementById('userPassword').required = false;
    document.getElementById('userPassword').value = '';
    
    this.state.isSubmitting = false;
    UI.openModal('userModal');
  },

  async handleUserSubmit(event) {
    event.preventDefault();
    
    // Prevent double submission
    if (this.state.isSubmitting) return;
    this.state.isSubmitting = true;
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    
    const id = document.getElementById('userId').value;
    const isEdit = !!id;
    
    const payload = {
      full_name: document.getElementById('userFullName').value,
      email: document.getElementById('userEmail').value,
      role: document.getElementById('userRole').value,
      entity_id: document.getElementById('userEntityId').value,
      is_active: document.getElementById('userActive').checked
    };
    
    const password = document.getElementById('userPassword').value;
    if (password) {
      payload.password = password;
    }
    
    if (isEdit) payload.id = id;
    
    try {
      if (isEdit) {
        await API.put('/users?action=update', payload);
      } else {
        await API.post('/users?action=create', payload);
      }
      
      UI.closeModal('userModal');
      UI.toast(isEdit ? 'User updated' : 'User created', 'success');
      await this.loadUsers();
    } catch (error) {
      UI.toast(error.message || 'Failed to save user', 'error');
    } finally {
      this.state.isSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save User';
      }
    }
  },

  /* =====================================================
     ENTITIES (Super Admin Only)
  ===================================================== */
  renderEntitiesTable() {
    const container = document.getElementById('entitiesTable');
    
    if (this.state.entities.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"></path>
          </svg>
          <span>No entities found.</span>
        </div>
      `;
      return;
    }
    
    let html = `
      <table class="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Legal Name</th>
            <th>Email</th>
            <th>Status</th>
            <th style="width: 100px;">Actions</th>
          </tr>
        </thead>
        <tbody>
    `;
    
    this.state.entities.forEach(entity => {
      html += `
        <tr>
          <td class="mono">${entity.id}</td>
          <td>${UI.escapeHtml(entity.name)}</td>
          <td>${UI.escapeHtml(entity.legal_name || '—')}</td>
          <td class="mono">${UI.escapeHtml(entity.email || '—')}</td>
          <td>
            <span class="status-badge ${entity.is_active ? 'active' : 'inactive'}">
              <span class="dot"></span>
              ${entity.is_active ? 'Active' : 'Inactive'}
            </span>
          </td>
          <td>
            <div class="table-actions">
              <button class="btn-table edit" onclick="AdminApp.editEntity(${entity.id})" title="Edit">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
  },

  openCreateEntityModal() {
    document.getElementById('entityModalTitle').textContent = 'Add Entity';
    document.getElementById('entityForm').reset();
    document.getElementById('entityId').value = '';
    document.getElementById('entityActive').checked = true;
    document.getElementById('entityCountry').value = 'US';
    this.state.isSubmitting = false;
    UI.openModal('entityModal');
  },

  editEntity(id) {
    const entity = this.state.entities.find(e => e.id === id);
    if (!entity) return;
    
    document.getElementById('entityModalTitle').textContent = 'Edit Entity';
    document.getElementById('entityId').value = entity.id;
    document.getElementById('entityName').value = entity.name;
    document.getElementById('entityLegalName').value = entity.legal_name || '';
    document.getElementById('entityEmail').value = entity.email || '';
    document.getElementById('entityPhone').value = entity.phone || '';
    document.getElementById('entityAddress').value = entity.address || '';
    document.getElementById('entityCity').value = entity.city || '';
    document.getElementById('entityState').value = entity.state || '';
    document.getElementById('entityZipCode').value = entity.zip_code || '';
    document.getElementById('entityCountry').value = entity.country || 'US';
    document.getElementById('entityTaxId').value = entity.tax_id || '';
    document.getElementById('entityActive').checked = entity.is_active;
    
    this.state.isSubmitting = false;
    UI.openModal('entityModal');
  },

  async handleEntitySubmit(event) {
    event.preventDefault();
    
    // Prevent double submission
    if (this.state.isSubmitting) return;
    this.state.isSubmitting = true;
    
    const submitBtn = event.target.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    
    const id = document.getElementById('entityId').value;
    const isEdit = !!id;
    
    const payload = {
      name: document.getElementById('entityName').value,
      legal_name: document.getElementById('entityLegalName').value || null,
      email: document.getElementById('entityEmail').value || null,
      phone: document.getElementById('entityPhone').value || null,
      address: document.getElementById('entityAddress').value || null,
      city: document.getElementById('entityCity').value || null,
      state: document.getElementById('entityState').value || null,
      zip_code: document.getElementById('entityZipCode').value || null,
      country: document.getElementById('entityCountry').value || 'US',
      tax_id: document.getElementById('entityTaxId').value || null,
      is_active: document.getElementById('entityActive').checked
    };
    
    if (isEdit) payload.entityId = id;
    
    try {
      if (isEdit) {
        await API.put('/entities?action=update', payload);
      } else {
        await API.post('/entities?action=create', payload);
      }
      
      UI.closeModal('entityModal');
      UI.toast(isEdit ? 'Entity updated' : 'Entity created', 'success');
      await this.loadEntities();
      this.renderEntitiesTable();
    } catch (error) {
      UI.toast(error.message || 'Failed to save entity', 'error');
    } finally {
      this.state.isSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save Entity';
      }
    }
  }
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => AdminApp.init());
