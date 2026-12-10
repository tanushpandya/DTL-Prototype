/**
 * ToiletSure — Application Shell, Router, Theme, Language, Feedback & PWA Init
 */

import './styles/main.css';
import { registerSW } from 'virtual:pwa-register';
import { DataService } from './services/dataService.js';
import { Icons, Utils } from './services/sampleData.js';
import { getPreferredTheme, applyTheme, toggleTheme, initSystemThemeWatcher } from './utils/theme.js';
import { getLang, setLang, t } from './i18n/translations.js';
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

function applyShellTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  updateThemeButtonUI(document.documentElement.getAttribute('data-theme') || 'light');
}

function updateThemeButtonUI(theme) {
  const btn = document.getElementById('theme-toggle-btn');
  const icon = document.getElementById('theme-toggle-icon');
  if (!btn || !icon) return;
  const isDark = theme === 'dark';
  icon.innerHTML = isDark ? Icons.sun(17) : Icons.moon(17);
  const label = isDark ? t('theme.toLight') : t('theme.toDark');
  btn.setAttribute('aria-label', label);
  btn.setAttribute('title', label);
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
      renderDetailsView(appView, arg, params);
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
  hideCancel = false,
  hideFooter = false
}) {
  const modal = document.getElementById('ts-modal');
  const titleEl = document.getElementById('ts-modal-title');
  const bodyEl = document.getElementById('ts-modal-body');
  const footerEl = document.getElementById('ts-modal-footer');
  if (!modal || !titleEl || !bodyEl || !footerEl) return;

  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHTML;
  footerEl.hidden = hideFooter;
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
    if (!hideFooter) confirmBtn.focus();
  }
}

function openFeedbackModal() {
  let selected = 0;
  let submitting = false;
  const esc = Utils.escapeHTML;

  openModal({
    title: t('feedback.title'),
    hideFooter: true,
    bodyHTML: `
      <p class="field-hint" style="margin-bottom:12px;">${esc(t('feedback.subtitle'))}</p>
      <div id="app-fb-alert"></div>
      <form id="app-feedback-form" novalidate class="form-grid">
        <div class="form-group">
          <span class="form-label">${esc(t('feedback.ratingLabel'))} <span class="required-mark">*</span></span>
          <div class="star-selector" id="app-fb-stars" role="radiogroup" aria-label="Website experience rating">
            ${[1, 2, 3, 4, 5]
              .map(
                n => `<button type="button" class="star-btn" data-fb-star="${n}" aria-label="${n} stars" aria-pressed="false">${Icons.star(18, true)}</button>`
              )
              .join('')}
          </div>
          <span class="field-error" id="err-app-fb-rating"></span>
        </div>
        <div class="form-group">
          <label for="app-fb-comment" class="form-label">${esc(t('feedback.commentLabel'))}</label>
          <textarea id="app-fb-comment" class="form-control" maxlength="500" placeholder="What worked well or could be improved?"></textarea>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" class="btn btn-secondary" id="app-fb-cancel">Cancel</button>
          <button type="submit" class="btn btn-primary" id="app-fb-submit">${esc(t('feedback.submitBtn'))}</button>
        </div>
      </form>
    `
  });

  document.getElementById('app-fb-cancel')?.addEventListener('click', closeModal);
  const starBtns = Array.from(document.querySelectorAll('#app-fb-stars [data-fb-star]'));
  const paint = upto => {
    starBtns.forEach(b => {
      const v = Number(b.getAttribute('data-fb-star'));
      b.classList.toggle('is-active', v <= upto);
      b.setAttribute('aria-pressed', String(v === selected));
    });
  };
  starBtns.forEach(b => {
    const v = Number(b.getAttribute('data-fb-star'));
    b.addEventListener('click', () => {
      selected = v;
      const err = document.getElementById('err-app-fb-rating');
      if (err) err.textContent = '';
      paint(selected);
    });
    b.addEventListener('mouseenter', () => paint(v));
    b.addEventListener('mouseleave', () => paint(selected));
  });

  document.getElementById('app-feedback-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    if (submitting) return;
    if (selected < 1 || selected > 5) {
      const err = document.getElementById('err-app-fb-rating');
      if (err) err.textContent = 'Please select a star rating from 1 to 5.';
      return;
    }

    const btn = document.getElementById('app-fb-submit');
    submitting = true;
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Sending...';
    }

    try {
      await DataService.submitAppFeedback({
        rating: selected,
        comment: document.getElementById('app-fb-comment')?.value,
        pageContext: parseRoute().route
      });
      closeModal();
      showToast(t('feedback.success'));
    } catch (err) {
      const alertEl = document.getElementById('app-fb-alert');
      if (alertEl) {
        alertEl.innerHTML = `<div class="alert-banner alert-error">${esc(err.message)}</div>`;
      }
      if (btn) {
        btn.disabled = false;
        btn.textContent = t('feedback.submitBtn');
      }
    } finally {
      submitting = false;
    }
  });
}

function initShell() {
  // Initialize theme and system watcher
  const initialTheme = applyTheme(getPreferredTheme(), false);
  updateThemeButtonUI(initialTheme);
  initSystemThemeWatcher(nextTheme => updateThemeButtonUI(nextTheme));

  document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
    const next = toggleTheme();
    updateThemeButtonUI(next);
  });

  // Initialize language selector
  const langSelect = document.getElementById('lang-select');
  if (langSelect) {
    langSelect.value = getLang();
    langSelect.addEventListener('change', e => {
      setLang(e.target.value);
      applyShellTranslations();
      renderCurrentRoute();
    });
  }

  // Mobile nav drawer
  const toggle = document.getElementById('nav-toggle');
  const icon = document.getElementById('nav-toggle-icon');
  const nav = document.getElementById('primary-nav');

  if (icon) icon.innerHTML = Icons.menu(18);
  toggle?.addEventListener('click', () => {
    const open = nav?.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(Boolean(open)));
    if (icon) icon.innerHTML = open ? Icons.close(18) : Icons.menu(18);
  });

  // Modal & keyboard listeners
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

  // In-app user feedback button
  const fbIcon = document.getElementById('open-feedback-icon');
  if (fbIcon) fbIcon.innerHTML = Icons.messageSquare(15);
  document.getElementById('open-feedback-btn')?.addEventListener('click', openFeedbackModal);

  // Graceful online/offline reconnection handling
  window.addEventListener('online', () => {
    showToast('Connection restored — refreshing live listings.');
    renderCurrentRoute();
  });
  window.addEventListener('offline', () => {
    showToast('You are offline. Showing saved directory listings if available.', true);
    renderCurrentRoute();
  });

  applyShellTranslations();

  // Register PWA Service Worker
  try {
    registerSW({
      immediate: true,
      onOfflineReady() {
        console.info('ToiletSure is ready for basic offline directory use.');
      }
    });
  } catch {}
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
