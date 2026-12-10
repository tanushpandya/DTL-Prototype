/**
 * ToiletSure 2.0 — Module 2: Toilet Details, Community Ratings & Reviews
 * Implements full 1-5 star interactive rating selector, rating breakdown,
 * approved review display, pending moderation submission, and collapsible extras.
 */

import { DataService } from '../services/dataService.js';
import { STATUS_DEFINITIONS, Icons, Utils } from '../services/sampleData.js';
import { badgeAvailability, badgeVerification } from './workerView.js';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Below average',
  3: 'Average',
  4: 'Good',
  5: 'Very good'
};

function renderQRGraphic() {
  return `
    <svg viewBox="0 0 36 36" width="56" height="56" aria-hidden="true">
      <rect width="36" height="36" fill="#FFFFFF"></rect>
      <rect x="2" y="2" width="10" height="10" fill="none" stroke="#193D35" stroke-width="2"></rect>
      <rect x="5" y="5" width="4" height="4" fill="#193D35"></rect>
      <rect x="24" y="2" width="10" height="10" fill="none" stroke="#193D35" stroke-width="2"></rect>
      <rect x="27" y="5" width="4" height="4" fill="#193D35"></rect>
      <rect x="2" y="24" width="10" height="10" fill="none" stroke="#193D35" stroke-width="2"></rect>
      <rect x="5" y="27" width="4" height="4" fill="#193D35"></rect>
      <rect x="15" y="4" width="3" height="3" fill="#477A62"></rect>
      <rect x="15" y="10" width="6" height="3" fill="#193D35"></rect>
      <rect x="11" y="15" width="6" height="6" fill="#477A62"></rect>
      <rect x="27" y="16" width="6" height="5" fill="#193D35"></rect>
      <rect x="15" y="24" width="4" height="4" fill="#193D35"></rect>
      <rect x="23" y="26" width="8" height="5" fill="#193D35"></rect>
    </svg>
  `;
}

