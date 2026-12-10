/**
 * ToiletSure 2.0 — Main Entry Point, Hash Router, Connection Status & Modals
 */

import './styles/main.css';
import { DataService } from './services/dataService.js';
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
  const key = route === 'details' ? 'home' : route === 'finder' ? 'home' : route;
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

function renderCurrentRoute() {
  const appView = document.getElementById('app-view');
  if (!appView) return;

  const { route, arg, params } = parseRoute();
  updateActiveNav(route);
  closeMobileNav();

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

function refreshStatusStrip() {
  const dot = document.getElementById('db-status-dot');
  const text = document.getElementById('db-status-text');
  const footerReset = document.getElementById('footer-reset-btn');
  const info = DataService.getModeInfo();

  if (dot) dot.classList.toggle('is-live', info.isLiveDatabase);
  if (text) {
    text.textContent = info.isLiveDatabase
      ? 'Connected to Supabase PostgreSQL'
      : info.fallbackActive
      ? 'Sample Demo Mode (Supabase connection fallback active)'
      : 'Sample Demo Mode (Supabase environment variables not configured)';
  }
  if (footerReset) {
    footerReset.hidden = info.isLiveDatabase;
  }
}

function showToast(message, isError = false) {
  const region = document.getElementById('ts-toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = `toast-item ${isError ? 'is-error' : ''}`;
  el.textContent = message;
  region.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function closeModal() {
  const modal = document.getElementById('ts-modal');
  if (!modal) return;
  modal.setAttribute('hidden', '');
  modal.setAttribute('aria-hidden', 'true');
}

function openModal({ title, bodyHTML, confirmText = 'OK', cancelText = 'Cancel', confirmClass = 'btn-primary', onConfirm, hideCancel = false }) {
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

function promptResetDemoData() {
  if (DataService.getModeInfo().isLiveDatabase) {
    showToast('Reset is disabled in live Supabase mode.', true);
    return;
  }
  openModal({
    title: 'Reset Sample Demo Data?',
    bodyHTML: `
      <p style="margin-bottom:6px;">This restores your browser's LocalStorage sample facilities, clears demo complaints/reviews, and resets demo partner applications.</p>
      <p class="field-hint" style="margin-bottom:0;">Production Supabase database records are never touched.</p>
    `,
    confirmText: 'Reset Sample Data',
    confirmClass: 'btn-danger-outline',
    onConfirm: () => {
      DataService.resetDemoData();
      renderCurrentRoute();
      showToast('Sample demonstration data reset.');
      return true;
    }
  });
}

function openDbSetupModal() {
  const info = DataService.getModeInfo();
  openModal({
    title: 'Database Connection Status',
    hideCancel: true,
    confirmText: 'Close',
    bodyHTML: info.isLiveDatabase
      ? `<p>Connected to Supabase PostgreSQL via <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.</p>`
      : `<p style="margin-bottom:8px;">ToiletSure is currently running in <strong>Sample Demo Mode</strong> using browser LocalStorage.</p>
         <p class="field-hint" style="margin-bottom:8px;">To connect a live Supabase PostgreSQL database:</p>
         <ol style="margin:0; padding-left:18px; font-size:0.86rem; display:flex; flex-direction:column; gap:4px;">
           <li>Run SQL migrations in <code>supabase/migrations/001..003.sql</code>.</li>
           <li>Copy <code>.env.example</code> to <code>.env</code> and set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.</li>
           <li>Restart Vite or redeploy with those environment variables configured.</li>
         </ol>`
  });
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

  document.getElementById('footer-reset-btn')?.addEventListener('click', promptResetDemoData);
  document.getElementById('db-setup-info-btn')?.addEventListener('click', openDbSetupModal);

  refreshStatusStrip();
}

window.ToiletSureApp = {
  showToast,
  openModal,
  closeModal,
  promptResetDemoData,
  refreshStatusStrip,
  renderCurrentRoute
};

initShell();
window.addEventListener('hashchange', renderCurrentRoute);
renderCurrentRoute();
