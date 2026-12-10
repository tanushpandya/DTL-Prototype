/**
 * ToiletSure 2.0 — Module 3: Report an Issue
 * Submits complaints to Supabase (or Demo LocalStorage) with Pending status
 * and duplicate-click protection.
 */

import { DataService } from '../services/dataService.js';
import { REPORT_CATEGORIES, Icons, Utils } from '../services/sampleData.js';

export async function renderReportView(container, params = {}) {
  const esc = Utils.escapeHTML;
  const preselected = params.facility || '';

  container.innerHTML = `
    <section class="page-section">
      <div class="container" style="max-width: 720px;">
        <div class="page-header-bar">
          <div>
            <h1>Report an Issue</h1>
            <p class="page-intro">Let us know about locked gates, water shortages, or cleanliness issues so listings stay reliable for everyone.</p>
          </div>
          <a href="#home" class="btn btn-secondary">${Icons.arrowLeft(15)} Back to Finder</a>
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

        <div class="card">
          <div id="report-form-loader" class="field-hint">Loading facilities...</div>
          <form id="report-issue-form" novalidate hidden>
            <div class="form-grid">
              <div class="form-group">
                <label for="rep-facility" class="form-label">Facility <span class="required-mark">*</span></label>
                <select id="rep-facility" class="form-control" required></select>
                <span class="field-error" id="err-rep-facility"></span>
              </div>

              <div class="form-group">
                <label for="rep-category" class="form-label">Issue Category <span class="required-mark">*</span></label>
                <select id="rep-category" class="form-control" required>
                  <option value="">-- Select issue --</option>
                  ${REPORT_CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                </select>
                <span class="field-error" id="err-rep-category"></span>
              </div>

              <div class="form-group">
                <label for="rep-desc" class="form-label">Details (optional)</label>
                <textarea id="rep-desc" class="form-control" maxlength="500" placeholder="Example: Tap had no water around 1 PM."></textarea>
              </div>

              <div>
                <button type="submit" class="btn btn-primary" id="rep-submit-btn">Submit Report</button>
              </div>
            </div>
          </form>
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
