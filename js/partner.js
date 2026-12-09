/**
 * ToiletSure - Module 4: Business Partner Portal
 * Simulated partner onboarding, status tracking (Registered -> Pending review -> Verified),
 * facility detail editing, and quick availability updates persisted in LocalStorage.
 */

window.ToiletSure = window.ToiletSure || {};

(function (TS) {
  'use strict';

  function generateIds(partners, facilities) {
    const pNum = String(partners.length + 1).padStart(3, '0');
    const fNum = String(facilities.length + 1).padStart(2, '0');
    return {
      partnerId: `PRT-2026-${pNum}`,
      facilityId: `TS-F${fNum}`
    };
  }

  function getPartnerStatusBadge(status) {
    if (status === 'Verified') return '<span class="badge badge-success">Verified</span>';
    if (status === 'Pending review') return '<span class="badge badge-warning">Pending review</span>';
    return '<span class="badge badge-neutral">Registered</span>';
  }

  function render(container) {
    const esc = TS.Utils.escapeHTML;
    const I = TS.Icons;
    const partners = TS.StorageService.getPartners();
    const facilities = TS.StorageService.getFacilities();

    container.innerHTML = `
      <section class="page-section">
        <div class="container">
          <div class="page-header-bar">
            <div>
              <h1>Make your facility part of a more accessible city.</h1>
              <p class="page-intro">
                Petrol pumps, restaurants, and commercial complexes along Bengaluru's busy corridors can reduce uncertainty for outdoor workers simply by sharing clear toilet access hours and conditions.
              </p>
            </div>
            <a href="#finder" class="btn btn-secondary">${I.arrowLeft(16)} View Worker Finder</a>
          </div>

          <div class="alert-banner alert-info">
            ${I.building(18)}
            <div>
              ${esc(TS.UI_STRINGS.en.partnerNotice)}
            </div>
          </div>

          <div class="workflow-steps" aria-label="Partner listing status progression">
            <div class="workflow-step">
              <strong>1. Registered</strong>
              Business submits facility details and access rules in the portal.
            </div>
            <div class="workflow-step">
              <strong>2. Pending review</strong>
              Listing is visible in prototype review; never auto-marked Verified.
            </div>
            <div class="workflow-step">
              <strong>3. Verified</strong>
              Confirmed by administrator demo review after verification check.
            </div>
          </div>

          <div id="partner-confirmation-area"></div>

          <div class="two-col-layout">
            <div class="card">
              <h2 class="card-title">${I.building(17)} Register a Partner Facility</h2>
              <form id="partner-register-form" novalidate>
                <div class="form-grid form-grid-2">
                  <div class="form-group is-full">
                    <label for="p-business-name" class="form-label">Business Name <span class="required-mark">*</span></label>
                    <input id="p-business-name" name="businessName" type="text" class="form-control" placeholder="e.g. Sri Lakshmi Darshini or Metro Fuel Point" required>
                    <span class="field-error" id="err-p-businessName"></span>
                  </div>

                  <div class="form-group">
                    <label for="p-contact-person" class="form-label">Contact Person's Name <span class="required-mark">*</span></label>
                    <input id="p-contact-person" name="contactPerson" type="text" class="form-control" placeholder="Manager or owner name" required>
                    <span class="field-error" id="err-p-contactPerson"></span>
                  </div>

                  <div class="form-group">
                    <label for="p-contact-info" class="form-label">Contact Information <span class="required-mark">*</span></label>
                    <input id="p-contact-info" name="contactInfo" type="text" class="form-control" placeholder="Phone or email (sample)" required>
                    <span class="field-error" id="err-p-contactInfo"></span>
                  </div>

                  <div class="form-group">
                    <label for="p-category" class="form-label">Business Category <span class="required-mark">*</span></label>
                    <select id="p-category" name="category" class="form-control" required>
                      <option value="">-- Select category --</option>
                      <option value="Petrol Pump Partner">Petrol Pump Partner</option>
                      <option value="Restaurant Partner">Restaurant Partner</option>
                      <option value="Commercial Establishment">Commercial Establishment</option>
                    </select>
                    <span class="field-error" id="err-p-category"></span>
                  </div>

                  <div class="form-group">
                    <label for="p-area" class="form-label">Bengaluru Area <span class="required-mark">*</span></label>
                    <select id="p-area" name="area" class="form-control" required>
                      <option value="">-- Select area --</option>
                      ${TS.BENGALURU_AREAS.map(a => `<option value="${esc(a.name)}">${esc(a.name)}</option>`).join('')}
                    </select>
                    <span class="field-error" id="err-p-area"></span>
                  </div>

                  <div class="form-group is-full">
                    <label for="p-address" class="form-label">Address / Landmark <span class="required-mark">*</span></label>
                    <input id="p-address" name="address" type="text" class="form-control" placeholder="Street, cross road, or landmark" required>
                    <span class="field-error" id="err-p-address"></span>
                  </div>

                  <div class="form-group">
                    <label for="p-hours" class="form-label">Opening Hours <span class="required-mark">*</span></label>
                    <input id="p-hours" name="openingHours" type="text" class="form-control" placeholder="e.g. 07:00 AM – 10:00 PM" required>
                    <span class="field-error" id="err-p-openingHours"></span>
                  </div>

                  <div class="form-group">
                    <label for="p-water" class="form-label">Water Availability <span class="required-mark">*</span></label>
                    <select id="p-water" name="waterStatus" class="form-control" required>
                      <option value="Available">Available</option>
                      <option value="Unavailable">Unavailable</option>
                      <option value="Unknown">Unknown</option>
                    </select>
                  </div>

                  <div class="form-group">
                    <label for="p-cleanliness" class="form-label">Cleanliness Condition <span class="required-mark">*</span></label>
                    <select id="p-cleanliness" name="cleanliness" class="form-control" required>
                      <option value="Good">Good</option>
                      <option value="Average">Average</option>
                      <option value="Poor">Poor</option>
                    </select>
                  </div>

                  <div class="form-group">
                    <label for="p-womens" class="form-label">Women's Facilities <span class="required-mark">*</span></label>
                    <select id="p-womens" name="womensFacility" class="form-control" required>
                      <option value="Available">Available</option>
                      <option value="Unavailable">Unavailable</option>
                      <option value="Unknown">Unknown</option>
                    </select>
                  </div>

                  <div class="form-group is-full">
                    <label for="p-accessibility" class="form-label">Accessibility Information <span class="required-mark">*</span></label>
                    <select id="p-accessibility" name="accessibility" class="form-control" required>
                      <option value="Accessible">Accessible (Step-free entry / wide doorway)</option>
                      <option value="Partial">Partial (Low step or standard width)</option>
                      <option value="Not Accessible">Not Accessible (Stairs only)</option>
                      <option value="Unknown">Unknown</option>
                    </select>
                  </div>

                  <div class="form-group is-full">
                    <label for="p-conditions" class="form-label">Access Conditions <span class="required-mark">*</span></label>
                    <input id="p-conditions" name="accessConditions" type="text" class="form-control" placeholder="e.g. Free for delivery & auto workers; collect key at counter" required>
                    <span class="field-error" id="err-p-accessConditions"></span>
                  </div>

                  <div class="form-group is-full" style="margin-top:4px;">
                    <button type="submit" class="btn btn-primary">Submit Partner Registration</button>
                  </div>
                </div>
              </form>
            </div>

            <div>
              <div class="card">
                <h2 class="card-title">${I.sliders(17)} Business Management View (<span id="partner-mgmt-count">${partners.length}</span>)</h2>
                <p class="field-hint" style="margin-bottom: 12px;">
                  Manage registered partner listings, update live availability, or edit facility details.
                </p>
                <div id="partner-management-list">
                  ${renderPartnerList(partners, facilities)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    bindRegistrationForm();
    bindManagementActions();
  }

  function renderPartnerList(partners, facilities) {
    const esc = TS.Utils.escapeHTML;
    const I = TS.Icons;
    if (!partners.length) {
      return '<p class="field-hint" style="margin-bottom:0;">No partner facilities registered yet.</p>';
    }

    return [...partners].reverse().map(p => {
      const linked = facilities.find(f => f.id === p.facilityId);
      const currentAvail = linked ? linked.availability : 'Open';
      const currentStatus = (linked && linked.partnerReviewStatus) || p.listingStatus || 'Pending review';

      return `
        <div class="partner-item" data-partner-id="${esc(p.id)}">
          <div class="partner-item-top">
            <div>
              <strong style="font-size:0.96rem;">${esc(p.businessName)}</strong>
              <div class="field-hint">${esc(p.id)} &bull; ${esc(p.area)} &bull; ${esc(p.category)}</div>
            </div>
            ${getPartnerStatusBadge(currentStatus)}
          </div>

          <div style="font-size:0.85rem; color: var(--color-charcoal); margin-bottom:6px;">
            <strong>Hours:</strong> ${esc(p.openingHours)} &bull;
            <strong>Water:</strong> ${esc(p.waterStatus)} &bull;
            <strong>Cleanliness:</strong> ${esc(p.cleanliness)}
          </div>
          <div class="field-hint">
            <strong>Access:</strong> ${esc(p.accessConditions)}<br>
            <strong>Contact:</strong> ${esc(p.contactPerson)} (${esc(p.contactInfo)})
          </div>

          <div class="partner-item-actions">
            <label for="avail-select-${esc(p.id)}" class="field-hint" style="font-weight:600;">Availability:</label>
            <select id="avail-select-${esc(p.id)}" class="select-control" style="min-height:36px; padding:4px 8px;" data-partner-avail="${esc(p.id)}">
              <option value="Open" ${currentAvail === 'Open' ? 'selected' : ''}>Open</option>
              <option value="Closed" ${currentAvail === 'Closed' ? 'selected' : ''}>Closed</option>
              <option value="Unknown" ${currentAvail === 'Unknown' ? 'selected' : ''}>Unknown</option>
            </select>

            <button type="button" class="btn btn-secondary btn-sm" data-partner-edit="${esc(p.id)}">
              ${I.edit(14)} Edit Details
            </button>
            ${linked ? `<a href="#details/${encodeURIComponent(linked.id)}" class="btn btn-ghost btn-sm">View Listing</a>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function bindRegistrationForm() {
    const form = document.getElementById('partner-register-form');
    if (!form) return;

    const requiredFields = [
      { name: 'businessName', id: 'p-business-name', label: 'Business name' },
      { name: 'contactPerson', id: 'p-contact-person', label: 'Contact person name' },
      { name: 'contactInfo', id: 'p-contact-info', label: 'Contact information' },
      { name: 'category', id: 'p-category', label: 'Business category' },
      { name: 'area', id: 'p-area', label: 'Bengaluru area' },
      { name: 'address', id: 'p-address', label: 'Address' },
      { name: 'openingHours', id: 'p-hours', label: 'Opening hours' },
      { name: 'accessConditions', id: 'p-conditions', label: 'Access conditions' }
    ];

    form.addEventListener('submit', e => {
      e.preventDefault();
      let isValid = true;
      const values = {};

      requiredFields.forEach(rf => {
        const input = document.getElementById(rf.id);
        const err = document.getElementById(`err-p-${rf.name}`);
        if (err) err.textContent = '';
        if (input) input.classList.remove('is-invalid');

        const val = input ? input.value.trim() : '';
        values[rf.name] = val;
        if (!val) {
          isValid = false;
          if (err) err.textContent = `${rf.label} is required.`;
          if (input) input.classList.add('is-invalid');
        }
      });

      if (!isValid) return;

      const waterStatus = document.getElementById('p-water').value;
      const cleanliness = document.getElementById('p-cleanliness').value;
      const womensFacility = document.getElementById('p-womens').value;
      const accessibility = document.getElementById('p-accessibility').value;

      const partners = TS.StorageService.getPartners();
      const facilities = TS.StorageService.getFacilities();
      const ids = generateIds(partners, facilities);
      const today = TS.Utils.todayISO();

      const areaObj = TS.BENGALURU_AREAS.find(a => a.name === values.area) || TS.BENGALURU_AREAS[0];
      const jitterLat = areaObj.lat + ((facilities.length % 5) - 2) * 0.0018;
      const jitterLng = areaObj.lng + ((facilities.length % 4) - 1.5) * 0.0018;

      const newFacility = {
        id: ids.facilityId,
        name: values.businessName,
        category: values.category,
        area: values.area,
        address: `${values.address} (Sample Partner Listing)`,
        lat: Number(jitterLat.toFixed(4)),
        lng: Number(jitterLng.toFixed(4)),
        distanceKm: 1.5,
        openingHours: values.openingHours,
        availability: 'Open',
        verificationStatus: 'Unverified', // Never automatically verified
        waterStatus,
        cleanliness,
        womensFacility,
        womensNotes: womensFacility === 'Available' ? 'Reported by partner during registration.' : 'Not available / unconfirmed.',
        accessibility,
        accessibilityNotes: `Partner-reported accessibility: ${accessibility}.`,
        lastChecked: today,
        accessConditions: values.accessConditions,
        partnerReviewStatus: 'Pending review',
        feedback: []
      };

      const newPartner = {
        id: ids.partnerId,
        facilityId: ids.facilityId,
        businessName: values.businessName,
        contactPerson: values.contactPerson,
        category: values.category,
        area: values.area,
        address: values.address,
        openingHours: values.openingHours,
        waterStatus,
        cleanliness,
        womensFacility,
        accessibility,
        accessConditions: values.accessConditions,
        contactInfo: values.contactInfo,
        listingStatus: 'Pending review',
        submittedDate: today
      };

      facilities.push(newFacility);
      partners.push(newPartner);
      TS.StorageService.saveFacilities(facilities);
      TS.StorageService.savePartners(partners);

      const esc = TS.Utils.escapeHTML;
      const I = TS.Icons;
      const confirmEl = document.getElementById('partner-confirmation-area');
      if (confirmEl) {
        confirmEl.innerHTML = `
          <div class="alert-banner alert-success" role="status">
            ${I.checkCircle(20)}
            <div>
              <strong>Partner registration saved in ToiletSure prototype!</strong>
              <p style="margin: 6px 0 8px;">
                Registration ID: <strong>${esc(ids.partnerId)}</strong> (Linked Facility ID: <strong>${esc(ids.facilityId)}</strong>).
                Status is set to <strong>Registered &rarr; Pending review</strong> (never automatically Verified).
              </p>
              <div class="action-btn-group">
                <a href="#details/${encodeURIComponent(ids.facilityId)}" class="btn btn-secondary btn-sm">Preview Listing</a>
                <a href="#admin" class="btn btn-forest btn-sm">Review in Admin Demo</a>
              </div>
            </div>
          </div>
        `;
        confirmEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      const listEl = document.getElementById('partner-management-list');
      if (listEl) {
        listEl.innerHTML = renderPartnerList(partners, facilities);
        bindManagementActions();
      }
      const countEl = document.getElementById('partner-mgmt-count');
      if (countEl) countEl.textContent = String(partners.length);

      form.reset();
      TS.App.showToast(`Partner ${ids.partnerId} registered (Pending review).`);
    });
  }

  function bindManagementActions() {
    document.querySelectorAll('[data-partner-avail]').forEach(sel => {
      sel.addEventListener('change', e => {
        const partnerId = sel.getAttribute('data-partner-avail');
        const newAvail = e.target.value;
        const partners = TS.StorageService.getPartners();
        const facilities = TS.StorageService.getFacilities();
        const partner = partners.find(p => p.id === partnerId);
        if (!partner) return;

        const facility = facilities.find(f => f.id === partner.facilityId);
        if (facility) {
          facility.availability = newAvail;
          TS.StorageService.saveFacilities(facilities);
        }
        TS.App.showToast(`${partner.businessName} availability updated to ${newAvail}.`);
      });
    });

    document.querySelectorAll('[data-partner-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const partnerId = btn.getAttribute('data-partner-edit');
        openEditModal(partnerId);
      });
    });
  }

  function openEditModal(partnerId) {
    const partners = TS.StorageService.getPartners();
    const facilities = TS.StorageService.getFacilities();
    const partner = partners.find(p => p.id === partnerId);
    if (!partner) return;
    const esc = TS.Utils.escapeHTML;

    const bodyHTML = `
      <form id="partner-edit-form" class="form-grid">
        <div class="form-group">
          <label for="edit-hours" class="form-label">Opening Hours</label>
          <input id="edit-hours" class="form-control" type="text" value="${esc(partner.openingHours)}" required>
        </div>
        <div class="form-group">
          <label for="edit-water" class="form-label">Water Availability</label>
          <select id="edit-water" class="form-control">
            <option value="Available" ${partner.waterStatus === 'Available' ? 'selected' : ''}>Available</option>
            <option value="Unavailable" ${partner.waterStatus === 'Unavailable' ? 'selected' : ''}>Unavailable</option>
            <option value="Unknown" ${partner.waterStatus === 'Unknown' ? 'selected' : ''}>Unknown</option>
          </select>
        </div>
        <div class="form-group">
          <label for="edit-clean" class="form-label">Cleanliness Condition</label>
          <select id="edit-clean" class="form-control">
            <option value="Good" ${partner.cleanliness === 'Good' ? 'selected' : ''}>Good</option>
            <option value="Average" ${partner.cleanliness === 'Average' ? 'selected' : ''}>Average</option>
            <option value="Poor" ${partner.cleanliness === 'Poor' ? 'selected' : ''}>Poor</option>
          </select>
        </div>
        <div class="form-group">
          <label for="edit-conditions" class="form-label">Access Conditions</label>
          <input id="edit-conditions" class="form-control" type="text" value="${esc(partner.accessConditions)}" required>
        </div>
        <div class="form-group">
          <label for="edit-contact" class="form-label">Contact Info</label>
          <input id="edit-contact" class="form-control" type="text" value="${esc(partner.contactInfo)}" required>
        </div>
      </form>
    `;

    TS.App.openModal({
      title: `Edit Partner: ${partner.businessName}`,
      bodyHTML,
      confirmText: 'Save Changes',
      onConfirm: () => {
        const hours = document.getElementById('edit-hours').value.trim();
        const water = document.getElementById('edit-water').value;
        const clean = document.getElementById('edit-clean').value;
        const cond = document.getElementById('edit-conditions').value.trim();
        const contact = document.getElementById('edit-contact').value.trim();

        if (!hours || !cond || !contact) {
          TS.App.showToast('Please fill out all required fields.', true);
          return false;
        }

        partner.openingHours = hours;
        partner.waterStatus = water;
        partner.cleanliness = clean;
        partner.accessConditions = cond;
        partner.contactInfo = contact;
        TS.StorageService.savePartners(partners);

        const facility = facilities.find(f => f.id === partner.facilityId);
        if (facility) {
          facility.openingHours = hours;
          facility.waterStatus = water;
          facility.cleanliness = clean;
          facility.accessConditions = cond;
          TS.StorageService.saveFacilities(facilities);
        }

        const listEl = document.getElementById('partner-management-list');
        if (listEl) {
          listEl.innerHTML = renderPartnerList(partners, facilities);
          bindManagementActions();
        }
        TS.App.showToast(`Updated details for ${partner.businessName}.`);
        return true;
      }
    });
  }

  TS.PartnerModule = {
    render
  };
})(window.ToiletSure);
