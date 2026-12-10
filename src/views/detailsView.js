/**
 * ToiletSure — Module 2: Facility Details, Crowd Check-Ins, Functional QR,
 * Bengaluru Opening-Hours Status, and Community Ratings & Reviews
 */

import { DataService } from '../services/dataService.js';
import { STATUS_DEFINITIONS, Icons, Utils } from '../services/sampleData.js';
import { calculateOpeningStatus } from '../utils/openingHours.js';
import { generateFacilityQRDataUrl, downloadFacilityQR, openPrintablePlacard } from '../utils/qr.js';
import { t, translateValue } from '../i18n/translations.js';
import { badgeAvailability, badgeVerification, badgeScheduleStatus, getDistanceKm } from './workerView.js';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Below average',
  3: 'Average',
  4: 'Good',
  5: 'Very good'
};

export async function renderDetailsView(container, facilityId, params = {}) {
  const esc = Utils.escapeHTML;

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="loading-panel">${esc(t('finder.loading'))}</div>
      </div>
    </section>
  `;

  try {
    const [detailData, allFacilities] = await Promise.all([
      DataService.fetchFacilityDetails(facilityId),
      DataService.fetchFacilitiesWithRatings().catch(() => [])
    ]);

    if (!detailData || !detailData.facility) {
      container.innerHTML = `
        <section class="page-section">
          <div class="container">
            <div class="empty-state">
              <h2>Facility not found</h2>
              <p>This toilet facility could not be found.</p>
              <a href="#home" class="btn btn-primary">${esc(t('details.back'))}</a>
            </div>
          </div>
        </section>
      `;
      return;
    }

    const { facility, approvedReviews, ratingStats, checkinSummary, fromCache } = detailData;
    const reliability = Utils.getReliability(facility);
    const days = Utils.daysSince(facility.last_verified_at);
    const schedule = calculateOpeningStatus(facility.opening_hours);
    const dist = getDistanceKm(facility);
    const distLabel =
      dist !== null
        ? `~${dist} km (${t('card.walkEst', { mins: Math.max(1, Math.round(dist * 12)) })})`
        : t('card.distanceUnavailable');

    const scheduleDetailText = !schedule.reliable
      ? t('hours.unconfirmed')
      : schedule.state === 'open_24h'
      ? t('hours.open24h')
      : schedule.isOpen
      ? `${t('hours.openNow')} • ${t('hours.closesAt', { time: schedule.nextTime })}`
      : `${t('hours.closedNow')} • ${t('hours.opensAt', { time: schedule.nextTime })}`;

    const alternatives = (allFacilities || [])
      .filter(f => f.id !== facility.id && f.availability_status === 'Open')
      .sort((a, b) => {
        const aSame = a.area === facility.area ? 0 : 1;
        const bSame = b.area === facility.area ? 0 : 1;
        if (aSame !== bSame) return aSame - bSame;
        return (a.verification_status === 'Verified' ? 0 : 1) - (b.verification_status === 'Verified' ? 0 : 1);
      })
      .slice(0, 3);

    const osmUrl =
      facility.latitude != null && facility.longitude != null
        ? `https://www.openstreetmap.org/?mlat=${encodeURIComponent(facility.latitude)}&mlon=${encodeURIComponent(facility.longitude)}#map=16/${encodeURIComponent(facility.latitude)}/${encodeURIComponent(facility.longitude)}`
        : null;

    const latestUsableText = checkinSummary?.latest_usable_at
      ? `${Utils.formatRelativeTime(checkinSummary.latest_usable_at)} (${Utils.formatDate(checkinSummary.latest_usable_at)})`
      : t('details.noUsableYet');

    const cacheState = DataService.getCacheState();
    const isOfflineMode = Boolean(fromCache || cacheState.fromCache || (typeof navigator !== 'undefined' && navigator.onLine === false));

    container.innerHTML = `
      <section class="page-section">
        <div class="container">
          <div class="page-header-bar">
            <div>
              <a href="#home" class="btn btn-ghost btn-sm" style="padding-left:0; margin-bottom:4px;">
                ${Icons.arrowLeft(15)} ${esc(t('details.back'))}
              </a>
              <div class="facility-card-eyebrow">${esc(facility.category)}</div>
              <h1>${esc(facility.name)}</h1>
              <p class="page-intro">
                ${Icons.mapPin(15)} ${esc(facility.address)} &bull; <strong>${esc(facility.area)}</strong> &bull; ${esc(distLabel)}
              </p>
            </div>

            <div class="action-btn-group">
              <a href="#report?facility=${encodeURIComponent(facility.id)}" class="btn btn-secondary">
                ${Icons.flag(15)} ${esc(t('details.reportProblem'))}
              </a>
            </div>
          </div>

          ${
            params.source === 'qr'
              ? `<div class="alert-banner alert-info" role="status">
                   ${Icons.qrCode(17)}
                   <div><strong>QR Check-In:</strong> Confirm whether this toilet is usable, leave a review, or report a problem below.</div>
                 </div>`
              : ''
          }

          ${
            isOfflineMode
              ? `<div class="alert-banner alert-warning" role="status">
                   ${Icons.wifiOff(17)}
                   <div>${esc(t('offline.banner', { time: cacheState.cachedAt ? new Date(cacheState.cachedAt).toLocaleString('en-IN') : 'earlier' }))}</div>
                 </div>`
              : ''
          }

          ${
            facility.repeated_complaint_warning
              ? `<div class="alert-banner alert-error" role="alert">
                   ${Icons.alertTriangle(18)}
                   <div>
                     <strong>${esc(t('card.multiReports'))}:</strong> ${Number(facility.recent_complaint_count || 2)} active complaint(s) recorded in the last 24 hours. Please verify conditions or consider a nearby alternative.
                   </div>
                 </div>`
              : ''
          }

          <div class="details-grid">
            <div>
              <!-- Suitability & Schedule Card -->
              <div class="card">
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
                  <h2 class="card-title" style="margin-bottom:0;">${esc(t('details.suitability'))}</h2>
                  <div class="facility-badges">
                    ${badgeScheduleStatus(facility.opening_hours)}
                    ${badgeAvailability(facility.availability_status)}
                    ${badgeVerification(facility.verification_status)}
                  </div>
                </div>

                <div class="kv-grid">
                  <div class="kv-item">
                    <div class="kv-label">${esc(t('details.hours'))}</div>
                    <div class="kv-val">${esc(facility.opening_hours)}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">${esc(t('details.scheduleNow'))}</div>
                    <div class="kv-val">${esc(scheduleDetailText)}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">${esc(t('details.water'))}</div>
                    <div class="kv-val">${esc(translateValue(facility.water_available))}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">${esc(t('details.cleanliness'))}</div>
                    <div class="kv-val">${esc(translateValue(facility.cleanliness_status))}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">${esc(t('details.womens'))}</div>
                    <div class="kv-val">${esc(translateValue(facility.womens_facility))}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">${esc(t('details.accessibility'))}</div>
                    <div class="kv-val">${esc(translateValue(facility.accessibility_information))}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">${esc(t('details.lastVerified'))}</div>
                    <div class="kv-val">${esc(Utils.formatDate(facility.last_verified_at))}</div>
                  </div>
                  <div class="kv-item" style="grid-column: span 2;">
                    <div class="kv-label">${esc(t('details.accessConditions'))}</div>
                    <div class="kv-val">${esc(facility.access_conditions)}</div>
                  </div>
                </div>

                ${
                  days > 14
                    ? `<div class="alert-banner alert-warning" style="margin-top:12px; margin-bottom:0;">
                         ${Icons.alertTriangle(17)}
                         <div>Older verification date (${days} days ago). Older records do not confirm current access.</div>
                       </div>`
                    : ''
                }
              </div>

              <!-- Crowd-Confirmed Facility Status Card -->
              <div class="card" id="checkin-section">
                <h2 class="card-title">${esc(t('details.communityStatus'))}</h2>
                <p class="field-hint" style="margin-bottom:10px;">${esc(t('details.communityDisclaimer'))}</p>

                <div class="kv-grid" style="margin-bottom:12px;">
                  <div class="kv-item">
                    <div class="kv-label">${esc(t('details.latestUsable'))}</div>
                    <div class="kv-val" id="chk-latest-usable">${esc(latestUsableText)}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">${esc(t('details.recentUsableCount'))}</div>
                    <div class="kv-val" id="chk-usable-count">${Number(checkinSummary?.recent_usable_count || 0)}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">${esc(t('details.recentIssueCount'))}</div>
                    <div class="kv-val" id="chk-issue-count">${Number(checkinSummary?.recent_issue_count || 0)}</div>
                  </div>
                </div>

                <div id="checkin-feedback-banner"></div>

                <div style="font-size:0.86rem; font-weight:600;">${esc(t('details.confirmPrompt'))}</div>
                <div class="checkin-grid" id="checkin-buttons">
                  <button type="button" class="checkin-btn is-usable" data-checkin-status="Usable" ${isOfflineMode ? 'disabled' : ''}>
                    ${Icons.thumbsUp(14)} ${esc(t('details.confirmUsable'))}
                  </button>
                  <button type="button" class="checkin-btn is-issue" data-checkin-status="Locked or closed" ${isOfflineMode ? 'disabled' : ''}>
                    ${Icons.lock(14)} ${esc(t('details.confirmClosed'))}
                  </button>
                  <button type="button" class="checkin-btn is-issue" data-checkin-status="No water" ${isOfflineMode ? 'disabled' : ''}>
                    ${Icons.droplet(14)} ${esc(t('details.confirmNoWater'))}
                  </button>
                  <button type="button" class="checkin-btn is-issue" data-checkin-status="Unclean" ${isOfflineMode ? 'disabled' : ''}>
                    ${Icons.alertTriangle(14)} ${esc(t('details.confirmUnclean'))}
                  </button>
                </div>
                ${isOfflineMode ? `<p class="field-hint" style="margin:8px 0 0;">${esc(t('offline.writeBlocked'))}</p>` : ''}
              </div>

              <!-- Ratings & Reviews Section -->
              <div class="card" id="reviews-section">
                <h2 class="card-title">${esc(t('details.ratingsTitle'))}</h2>

                ${renderRatingSummary(ratingStats)}

                <div id="review-form-feedback"></div>

                <form id="submit-review-form" novalidate style="padding-bottom: 14px; border-bottom: 1px solid var(--color-border); margin-bottom: 14px;">
                  <h3 style="font-size:0.95rem; margin-bottom:10px;">Rate This Facility</h3>
                  <div class="form-grid form-grid-2">
                    <div class="form-group is-full">
                      <span class="form-label">Overall Rating <span class="required-mark">*</span></span>
                      <div style="display:flex; flex-wrap:wrap; align-items:center; gap:12px;">
                        <div class="star-selector" id="star-selector" role="radiogroup" aria-label="Select rating from 1 to 5 stars">
                          ${[1, 2, 3, 4, 5]
                            .map(
                              n => `
                            <button
                              type="button"
                              class="star-btn"
                              data-star-value="${n}"
                              aria-label="${n} ${n === 1 ? 'star' : 'stars'} — ${RATING_LABELS[n]}"
                              aria-pressed="false"
                            >
                              ${Icons.star(20, true)}
                            </button>
                          `
                            )
                            .join('')}
                        </div>
                        <span id="star-preview-text" class="field-hint">Select 1 to 5 stars</span>
                      </div>
                      <span class="field-error" id="err-review-rating" role="alert"></span>
                    </div>

                    <div class="form-group">
                      <label for="rev-title" class="form-label">Review Title (optional)</label>
                      <input id="rev-title" type="text" class="form-control" maxlength="100" placeholder="e.g. Clean and running water">
                    </div>

                    <div class="form-group">
                      <label for="rev-name" class="form-label">Display Name (optional)</label>
                      <input id="rev-name" type="text" class="form-control" maxlength="60" placeholder="e.g. Ravi (Delivery Partner)">
                    </div>

                    <div class="form-group is-full">
                      <label for="rev-text" class="form-label">Written Feedback (optional)</label>
                      <textarea id="rev-text" class="form-control" maxlength="500" placeholder="Share water condition, cleanliness, or timing notes..."></textarea>
                    </div>

                    <div class="form-group is-full">
                      <button type="submit" class="btn btn-primary" id="rev-submit-btn" ${isOfflineMode ? 'disabled' : ''}>
                        ${esc(t('details.submitReview'))}
                      </button>
                      <span class="field-hint">${isOfflineMode ? esc(t('offline.writeBlocked')) : 'Reviews are checked by a moderator before appearing publicly.'}</span>
                    </div>
                  </div>
                </form>

                <h3 id="approved-reviews-heading" style="font-size:0.95rem; margin-bottom:10px;">Approved Worker Reviews (${ratingStats.count})</h3>
                ${
                  approvedReviews.length === 0
                    ? `<p class="field-hint" style="margin-bottom:0;">${esc(t('details.noReviewsYet'))}</p>`
                    : `<ul class="review-list">
                        ${approvedReviews
                          .map(
                            r => `
                          <li class="review-item">
                            <div class="review-head">
                              <div>
                                <span class="stars-inline" aria-label="${r.rating} out of 5 stars">${Utils.renderStarsText(r.rating)}</span>
                                <strong>${esc(r.review_title || `${r.rating} / 5 Rating`)}</strong>
                              </div>
                              <span class="field-hint">${esc(Utils.formatDate(r.created_at))}</span>
                            </div>
                            ${r.review_text ? `<p style="margin-bottom:6px; font-size:0.88rem;">${esc(r.review_text)}</p>` : ''}
                            <div class="field-hint">By ${esc(r.display_name || 'Anonymous Worker')}</div>
                          </li>
                        `
                          )
                          .join('')}
                      </ul>`
                }
              </div>
            </div>

            <aside>
              <div class="card-subtle">
                <h2 class="card-title">Reliability Indicator</h2>
                <div class="alert-banner alert-${reliability.tone === 'success' ? 'success' : reliability.tone === 'error' ? 'error' : 'warning'}" style="margin-bottom:12px;">
                  <div>
                    <strong>${esc(reliability.level)}</strong>
                    <div>${esc(reliability.summary)}</div>
                  </div>
                </div>
                <div class="field-hint" style="display:flex; flex-direction:column; gap:6px;">
                  <div><strong>${esc(t('status.verified'))}:</strong> ${esc(STATUS_DEFINITIONS.Verified)}</div>
                  <div><strong>${esc(t('status.unverified'))}:</strong> ${esc(STATUS_DEFINITIONS.Unverified)}</div>
                  <div><strong>${esc(t('status.reported'))}:</strong> ${esc(STATUS_DEFINITIONS.Reported)}</div>
                </div>
              </div>

              <!-- Functional QR Code Card -->
              <div class="card" style="margin-top:14px;">
                <h2 class="card-title">${Icons.qrCode(16)} ${esc(t('details.qrTitle'))}</h2>
                <div class="qr-card-row">
                  <div class="qr-image-frame" id="facility-qr-frame">
                    <span class="field-hint">Generating QR...</span>
                  </div>
                  <div style="flex:1; min-width:160px;">
                    <p class="field-hint" style="margin-bottom:10px;">
                      Scan with any smartphone camera to open this facility page directly.
                    </p>
                    <div class="action-btn-group">
                      <button type="button" class="btn btn-secondary btn-sm" id="download-qr-btn">
                        ${Icons.download(14)} ${esc(t('details.downloadQr'))}
                      </button>
                      <button type="button" class="btn btn-secondary btn-sm" id="print-placard-btn">
                        ${Icons.printer(14)} ${esc(t('details.printPlacard'))}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div style="margin-top:12px;">
                <details class="collapsible-box">
                  <summary>Directions &amp; Location Coordinates</summary>
                  <div class="collapsible-body">
                    <p style="margin-bottom:8px;">${esc(facility.address)} (${esc(facility.area)})</p>
                    ${
                      facility.latitude != null
                        ? `<p class="field-hint" style="margin-bottom:8px;">Coordinates: ${facility.latitude}, ${facility.longitude}</p>`
                        : ''
                    }
                    ${
                      osmUrl
                        ? `<a href="${osmUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Open in OpenStreetMap</a>`
                        : '<span class="field-hint">Map coordinates not set for this listing.</span>'
                    }
                  </div>
                </details>

                <details class="collapsible-box">
                  <summary>Nearby Alternative Facilities (${alternatives.length})</summary>
                  <div class="collapsible-body" style="display:flex; flex-direction:column; gap:8px;">
                    ${
                      alternatives.length === 0
                        ? '<span class="field-hint">No open alternatives listed.</span>'
                        : alternatives
                            .map(
                              alt => `
                          <div class="map-pin-item">
                            <div>
                              <strong>${esc(alt.name)}</strong>
                              <div class="field-hint">${esc(alt.area)} &bull; ${esc(translateValue(alt.water_available))}</div>
                            </div>
                            <a href="#details/${encodeURIComponent(alt.id)}" class="btn btn-secondary btn-sm">View</a>
                          </div>`
                            )
                            .join('')
                    }
                  </div>
                </details>
              </div>
            </aside>
          </div>
        </div>
      </section>
    `;

    bindCheckinButtons(facility.id, container, params);
    bindQRControls(facility);
    bindReviewForm(facility.id, isOfflineMode);
  } catch (err) {
    container.innerHTML = `
      <section class="page-section">
        <div class="container">
          <div class="alert-banner alert-error" role="alert">
            ${Icons.alertTriangle(18)}
            <div><strong>Could not load facility details:</strong> ${esc(err.message)}</div>
          </div>
          <a href="#home" class="btn btn-secondary">${esc(t('details.back'))}</a>
        </div>
      </section>
    `;
  }
}

function renderRatingSummary(stats) {
  if (!stats || stats.count === 0) {
    return `
      <div class="alert-banner alert-info" style="margin-bottom:14px;">
        <div>${Utils.escapeHTML(t('details.noReviewsYet'))}</div>
      </div>
    `;
  }

  return `
    <div class="rating-overview">
      <div>
        <div class="rating-big-score">${stats.average.toFixed(1)} / 5</div>
        <div class="rating-big-stars" aria-label="${stats.average.toFixed(1)} out of 5 stars">${Utils.renderStarsText(stats.average)}</div>
        <div class="field-hint">Based on ${stats.count} ${stats.count === 1 ? 'review' : 'reviews'}</div>
      </div>
      <div class="rating-breakdown">
        ${[5, 4, 3, 2, 1]
          .map(star => {
            const count = stats.breakdown[star] || 0;
            const pct = stats.count ? Math.round((count / stats.count) * 100) : 0;
            return `
              <div class="breakdown-row">
                <span>${star} ★</span>
                <div class="breakdown-track"><div class="breakdown-fill" style="width:${pct}%"></div></div>
                <span class="field-hint">${count}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

function bindCheckinButtons(facilityId, container, params) {
  const buttons = Array.from(document.querySelectorAll('[data-checkin-status]'));
  const banner = document.getElementById('checkin-feedback-banner');
  let submitting = false;

  buttons.forEach(btn => {
    btn.addEventListener('click', async () => {
      if (submitting) return;
      const status = btn.getAttribute('data-checkin-status');
      submitting = true;
      buttons.forEach(b => (b.disabled = true));

      try {
        await DataService.submitCheckin({ facilityId, status });
        window.ToiletSureApp.showToast(`Status confirmed: ${status}`);
        await renderDetailsView(container, facilityId, params);
      } catch (err) {
        if (banner) {
          banner.innerHTML = `
            <div class="alert-banner alert-warning" role="alert">
              ${Icons.alertTriangle(17)}
              <div>${Utils.escapeHTML(err.message)}</div>
            </div>
          `;
        }
        window.ToiletSureApp.showToast(err.message, true);
        buttons.forEach(b => (b.disabled = false));
      } finally {
        submitting = false;
      }
    });
  });
}

async function bindQRControls(facility) {
  const frame = document.getElementById('facility-qr-frame');
  if (frame) {
    try {
      const dataUrl = await generateFacilityQRDataUrl(facility.id, 220);
      frame.innerHTML = `<img src="${dataUrl}" alt="Scannable QR code for ${Utils.escapeHTML(facility.name)}">`;
    } catch {
      frame.innerHTML = '<span class="field-hint">QR unavailable</span>';
    }
  }

  document.getElementById('download-qr-btn')?.addEventListener('click', async () => {
    try {
      await downloadFacilityQR(facility);
      window.ToiletSureApp.showToast('QR code PNG downloaded.');
    } catch (err) {
      window.ToiletSureApp.showToast(err.message || 'Could not download QR code.', true);
    }
  });

  document.getElementById('print-placard-btn')?.addEventListener('click', async () => {
    try {
      await openPrintablePlacard(facility, t);
    } catch (err) {
      window.ToiletSureApp.showToast(err.message || 'Could not open placard print window.', true);
    }
  });
}

function bindReviewForm(facilityId, isOfflineMode) {
  let selectedRating = 0;
  let submitting = false;

  const buttons = Array.from(document.querySelectorAll('#star-selector .star-btn'));
  const preview = document.getElementById('star-preview-text');
  const errEl = document.getElementById('err-review-rating');
  const form = document.getElementById('submit-review-form');
  const submitBtn = document.getElementById('rev-submit-btn');

  function paintStars(activeUpTo) {
    buttons.forEach(btn => {
      const val = Number(btn.getAttribute('data-star-value'));
      btn.classList.toggle('is-active', val <= activeUpTo);
      btn.setAttribute('aria-pressed', String(val === selectedRating));
    });
  }

  buttons.forEach(btn => {
    const val = Number(btn.getAttribute('data-star-value'));
    btn.addEventListener('click', () => {
      selectedRating = val;
      if (errEl) errEl.textContent = '';
      if (preview) preview.textContent = `Selected: ${val} / 5 — ${RATING_LABELS[val]}`;
      paintStars(selectedRating);
    });
    btn.addEventListener('mouseenter', () => paintStars(val));
    btn.addEventListener('mouseleave', () => paintStars(selectedRating));
  });

  form?.addEventListener('submit', async e => {
    e.preventDefault();
    if (submitting || isOfflineMode) return;

    if (selectedRating < 1 || selectedRating > 5) {
      if (errEl) errEl.textContent = 'Please select a star rating from 1 to 5 before submitting.';
      return;
    }

    submitting = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';
    }

    try {
      await DataService.submitReview({
        facilityId,
        rating: selectedRating,
        reviewTitle: document.getElementById('rev-title')?.value,
        reviewText: document.getElementById('rev-text')?.value,
        displayName: document.getElementById('rev-name')?.value
      });

      const feedbackEl = document.getElementById('review-form-feedback');
      if (feedbackEl) {
        feedbackEl.innerHTML = `
          <div class="alert-banner alert-success" role="status">
            ${Icons.checkCircle(18)}
            <div>
              <strong>Thank you! Your ${selectedRating}-star review has been received.</strong>
              <div>It is awaiting moderation and will appear once approved.</div>
            </div>
          </div>
        `;
      }

      form.reset();
      selectedRating = 0;
      paintStars(0);
      if (preview) preview.textContent = 'Select 1 to 5 stars';
      window.ToiletSureApp.showToast('Review submitted for moderation.');
    } catch (err) {
      const feedbackEl = document.getElementById('review-form-feedback');
      if (feedbackEl) {
        feedbackEl.innerHTML = `
          <div class="alert-banner alert-error" role="alert">
            ${Icons.alertTriangle(18)}
            <div><strong>Submission failed:</strong> ${Utils.escapeHTML(err.message)}</div>
          </div>
        `;
      }
      window.ToiletSureApp.showToast(err.message, true);
    } finally {
      submitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = t('details.submitReview');
      }
    }
  });
}
