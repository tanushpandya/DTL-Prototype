/**
 * ToiletSure - Application Shell, Hash Router, Modal & Toast Controllers
 */

window.ToiletSure = window.ToiletSure || {};

(function (TS) {
  'use strict';

  function parseRoute() {
    const rawHash = window.location.hash || '#home';
    const clean = rawHash.replace(/^#/, '');
    const [pathPart, queryPart] = clean.split('?');
    const segments = pathPart.split('/').filter(Boolean);

    const params = {};
    if (queryPart) {
      const searchParams = new URLSearchParams(queryPart);
      searchParams.forEach((v, k) => {
        params[k] = v;
      });
    }

    return {
      route: segments[0] || 'home',
      arg: segments[1] ? decodeURIComponent(segments[1]) : null,
      params
    };
  }

  function updateActiveNav(route) {
    const navKey = route === 'details' ? 'finder' : route;
    document.querySelectorAll('.nav-link[data-nav]').forEach(link => {
      const isMatch = link.getAttribute('data-nav') === navKey;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function closeMobileNav() {
    const nav = document.getElementById('primary-nav');
    const toggle = document.getElementById('nav-toggle');
    const toggleIcon = document.getElementById('nav-toggle-icon');
    if (nav && nav.classList.contains('is-open')) {
      nav.classList.remove('is-open');
    }
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
    }
    if (toggleIcon) {
      toggleIcon.innerHTML = TS.Icons.menu(18);
    }
  }

  function renderCurrentRoute() {
    const appView = document.getElementById('app-view');
    if (!appView) return;

    const { route, arg, params } = parseRoute();
    updateActiveNav(route);
    closeMobileNav();

    switch (route) {
      case 'home':
        TS.WorkerModule.render(appView, false);
        window.scrollTo({ top: 0, behavior: 'auto' });
        break;
      case 'finder':
        TS.WorkerModule.render(appView, true);
        break;
      case 'how-it-works':
        TS.WorkerModule.renderHowItWorks(appView);
        window.scrollTo({ top: 0, behavior: 'auto' });
        break;
      case 'details':
        TS.DetailsModule.render(appView, arg);
        window.scrollTo({ top: 0, behavior: 'auto' });
        break;
      case 'report':
        TS.ReportsModule.render(appView, params);
        window.scrollTo({ top: 0, behavior: 'auto' });
        break;
      case 'partner':
        TS.PartnerModule.render(appView);
        window.scrollTo({ top: 0, behavior: 'auto' });
        break;
      case 'admin':
        TS.AdminModule.render(appView);
        window.scrollTo({ top: 0, behavior: 'auto' });
        break;
      default:
        TS.WorkerModule.render(appView, false);
        window.scrollTo({ top: 0, behavior: 'auto' });
        break;
    }
  }

  function showToast(message, isError = false) {
    const region = document.getElementById('ts-toast-region');
    if (!region) return;

    const item = document.createElement('div');
    item.className = `toast-item ${isError ? 'is-error' : ''}`;
    item.textContent = message;
    region.appendChild(item);

    setTimeout(() => {
      item.remove();
    }, 3600);
  }

  function closeModal() {
    const modal = document.getElementById('ts-modal');
    if (!modal) return;
    modal.setAttribute('hidden', '');
    modal.setAttribute('aria-hidden', 'true');
  }

  function openModal({ title, bodyHTML, confirmText = 'Confirm', cancelText = 'Cancel', confirmClass = 'btn-primary', onConfirm }) {
    const modal = document.getElementById('ts-modal');
    const titleEl = document.getElementById('ts-modal-title');
    const bodyEl = document.getElementById('ts-modal-body');
    const footerEl = document.getElementById('ts-modal-footer');
    if (!modal || !titleEl || !bodyEl || !footerEl) return;

    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHTML;
    footerEl.innerHTML = `
      <button type="button" class="btn btn-secondary" id="ts-modal-cancel">${TS.Utils.escapeHTML(cancelText)}</button>
      <button type="button" class="btn ${confirmClass}" id="ts-modal-confirm">${TS.Utils.escapeHTML(confirmText)}</button>
    `;

    modal.removeAttribute('hidden');
    modal.setAttribute('aria-hidden', 'false');

    const cancelBtn = document.getElementById('ts-modal-cancel');
    const confirmBtn = document.getElementById('ts-modal-confirm');

    if (cancelBtn) cancelBtn.onclick = closeModal;
    if (confirmBtn) {
      confirmBtn.onclick = () => {
        if (typeof onConfirm === 'function') {
          const shouldClose = onConfirm();
          if (shouldClose !== false) closeModal();
        } else {
          closeModal();
        }
      };
      confirmBtn.focus();
    }
  }

  function promptResetDemoData() {
    openModal({
      title: 'Reset ToiletSure Demo Data?',
      bodyHTML: `
        <p style="margin-bottom:8px;">
          This will restore all sample Bengaluru toilet facilities, clear newly submitted issue reports, and reset partner applications back to the default prototype dataset.
        </p>
        <p class="field-hint" style="margin-bottom:0;">
          Your browser LocalStorage entries for ToiletSure will be overwritten with the initial demonstration records.
        </p>
      `,
      confirmText: 'Reset Demo Data',
      confirmClass: 'btn-danger-outline',
      onConfirm: () => {
        TS.StorageService.resetAll();
        renderCurrentRoute();
        showToast('Demo data has been reset to initial sample records.');
        return true;
      }
    });
  }

  function initHeaderAndModals() {
    const toggle = document.getElementById('nav-toggle');
    const toggleIcon = document.getElementById('nav-toggle-icon');
    const nav = document.getElementById('primary-nav');

    if (toggleIcon) {
      toggleIcon.innerHTML = TS.Icons.menu(18);
    }

    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(isOpen));
        if (toggleIcon) {
          toggleIcon.innerHTML = isOpen ? TS.Icons.close(18) : TS.Icons.menu(18);
        }
      });
    }

    const modalClose = document.getElementById('ts-modal-close');
    const modalBackdrop = document.getElementById('ts-modal');
    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modalBackdrop) {
      modalBackdrop.addEventListener('click', e => {
        if (e.target === modalBackdrop) closeModal();
      });
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeModal();
        closeMobileNav();
      }
    });

    const footerReset = document.getElementById('footer-reset-btn');
    if (footerReset) {
      footerReset.addEventListener('click', promptResetDemoData);
    }
  }

  function bootstrap() {
    TS.StorageService.init();
    initHeaderAndModals();
    window.addEventListener('hashchange', renderCurrentRoute);
    renderCurrentRoute();
  }

  TS.App = {
    showToast,
    openModal,
    closeModal,
    promptResetDemoData,
    renderCurrentRoute
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window.ToiletSure);
