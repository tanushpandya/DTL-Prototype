/**
 * ToiletSure 2.0 — Module 5: Tabbed Admin Dashboard
 * Protected by Supabase Auth + PostgreSQL RLS in live mode,
 * or explicitly marked Restricted Demonstration Mode when Supabase is unconfigured.
 */

import { DataService } from '../services/dataService.js';
import { Icons, Utils } from '../services/sampleData.js';
import { badgeAvailability, badgeVerification } from './workerView.js';

const state = {
  activeTab: 'overview', // 'overview' | 'facilities' | 'complaints' | 'reviews' | 'partners'
  facilityQuery: '',
  data: null
};

export async function renderAdminView(container) {
  const esc = Utils.escapeHTML;
  const modeInfo = DataService.getModeInfo();

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="loading-panel">Checking admin access...</div>
      </div>
    </section>
  `;

  try {
    const session = await DataService.getAdminSession();
    if (!session.isAdmin) {
      renderAdminAuthGate(container, modeInfo, session);
      return;
    }

    state.data = await DataService.fetchAdminDashboardData();
    renderDashboardShell(container, modeInfo, session);
  } catch (err) {
    container.innerHTML = `
      <section class="page-section">
        <div class="container">
          <div class="alert-banner alert-error" role="alert">
            ${Icons.alertTriangle(18)}
            <div><strong>Admin load error:</strong> ${esc(err.message)}</div>
          </div>
          <a href="#home" class="btn btn-secondary">Back to Finder</a>
        </div>
      </section>
    `;
  }
}

function renderAdminAuthGate(container, modeInfo, session) {
  const esc = Utils.escapeHTML;

  if (modeInfo.isLiveDatabase) {
    container.innerHTML = `
      <section class="page-section">
        <div class="container" style="max-width: 480px;">
          <div class="card">
            <h1 style="font-size:1.35rem; margin-bottom:6px;">${Icons.lock(18)} Administrator Sign In</h1>
            <p class="field-hint" style="margin-bottom:16px;">
              Restricted access for authorised ToiletSure administrators and moderators.
            </p>
            ${
              session.error
                ? `<div class="alert-banner alert-error">${esc(session.error)}</div>`
                : ''
            }
            <div id="admin-auth-error"></div>
            <form id="admin-login-form" class="form-grid">
              <div class="form-group">
                <label for="adm-email" class="form-label">Admin Email</label>
                <input id="adm-email" type="email" class="form-control" required autocomplete="email">
              </div>
              <div class="form-group">
                <label for="adm-pass" class="form-label">Password</label>
                <input id="adm-pass" type="password" class="form-control" required autocomplete="current-password">
              </div>
              <button type="submit" class="btn btn-forest" id="adm-login-btn">Sign In</button>
            </form>
          </div>
        </div>
      </section>
    `;

    document.getElementById('admin-login-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = document.getElementById('adm-login-btn');
      const errBox = document.getElementById('admin-auth-error');
      if (btn) btn.disabled = true;
      if (errBox) errBox.innerHTML = '';

      try {
        await DataService.signInAdmin(
          document.getElementById('adm-email').value.trim(),
          document.getElementById('adm-pass').value
        );
        renderAdminView(container);
      } catch (err) {
        if (errBox) errBox.innerHTML = `<div class="alert-banner alert-error">${esc(err.message)}</div>`;
      } finally {
        if (btn) btn.disabled = false;
      }
    });
    return;
  }

  // Offline / Local fallback notice when service backend is unconfigured
  container.innerHTML = `
    <section class="page-section">
      <div class="container" style="max-width: 540px;">
        <div class="card">
          <h1 style="font-size:1.35rem; margin-bottom:8px;">${Icons.lock(18)} Administrator Sign In</h1>
          <div class="alert-banner alert-warning">
            ${Icons.alertTriangle(17)}
            <div>
              <strong>Live authentication service unavailable.</strong> Local management controls are available in offline mode only.
            </div>
          </div>
          <div class="action-btn-group">
            <button type="button" class="btn btn-forest" id="enter-demo-admin-btn">Continue to Local Management</button>
            <a href="#home" class="btn btn-secondary">Back to Toilet Finder</a>
          </div>
        </div>
      </div>
    </section>
  `;

  document.getElementById('enter-demo-admin-btn')?.addEventListener('click', () => {
    DataService.enterDemoAdmin();
    renderAdminView(container);
  });
}

function renderDashboardShell(container, modeInfo, session) {
  const esc = Utils.escapeHTML;
  const { facilities, complaints, reviews, partners, feedback = [] } = state.data;

  const pendingComplaints = complaints.filter(c => c.complaint_status === 'Pending').length;
  const pendingReviews = reviews.filter(r => r.moderation_status === 'Pending').length;
  const pendingPartners = partners.filter(p => p.registration_status === 'Pending').length;
  const flaggedCount = facilities.filter(f => f.repeated_complaint_warning).length;

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="page-header-bar">
          <div>
            <h1>Manage Facilities &amp; Moderation</h1>
            <p class="page-intro">
              Signed in as <strong>${esc(session.email || 'Administrator')}</strong>
              ${flaggedCount > 0 ? `&bull; <span class="badge badge-error">${flaggedCount} repeated-complaint alert(s)</span>` : ''}
            </p>
          </div>
          <div class="action-btn-group">
            <a href="#home" class="btn btn-secondary btn-sm">Public Directory</a>
            <button type="button" class="btn btn-secondary btn-sm" id="adm-signout-btn">Sign Out</button>
          </div>
        </div>

        <div class="admin-tabs" role="tablist" aria-label="Admin sections">
          <button type="button" class="admin-tab-btn ${state.activeTab === 'overview' ? 'is-active' : ''}" data-tab="overview">Overview</button>
          <button type="button" class="admin-tab-btn ${state.activeTab === 'facilities' ? 'is-active' : ''}" data-tab="facilities">Facilities (${facilities.length})</button>
          <button type="button" class="admin-tab-btn ${state.activeTab === 'complaints' ? 'is-active' : ''}" data-tab="complaints">Complaints (${pendingComplaints} pending)</button>
          <button type="button" class="admin-tab-btn ${state.activeTab === 'reviews' ? 'is-active' : ''}" data-tab="reviews">Reviews (${pendingReviews} pending)</button>
          <button type="button" class="admin-tab-btn ${state.activeTab === 'partners' ? 'is-active' : ''}" data-tab="partners">Partners (${pendingPartners} pending)</button>
          <button type="button" class="admin-tab-btn ${state.activeTab === 'feedback' ? 'is-active' : ''}" data-tab="feedback">Site Feedback (${feedback.length})</button>
        </div>

        <div id="admin-tab-content"></div>
      </div>
    </section>
  `;

  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.getAttribute('data-tab');
      renderDashboardShell(container, modeInfo, session);
    });
  });

  document.getElementById('adm-signout-btn')?.addEventListener('click', async () => {
    await DataService.signOutAdmin();
    renderAdminView(container);
  });

  const tabBody = document.getElementById('admin-tab-content');
  if (!tabBody) return;

  if (state.activeTab === 'overview') renderOverviewTab(tabBody, container);
  else if (state.activeTab === 'facilities') renderFacilitiesTab(tabBody, container);
  else if (state.activeTab === 'complaints') renderComplaintsTab(tabBody, container);
  else if (state.activeTab === 'reviews') renderReviewsTab(tabBody, container);
  else if (state.activeTab === 'partners') renderPartnersTab(tabBody, container);
  else if (state.activeTab === 'feedback') renderFeedbackTab(tabBody, container);
}

