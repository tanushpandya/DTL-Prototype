/**
 * ToiletSure - Module 3: Report an Issue
 * Allows workers to report facility problems, persists reports to LocalStorage,
 * updates facility reported status, and displays recent report history.
 */

window.ToiletSure = window.ToiletSure || {};

(function (TS) {
  'use strict';

  function generateReportId(existingReports) {
    const num = 101 + existingReports.length;
    return `REP-2026-${num}`;
  }

  function render(container, params = {}) {
    const esc = TS.Utils.escapeHTML;
    const I = TS.Icons;
    const facilities = TS.StorageService.getFacilities();
    const reports = TS.StorageService.getReports();

    const preselectedId = params.facility || '';
    const source = params.source === 'qr' ? 'QR Sticker' : 'Worker App';

    container.innerHTML = `
      <section class="page-section">
        <div class="container">
          <div class="page-header-bar">
            <div>
              <h1>Report an Issue</h1>
              <p class="page-intro">
                Help fellow outdoor workers avoid wasted trips. Reporting an issue updates the facility's prototype status and sends it to the Admin Demo queue.
              </p>
            </div>
            <a href="#finder" class="btn btn-secondary">${I.arrowLeft(16)} Back to Finder</a>
          </div>

          ${params.source === 'qr'
            ? `<div class="alert-banner alert-info">
                 ${I.qrCode(18)}
                 <div>
                   <strong>Simulated QR Scan Active:</strong> Facility has been pre-selected from the on-site QR feedback sticker flow.
                 </div>
               </div>`
            : ''
          }

          <div id="report-confirmation-area"></div>

          <div class="two-col-layout">
            <div class="card">
              <h2 class="card-title">${I.flag(17)} Submit a Facility Report</h2>
              <form id="report-issue-form" novalidate>
                <div class="form-grid">
                  <div class="form-group">
                    <label for="report-facility" class="form-label">
                      Selected Facility <span class="required-mark" aria-hidden="true">*</span>
                    </label>
                    <select id="report-facility" name="facilityId" class="form-control" required>
                      <option value="">-- Choose a toilet facility --</option>
                      ${facilities.map(f => `
                        <option value="${esc(f.id)}" ${f.id === preselectedId ? 'selected' : ''}>
                          ${esc(f.name)} (${esc(f.area)})
                        </option>
                      `).join('')}
                    </select>
                    <span class="field-error" id="err-report-facility" role="alert"></span>
                  </div>

                  <div class="form-group">
                    <label for="report-category" class="form-label">
                      Issue Category <span class="required-mark" aria-hidden="true">*</span>
                    </label>
                    <select id="report-category" name="category" class="form-control" required>
                      <option value="">-- Select issue category --</option>
                      ${TS.REPORT_CATEGORIES.map(cat => `
                        <option value="${esc(cat)}">${esc(cat)}</option>
                      `).join('')}
                    </select>
                    <span class="field-error" id="err-report-category" role="alert"></span>
                  </div>

                  <div class="form-group">
                    <label for="report-description" class="form-label">
                      Description (optional)
                    </label>
                    <textarea
                      id="report-description"
                      name="description"
                      class="form-control"
                      placeholder="Example: Tap had no water around 11 AM, or main gate was locked."
                    ></textarea>
                    <span class="field-hint">Plain details help other workers and reviewers understand the problem.</span>
                  </div>

                  <div class="form-group">
                    <span class="form-label">Facility Rating (optional)</span>
                    <div class="rating-group" role="radiogroup" aria-label="Optional rating from 1 to 5">
                      ${[1, 2, 3, 4, 5].map(n => `
                        <div class="rating-option">
                          <input type="radio" id="rate-${n}" name="rating" value="${n}">
                          <label for="rate-${n}">${n} / 5</label>
                        </div>
                      `).join('')}
                    </div>
                  </div>

                  <div class="form-group" style="margin-top: 4px;">
                    <button type="submit" class="btn btn-primary">
                      Submit Report
                    </button>
                  </div>
                </div>
              </form>
            </div>

            <div>
              <div class="card">
                <h2 class="card-title">${I.clock(17)} Recent Report History (<span id="recent-reports-count">${reports.length}</span>)</h2>
                <p class="field-hint" style="margin-bottom: 12px;">
                  Stored in browser LocalStorage. View and manage all complaints inside <a href="#admin">Admin Demo</a>.
                </p>
                <div id="recent-reports-list">
                  ${renderHistoryList(reports)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    bindFormEvents(source);
  }

  function renderHistoryList(reports) {
    const esc = TS.Utils.escapeHTML;
    if (!reports.length) {
      return '<p class="field-hint" style="margin-bottom:0;">No reports submitted yet.</p>';
    }

    const sorted = [...reports].reverse().slice(0, 6);
    return `
      <ul class="report-history-list">
        ${sorted.map(r => `
          <li class="report-history-item">
            <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
              <strong>${esc(r.id)} &bull; ${esc(r.category)}</strong>
              <span class="badge ${r.status === 'Resolved' ? 'badge-success' : (r.status === 'Reviewed' ? 'badge-warning' : 'badge-error')}">${esc(r.status)}</span>
            </div>
            <div style="font-weight:500; margin-bottom:3px;">
              <a href="#details/${encodeURIComponent(r.facilityId)}">${esc(r.facilityName)}</a>
            </div>
            ${r.description ? `<p style="margin-bottom:4px;">${esc(r.description)}</p>` : ''}
            <div class="field-hint">
              ${esc(TS.Utils.formatDate(r.date))} &bull; ${esc(r.source || 'Worker App')}
              ${r.rating ? ` &bull; Rating: ${r.rating}/5` : ''}
            </div>
          </li>
        `).join('')}
      </ul>
    `;
  }

  function bindFormEvents(source) {
    const form = document.getElementById('report-issue-form');
    if (!form) return;

    const facilityEl = document.getElementById('report-facility');
    const categoryEl = document.getElementById('report-category');
    const errFacility = document.getElementById('err-report-facility');
    const errCategory = document.getElementById('err-report-category');

    form.addEventListener('submit', e => {
      e.preventDefault();
      let valid = true;

      errFacility.textContent = '';
      errCategory.textContent = '';
      facilityEl.classList.remove('is-invalid');
      categoryEl.classList.remove('is-invalid');

      const facilityId = facilityEl.value.trim();
      const category = categoryEl.value.trim();
      const description = document.getElementById('report-description').value.trim();
      const ratingChecked = form.querySelector('input[name="rating"]:checked');
      const rating = ratingChecked ? Number(ratingChecked.value) : null;

      if (!facilityId) {
        errFacility.textContent = 'Please select a facility before submitting.';
        facilityEl.classList.add('is-invalid');
        valid = false;
      }

      if (!category) {
        errCategory.textContent = 'Please select an issue category.';
        categoryEl.classList.add('is-invalid');
        valid = false;
      }

      if (!valid) return;

      const facilities = TS.StorageService.getFacilities();
      const targetIndex = facilities.findIndex(f => f.id === facilityId);
      if (targetIndex === -1) return;

      const targetFacility = facilities[targetIndex];
      const reports = TS.StorageService.getReports();
      const newId = generateReportId(reports);
      const today = TS.Utils.todayISO();

      const newReport = {
        id: newId,
        facilityId: targetFacility.id,
        facilityName: targetFacility.name,
        category,
        description,
        rating,
        source,
        date: today,
        status: 'Pending'
      };

      reports.push(newReport);
      TS.StorageService.saveReports(reports);

      // Reflect reported status transparently on the facility record
      targetFacility.verificationStatus = 'Reported';
      targetFacility.lastChecked = today;
      if (category === 'No water available') {
        targetFacility.waterStatus = 'Unavailable';
      } else if (category === 'Toilet is locked or closed') {
        targetFacility.availability = 'Closed';
      } else if (category === 'Poor cleanliness') {
        targetFacility.cleanliness = 'Poor';
      }
      facilities[targetIndex] = targetFacility;
      TS.StorageService.saveFacilities(facilities);

      const confirmEl = document.getElementById('report-confirmation-area');
      const esc = TS.Utils.escapeHTML;
      const I = TS.Icons;
      if (confirmEl) {
        confirmEl.innerHTML = `
          <div class="alert-banner alert-success" role="status">
            ${I.checkCircle(20)}
            <div>
              <strong>${esc(TS.UI_STRINGS.en.reportSuccess)}</strong>
              <p style="margin: 6px 0 8px;">
                Report ID: <strong>${esc(newId)}</strong> for <strong>${esc(targetFacility.name)}</strong> (${esc(category)}).
                The facility now displays a <strong>Reported</strong> status until reviewed in the prototype admin view.
              </p>
              <div class="action-btn-group">
                <a href="#details/${encodeURIComponent(targetFacility.id)}" class="btn btn-secondary btn-sm">View Updated Facility</a>
                <a href="#admin" class="btn btn-forest btn-sm">Review in Admin Demo</a>
              </div>
            </div>
          </div>
        `;
        confirmEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      const historyContainer = document.getElementById('recent-reports-list');
      if (historyContainer) {
        historyContainer.innerHTML = renderHistoryList(reports);
      }
      const countEl = document.getElementById('recent-reports-count');
      if (countEl) countEl.textContent = String(reports.length);

      form.reset();
      TS.App.showToast(`Report ${newId} saved in ToiletSure prototype.`);
    });
  }

  TS.ReportsModule = {
    render
  };
})(window.ToiletSure);
