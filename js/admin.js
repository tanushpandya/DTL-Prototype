/**
 * ToiletSure - Module 5: Admin Dashboard
 * Dynamic KPI summary, live data charts, searchable facility management table,
 * complaint resolution queue, and demo data reset.
 */

window.ToiletSure = window.ToiletSure || {};

(function (TS) {
  'use strict';

  const state = {
    facilityQuery: '',
    facilityFilter: 'All',
    complaintFilter: 'All'
  };

  function computeMetrics(facilities, reports) {
    return {
      totalFacilities: facilities.length,
      verifiedFacilities: facilities.filter(f => f.verificationStatus === 'Verified').length,
      unverifiedFacilities: facilities.filter(f => f.verificationStatus === 'Unverified').length,
      reportedFacilities: facilities.filter(f => f.verificationStatus === 'Reported').length,
      totalComplaints: reports.length,
      pendingComplaints: reports.filter(r => r.status === 'Pending').length
    };
  }

  function renderBarRows(items, total) {
    const esc = TS.Utils.escapeHTML;
    if (!items.length || total === 0) {
      return '<p class="field-hint" style="margin-bottom:0;">No records available.</p>';
    }
    return `
      <div class="bar-chart-list">
        ${items.map(item => {
          const pct = Math.round((item.count / total) * 100);
          return `
            <div class="bar-row">
              <div class="bar-row-label">
                <span>${esc(item.label)}</span>
                <strong>${item.count} (${pct}%)</strong>
              </div>
              <div class="bar-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(item.label)}">
                <div class="bar-fill ${item.tone || ''}" style="width: ${pct}%;"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderCharts(facilities, reports, metrics) {
    const verificationItems = [
      { label: 'Verified', count: metrics.verifiedFacilities, tone: '' },
      { label: 'Unverified', count: metrics.unverifiedFacilities, tone: 'is-warn' },
      { label: 'Reported', count: metrics.reportedFacilities, tone: 'is-err' }
    ];

    const waterAvail = facilities.filter(f => f.waterStatus === 'Available').length;
    const waterUnavail = facilities.filter(f => f.waterStatus === 'Unavailable').length;
    const waterUnknown = facilities.filter(f => f.waterStatus === 'Unknown').length;
    const waterItems = [
      { label: 'Water Available', count: waterAvail, tone: 'is-forest' },
      { label: 'Water Unavailable', count: waterUnavail, tone: 'is-err' },
      { label: 'Water Unknown', count: waterUnknown, tone: 'is-warn' }
    ];

    // Group reports by category
    const catCounts = {};
    reports.forEach(r => {
      catCounts[r.category] = (catCounts[r.category] || 0) + 1;
    });
    const complaintItems = Object.keys(catCounts)
      .sort((a, b) => catCounts[b] - catCounts[a])
      .slice(0, 5)
      .map(cat => ({ label: cat, count: catCounts[cat], tone: 'is-err' }));

    return `
      <div class="charts-grid">
        <div class="card">
          <h2 class="card-title">Verification Breakdown</h2>
          ${renderBarRows(verificationItems, metrics.totalFacilities)}
        </div>
        <div class="card">
          <h2 class="card-title">Water Readiness</h2>
          ${renderBarRows(waterItems, metrics.totalFacilities)}
        </div>
        <div class="card">
          <h2 class="card-title">Complaints by Category</h2>
          ${renderBarRows(complaintItems, metrics.totalComplaints)}
        </div>
      </div>
    `;
  }

  function renderFacilityRows(facilities) {
    const esc = TS.Utils.escapeHTML;
    const q = state.facilityQuery.trim().toLowerCase();

    const filtered = facilities.filter(f => {
      if (q) {
        const text = `${f.name} ${f.area} ${f.category} ${f.id}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      if (state.facilityFilter !== 'All') {
        if (state.facilityFilter === 'Closed') {
          if (f.availability !== 'Closed') return false;
        } else if (f.verificationStatus !== state.facilityFilter) {
          return false;
        }
      }
      return true;
    });

    if (!filtered.length) {
      return `<tr><td colspan="7" class="field-hint">No facilities match your search or filter.</td></tr>`;
    }

    return filtered.map(f => `
      <tr>
        <td data-label="Facility">
          <strong>${esc(f.name)}</strong>
          <div class="field-hint">${esc(f.id)}${f.partnerReviewStatus ? ` &bull; Partner: ${esc(f.partnerReviewStatus)}` : ''}</div>
        </td>
        <td data-label="Area">${esc(f.area)}</td>
        <td data-label="Category">${esc(f.category)}</td>
        <td data-label="Availability">${TS.WorkerModule.getBadgeForAvailability(f.availability)}</td>
        <td data-label="Verification">${TS.WorkerModule.getBadgeForVerification(f.verificationStatus)}</td>
        <td data-label="Last Checked">${esc(TS.Utils.formatDate(f.lastChecked))}</td>
        <td data-label="Actions">
          <div class="action-btn-group">
            <a href="#details/${encodeURIComponent(f.id)}" class="btn btn-secondary btn-sm">View</a>
            <button type="button" class="btn btn-secondary btn-sm" data-admin-edit="${esc(f.id)}">Update Status</button>
            ${f.verificationStatus !== 'Verified'
              ? `<button type="button" class="btn btn-primary btn-sm" data-admin-action="verify" data-id="${esc(f.id)}">Mark Verified</button>`
              : `<button type="button" class="btn btn-secondary btn-sm" data-admin-action="unverify" data-id="${esc(f.id)}">Mark Unverified</button>`
            }
            ${f.availability !== 'Closed'
              ? `<button type="button" class="btn btn-danger-outline btn-sm" data-admin-action="close" data-id="${esc(f.id)}">Mark Closed</button>`
              : `<button type="button" class="btn btn-secondary btn-sm" data-admin-action="open" data-id="${esc(f.id)}">Reopen</button>`
            }
          </div>
        </td>
      </tr>
    `).join('');
  }

  function renderComplaintRows(reports) {
    const esc = TS.Utils.escapeHTML;
    const filtered = [...reports].reverse().filter(r => {
      if (state.complaintFilter !== 'All' && r.status !== state.complaintFilter) return false;
      return true;
    });

    if (!filtered.length) {
      return `<tr><td colspan="7" class="field-hint">No complaints match this status filter.</td></tr>`;
    }

    return filtered.map(r => {
      const statusBadge = r.status === 'Resolved'
        ? 'badge-success'
        : (r.status === 'Reviewed' ? 'badge-warning' : 'badge-error');

      return `
        <tr>
          <td data-label="Report ID"><strong>${esc(r.id)}</strong></td>
          <td data-label="Facility">
            <a href="#details/${encodeURIComponent(r.facilityId)}">${esc(r.facilityName)}</a>
          </td>
          <td data-label="Category">${esc(r.category)}</td>
          <td data-label="Date">${esc(TS.Utils.formatDate(r.date))}</td>
          <td data-label="Description">${esc(r.description || '—')}${r.rating ? ` <span class="field-hint">(Rating: ${r.rating}/5)</span>` : ''}</td>
          <td data-label="Status"><span class="badge ${statusBadge}">${esc(r.status)}</span></td>
          <td data-label="Actions">
            <div class="action-btn-group">
              ${r.status !== 'Reviewed' ? `<button type="button" class="btn btn-secondary btn-sm" data-report-status="Reviewed" data-id="${esc(r.id)}">Mark Reviewed</button>` : ''}
              ${r.status !== 'Resolved' ? `<button type="button" class="btn btn-primary btn-sm" data-report-status="Resolved" data-id="${esc(r.id)}">Mark Resolved</button>` : ''}
              ${r.status === 'Resolved' || r.status === 'Reviewed' ? `<button type="button" class="btn btn-danger-outline btn-sm" data-report-status="Pending" data-id="${esc(r.id)}">Reopen</button>` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function render(container) {
    const esc = TS.Utils.escapeHTML;
    const I = TS.Icons;
    const facilities = TS.StorageService.getFacilities();
    const reports = TS.StorageService.getReports();
    const metrics = computeMetrics(facilities, reports);

    container.innerHTML = `
      <section class="page-section">
        <div class="container">
          <div class="page-header-bar">
            <div>
              <h1>Admin Demo Dashboard</h1>
              <p class="page-intro">
                Manage sample toilet facilities, review partner submissions, and process worker issue reports.
              </p>
            </div>
            <div class="action-btn-group">
              <a href="#finder" class="btn btn-secondary">${I.arrowLeft(16)} Worker View</a>
              <button type="button" class="btn btn-danger-outline" id="admin-reset-btn">
                ${I.rotateCcw(16)} Reset Demo Data
              </button>
            </div>
          </div>

          <div class="alert-banner alert-warning">
            ${I.alertTriangle(18)}
            <div>
              ${esc(TS.UI_STRINGS.en.adminNotice)}
            </div>
          </div>

          <div class="kpi-grid" aria-label="Prototype summary counts">
            <div class="kpi-card">
              <div class="kpi-label">Total Facilities</div>
              <div class="kpi-value">${metrics.totalFacilities}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Verified Facilities</div>
              <div class="kpi-value">${metrics.verifiedFacilities}</div>
            </div>
            <div class="kpi-card is-warn">
              <div class="kpi-label">Unverified Facilities</div>
              <div class="kpi-value">${metrics.unverifiedFacilities}</div>
            </div>
            <div class="kpi-card is-err">
              <div class="kpi-label">Reported Facilities</div>
              <div class="kpi-value">${metrics.reportedFacilities}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Total Complaints</div>
              <div class="kpi-value">${metrics.totalComplaints}</div>
            </div>
            <div class="kpi-card is-err">
              <div class="kpi-label">Pending Complaints</div>
              <div class="kpi-value">${metrics.pendingComplaints}</div>
            </div>
          </div>

          ${renderCharts(facilities, reports, metrics)}

          <div class="card">
            <h2 class="card-title">Facility Management (${facilities.length})</h2>
            <div class="table-controls">
              <div class="search-input-wrap">
                <span class="search-input-icon">${I.search(16)}</span>
                <label for="admin-facility-search" class="sr-only">Search facilities by name, area, or category</label>
                <input id="admin-facility-search" type="search" class="search-input" placeholder="Search facilities by name, area, or category..." value="${esc(state.facilityQuery)}">
              </div>
              <select id="admin-facility-filter" class="select-control" aria-label="Filter facilities by status">
                <option value="All" ${state.facilityFilter === 'All' ? 'selected' : ''}>All statuses</option>
                <option value="Verified" ${state.facilityFilter === 'Verified' ? 'selected' : ''}>Verified</option>
                <option value="Unverified" ${state.facilityFilter === 'Unverified' ? 'selected' : ''}>Unverified</option>
                <option value="Reported" ${state.facilityFilter === 'Reported' ? 'selected' : ''}>Reported</option>
                <option value="Closed" ${state.facilityFilter === 'Closed' ? 'selected' : ''}>Closed</option>
              </select>
            </div>

            <table class="data-table">
              <thead>
                <tr>
                  <th>Facility Name</th>
                  <th>Area</th>
                  <th>Category</th>
                  <th>Availability</th>
                  <th>Verification</th>
                  <th>Last Checked</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="admin-facilities-tbody">
                ${renderFacilityRows(facilities)}
              </tbody>
            </table>
          </div>

          <div class="card">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px;">
              <h2 class="card-title" style="margin-bottom:0;">Complaint Management (${reports.length})</h2>
              <select id="admin-complaint-filter" class="select-control" aria-label="Filter complaints by status">
                <option value="All" ${state.complaintFilter === 'All' ? 'selected' : ''}>All complaint statuses</option>
                <option value="Pending" ${state.complaintFilter === 'Pending' ? 'selected' : ''}>Pending</option>
                <option value="Reviewed" ${state.complaintFilter === 'Reviewed' ? 'selected' : ''}>Reviewed</option>
                <option value="Resolved" ${state.complaintFilter === 'Resolved' ? 'selected' : ''}>Resolved</option>
              </select>
            </div>

            <table class="data-table">
              <thead>
                <tr>
                  <th>Report ID</th>
                  <th>Facility</th>
                  <th>Issue Category</th>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="admin-complaints-tbody">
                ${renderComplaintRows(reports)}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;

    bindEvents();
  }

  function syncPartnerStatus(facilityId, newStatus) {
    const partners = TS.StorageService.getPartners();
    let changed = false;
    partners.forEach(p => {
      if (p.facilityId === facilityId) {
        p.listingStatus = newStatus;
        changed = true;
      }
    });
    if (changed) TS.StorageService.savePartners(partners);
  }

  function openStatusModal(facilityId) {
    const facilities = TS.StorageService.getFacilities();
    const facility = facilities.find(f => f.id === facilityId);
    if (!facility) return;
    const esc = TS.Utils.escapeHTML;

    const bodyHTML = `
      <div class="alert-banner alert-warning" style="margin-bottom:12px;">
        <div><strong>Demo Notice:</strong> Updating these fields modifies simulated browser data only; no field inspection has occurred.</div>
      </div>
      <form id="admin-status-form" class="form-grid">
        <div class="form-group">
          <label for="adm-avail" class="form-label">Availability</label>
          <select id="adm-avail" class="form-control">
            <option value="Open" ${facility.availability === 'Open' ? 'selected' : ''}>Open</option>
            <option value="Closed" ${facility.availability === 'Closed' ? 'selected' : ''}>Closed</option>
            <option value="Unknown" ${facility.availability === 'Unknown' ? 'selected' : ''}>Unknown</option>
          </select>
        </div>
        <div class="form-group">
          <label for="adm-verif" class="form-label">Verification Status</label>
          <select id="adm-verif" class="form-control">
            <option value="Verified" ${facility.verificationStatus === 'Verified' ? 'selected' : ''}>Verified</option>
            <option value="Unverified" ${facility.verificationStatus === 'Unverified' ? 'selected' : ''}>Unverified</option>
            <option value="Reported" ${facility.verificationStatus === 'Reported' ? 'selected' : ''}>Reported</option>
          </select>
        </div>
        <div class="form-group">
          <label for="adm-water" class="form-label">Water Availability</label>
          <select id="adm-water" class="form-control">
            <option value="Available" ${facility.waterStatus === 'Available' ? 'selected' : ''}>Available</option>
            <option value="Unavailable" ${facility.waterStatus === 'Unavailable' ? 'selected' : ''}>Unavailable</option>
            <option value="Unknown" ${facility.waterStatus === 'Unknown' ? 'selected' : ''}>Unknown</option>
          </select>
        </div>
        <div class="form-group">
          <label for="adm-clean" class="form-label">Cleanliness Condition</label>
          <select id="adm-clean" class="form-control">
            <option value="Good" ${facility.cleanliness === 'Good' ? 'selected' : ''}>Good</option>
            <option value="Average" ${facility.cleanliness === 'Average' ? 'selected' : ''}>Average</option>
            <option value="Poor" ${facility.cleanliness === 'Poor' ? 'selected' : ''}>Poor</option>
            <option value="Unknown" ${facility.cleanliness === 'Unknown' ? 'selected' : ''}>Unknown</option>
          </select>
        </div>
      </form>
    `;

    TS.App.openModal({
      title: `Update Status: ${facility.name}`,
      bodyHTML,
      confirmText: 'Save Demo Update',
      onConfirm: () => {
        facility.availability = document.getElementById('adm-avail').value;
        facility.verificationStatus = document.getElementById('adm-verif').value;
        facility.waterStatus = document.getElementById('adm-water').value;
        facility.cleanliness = document.getElementById('adm-clean').value;
        facility.lastChecked = TS.Utils.todayISO();

        if (facility.partnerReviewStatus) {
          facility.partnerReviewStatus = facility.verificationStatus === 'Verified' ? 'Verified' : 'Pending review';
          syncPartnerStatus(facility.id, facility.partnerReviewStatus);
        }

        TS.StorageService.saveFacilities(facilities);
        render(document.getElementById('app-view'));
        TS.App.showToast(`Demo status updated for ${facility.name}.`);
        return true;
      }
    });
  }

  function bindEvents() {
    const searchInput = document.getElementById('admin-facility-search');
    const facFilter = document.getElementById('admin-facility-filter');
    const compFilter = document.getElementById('admin-complaint-filter');
    const resetBtn = document.getElementById('admin-reset-btn');

    if (searchInput) {
      searchInput.addEventListener('input', e => {
        state.facilityQuery = e.target.value;
        const tbody = document.getElementById('admin-facilities-tbody');
        if (tbody) tbody.innerHTML = renderFacilityRows(TS.StorageService.getFacilities());
      });
    }

    if (facFilter) {
      facFilter.addEventListener('change', e => {
        state.facilityFilter = e.target.value;
        const tbody = document.getElementById('admin-facilities-tbody');
        if (tbody) tbody.innerHTML = renderFacilityRows(TS.StorageService.getFacilities());
      });
    }

    if (compFilter) {
      compFilter.addEventListener('change', e => {
        state.complaintFilter = e.target.value;
        const tbody = document.getElementById('admin-complaints-tbody');
        if (tbody) tbody.innerHTML = renderComplaintRows(TS.StorageService.getReports());
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => TS.App.promptResetDemoData());
    }

    // Event delegation scoped to the rendered Admin section so switching views leaves zero stale listeners
    const adminSection = document.querySelector('#app-view > .page-section');
    if (adminSection) {
      adminSection.addEventListener('click', e => {
        const editBtn = e.target.closest('[data-admin-edit]');
        if (editBtn) {
          openStatusModal(editBtn.getAttribute('data-admin-edit'));
          return;
        }

        const actionBtn = e.target.closest('[data-admin-action]');
        if (actionBtn) {
          const action = actionBtn.getAttribute('data-admin-action');
          const id = actionBtn.getAttribute('data-id');
          const facilities = TS.StorageService.getFacilities();
          const facility = facilities.find(f => f.id === id);
          if (!facility) return;

          if (action === 'verify') {
            facility.verificationStatus = 'Verified';
            facility.lastChecked = TS.Utils.todayISO();
            if (facility.partnerReviewStatus) {
              facility.partnerReviewStatus = 'Verified';
              syncPartnerStatus(facility.id, 'Verified');
            }
            TS.App.showToast(`Demo data updated: ${facility.name} marked Verified (no real-world inspection performed).`);
          } else if (action === 'unverify') {
            facility.verificationStatus = 'Unverified';
            if (facility.partnerReviewStatus) {
              facility.partnerReviewStatus = 'Pending review';
              syncPartnerStatus(facility.id, 'Pending review');
            }
            TS.App.showToast(`Demo data updated: ${facility.name} marked Unverified.`);
          } else if (action === 'close') {
            facility.availability = 'Closed';
            facility.lastChecked = TS.Utils.todayISO();
            TS.App.showToast(`Demo data updated: ${facility.name} marked Closed.`);
          } else if (action === 'open') {
            facility.availability = 'Open';
            facility.lastChecked = TS.Utils.todayISO();
            TS.App.showToast(`Demo data updated: ${facility.name} reopened in demo data.`);
          }

          TS.StorageService.saveFacilities(facilities);
          render(document.getElementById('app-view'));
          return;
        }

        const reportBtn = e.target.closest('[data-report-status]');
        if (reportBtn) {
          const newStatus = reportBtn.getAttribute('data-report-status');
          const reportId = reportBtn.getAttribute('data-id');
          const reports = TS.StorageService.getReports();
          const report = reports.find(r => r.id === reportId);
          if (!report) return;

          report.status = newStatus;
          TS.StorageService.saveReports(reports);
          render(document.getElementById('app-view'));
          TS.App.showToast(`Report ${reportId} marked as ${newStatus}.`);
        }
      });
    }
  }

  TS.AdminModule = {
    render
  };
})(window.ToiletSure);