function renderOverviewTab(tabEl, rootContainer) {
  const esc = Utils.escapeHTML;
  const { facilities, complaints, reviews, partners } = state.data;
  const verified = facilities.filter(f => f.verification_status === 'Verified').length;
  const flagged = facilities.filter(f => f.repeated_complaint_warning);
  const pendingComplaints = complaints.filter(c => c.complaint_status === 'Pending').length;
  const pendingReviews = reviews.filter(r => r.moderation_status === 'Pending').length;
  const pendingPartners = partners.filter(p => p.registration_status === 'Pending').length;

  tabEl.innerHTML = `
    ${
      flagged.length > 0
        ? `<div class="alert-banner alert-error" role="alert">
             ${Icons.alertTriangle(18)}
             <div>
               <strong>Repeated-Complaint Alert:</strong> ${flagged.map(f => esc(f.name)).join(', ')} received multiple reports within 24 hours and require investigation.
             </div>
           </div>`
        : ''
    }

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Total Facilities</div>
        <div class="kpi-value">${facilities.length}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Verified Facilities</div>
        <div class="kpi-value">${verified}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Pending Complaints</div>
        <div class="kpi-value">${pendingComplaints}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Pending Reviews</div>
        <div class="kpi-value">${pendingReviews}</div>
      </div>
    </div>

    <div class="card">
      <h2 class="card-title">Pending Moderation Queue</h2>
      <p class="field-hint" style="margin-bottom:12px;">Jump directly to items awaiting administrative action:</p>
      <div class="action-btn-group">
        <button type="button" class="btn btn-secondary btn-sm" data-jump="facilities">Flagged Facilities (${flagged.length})</button>
        <button type="button" class="btn btn-secondary btn-sm" data-jump="reviews">Moderate Reviews (${pendingReviews})</button>
        <button type="button" class="btn btn-secondary btn-sm" data-jump="complaints">Review Complaints (${pendingComplaints})</button>
        <button type="button" class="btn btn-secondary btn-sm" data-jump="partners">Review Partner Apps (${pendingPartners})</button>
      </div>
    </div>
  `;

  tabEl.querySelectorAll('[data-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.getAttribute('data-jump');
      renderAdminView(rootContainer);
    });
  });
}

