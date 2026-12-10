/**
 * ToiletSure 2.0 — Module 4: Business Partner Portal
 * Short registration form submitting with Pending status; admin approval required
 * before appearing as a verified public listing.
 */

import { DataService } from '../services/dataService.js';
import { BENGALURU_AREAS, Icons, Utils } from '../services/sampleData.js';

export function renderPartnerView(container) {
  const esc = Utils.escapeHTML;

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="page-header-bar">
          <div>
            <h1>Make your facility part of a more accessible city.</h1>
            <p class="page-intro">
              Bengaluru petrol pumps, restaurants, and commercial complexes can welcome outdoor workers with clear opening hours and access terms.
            </p>
          </div>
          <a href="#home" class="btn btn-secondary btn-sm">${Icons.arrowLeft(15)} Back to Finder</a>
        </div>

        <div id="partner-feedback-area"></div>

        <div class="split-page-grid">
          <div class="card">
            <h2 class="card-title">Submit Partner Facility Application</h2>
          <form id="partner-form" novalidate>
            <div class="form-grid form-grid-2">
              <div class="form-group is-full">
                <label for="pt-name" class="form-label">Business Name <span class="required-mark">*</span></label>
                <input id="pt-name" type="text" class="form-control" required placeholder="e.g. Sri Sai Fuel Point or Koramangala Darshini">
                <span class="field-error" id="err-pt-name"></span>
              </div>

              <div class="form-group">
                <label for="pt-person" class="form-label">Contact Person <span class="required-mark">*</span></label>
                <input id="pt-person" type="text" class="form-control" required placeholder="Owner or manager name">
                <span class="field-error" id="err-pt-person"></span>
              </div>

              <div class="form-group">
                <label for="pt-contact" class="form-label">Contact Phone / Email <span class="required-mark">*</span></label>
                <input id="pt-contact" type="text" class="form-control" required placeholder="+91 ... or email">
                <span class="field-error" id="err-pt-contact"></span>
              </div>

              <div class="form-group">
                <label for="pt-cat" class="form-label">Business Category <span class="required-mark">*</span></label>
                <select id="pt-cat" class="form-control" required>
                  <option value="">-- Select category --</option>
                  <option value="Petrol Pump Partner">Petrol Pump Partner</option>
                  <option value="Restaurant Partner">Restaurant Partner</option>
                  <option value="Commercial Establishment">Commercial Establishment</option>
                </select>
                <span class="field-error" id="err-pt-cat"></span>
              </div>

              <div class="form-group">
                <label for="pt-area" class="form-label">Area <span class="required-mark">*</span></label>
                <select id="pt-area" class="form-control" required>
                  <option value="">-- Select Bengaluru area --</option>
                  ${BENGALURU_AREAS.map(a => `<option value="${esc(a.name)}">${esc(a.name)}</option>`).join('')}
                </select>
                <span class="field-error" id="err-pt-area"></span>
              </div>

              <div class="form-group is-full">
                <label for="pt-address" class="form-label">Address <span class="required-mark">*</span></label>
                <input id="pt-address" type="text" class="form-control" required placeholder="Street and landmark">
                <span class="field-error" id="err-pt-address"></span>
              </div>

              <div class="form-group">
                <label for="pt-hours" class="form-label">Opening Hours <span class="required-mark">*</span></label>
                <input id="pt-hours" type="text" class="form-control" required placeholder="e.g. 07:00 AM – 10:00 PM">
                <span class="field-error" id="err-pt-hours"></span>
              </div>

              <div class="form-group">
                <label for="pt-water" class="form-label">Water Availability</label>
                <select id="pt-water" class="form-control">
                  <option value="Available">Available</option>
                  <option value="Unavailable">Unavailable</option>
                  <option value="Unknown">Unknown</option>
                </select>
              </div>

              <div class="form-group">
                <label for="pt-clean" class="form-label">Cleanliness</label>
                <select id="pt-clean" class="form-control">
                  <option value="Good">Good</option>
                  <option value="Average">Average</option>
                  <option value="Poor">Poor</option>
                </select>
              </div>

              <div class="form-group">
                <label for="pt-womens" class="form-label">Women's Facilities</label>
                <select id="pt-womens" class="form-control">
                  <option value="Available">Available</option>
                  <option value="Unavailable">Unavailable</option>
                  <option value="Unknown">Unknown</option>
                </select>
              </div>

              <div class="form-group is-full">
                <label for="pt-access" class="form-label">Accessibility Information</label>
                <select id="pt-access" class="form-control">
                  <option value="Accessible">Accessible (Step-free entry)</option>
                  <option value="Partial">Partial (Low step)</option>
                  <option value="Not Accessible">Not Accessible</option>
                  <option value="Unknown">Unknown</option>
                </select>
              </div>

              <div class="form-group is-full">
                <label for="pt-conditions" class="form-label">Access Conditions <span class="required-mark">*</span></label>
                <input id="pt-conditions" type="text" class="form-control" required placeholder="e.g. Free for outdoor workers; ask counter staff">
                <span class="field-error" id="err-pt-conditions"></span>
              </div>

              <div class="form-group is-full">
                <button type="submit" class="btn btn-primary" id="pt-submit-btn">Submit Application</button>
              </div>
            </div>
          </form>
        </div>

          <aside class="card-subtle">
            <h2 class="card-title">${Icons.building(16)} Approval Process</h2>
            <div style="display:flex; flex-direction:column; gap:10px; font-size:0.86rem; color:var(--color-text-muted);">
              <div><strong style="color:var(--color-text);">Pending:</strong> All new applications start as Pending until reviewed.</div>
              <div><strong style="color:var(--color-text);">Approved:</strong> Verified listings appear publicly with your chosen access conditions and opening hours.</div>
              <div><strong style="color:var(--color-text);">Rejected:</strong> Incomplete or ineligible applications are not published.</div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  `;

  let submitting = false;
  const form = document.getElementById('partner-form');
  form?.addEventListener('submit', async e => {
    e.preventDefault();
    if (submitting) return;

    const checks = [
      ['pt-name', 'err-pt-name', 'Business name is required.'],
      ['pt-person', 'err-pt-person', 'Contact person is required.'],
      ['pt-contact', 'err-pt-contact', 'Contact info is required.'],
      ['pt-cat', 'err-pt-cat', 'Category is required.'],
      ['pt-area', 'err-pt-area', 'Area is required.'],
      ['pt-address', 'err-pt-address', 'Address is required.'],
      ['pt-hours', 'err-pt-hours', 'Opening hours are required.'],
      ['pt-conditions', 'err-pt-conditions', 'Access conditions are required.']
    ];

    let valid = true;
    checks.forEach(([id, errId, msg]) => {
      const el = document.getElementById(id);
      const err = document.getElementById(errId);
      if (err) err.textContent = '';
      el?.classList.remove('is-invalid');
      if (!el?.value.trim()) {
        valid = false;
        if (err) err.textContent = msg;
        el?.classList.add('is-invalid');
      }
    });
    if (!valid) return;

    const btn = document.getElementById('pt-submit-btn');
    submitting = true;
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Submitting...';
    }

    try {
      const created = await DataService.submitPartnerRegistration({
        business_name: document.getElementById('pt-name').value,
        contact_person: document.getElementById('pt-person').value,
        contact_information: document.getElementById('pt-contact').value,
        business_category: document.getElementById('pt-cat').value,
        area: document.getElementById('pt-area').value,
        address: document.getElementById('pt-address').value,
        opening_hours: document.getElementById('pt-hours').value,
        water_available: document.getElementById('pt-water').value,
        cleanliness_status: document.getElementById('pt-clean').value,
        womens_facility: document.getElementById('pt-womens').value,
        accessibility_information: document.getElementById('pt-access').value,
        access_conditions: document.getElementById('pt-conditions').value
      });

      const feedback = document.getElementById('partner-feedback-area');
      if (feedback) {
        feedback.innerHTML = `
          <div class="alert-banner alert-success" role="status">
            ${Icons.checkCircle(18)}
            <div>
              <strong>Partner registration submitted!</strong>
              <div>Application ID: <strong>${esc(created.id)}</strong> &bull; Current Status: <strong>${esc(created.registration_status)}</strong>.</div>
              <div>An administrator will review this submission before it appears as a verified listing.</div>
            </div>
          </div>
        `;
      }
      form.reset();
      window.ToiletSureApp.showToast('Partner application submitted (Pending).');
    } catch (err) {
      const feedback = document.getElementById('partner-feedback-area');
      if (feedback) {
        feedback.innerHTML = `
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
        btn.textContent = 'Submit Application';
      }
    }
  });
}
