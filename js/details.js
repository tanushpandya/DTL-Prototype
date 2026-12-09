/**
 * ToiletSure - Module 2: Toilet Details
 * Displays full suitability metrics, transparent reliability & status definitions,
 * recent reports, user feedback, simulated QR check-in, simulated directions,
 * and nearby alternative facilities.
 */

window.ToiletSure = window.ToiletSure || {};

(function (TS) {
  'use strict';

  function findAlternatives(current, allFacilities) {
    return allFacilities
      .filter(f => f.id !== current.id && f.availability === 'Open')
      .map(f => {
        let score = 0;
        if (f.area === current.area) score += 3;
        if (f.verificationStatus === 'Verified') score += 3;
        if (f.waterStatus === 'Available') score += 2;
        if (f.cleanliness === 'Good') score += 1;
        return { facility: f, score };
      })
      .sort((a, b) => b.score - a.score || (a.facility.distanceKm - b.facility.distanceKm))
      .slice(0, 3)
      .map(item => item.facility);
  }

  function renderQRGraphic(facilityId) {
    // Crisp deterministic SVG pattern representing an on-site QR feedback sticker
    return `
      <svg viewBox="0 0 36 36" width="60" height="60" aria-hidden="true">
        <rect width="36" height="36" fill="#FFFFFF"></rect>
        <rect x="2" y="2" width="10" height="10" fill="none" stroke="#174C3C" stroke-width="2"></rect>
        <rect x="5" y="5" width="4" height="4" fill="#174C3C"></rect>
        <rect x="24" y="2" width="10" height="10" fill="none" stroke="#174C3C" stroke-width="2"></rect>
        <rect x="27" y="5" width="4" height="4" fill="#174C3C"></rect>
        <rect x="2" y="24" width="10" height="10" fill="none" stroke="#174C3C" stroke-width="2"></rect>
        <rect x="5" y="27" width="4" height="4" fill="#174C3C"></rect>
        <rect x="15" y="4" width="3" height="3" fill="#237A57"></rect>
        <rect x="15" y="10" width="6" height="3" fill="#174C3C"></rect>
        <rect x="4" y="15" width="4" height="3" fill="#174C3C"></rect>
        <rect x="11" y="15" width="6" height="6" fill="#237A57"></rect>
        <rect x="20" y="15" width="4" height="3" fill="#174C3C"></rect>
        <rect x="27" y="16" width="6" height="5" fill="#174C3C"></rect>
        <rect x="15" y="24" width="4" height="4" fill="#174C3C"></rect>
        <rect x="22" y="24" width="5" height="3" fill="#237A57"></rect>
        <rect x="29" y="27" width="5" height="6" fill="#174C3C"></rect>
        <rect x="17" y="30" width="8" height="3" fill="#174C3C"></rect>
      </svg>
    `;
  }

  function render(container, facilityId) {
    const esc = TS.Utils.escapeHTML;
    const I = TS.Icons;
    const facilities = TS.StorageService.getFacilities();
    const facility = facilities.find(f => f.id === facilityId);

    if (!facility) {
      container.innerHTML = `
        <section class="page-section">
          <div class="container">
            <div class="empty-state">
              <h2>Facility not found</h2>
              <p>The selected sample facility could not be found in local prototype data.</p>
              <a href="#finder" class="btn btn-primary">${I.arrowLeft(16)} Back to results</a>
            </div>
          </div>
        </section>
      `;
      return;
    }

    const allReports = TS.StorageService.getReports();
    const facilityReports = allReports.filter(r => r.facilityId === facility.id);
    const reliability = TS.Utils.getReliability(facility, allReports);
    const daysOld = TS.Utils.daysSince(facility.lastChecked);
    const alternatives = findAlternatives(facility, facilities);

    // Combine static sample feedback + any rated user reports submitted in prototype
    const combinedFeedback = [
      ...(facility.feedback || []),
      ...facilityReports
        .filter(r => r.description || r.rating)
        .map(r => ({
          author: `Prototype Report (${r.source || 'Worker App'})`,
          date: r.date,
          rating: r.rating,
          comment: r.description ? `${r.category}: ${r.description}` : `Reported: ${r.category}`
        }))
    ];

    const staleWarning = daysOld > 14
      ? `<div class="alert-banner alert-warning" style="margin-top: 14px;">
           ${I.alertTriangle(18)}
           <div>
             <strong>Older verification date (${daysOld} days ago):</strong>
             This record was last checked on ${esc(TS.Utils.formatDate(facility.lastChecked))}. An older verification date is never proof that the toilet is currently open.
           </div>
         </div>`
      : '';

    const osmUrl = `https://www.openstreetmap.org/?mlat=${encodeURIComponent(facility.lat)}&mlon=${encodeURIComponent(facility.lng)}#map=16/${encodeURIComponent(facility.lat)}/${encodeURIComponent(facility.lng)}`;

    container.innerHTML = `
      <section class="page-section">
        <div class="container">
          <div class="page-header-bar">
            <div>
              <a href="#finder" class="btn btn-ghost btn-sm" style="padding-left:0; margin-bottom: 6px;">
                ${I.arrowLeft(16)} Back to results
              </a>
              <div class="facility-category">${esc(facility.category)} &bull; ID ${esc(facility.id)}</div>
              <h1>${esc(facility.name)}</h1>
              <p class="page-intro">
                ${I.mapPin(15)} ${esc(facility.address)} &bull; <strong>${esc(facility.area)}</strong> &bull; ~${facility.distanceKm} km (sample)
              </p>
            </div>

            <div class="action-btn-group">
              <button type="button" class="btn btn-secondary" id="toggle-directions-btn">
                ${I.navigation(16)} Get Directions
              </button>
              <a href="#report?facility=${encodeURIComponent(facility.id)}" class="btn btn-primary">
                ${I.flag(16)} Report an Issue
              </a>
            </div>
          </div>

          <div id="directions-panel" class="directions-panel" hidden>
            <strong>Simulated Directions (Prototype Demonstration):</strong>
            <p style="margin: 6px 0 8px;">
              Head toward <strong>${esc(facility.area)}</strong> (${esc(facility.address)}). Approximate distance from reference point: <strong>~${facility.distanceKm} km</strong>.
              Sample coordinates: <code>${facility.lat}, ${facility.lng}</code> (illustrative Bengaluru demonstration pin).
            </p>
            <a href="${osmUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
              Open Sample Pin on OpenStreetMap
            </a>
          </div>

          ${staleWarning}

          <div class="details-layout" style="margin-top: 16px;">
            <div>
              <div class="card">
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom: 12px;">
                  <h2 class="card-title" style="margin-bottom:0;">Facility Suitability &amp; Status</h2>
                  <div class="facility-badges">
                    ${TS.WorkerModule.getBadgeForAvailability(facility.availability)}
                    ${TS.WorkerModule.getBadgeForVerification(facility.verificationStatus)}
                  </div>
                </div>

                <div class="details-kv-grid">
                  <div class="kv-box">
                    <div class="kv-label">Opening Hours</div>
                    <div class="kv-value">${I.clock(14)} ${esc(facility.openingHours)}</div>
                  </div>
                  <div class="kv-box">
                    <div class="kv-label">Last Verification Date</div>
                    <div class="kv-value">${esc(TS.Utils.formatDate(facility.lastChecked))}</div>
                    <div class="kv-note">${daysOld === 0 ? 'Checked today (demo date)' : `${daysOld} day(s) ago`}</div>
                  </div>
                  <div class="kv-box">
                    <div class="kv-label">Water Availability</div>
                    <div class="kv-value">${I.droplet(14)} ${esc(facility.waterStatus)}</div>
                  </div>
                  <div class="kv-box">
                    <div class="kv-label">Cleanliness Condition</div>
                    <div class="kv-value">${I.sparkles(14)} ${esc(facility.cleanliness)}</div>
                  </div>
                  <div class="kv-box">
                    <div class="kv-label">Women's Facilities</div>
                    <div class="kv-value">${I.users(14)} ${esc(facility.womensFacility)}</div>
                    <div class="kv-note">${esc(facility.womensNotes || 'No additional notes recorded.')}</div>
                  </div>
                  <div class="kv-box">
                    <div class="kv-label">Accessibility Information</div>
                    <div class="kv-value">${I.accessibility(14)} ${esc(facility.accessibility)}</div>
                    <div class="kv-note">${esc(facility.accessibilityNotes || 'No accessibility survey recorded.')}</div>
                  </div>
                  <div class="kv-box" style="grid-column: 1 / -1;">
                    <div class="kv-label">Access Conditions &amp; Fee</div>
                    <div class="kv-value">${esc(facility.accessConditions || 'Standard public access')}</div>
                  </div>
                </div>
              </div>

              <div class="card">
                <h2 class="card-title">${I.flag(17)} Recent Issue Reports (${facilityReports.length})</h2>
                ${facilityReports.length === 0
                  ? '<p class="field-hint" style="margin-bottom:0;">No problem reports recorded for this facility in the prototype yet.</p>'
                  : `<ul class="report-history-list">
                      ${facilityReports.map(r => `
                        <li class="report-history-item">
                          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
                            <strong>${esc(r.category)}</strong>
                            <span class="badge ${r.status === 'Resolved' ? 'badge-success' : (r.status === 'Reviewed' ? 'badge-warning' : 'badge-error')}">${esc(r.status)}</span>
                          </div>
                          <p style="margin-bottom:4px;">${esc(r.description || 'No additional comment provided.')}</p>
                          <div class="field-hint">${esc(r.id)} &bull; ${esc(TS.Utils.formatDate(r.date))} &bull; Source: ${esc(r.source || 'Worker App')}</div>
                        </li>
                      `).join('')}
                    </ul>`
                }
              </div>

              <div class="card">
                <h2 class="card-title">${I.users(17)} Worker Feedback &amp; Ratings (${combinedFeedback.length})</h2>
                ${combinedFeedback.length === 0
                  ? '<p class="field-hint" style="margin-bottom:0;">No feedback notes yet. Submit a report or rating to add one.</p>'
                  : `<ul class="report-history-list">
                      ${combinedFeedback.map(fb => `
                        <li class="report-history-item">
                          <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:4px;">
                            <strong>${esc(fb.author)}</strong>
                            <span>${fb.rating ? `Rating: <strong>${fb.rating}/5</strong>` : ''}</span>
                          </div>
                          <p style="margin-bottom:4px;">${esc(fb.comment)}</p>
                          <div class="field-hint">${esc(TS.Utils.formatDate(fb.date))}</div>
                        </li>
                      `).join('')}
                    </ul>`
                }
              </div>
            </div>

            <aside>
              <div class="card">
                <h2 class="card-title">${I.shieldCheck(17)} Reliability Indicator</h2>
                <div class="reliability-box is-${reliability.tone}">
                  <div style="font-weight:700; margin-bottom:4px;">${esc(reliability.level)}</div>
                  <div style="font-size:0.88rem;">${esc(reliability.summary)}</div>
                </div>

                <h3 style="font-size:0.92rem; margin-bottom:10px;">Status Definitions</h3>
                <dl class="definition-list">
                  <div>
                    <dt>VERIFIED</dt>
                    <dd>${esc(TS.STATUS_DEFINITIONS.Verified)}</dd>
                  </div>
                  <div>
                    <dt>UNVERIFIED</dt>
                    <dd>${esc(TS.STATUS_DEFINITIONS.Unverified)}</dd>
                  </div>
                  <div>
                    <dt>REPORTED</dt>
                    <dd>${esc(TS.STATUS_DEFINITIONS.Reported)}</dd>
                  </div>
                  <div>
                    <dt>CLOSED</dt>
                    <dd>${esc(TS.STATUS_DEFINITIONS.Closed)}</dd>
                  </div>
                </dl>
              </div>

              <div class="card">
                <h2 class="card-title">${I.qrCode(17)} On-Site QR Feedback Concept</h2>
                <p class="field-hint" style="margin-bottom:12px;">
                  A weatherproof QR sticker placed near the toilet entrance lets workers report water loss or cleaning needs in 2 taps without searching.
                </p>
                <div class="qr-sticker-card">
                  <div class="qr-graphic">${renderQRGraphic(facility.id)}</div>
                  <div>
                    <strong style="font-size:0.9rem; display:block;">Sticker ID: ${esc(facility.id)}</strong>
                    <span class="field-hint" style="display:block; margin-bottom:8px;">Links directly to quick issue report</span>
                    <a href="#report?facility=${encodeURIComponent(facility.id)}&source=qr" class="btn btn-secondary btn-sm">
                      Simulate QR Scan
                    </a>
                  </div>
                </div>
              </div>

              <div class="card">
                <h2 class="card-title">${I.mapPin(17)} Nearby Alternative Facilities</h2>
                <p class="field-hint" style="margin-bottom:12px;">
                  If this toilet is closed, crowded, or lacks water, consider these open sample options:
                </p>
                <div class="alt-facility-list">
                  ${alternatives.map(alt => `
                    <div class="alt-facility-item">
                      <div>
                        <strong style="font-size:0.9rem; display:block;">${esc(alt.name)}</strong>
                        <span class="field-hint">${esc(alt.area)} &bull; ~${alt.distanceKm} km &bull; ${esc(alt.verificationStatus)} &bull; Water: ${esc(alt.waterStatus)}</span>
                      </div>
                      <a href="#details/${encodeURIComponent(alt.id)}" class="btn btn-secondary btn-sm">View</a>
                    </div>
                  `).join('')}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    `;

    const dirBtn = document.getElementById('toggle-directions-btn');
    const dirPanel = document.getElementById('directions-panel');
    if (dirBtn && dirPanel) {
      dirBtn.addEventListener('click', () => {
        const isHidden = dirPanel.hasAttribute('hidden');
        if (isHidden) {
          dirPanel.removeAttribute('hidden');
        } else {
          dirPanel.setAttribute('hidden', '');
        }
      });
    }
  }

  TS.DetailsModule = {
    render
  };
})(window.ToiletSure);