function renderFacilitiesTab(tabEl, rootContainer) {
  const esc = Utils.escapeHTML;
  const { facilities } = state.data;
  const q = state.facilityQuery.trim().toLowerCase();
  const filtered = facilities.filter(f =>
    !q ? true : `${f.name} ${f.area} ${f.category}`.toLowerCase().includes(q)
  );

  tabEl.innerHTML = `
    <div class="card">
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:10px; margin-bottom:14px;">
        <h2 class="card-title" style="margin-bottom:0;">Manage Facilities (${filtered.length})</h2>
        <input id="adm-fac-search" type="search" class="form-control" style="max-width:280px;" placeholder="Search facilities..." value="${esc(state.facilityQuery)}">
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>Facility</th>
            <th>Area</th>
            <th>Availability</th>
            <th>Verification</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${filtered
            .map(
              f => `
            <tr>
              <td data-label="Facility">
                <strong>${esc(f.name)}</strong>
                <div class="field-hint">${esc(f.category)} &bull; Water: ${esc(f.water_available)}</div>
                ${f.repeated_complaint_warning ? `<span class="badge badge-error" style="margin-top:4px;">Multiple reports (24h: ${Number(f.recent_complaint_count || 0)})</span>` : ''}
              </td>
              <td data-label="Area">${esc(f.area)}</td>
              <td data-label="Availability">${badgeAvailability(f.availability_status)}</td>
              <td data-label="Verification">${badgeVerification(f.verification_status)}</td>
              <td data-label="Actions">
                <div class="action-btn-group">
                  <a href="#details/${encodeURIComponent(f.id)}" class="btn btn-secondary btn-sm">View</a>
                  ${
                    f.repeated_complaint_warning
                      ? `<button type="button" class="btn btn-primary btn-sm" data-fac-clear-warn="${esc(f.id)}">Clear Warning &amp; Verify</button>`
                      : `<button type="button" class="btn btn-primary btn-sm" data-fac-verify="${esc(f.id)}">Verify</button>`
                  }
                  <button type="button" class="btn btn-secondary btn-sm" data-fac-toggle="${esc(f.id)}" data-next="${f.availability_status === 'Open' ? 'Closed' : 'Open'}">
                    ${f.availability_status === 'Open' ? 'Mark Closed' : 'Mark Open'}
                  </button>
                </div>
              </td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById('adm-fac-search')?.addEventListener('input', e => {
    state.facilityQuery = e.target.value;
    renderFacilitiesTab(tabEl, rootContainer);
  });

  tabEl.querySelectorAll('[data-fac-verify]').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await DataService.updateFacility(btn.getAttribute('data-fac-verify'), {
          verification_status: 'Verified'
        });
        window.ToiletSureApp.showToast('Facility marked Verified.');
        renderAdminView(rootContainer);
      } catch (err) {
        window.ToiletSureApp.showToast(err.message, true);
        btn.disabled = false;
      }
    });
  });

  tabEl.querySelectorAll('[data-fac-clear-warn]').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await DataService.clearRepeatedComplaintWarning(btn.getAttribute('data-fac-clear-warn'));
        window.ToiletSureApp.showToast('Repeated-complaint warning cleared and facility verified.');
        renderAdminView(rootContainer);
      } catch (err) {
        window.ToiletSureApp.showToast(err.message, true);
        btn.disabled = false;
      }
    });
  });

  tabEl.querySelectorAll('[data-fac-toggle]').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      const next = btn.getAttribute('data-next');
      try {
        await DataService.updateFacility(btn.getAttribute('data-fac-toggle'), {
          availability_status: next
        });
        window.ToiletSureApp.showToast(`Availability updated to ${next}.`);
        renderAdminView(rootContainer);
      } catch (err) {
        window.ToiletSureApp.showToast(err.message, true);
        btn.disabled = false;
      }
    });
  });
}

