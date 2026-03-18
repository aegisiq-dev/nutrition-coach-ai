// ===========================================
// i18n — Multilingual support for AegisIQ
// Production-ready: JSON file-based, async loading
// To add a new language: just create /assets/i18n/{code}.json
// ===========================================

var i18nTranslations = {};   // current language translations
var i18nFallback = {};       // English fallback
var i18nCurrentLang = 'en';
var i18nLoaded = false;

// Supported languages — add entry here + create JSON file to support new language
var i18nSupportedLanguages = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'es', label: 'ES', name: 'Español' },
  { code: 'fr', label: 'FR', name: 'Français' },
  { code: 'de', label: 'DE', name: 'Deutsch' },
  { code: 'zh', label: '中文', name: '中文' },
  { code: 'ru', label: 'RU', name: 'Русский' }
];

// ---- Core functions ----

function getLang() {
  return localStorage.getItem('aegisiq_lang') || 'en';
}

function setLang(lang) {
  localStorage.setItem('aegisiq_lang', lang);
  i18nCurrentLang = lang;
  document.documentElement.lang = lang;
}

/**
 * Fetch a language JSON file. Returns parsed object or empty object on failure.
 */
async function fetchLanguageFile(lang) {
  try {
    var res = await fetch('/assets/i18n/' + lang + '.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } catch (err) {
    console.warn('i18n: Could not load language file for "' + lang + '":', err.message);
    return {};
  }
}

/**
 * Load a language asynchronously.
 * Always loads English as fallback first (if not already loaded), then the target language.
 */
async function loadLanguage(lang) {
  // Always ensure English fallback is loaded
  if (Object.keys(i18nFallback).length === 0) {
    i18nFallback = await fetchLanguageFile('en');
  }

  if (lang === 'en') {
    i18nTranslations = i18nFallback;
  } else {
    i18nTranslations = await fetchLanguageFile(lang);
    // If the file was empty or missing, fall back to English
    if (Object.keys(i18nTranslations).length === 0) {
      i18nTranslations = i18nFallback;
      lang = 'en';
    }
  }

  setLang(lang);
  i18nLoaded = true;
  applyTranslations();
}

/**
 * Translate a key. Uses current language, falls back to English, then returns key.
 * Supports {{variable}} interpolation.
 */
function t(key, vars) {
  var str = i18nTranslations[key] || i18nFallback[key] || key;
	
  if (vars) {
    Object.keys(vars).forEach(function(k) {
      str = str.replace(new RegExp('\\{\\{' + k + '\\}\\}', 'g'), vars[k]);
    });
  }
  return str;
}

/**
 * Apply translations to all elements with data-i18n, data-i18n-placeholder, data-i18n-title attributes.
 */
function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(function(el) {
    var key = el.getAttribute('data-i18n');
    var translated = t(key);
    if (translated !== key) {
      el.textContent = translated;
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach(function(el) {
    var key = el.getAttribute('data-i18n-placeholder');
    var translated = t(key);
    if (translated !== key) {
      el.setAttribute('placeholder', translated);
    }
  });

  document.querySelectorAll('[data-i18n-title]').forEach(function(el) {
    var key = el.getAttribute('data-i18n-title');
    var translated = t(key);
    if (translated !== key) {
      el.setAttribute('title', translated);
    }
  });

  // Update language switcher active state
  var currentLang = getLang();
  document.querySelectorAll('.lang-option').forEach(function(btn) {
    var btnLang = btn.getAttribute('data-lang');
    if (btnLang === currentLang) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Update toggle label
  var currentLabel = document.querySelector('.lang-current');
  if (currentLabel) {
    var langEntry = i18nSupportedLanguages.find(function(l) { return l.code === currentLang; });
    currentLabel.textContent = langEntry ? langEntry.label : currentLang.toUpperCase();
  }
}

// ---- Intl Formatting Helpers ----

/**
 * Format a date using the current language locale.
 */
function formatDate(date, options) {
  return new Intl.DateTimeFormat(i18nCurrentLang, options).format(date instanceof Date ? date : new Date(date));
}

/**
 * Format a number using the current language locale.
 */
function formatNumber(num, options) {
  return new Intl.NumberFormat(i18nCurrentLang, options).format(num);
}

/**
 * Format currency using the current language locale.
 */
function formatCurrency(amount, currency) {
  return new Intl.NumberFormat(i18nCurrentLang, {
    style: 'currency',
    currency: currency || 'USD'
  }).format(amount);
}

// ---- Language Switcher UI ----

function createLanguageSwitcher() {
  var currentLang = getLang();
  var currentEntry = i18nSupportedLanguages.find(function(l) { return l.code === currentLang; }) || i18nSupportedLanguages[0];

  var switcher = document.createElement('div');
  switcher.className = 'language-switcher';

  var optionsHtml = i18nSupportedLanguages.map(function(lang) {
    return '<button class="lang-option' + (lang.code === currentLang ? ' active' : '') + '" data-lang="' + lang.code + '">' +
      '<span class="lang-code">' + lang.label + '</span><span class="lang-name">' + lang.name + '</span>' +
      '</button>';
  }).join('');

  switcher.innerHTML = [
    '<button class="lang-toggle" id="langToggle">',
    '  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    '  <span class="lang-current">' + currentEntry.label + '</span>',
    '  <svg class="lang-chevron" xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    '</button>',
    '<div class="lang-dropdown" id="langDropdown">',
    optionsHtml,
    '</div>'
  ].join('');

  var toggle = switcher.querySelector('#langToggle');
  var dropdown = switcher.querySelector('#langDropdown');

  toggle.addEventListener('click', function(e) {
    e.stopPropagation();
    dropdown.classList.toggle('open');
    toggle.classList.toggle('open');
  });

  switcher.querySelectorAll('.lang-option').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      var lang = this.getAttribute('data-lang');
      loadLanguage(lang); // async load from JSON
      dropdown.classList.remove('open');
      toggle.classList.remove('open');
    });
  });

  // Close on outside click
  document.addEventListener('click', function() {
    dropdown.classList.remove('open');
    toggle.classList.remove('open');
  });

  return switcher;
}

// ---- Language Priority Init ----

/**
 * Initialize language with priority:
 * 1. user.preferred_language (if provided)
 * 2. localStorage saved preference
 * 3. entity.default_language (if provided)
 * 4. fallback → 'en'
 */
function initLanguage(entityLang, userLang) {
  var saved = localStorage.getItem('aegisiq_lang');
  var lang = userLang || saved || entityLang || 'en';
  return loadLanguage(lang);
}

// ---- Auto-init on DOMContentLoaded ----

document.addEventListener('DOMContentLoaded', function() {
  // Only show language switcher on admin page (admins control language)
  var isAdminPage = window.location.pathname.indexOf('admin') !== -1;

  if (isAdminPage) {
    var switcher = createLanguageSwitcher();
					  
										
    var inserted = false;
   

												   
				  
    var topbarRight = document.querySelector('.admin-topbar-right');
    if (topbarRight) {
      topbarRight.appendChild(switcher);
      inserted = true;
    }
   

    if (!inserted) {
      var navRightGroup = document.querySelector('.nav-right-group');
      if (navRightGroup) {
        navRightGroup.appendChild(switcher);
        inserted = true;
      }
    }

    if (!inserted) {
      document.body.appendChild(switcher);
    }
  }

  // Initialize language from entity default (stored in localStorage by admin)
  // Priority: localStorage (set by admin) → fallback 'en'
																 
  initLanguage();
});

// ---- Expose globally ----

window.i18n = {
  t: t,
  setLang: setLang,
  getLang: getLang,
  loadLanguage: loadLanguage,
  initLanguage: initLanguage,
  applyTranslations: applyTranslations,
  formatDate: formatDate,
  formatNumber: formatNumber,
  formatCurrency: formatCurrency
};
