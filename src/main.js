/**
 * ToiletSure — Application Shell, Router, Modals & Toast Notifications
 */

import './styles/main.css';
import { Icons, Utils } from './services/sampleData.js';
import { renderWorkerView, renderHowItWorksView } from './views/workerView.js';
import { renderDetailsView } from './views/detailsView.js';
import { renderReportView } from './views/reportView.js';
import { renderPartnerView } from './views/partnerView.js';
import { renderAdminView } from './views/adminView.js';

function parseRoute() {
  const raw = window.location.hash || '#home';
  const clean = raw.replace(/^#/, '');
  const [pathPart, queryPart] = clean.split('?');
  const segments = pathPart.split('/').filter(Boolean);

  const params = {};
  if (queryPart) {
    new URLSearchParams(queryPart).forEach((v, k) => {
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
  const key = route === 'details' || route === 'finder' ? 'home' : route;
  document.querySelectorAll('.nav-link[data-nav]').forEach(link => {
    const match = link.getAttribute('data-nav') === key;
    link.classList.toggle('is-active', match);
    if (match) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function closeMobileNav() {
  const nav = document.getElementById('primary-nav');
  const toggle = document.getElementById('nav-toggle');
  const icon = document.getElementById('nav-toggle-icon');
  nav?.classList.remove('is-open');
  toggle?.setAttribute('aria-expanded', 'false');
  if (icon) icon.innerHTML = Icons.menu(18);
}

function triggerViewEnter(appView) {
  appView.classList.remove('view-enter');
  void appView.offsetWidth;
  appView.classList.add('view-enter');
}

function renderCurrentRoute() {
  const appView = document.getElementById('app-view');
  if (!appView) return;

  const { route, arg, params } = parseRoute();
  updateActiveNav(route);
  closeMobileNav();
  triggerViewEnter(appView);

  switch (route) {
    case 'home':
      renderWorkerView(appView, false);
      window.scrollTo({ top: 0, behavior: 'auto' });
      break;
    case 'finder':
      renderWorkerView(appView, true);
      break;
    case 'how-it-works':
      renderHowItWorksView(appView);
      window.scrollTo({ top: 0, behavior: 'auto' });
      break;
    case 'details':
      renderDetailsView(appView, arg);
      window.scrollTo({ top: 0, behavior: 'auto' });
      break;
    case 'report':
      renderReportView(appView, params);
      window.scrollTo({ top: 0, behavior: 'auto' });
      break;
    case 'partner':
      renderPartnerView(appView);
      window.scrollTo({ top: 0, behavior: 'auto' });
      break;
    case 'admin':
      renderAdminView(appView);
      window.scrollTo({ top: 0, behavior: 'auto' });
      break;
    default:
      renderWorkerView(appView, false);
      window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

function showToast(message, isError = false) {
  const region = document.getElementById('ts-toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = `toast-item ${isError ? 'is-error' : ''}`;
  el.textContent = message;
  region.appendChild(el);
  setTimeout(() => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 220);
  }, 3400);
}

function closeModal() {
  const modal = document.getElementById('ts-modal');
  if (!modal) return;
  modal.setAttribute('hidden', '');
  modal.setAttribute('aria-hidden', 'true');
}

function openModal({
  title,
  bodyHTML,
  confirmText = 'OK',
  cancelText = 'Cancel',
  confirmClass = 'btn-primary',
  onConfirm,
  hideCancel = false
}) {
  const modal = document.getElementById('ts-modal');
  const titleEl = document.getElementById('ts-modal-title');
  const bodyEl = document.getElementById('ts-modal-body');
  const footerEl = document.getElementById('ts-modal-footer');
  if (!modal || !titleEl || !bodyEl || !footerEl) return;

  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHTML;
  footerEl.innerHTML = `
    ${hideCancel ? '' : `<button type="button" class="btn btn-secondary" id="ts-modal-cancel">${Utils.escapeHTML(cancelText)}</button>`}
    <button type="button" class="btn ${confirmClass}" id="ts-modal-confirm">${Utils.escapeHTML(confirmText)}</button>
  `;

  modal.removeAttribute('hidden');
  modal.setAttribute('aria-hidden', 'false');

  document.getElementById('ts-modal-cancel')?.addEventListener('click', closeModal);
  const confirmBtn = document.getElementById('ts-modal-confirm');
  if (confirmBtn) {
    confirmBtn.onclick = () => {
      if (typeof onConfirm === 'function') {
        if (onConfirm() !== false) closeModal();
      } else {
        closeModal();
      }
    };
    confirmBtn.focus();
  }
}

function initShell() {
  const toggle = document.getElementById('nav-toggle');
  const icon = document.getElementById('nav-toggle-icon');
  const nav = document.getElementById('primary-nav');

  if (icon) icon.innerHTML = Icons.menu(18);
  toggle?.addEventListener('click', () => {
    const open = nav?.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(Boolean(open)));
    if (icon) icon.innerHTML = open ? Icons.close(18) : Icons.menu(18);
  });

  document.getElementById('ts-modal-close')?.addEventListener('click', closeModal);
  document.getElementById('ts-modal')?.addEventListener('click', e => {
    if (e.target.id === 'ts-modal') closeModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeModal();
      closeMobileNav();
    }
  });
}

window.ToiletSureApp = {
  showToast,
  openModal,
  closeModal,
  renderCurrentRoute
};

initShell();
window.addEventListener('hashchange', renderCurrentRoute);
renderCurrentRoute();