function renderComplaintsTab(tabEl, rootContainer) {
  const esc = Utils.escapeHTML;
  const { complaints } = state.data;

  tabEl.innerHTML = `
    <div class="card">
      <h2 class="card-title">Complaints (${complaints.length})</h2>
      ${
        complaints.length === 0
          ? '<p class="field-hint" style="margin-bottom:0;">No complaints submitted.</p>'
          : `<table class="data-table">
              <thead>
                <tr>
                  <th>Facility</th>
                  <th>Issue</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${complaints
                  .map(
                    c => `
                  <tr>
                    <td data-label="Facility"><strong>${esc(c.facility_name)}</strong><div class="field-hint">${esc(Utils.formatDate(c.created_at))}</div></td>
                    <td data-label="Issue">${esc(c.issue_category)}</td>
                    <td data-label="Description">${esc(c.description || '—')}</td>
                    <td data-label="Status"><span class="badge ${c.complaint_status === 'Resolved' ? 'badge-success' : c.complaint_status === 'Reviewed' ? 'badge-warning' : 'badge-error'}">${esc(c.complaint_status)}</span></td>
                    <td data-label="Actions">
                      <div class="action-btn-group">
                        ${c.complaint_status !== 'Reviewed' ? `<button type="button" class="btn btn-secondary btn-sm" data-cmp-id="${esc(c.id)}" data-cmp-status="Reviewed">Mark Reviewed</button>` : ''}
                        ${c.complaint_status !== 'Resolved' ? `<button type="button" class="btn btn-primary btn-sm" data-cmp-id="${esc(c.id)}" data-cmp-status="Resolved">Resolve</button>` : ''}
                        ${c.complaint_status !== 'Pending' ? `<button type="button" class="btn btn-danger-outline btn-sm" data-cmp-id="${esc(c.id)}" data-cmp-status="Pending">Reopen</button>` : ''}
                      </div>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>`
      }
    </div>
  `;

  tabEl.querySelectorAll('[data-cmp-id]').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      const status = btn.getAttribute('data-cmp-status');
      try {
        await DataService.updateComplaintStatus(btn.getAttribute('data-cmp-id'), status);
        window.ToiletSureApp.showToast(`Complaint marked ${status}.`);
        renderAdminView(rootContainer);
      } catch (err) {
        window.ToiletSureApp.showToast(err.message, true);
        btn.disabled = false;
      }
    });
  });
}

function renderReviewsTab(tabEl, rootContainer) {
  const esc = Utils.escapeHTML;
  const { reviews } = state.data;

  tabEl.innerHTML = `
    <div class="card">
      <h2 class="card-title">Review Moderation (${reviews.length})</h2>
      ${
        reviews.length === 0
          ? '<p class="field-hint" style="margin-bottom:0;">No user reviews submitted yet.</p>'
          : `<table class="data-table">
              <thead>
                <tr>
                  <th>Facility</th>
                  <th>Rating &amp; Review</th>
                  <th>Author</th>
                  <th>Moderation</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${reviews
                  .map(
                    r => `
                  <tr>
                    <td data-label="Facility"><strong>${esc(r.facility_name)}</strong><div class="field-hint">${esc(Utils.formatDate(r.created_at))}</div></td>
                    <td data-label="Review">
                      <span class="stars-inline">${Utils.renderStarsText(r.rating)}</span> <strong>${r.rating}/5</strong>
                      ${r.review_title ? `<div><strong>${esc(r.review_title)}</strong></div>` : ''}
                      ${r.review_text ? `<div class="field-hint">${esc(r.review_text)}</div>` : ''}
                    </td>
                    <td data-label="Author">${esc(r.display_name || 'Anonymous Worker')}</td>
                    <td data-label="Status"><span class="badge ${r.moderation_status === 'Approved' ? 'badge-success' : r.moderation_status === 'Rejected' ? 'badge-error' : 'badge-warning'}">${esc(r.moderation_status)}</span></td>
                    <td data-label="Actions">
                      <div class="action-btn-group">
                        ${r.moderation_status !== 'Approved' ? `<button type="button" class="btn btn-primary btn-sm" data-rev-mod="${esc(r.id)}" data-rev-status="Approved">Approve</button>` : ''}
                        ${r.moderation_status !== 'Rejected' ? `<button type="button" class="btn btn-secondary btn-sm" data-rev-mod="${esc(r.id)}" data-rev-status="Rejected">Reject</button>` : ''}
                        <button type="button" class="btn btn-danger-outline btn-sm" data-rev-del="${esc(r.id)}">Remove</button>
                      </div>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>`
      }
    </div>
  `;

  tabEl.querySelectorAll('[data-rev-mod]').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      const status = btn.getAttribute('data-rev-status');
      try {
        await DataService.moderateReview(btn.getAttribute('data-rev-mod'), status);
        window.ToiletSureApp.showToast(`Review ${status}.`);
        renderAdminView(rootContainer);
      } catch (err) {
        window.ToiletSureApp.showToast(err.message, true);
        btn.disabled = false;
      }
    });
  });

  tabEl.querySelectorAll('[data-rev-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await DataService.deleteReview(btn.getAttribute('data-rev-del'));
        window.ToiletSureApp.showToast('Review removed.');
        renderAdminView(rootContainer);
      } catch (err) {
        window.ToiletSureApp.showToast(err.message, true);
        btn.disabled = false;
      }
    });
  });
}

