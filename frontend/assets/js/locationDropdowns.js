/**
 * LocationDropdowns – reusable cascading Country → Subdivision → City selects
 * Usage:
 *   LocationDropdowns.init({ country: 'idCountry', subdivision: 'idState', city: 'idCity' });
 *   LocationDropdowns.setValue('idCountry', 'US');  // triggers cascade
 *   LocationDropdowns.reset('idCountry');
 */
const LocationDropdowns = (() => {
  const isLocalDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const API_BASE = isLocalDev ? 'http://localhost:8888/api' : '/.netlify/functions';

  // Cache
  let countriesCache = null;
  const subdivisionsCache = {};
  const citiesCache = {};

  // Track linked groups: { countryEl, subdivisionEl, cityEl }
  const groups = [];

  async function fetchJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Location fetch failed: ${res.status}`);
    return res.json();
  }

  async function loadCountries() {
    if (!countriesCache) {
      countriesCache = await fetchJSON(`${API_BASE}/lookups?action=countries`);
    }
    return countriesCache;
  }

  async function loadSubdivisions(countryId) {
    if (!countryId) return [];
    const key = `c${countryId}`;
    if (!subdivisionsCache[key]) {
      subdivisionsCache[key] = await fetchJSON(`${API_BASE}/lookups?action=subdivisions&country_id=${countryId}`);
    }
    return subdivisionsCache[key];
  }

  async function loadCities(countryId, subdivisionId) {
    if (!countryId) return [];
    const key = `c${countryId}_s${subdivisionId || 'all'}`;
    if (!citiesCache[key]) {
      let url = `${API_BASE}/lookups?action=cities&country_id=${countryId}`;
      if (subdivisionId) url += `&subdivision_id=${subdivisionId}`;
      citiesCache[key] = await fetchJSON(url);
    }
    return citiesCache[key];
  }

  function populateSelect(el, items, valueKey, labelKey, placeholder) {
    if (!el) return;
    const currentVal = el.value;
    el.innerHTML = `<option value="">${placeholder}</option>` +
      items.map(i => `<option value="${i[valueKey]}">${i[labelKey]}</option>`).join('');
    // Restore value if still valid
    if (currentVal && [...el.options].some(o => o.value === String(currentVal))) {
      el.value = currentVal;
    }
  }

  async function onCountryChange(group) {
    const countryEl = group.countryEl;
    const subEl = group.subdivisionEl;
    const cityEl = group.cityEl;
    const countryId = countryEl.value;

    // Reset dependents
    if (subEl) { subEl.innerHTML = '<option value="">Loading...</option>'; subEl.disabled = true; }
    if (cityEl) { cityEl.innerHTML = '<option value="">Select city</option>'; cityEl.disabled = true; }

    if (!countryId) {
      if (subEl) { subEl.innerHTML = '<option value="">Select state/province</option>'; subEl.disabled = true; }
      return;
    }

    try {
      if (subEl) {
        const subs = await loadSubdivisions(countryId);
        if (subs.length > 0) {
          populateSelect(subEl, subs, 'id', 'name', 'Select state/province');
          subEl.disabled = false;
        } else {
          subEl.innerHTML = '<option value="">N/A</option>';
          subEl.disabled = true;
          // Load cities without subdivision filter
          if (cityEl) {
            const cities = await loadCities(countryId, null);
            if (cities.length > 0) {
              populateSelect(cityEl, cities, 'id', 'name', 'Select city');
              cityEl.disabled = false;
            }
          }
        }
      }
    } catch (err) {
      console.error('Error loading subdivisions:', err);
      if (subEl) { subEl.innerHTML = '<option value="">Error loading</option>'; }
    }
  }

  async function onSubdivisionChange(group) {
    const cityEl = group.cityEl;
    if (!cityEl) return;

    const countryId = group.countryEl.value;
    const subdivisionId = group.subdivisionEl ? group.subdivisionEl.value : null;

    cityEl.innerHTML = '<option value="">Loading...</option>';
    cityEl.disabled = true;

    if (!countryId) return;

    try {
      const cities = await loadCities(countryId, subdivisionId || null);
      if (cities.length > 0) {
        populateSelect(cityEl, cities, 'id', 'name', 'Select city');
        cityEl.disabled = false;
      } else {
        cityEl.innerHTML = '<option value="">No cities available</option>';
        cityEl.disabled = true;
      }
    } catch (err) {
      console.error('Error loading cities:', err);
      cityEl.innerHTML = '<option value="">Error loading</option>';
    }
  }

  /**
   * Initialize a cascading group.
   * @param {Object} ids - { country: 'elId', subdivision: 'elId', city: 'elId' }
   * @param {Object} [initialValues] - { countryId, subdivisionId, cityId } to pre-select
   */
  async function init(ids, initialValues) {
    const countryEl = document.getElementById(ids.country);
    const subdivisionEl = ids.subdivision ? document.getElementById(ids.subdivision) : null;
    const cityEl = ids.city ? document.getElementById(ids.city) : null;

    if (!countryEl) { console.warn('LocationDropdowns: country element not found:', ids.country); return; }

    const group = { countryEl, subdivisionEl, cityEl };
    groups.push(group);

    // Load & populate countries
    try {
      const countries = await loadCountries();
      populateSelect(countryEl, countries, 'id', 'name', 'Select country');
    } catch (err) {
      console.error('Error loading countries:', err);
      countryEl.innerHTML = '<option value="">Error loading countries</option>';
      return;
    }

    // Bind events
    countryEl.addEventListener('change', () => onCountryChange(group));
    if (subdivisionEl) {
      subdivisionEl.addEventListener('change', () => onSubdivisionChange(group));
    }

    // Pre-select initial values
    if (initialValues) {
      await setValues(group, initialValues);
    }
  }

  async function setValues(group, vals) {
    if (vals.countryId) {
      group.countryEl.value = String(vals.countryId);
      await onCountryChange(group);

      if (vals.subdivisionId && group.subdivisionEl) {
        group.subdivisionEl.value = String(vals.subdivisionId);
        await onSubdivisionChange(group);
      }

      if (vals.cityId && group.cityEl) {
        group.cityEl.value = String(vals.cityId);
      }
    }
  }

  /**
   * Set values by IDs for a group identified by country element id.
   */
  async function setValuesByElId(countryElId, vals) {
    const group = groups.find(g => g.countryEl.id === countryElId);
    if (group) await setValues(group, vals);
  }

  /**
   * Reset all selects in a group.
   */
  function reset(countryElId) {
    const group = groups.find(g => g.countryEl.id === countryElId);
    if (!group) return;
    group.countryEl.value = '';
    if (group.subdivisionEl) { group.subdivisionEl.innerHTML = '<option value="">Select state/province</option>'; group.subdivisionEl.disabled = true; }
    if (group.cityEl) { group.cityEl.innerHTML = '<option value="">Select city</option>'; group.cityEl.disabled = true; }
  }

  /**
   * Get selected IDs from a group.
   */
  function getValues(countryElId) {
    const group = groups.find(g => g.countryEl.id === countryElId);
    if (!group) return {};
    return {
      country_id: group.countryEl.value ? parseInt(group.countryEl.value) : null,
      subdivision_id: group.subdivisionEl?.value ? parseInt(group.subdivisionEl.value) : null,
      city_id: group.cityEl?.value ? parseInt(group.cityEl.value) : null,
      // Also get text for backward compat (storing name in varchar columns)
      country: group.countryEl.selectedOptions[0]?.text !== 'Select country' ? group.countryEl.selectedOptions[0]?.text : null,
      state: group.subdivisionEl?.selectedOptions[0]?.text !== 'Select state/province' ? group.subdivisionEl?.selectedOptions[0]?.text : null,
      city: group.cityEl?.selectedOptions[0]?.text !== 'Select city' ? group.cityEl?.selectedOptions[0]?.text : null,
    };
  }

  /**
   * Backward-compatible alias used by admin.js / app.js
   * initDropdownSet(countryId, stateId, cityId, preselect)
   */
  async function initDropdownSet(countryId, stateId, cityId, preselect) {
    const ids = { country: countryId, subdivision: stateId, city: cityId };
    const initialValues = preselect ? {
      countryId: preselect.country,
      subdivisionId: preselect.state,
      cityId: preselect.city
    } : undefined;
    await init(ids, initialValues);
  }

  return { init, initDropdownSet, setValuesByElId, reset, getValues, loadCountries };
})();
