/**
 * ToiletSure 2.0 — Module 3: Report an Issue
 * Submits complaints to Supabase (or Demo LocalStorage) with Pending status
 * and duplicate-click protection.
 */

import { DataService } from '../services/dataService.js';
import { REPORT_CATEGORIES, Icons, Utils } from '../services/sampleData.js';
import { t } from '../i18n/translations.js';

export async function renderReportView(container, params = {}) {
  const esc = Utils.escapeHTML;
  const preselected = params.facility || '';

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="page-header-bar">
          <div>
            <h1>${esc(t('report.title'))}</h1>
            <p class="page-intro">${esc(t('report.subtitle'))}</p>
          </div>
          <a href="#home" class="btn btn-secondary btn-sm">${Icons.arrowLeft(15)} ${esc(t('details.back'))}</a>
        </div>

        ${
          params.source === 'qr'
            ? `<div class="alert-banner alert-info">
                 ${Icons.qrCode(17)}
                 <div><strong>QR Check-In:</strong> Facility pre-selected from on-site QR feedback sticker.</div>
               </div>`
            : ''
        }

        <div id="report-feedback-area"></div>

        <div class="split-page-grid">
          <div class="card">
            <h2 class="card-title">Issue Details</h2>
            <div id="report-form-loader" class="field-hint">Loading facilities...</div>
            <form id="report-issue-form" novalidate hidden>
              <div class="form-grid">
                <div class="form-group">
                  <label for="rep-facility" class="form-label">${esc(t('report.facilityLabel'))} <span class="required-mark">*</span></label>
                  <select id="rep-facility" class="form-control" required></select>
                  <span class="field-error" id="err-rep-facility"></span>
                </div>

                <div class="form-group">
                  <label for="rep-category" class="form-label">${esc(t('report.categoryLabel'))} <span class="required-mark">*</span></label>
                  <select id="rep-category" class="form-control" required>
                    <option value="">-- Select issue --</option>
                    ${REPORT_CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                  </select>
                  <span class="field-error" id="err-rep-category"></span>
                </div>

                <div class="form-group">
                  <label for="rep-desc" class="form-label">${esc(t('report.detailsLabel'))}</label>
                  <textarea id="rep-desc" class="form-control" maxlength="500" placeholder="Example: Tap had no water around 1 PM."></textarea>
                </div>

                <div>
                  <button type="submit" class="btn btn-primary" id="rep-submit-btn">${esc(t('report.submitBtn'))}</button>
                </div>
              </div>
            </form>
          </div>

          <aside class="card-subtle">
            <h2 class="card-title">What happens next?</h2>
            <div style="display:flex; flex-direction:column; gap:10px; font-size:0.86rem; color:var(--color-text-muted);">
              <div><strong style="color:var(--color-text);">1. Queued for review:</strong> Reports are logged immediately with a reference number.</div>
              <div><strong style="color:var(--color-text);">2. Listing updated:</strong> Moderators review the report and update water, cleanliness, or closure status.</div>
              <div><strong style="color:var(--color-text);">3. Helps others choose:</strong> Other outdoor workers avoid walking to locked or waterless toilets.</div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  `;

  try {
    const facilities = await DataService.fetchFacilitiesWithRatings();
    const select = document.getElementById('rep-facility');
    const loader = document.getElementById('report-form-loader');
    const form = document.getElementById('report-issue-form');

    if (select) {
      select.innerHTML =
        '<option value="">-- Choose a toilet facility --</option>' +
        facilities
          .map(
            f =>
              `<option value="${esc(f.id)}" ${f.id === preselected ? 'selected' : ''}>${esc(f.name)} (${esc(f.area)})</option>`
          )
          .join('');
    }
    if (loader) loader.hidden = true;
    if (form) form.hidden = false;

    let submitting = false;
    form?.addEventListener('submit', async e => {
      e.preventDefault();
      if (submitting) return;

      const facId = select?.value || '';
      const catEl = document.getElementById('rep-category');
      const cat = catEl?.value || '';
      const errFac = document.getElementById('err-rep-facility');
      const errCat = document.getElementById('err-rep-category');

      if (errFac) errFac.textContent = '';
      if (errCat) errCat.textContent = '';

      let ok = true;
      if (!facId) {
        if (errFac) errFac.textContent = 'Please select a facility.';
        ok = false;
      }
      if (!cat) {
        if (errCat) errCat.textContent = 'Please select an issue category.';
        ok = false;
      }
      if (!ok) return;

      const btn = document.getElementById('rep-submit-btn');
      submitting = true;
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Submitting...';
      }

      try {
        const created = await DataService.submitComplaint({
          facilityId: facId,
          issueCategory: cat,
          description: document.getElementById('rep-desc')?.value
        });

        const feedbackArea = document.getElementById('report-feedback-area');
        if (feedbackArea) {
          feedbackArea.innerHTML = `
            <div class="alert-banner alert-success" role="status">
              ${Icons.checkCircle(18)}
              <div>
                <strong>Thank you — your report has been submitted.</strong>
                <div>Reference: <strong>${esc(created.id)}</strong> &bull; Status: <strong>${esc(created.complaint_status)}</strong>.</div>
              </div>
            </div>
          `;
        }
        form.reset();
        window.ToiletSureApp.showToast('Complaint submitted.');
      } catch (err) {
        const feedbackArea = document.getElementById('report-feedback-area');
        if (feedbackArea) {
          feedbackArea.innerHTML = `
            <div class="alert-banner alert-error" role="alert">
              ${Icons.alertTriangle(18)}
              <div><strong>Submission failed:</strong> ${esc(err.message)}</div>
            </div>
          `;
        }
        window.ToiletSureApp.showToast(err.message, true);
      } finally {
        submitting = false;
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Submit Report';
        }
      }
    });
  } catch (err) {
    const loader = document.getElementById('report-form-loader');
    if (loader) {
      loader.innerHTML = `<span class="field-error">Could not load facilities: ${esc(err.message)}</span>`;
    }
  }
}