function renderPartnersTab(tabEl, rootContainer) {
  const esc = Utils.escapeHTML;
  const { partners } = state.data;

  tabEl.innerHTML = `
    <div class="card">
      <h2 class="card-title">Partner Registrations (${partners.length})</h2>
      ${
        partners.length === 0
          ? '<p class="field-hint" style="margin-bottom:0;">No partner applications submitted yet.</p>'
          : `<table class="data-table">
              <thead>
                <tr>
                  <th>Business</th>
                  <th>Area &amp; Hours</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${partners
                  .map(
                    p => `
                  <tr>
                    <td data-label="Business"><strong>${esc(p.business_name)}</strong><div class="field-hint">${esc(p.business_category)}</div></td>
                    <td data-label="Area">${esc(p.area)}<div class="field-hint">${esc(p.opening_hours)}</div></td>
                    <td data-label="Contact">${esc(p.contact_person)}<div class="field-hint">${esc(p.contact_information)}</div></td>
                    <td data-label="Status"><span class="badge ${p.registration_status === 'Approved' ? 'badge-success' : p.registration_status === 'Rejected' ? 'badge-error' : 'badge-warning'}">${esc(p.registration_status)}</span></td>
                    <td data-label="Actions">
                      <div class="action-btn-group">
                        ${p.registration_status === 'Pending' ? `<button type="button" class="btn btn-primary btn-sm" data-prt-id="${esc(p.id)}" data-prt-dec="Approved">Approve</button>` : ''}
                        ${p.registration_status === 'Pending' ? `<button type="button" class="btn btn-danger-outline btn-sm" data-prt-id="${esc(p.id)}" data-prt-dec="Rejected">Reject</button>` : ''}
                        ${p.facility_id ? `<a href="#details/${encodeURIComponent(p.facility_id)}" class="btn btn-secondary btn-sm">View Listing</a>` : ''}
                      </div>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>`
      }
    </div>
  `;

  tabEl.querySelectorAll('[data-prt-id]').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      const decision = btn.getAttribute('data-prt-dec');
      try {
        await DataService.reviewPartnerRegistration(btn.getAttribute('data-prt-id'), decision);
        window.ToiletSureApp.showToast(`Partner application ${decision}.`);
        renderAdminView(rootContainer);
      } catch (err) {
        window.ToiletSureApp.showToast(err.message, true);
        btn.disabled = false;
      }
    });
  });
}

function renderFeedbackTab(tabEl, rootContainer) {
  const esc = Utils.escapeHTML;
  const feedback = state.data.feedback || [];

  tabEl.innerHTML = `
    <div class="card">
      <h2 class="card-title">Website Experience Feedback (${feedback.length})</h2>
      ${
        feedback.length === 0
          ? '<p class="field-hint" style="margin-bottom:0;">No website experience feedback submitted yet.</p>'
          : `<table class="data-table">
              <thead>
                <tr>
                  <th>Rating</th>
                  <th>Comment</th>
                  <th>Page</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${feedback
                  .map(
                    fb => `
                  <tr>
                    <td data-label="Rating"><span class="stars-inline">${Utils.renderStarsText(fb.rating)}</span> <strong>${fb.rating}/5</strong></td>
                    <td data-label="Comment">${esc(fb.comment || '—')}</td>
                    <td data-label="Page">${esc(fb.page_context || 'home')}</td>
                    <td data-label="Date">${esc(Utils.formatDate(fb.created_at))}</td>
                    <td data-label="Actions">
                      <button type="button" class="btn btn-danger-outline btn-sm" data-fb-del="${esc(fb.id)}">Remove</button>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>`
      }
    </div>
  `;

  tabEl.querySelectorAll('[data-fb-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        await DataService.deleteAppFeedback(btn.getAttribute('data-fb-del'));
        window.ToiletSureApp.showToast('Feedback removed.');
        renderAdminView(rootContainer);
      } catch (err) {
        window.ToiletSureApp.showToast(err.message, true);
        btn.disabled = false;
      }
    });
  });
}