export async function renderDetailsView(container, facilityId) {
  const esc = Utils.escapeHTML;

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="loading-panel">Loading facility details and community ratings...</div>
      </div>
    </section>
  `;

  try {
    const [detailData, allFacilities] = await Promise.all([
      DataService.fetchFacilityDetails(facilityId),
      DataService.fetchFacilitiesWithRatings()
    ]);

    if (!detailData || !detailData.facility) {
      container.innerHTML = `
        <section class="page-section">
          <div class="container">
            <div class="empty-state">
              <h2>Facility not found</h2>
              <p>This toilet facility could not be loaded.</p>
              <a href="#home" class="btn btn-primary">Back to Toilet Finder</a>
            </div>
          </div>
        </section>
      `;
      return;
    }

    const { facility, approvedReviews, ratingStats } = detailData;
    const reliability = Utils.getReliability(facility);
    const days = Utils.daysSince(facility.last_verified_at);

    const alternatives = allFacilities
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

    container.innerHTML = `
      <section class="page-section">
        <div class="container">
          <div class="page-header-bar">
            <div>
              <a href="#home" class="btn btn-ghost btn-sm" style="padding-left:0; margin-bottom:4px;">
                ${Icons.arrowLeft(15)} Back to Toilet Finder
              </a>
              <div class="field-hint" style="text-transform:uppercase; font-weight:600; color:var(--color-primary);">
                ${esc(facility.category)}
              </div>
              <h1>${esc(facility.name)}</h1>
              <p class="page-intro">
                ${Icons.mapPin(15)} ${esc(facility.address)} &bull; <strong>${esc(facility.area)}</strong>
              </p>
            </div>

            <div class="action-btn-group">
              <a href="#report?facility=${encodeURIComponent(facility.id)}" class="btn btn-secondary">
                ${Icons.flag(15)} Report a Problem
              </a>
            </div>
          </div>

          <div class="details-grid">
            <div>
              <div class="card">
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
                  <h2 class="card-title" style="margin-bottom:0;">Suitability &amp; Status</h2>
                  <div class="facility-badges">
                    ${badgeAvailability(facility.availability_status)}
                    ${badgeVerification(facility.verification_status)}
                  </div>
                </div>

                <div class="kv-grid">
                  <div class="kv-item">
                    <div class="kv-label">Opening Hours</div>
                    <div class="kv-val">${esc(facility.opening_hours)}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">Water Availability</div>
                    <div class="kv-val">${esc(facility.water_available)}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">Cleanliness</div>
                    <div class="kv-val">${esc(facility.cleanliness_status)}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">Women's Facilities</div>
                    <div class="kv-val">${esc(facility.womens_facility)}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">Accessibility</div>
                    <div class="kv-val">${esc(facility.accessibility_information)}</div>
                  </div>
                  <div class="kv-item">
                    <div class="kv-label">Last Verified</div>
                    <div class="kv-val">${esc(Utils.formatDate(facility.last_verified_at))}</div>
                  </div>
                  <div class="kv-item" style="grid-column: 1 / -1;">
                    <div class="kv-label">Access Conditions</div>
                    <div class="kv-val">${esc(facility.access_conditions)}</div>
                  </div>
                </div>

                ${
                  days > 14
                    ? `<div class="alert-banner alert-warning" style="margin-top:14px; margin-bottom:0;">
                         ${Icons.alertTriangle(17)}
                         <div>Older verification date (${days} days ago). Older records do not confirm current access.</div>
                       </div>`
                    : ''
                }
              </div>

              <!-- Ratings & Reviews Section -->
              <div class="card" id="reviews-section">
                <h2 class="card-title">Community Ratings &amp; Reviews</h2>

                ${renderRatingSummary(ratingStats)}

                <div id="review-form-feedback"></div>

                <form id="submit-review-form" novalidate style="padding-bottom: 18px; border-bottom: 1px solid var(--color-border); margin-bottom: 18px;">
                  <h3 style="font-size:0.96rem; margin-bottom:10px;">Rate This Facility</h3>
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
                      <button type="submit" class="btn btn-primary" id="rev-submit-btn">
                        Submit Review
                      </button>
                      <span class="field-hint">Submitted reviews enter moderation (Pending) before appearing publicly.</span>
                    </div>
                  </div>
                </form>

                <h3 id="approved-reviews-heading" style="font-size:0.96rem; margin-bottom:10px;">Approved Worker Reviews (${ratingStats.count})</h3>
                ${
                  approvedReviews.length === 0
                    ? '<p class="field-hint" style="margin-bottom:0;">No reviews yet – be the first to share your experience.</p>'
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
                            ${r.review_text ? `<p style="margin-bottom:6px; font-size:0.9rem;">${esc(r.review_text)}</p>` : ''}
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
              <div class="card">
                <h2 class="card-title">Reliability Indicator</h2>
                <div class="alert-banner alert-${reliability.tone === 'success' ? 'success' : reliability.tone === 'error' ? 'error' : 'warning'}" style="margin-bottom:12px;">
                  <div>
                    <strong>${esc(reliability.level)}</strong>
                    <div>${esc(reliability.summary)}</div>
                  </div>
                </div>
                <div class="field-hint" style="display:flex; flex-direction:column; gap:6px;">
                  <div><strong>Verified:</strong> ${esc(STATUS_DEFINITIONS.Verified)}</div>
                  <div><strong>Unverified:</strong> ${esc(STATUS_DEFINITIONS.Unverified)}</div>
                  <div><strong>Reported:</strong> ${esc(STATUS_DEFINITIONS.Reported)}</div>
                </div>
              </div>

              <div style="margin-top:16px;">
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
                              <div class="field-hint">${esc(alt.area)} &bull; Water: ${esc(alt.water_available)}</div>
                            </div>
                            <a href="#details/${encodeURIComponent(alt.id)}" class="btn btn-secondary btn-sm">View</a>
                          </div>`
                            )
                            .join('')
                    }
                  </div>
                </details>

                <details class="collapsible-box">
                  <summary>On-Site QR Feedback Sticker Concept</summary>
                  <div class="collapsible-body">
                    <div style="display:flex; align-items:center; gap:12px;">
                      <div style="border:1px solid var(--color-border); padding:4px; border-radius:4px;">${renderQRGraphic()}</div>
                      <div>
                        <p class="field-hint" style="margin-bottom:6px;">Quick scan link for workers at the entrance.</p>
                        <a href="#report?facility=${encodeURIComponent(facility.id)}&source=qr" class="btn btn-secondary btn-sm">Simulate QR Report</a>
                      </div>
                    </div>
                  </div>
                </details>
              </div>
            </aside>
          </div>
        </div>
      </section>
    `;

    bindReviewForm(facility.id, container);
  } catch (err) {
    container.innerHTML = `
      <section class="page-section">
        <div class="container">
          <div class="alert-banner alert-error" role="alert">
            ${Icons.alertTriangle(18)}
            <div><strong>Error loading facility:</strong> ${esc(err.message)}</div>
          </div>
          <a href="#home" class="btn btn-secondary">Back to Toilet Finder</a>
        </div>
      </section>
    `;
  }
}

function renderRatingSummary(stats) {
  if (!stats || stats.count === 0) {
    return `
      <div class="alert-banner alert-info" style="margin-bottom:16px;">
        <div>No reviews yet – be the first to share your experience.</div>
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

function bindReviewForm(facilityId, container) {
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
    if (submitting) return;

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
              <strong>Thank you! Your ${selectedRating}-star review has been saved.</strong>
              <div>It is currently <strong>Pending</strong> moderation and will appear publicly once approved in Admin.</div>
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
        submitBtn.textContent = 'Submit Review';
      }
    }
  });
}
