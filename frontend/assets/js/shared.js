// ===========================================
// SHARED.JS - Common components & behavior
// Header, Footer, Back-to-Top rendering +
// Mobile menu, scroll handlers, newsletter
// ===========================================

(function () {

  // ================================
  // COMPONENT RENDERING
  // ================================

  const path = window.location.pathname;
  const page = path.split('/').pop() || 'index.html';

  function isActive(href) {
    if (href === '/' || href === 'index.html') {
      return page === '' || page === '/' || page === 'index.html';
    }
    return page === href;
  }

  function renderHeader() {
    const el = document.getElementById('shared-header');
    if (!el) return;

    const navItems = [
      { href: '/', label: 'Home', i18n: 'nav.home' },
      { href: 'pricing.html', label: 'Pricing', i18n: 'nav.pricing' },
      { href: 'about.html', label: 'About', i18n: 'nav.about' },
      { href: 'contact.html', label: 'Contact', i18n: 'nav.contact' },
    ];

    el.innerHTML = `
    <header class="header">
      <nav class="nav-container">
        <div class="nav-content">
          <img src="/assets/brand/logo.svg" alt="AegisIQ Stock Ledger" class="logo-img" />

          <!-- Desktop Navigation -->
          <div class="nav-links">
            ${navItems.map(n => `<a href="${n.href}" class="nav-link${isActive(n.href) ? ' active' : ''}" data-i18n="${n.i18n}">${n.label}</a>`).join('\n            ')}
          </div>

          <!-- Auth Buttons + Language -->
          <div class="nav-right-group">
            <a href="login.html" class="btn btn-ghost" data-i18n="nav.login">Login</a>
            <a href="login.html?mode=register" class="btn btn-hero" data-i18n="nav.signup">Sign Up Free</a>
          </div>

          <!-- Mobile Menu Toggle -->
          <button class="mobile-menu-toggle" id="mobileMenuToggle">
            <svg class="menu-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
            <svg class="close-icon hidden" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <!-- Mobile Menu -->
        <div class="mobile-menu hidden" id="mobileMenu">
          ${navItems.map(n => `<a href="${n.href}" class="mobile-nav-link" data-i18n="${n.i18n}">${n.label}</a>`).join('\n          ')}
          <div class="mobile-auth">
            <a href="login.html" class="btn btn-outline full-width" data-i18n="nav.login">Login</a>
            <a href="login.html?mode=register" class="btn btn-hero full-width" data-i18n="nav.signup">Sign Up Free</a>
          </div>
        </div>
      </nav>
    </header>`;
  }

  function renderFooter() {
    const el = document.getElementById('shared-footer');
    if (!el) return;

    el.innerHTML = `
    <footer id="contact" class="footer">
      <div class="footer-container">
        <div class="footer-top">
          <div class="footer-brand">
            <div class="footer-logo">
              <img src="/assets/brand/logo.svg" alt="AegisIQ" class="w-11 h-11 rounded" />
            </div>
            <div>
              <span class="footer-brand-name">Aegis<span class="text-gradient-gold">IQ</span></span>
              <p class="footer-tagline" data-i18n="footer.tagline">Secure Your Equity Future with AegisIQ – Compliance Meets Innovation</p>
            </div>
          </div>

          <div class="newsletter">
            <p class="newsletter-title" data-i18n="footer.stayUpdated">Stay Updated</p>
            <p class="newsletter-desc" data-i18n="footer.newsletterDesc">Subscribe for insights on cap tables and private market trends</p>
            <form class="newsletter-form" id="newsletterForm">
              <input type="email" placeholder="Enter your email" data-i18n-placeholder="footer.emailPlaceholder" class="newsletter-input" id="newsletterEmail" />
              <button type="submit" class="btn btn-hero" data-i18n="footer.subscribe">Subscribe</button>
            </form>
          </div>
        </div>

        <div class="footer-links">
          <div class="footer-column">
            <h4 data-i18n="footer.company">Company</h4>
            <ul>
              <li><a href="about.html" data-i18n="footer.about">About</a></li>
              <li><a href="#" data-i18n="footer.careers">Careers</a></li>
              <li><a href="privacy.html" data-i18n="footer.privacy">Privacy Policy</a></li>
            </ul>
          </div>
          <div class="footer-column">
            <h4 data-i18n="footer.product">Product</h4>
            <ul>
              <li><a href="/#features" data-i18n="footer.features">Features</a></li>
              <li><a href="pricing.html" data-i18n="footer.pricing">Pricing</a></li>
              <li><a href="#" data-i18n="footer.documentation">Documentation</a></li>
            </ul>
          </div>
          <div class="footer-column">
            <h4 data-i18n="footer.support">Support</h4>
            <ul>
              <li><a href="contact.html" data-i18n="footer.contactUs">Contact Us</a></li>
              <li><a href="#" data-i18n="footer.faq">FAQ</a></li>
              <li><a href="#" data-i18n="footer.helpCenter">Help Center</a></li>
            </ul>
          </div>
          <div class="footer-column">
            <h4 data-i18n="footer.connect">Connect</h4>
            <div class="social-links">
              <a href="https://www.linkedin.com/company/aegisiq-stock-ledger/about/" class="social-link">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
                  <rect x="2" y="9" width="4" height="12"></rect>
                  <circle cx="4" cy="4" r="2"></circle>
                </svg>
              </a>
              <a href="https://www.facebook.com/profile.php?id=61588029986977" class="social-link">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
                </svg>
              </a>
              <a href="https://x.com/AegisiqLedger" class="social-link">
                <svg width="24" height="24" viewBox="0 0 1200 1227" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M714.163 519.284L1160.89 0H1055.03L667.137 450.887L357.328 0H0L468.492 681.821L0 1226.37H105.866L515.491 750.218L842.672 1226.37H1200L714.137 519.284H714.163ZM569.165 687.828L521.697 619.934L144.011 79.6944H306.615L611.412 515.685L658.88 583.579L1055.08 1150.3H892.476L569.165 687.854V687.828Z"/>
                </svg>
              </a>
              <a href="mailto:support@aegisiqstockledger.com" class="social-link">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
              </a>
            </div>
            <p class="social-note" data-i18n="footer.socialNote">Follow us for equity management tips</p>
          </div>
        </div>

        <div class="footer-bottom">
          <div class="footer-legal">
            <span data-i18n="footer.rights">&copy; 2026 AegisIQ. All rights reserved.</span>
            <span class="separator">|</span>
            <a href="terms.html" data-i18n="footer.terms">Terms of Service</a>
            <span class="separator">|</span>
            <a href="mailto:sales@aegisiqstockledger.com">sales@aegisiqstockledger.com</a>
          </div>
        </div>
      </div>
    </footer>`;
  }

  function renderBackToTop() {
    const el = document.getElementById('shared-back-to-top');
    if (!el) return;

    el.innerHTML = `
    <button class="back-to-top" id="backToTop">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
    </button>`;
  }

  // Render components
  renderHeader();
  renderFooter();
  renderBackToTop();

  // ================================
  // BEHAVIOR (runs after rendering)
  // ================================

  // Mobile Menu Toggle
  const mobileMenuToggle = document.getElementById('mobileMenuToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  const menuIcon = mobileMenuToggle?.querySelector('.menu-icon');
  const closeIcon = mobileMenuToggle?.querySelector('.close-icon');

  if (mobileMenuToggle && mobileMenu) {
    mobileMenuToggle.addEventListener('click', function () {
      const isOpen = !mobileMenu.classList.contains('hidden');

      if (isOpen) {
        mobileMenu.classList.add('hidden');
        menuIcon?.classList.remove('hidden');
        closeIcon?.classList.add('hidden');
      } else {
        mobileMenu.classList.remove('hidden');
        menuIcon?.classList.add('hidden');
        closeIcon?.classList.remove('hidden');
      }
    });


    mobileMenu.querySelectorAll('.mobile-nav-link').forEach(link => {
      link.addEventListener('click', function () {
        mobileMenu.classList.add('hidden');
        menuIcon?.classList.remove('hidden');
        closeIcon?.classList.add('hidden');
   
      });
    });
  }

  // Back to Top Button

  const backToTopBtn = document.getElementById('backToTop');
  if (backToTopBtn) {
	 
    window.addEventListener('scroll', function () {
      if (window.scrollY > 300) {
        backToTopBtn.classList.add('visible');
      } else {
        backToTopBtn.classList.remove('visible');
      }
    });

    backToTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }


  // Newsletter Form

  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const emailInput = document.getElementById('newsletterEmail') || this.querySelector('input[type="email"]');
      const email = emailInput?.value;
      if (email) {
        alert('Thank you for subscribing! We\'ll keep you updated.');
        emailInput.value = '';
      }
    });
  }

		  
  // Smooth Scroll for Anchor Links
		  
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href && href !== '#') {
   
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });

		  
  // Header Background on Scroll
		  
  const header = document.querySelector('.header');
  if (header) {
    window.addEventListener('scroll', function () {
      if (window.scrollY > 50) {
        header.style.background = 'hsl(243 51% 13% / 0.98)';
      } else {
        header.style.background = 'hsl(243 51% 15% / 0.95)';
      }
    });
  }
   

})();
