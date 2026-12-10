/**
 * ToiletSure — Worker Home, Toilet Finder & How It Works Views
 * Includes accurate Haversine distances, Bengaluru opening-hours calculation,
 * card reliability summaries, offline cache disclosure, and EN/KN/HI translations.
 */

import { DataService } from '../services/dataService.js';
import { BENGALURU_AREAS, STATUS_DEFINITIONS, Icons, Utils } from '../services/sampleData.js';
import { calculateOpeningStatus } from '../utils/openingHours.js';
import { t, translateValue } from '../i18n/translations.js';

const CLEANLINESS_RANK = { Good: 1, Average: 2, Poor: 3, Unknown: 4 };

const state = {
  searchQuery: '',
  availability: 'All',
  verification: 'All',
  water: 'All',
  cleanliness: 'All',
  womensOnly: false,
  accessibleOnly: false,
  sortBy: 'distance',
  viewMode: 'list',
  userGeo: null,
  geoNoteKey: '',
  leafletMap: null,
  facilitiesCache: []
};

export function badgeAvailability(status) {
  if (status === 'Open') return `<span class="badge badge-success">${Icons.checkCircle(13)} ${Utils.escapeHTML(t('status.open'))}</span>`;
  if (status === 'Closed') return `<span class="badge badge-error">${Icons.xCircle(13)} ${Utils.escapeHTML(t('status.closed'))}</span>`;
  return `<span class="badge badge-neutral">${Utils.escapeHTML(t('status.unknown'))}</span>`;
}

export function badgeVerification(status) {
  if (status === 'Verified') return `<span class="badge badge-success">${Icons.shieldCheck(13)} ${Utils.escapeHTML(t('status.verified'))}</span>`;
  if (status === 'Reported') return `<span class="badge badge-error">${Icons.alertTriangle(13)} ${Utils.escapeHTML(t('status.reported'))}</span>`;
  return `<span class="badge badge-warning">${Icons.clock(13)} ${Utils.escapeHTML(t('status.unverified'))}</span>`;
}

function badgeWater(water) {
  if (water === 'Available') return `<span class="badge badge-success">${Icons.droplet(13)} ${Utils.escapeHTML(t('status.waterAvailable'))}</span>`;
  if (water === 'Unavailable') return `<span class="badge badge-error">${Icons.droplet(13)} ${Utils.escapeHTML(t('status.waterUnavailable'))}</span>`;
  return `<span class="badge badge-neutral">${Icons.droplet(13)} ${Utils.escapeHTML(t('status.waterUnknown'))}</span>`;
}

export function badgeScheduleStatus(openingHoursStr) {
  const calc = calculateOpeningStatus(openingHoursStr);
  if (!calc.reliable) {
    return `<span class="badge badge-neutral">${Icons.clock(12)} ${Utils.escapeHTML(t('hours.unconfirmed'))}</span>`;
  }
  if (calc.isOpen) {
    return `<span class="badge badge-success">${Icons.clock(12)} ${Utils.escapeHTML(t('hours.openNow'))}</span>`;
  }
  return `<span class="badge badge-error">${Icons.clock(12)} ${Utils.escapeHTML(t('hours.closedNow'))}</span>`;
}

export function getDistanceKm(f) {
  if (!state.userGeo || f.latitude == null || f.longitude == null) {
    return null;
  }
  return Utils.haversineKm(state.userGeo.lat, state.userGeo.lng, f.latitude, f.longitude);
}

function filterAndSort(facilities) {
  const q = state.searchQuery.trim().toLowerCase();
  const list = facilities.filter(f => {
    if (q) {
      const hay = `${f.name} ${f.area} ${f.address} ${f.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (state.availability !== 'All' && f.availability_status !== state.availability) return false;
    if (state.verification !== 'All' && f.verification_status !== state.verification) return false;
    if (state.water !== 'All' && f.water_available !== state.water) return false;
    if (state.cleanliness !== 'All' && f.cleanliness_status !== state.cleanliness) return false;
    if (state.womensOnly && f.womens_facility !== 'Available') return false;
    if (state.accessibleOnly && f.accessibility_information !== 'Accessible') return false;
    return true;
  });

  list.sort((a, b) => {
    if (state.sortBy === 'rating') {
      const aRated = (a.ratingStats?.count || 0) > 0;
      const bRated = (b.ratingStats?.count || 0) > 0;
      if (aRated !== bRated) return aRated ? -1 : 1;
      if (aRated && bRated && a.ratingStats.average !== b.ratingStats.average) {
        return b.ratingStats.average - a.ratingStats.average;
      }
      if ((b.ratingStats?.count || 0) !== (a.ratingStats?.count || 0)) {
        return (b.ratingStats?.count || 0) - (a.ratingStats?.count || 0);
      }
    }
    if (state.sortBy === 'recent') {
      const cmp = (b.last_verified_at || '').localeCompare(a.last_verified_at || '');
      if (cmp !== 0) return cmp;
    }
    if (state.sortBy === 'cleanliness') {
      const ra = CLEANLINESS_RANK[a.cleanliness_status] || 9;
      const rb = CLEANLINESS_RANK[b.cleanliness_status] || 9;
      if (ra !== rb) return ra - rb;
    }

    // Nearest first (handles null distances gracefully by placing unavailable distances after known ones)
    const da = getDistanceKm(a);
    const db = getDistanceKm(b);
    if (da !== null && db !== null) return da - db;
    if (da !== null) return -1;
    if (db !== null) return 1;
    return (a.name || '').localeCompare(b.name || '');
  });

  return list;
}

function activeFilterCount() {
  let c = 0;
  if (state.searchQuery.trim()) c++;
  if (state.availability !== 'All') c++;
  if (state.verification !== 'All') c++;
  if (state.water !== 'All') c++;
  if (state.cleanliness !== 'All') c++;
  if (state.womensOnly) c++;
  if (state.accessibleOnly) c++;
  return c;
}

function resetFilters() {
  state.searchQuery = '';
  state.availability = 'All';
  state.verification = 'All';
  state.water = 'All';
  state.cleanliness = 'All';
  state.womensOnly = false;
  state.accessibleOnly = false;

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  };
  const setCheck = (id, checked) => {
    const el = document.getElementById(id);
    if (el) el.checked = checked;
  };
  setVal('worker-search-input', '');
  setVal('f-avail', 'All');
  setVal('f-verif', 'All');
  setVal('f-water', 'All');
  setVal('f-clean', 'All');
  setCheck('f-womens', false);
  setCheck('f-access', false);
  updateChips();
}

function renderFacilityCard(f) {
  const esc = Utils.escapeHTML;
  const dist = getDistanceKm(f);
  const distText =
    dist !== null
      ? `~${dist} km (${t('card.walkEst', { mins: Math.max(1, Math.round(dist * 12)) })})`
      : t('card.distanceUnavailable');

  const stats = f.ratingStats || { average: null, count: 0 };
  const ratingHTML =
    stats.count > 0
      ? `<span class="stars-inline" aria-hidden="true">${Utils.renderStarsText(stats.average)}</span>
         <strong>${stats.average.toFixed(1)}</strong>
         <span class="field-hint">(${stats.count} ${esc(stats.count === 1 ? t('card.review') : t('card.reviews'))})</span>`
      : `<span class="field-hint">${esc(t('card.notRated'))}</span>`;

  const chk = f.checkinSummary || {};
  const usableCount = Number(chk.recent_usable_count || 0);
  const issueCount = Number(chk.recent_issue_count || 0);
  const complaintCount24h = Number(f.recent_complaint_count || 0);

  const communityParts = [];
  if (usableCount > 0) communityParts.push(t('card.usableConfirmations', { count: usableCount }));
  if (issueCount > 0 || complaintCount24h > 0) {
    communityParts.push(t('card.recentReports', { count: Math.max(issueCount, complaintCount24h) }));
  }
  const communityText = communityParts.length ? communityParts.join(' • ') : t('card.noCheckins');

  const verifiedDateStr = f.last_verified_at ? Utils.formatDate(f.last_verified_at) : t('status.unknown');

  return `
    <article class="facility-card" data-facility-id="${esc(f.id)}">
      <div>
        <div class="facility-card-eyebrow">${esc(f.category)}</div>
        <h3 class="facility-card-title">${esc(f.name)}</h3>
        <div class="facility-card-sub">
          ${Icons.mapPin(14)} <span>${esc(f.area)}</span> &bull; <span>${esc(distText)}</span>
        </div>
      </div>

      <div class="facility-badges">
        ${f.availability_status === 'Closed' ? badgeAvailability('Closed') : badgeScheduleStatus(f.opening_hours)}
        ${badgeVerification(f.verification_status)}
        ${badgeWater(f.water_available)}
        ${
          f.repeated_complaint_warning
            ? `<span class="badge badge-error">${Icons.alertTriangle(12)} ${esc(t('card.multiReports'))}</span>`
            : ''
        }
      </div>

      <div class="card-reliability-row">
        <span>${esc(t('card.lastVerified', { date: verifiedDateStr }))}</span>
        <span>&bull;</span>
        <span>${esc(communityText)}</span>
      </div>

      <div class="facility-card-footer">
        <div class="card-rating-summary">${ratingHTML}</div>
        <a href="#details/${encodeURIComponent(f.id)}" class="btn btn-secondary btn-sm">${esc(t('finder.viewDetails'))} &rarr;</a>
      </div>
    </article>
  `;
}

function renderSchematicMap(container, facilities) {
  const esc = Utils.escapeHTML;
  const minLat = 12.895, maxLat = 13.015;
  const minLng = 77.535, maxLng = 77.655;
  const project = (lat, lng) => ({
    x: Math.max(24, Math.min(576, Math.round(40 + ((lng - minLng) / (maxLng - minLng)) * 520))),
    y: Math.max(24, Math.min(316, Math.round(300 - ((lat - minLat) / (maxLat - minLat)) * 260)))
  });

  const pins = facilities
    .filter(f => f.latitude != null && f.longitude != null)
    .map((f, idx) => {
      const pt = project(f.latitude, f.longitude);
      const fill =
        f.availability_status === 'Closed' || f.verification_status === 'Reported'
          ? '#BF5555'
          : f.verification_status === 'Verified'
          ? '#477A62'
          : '#D7A34A';
      return `
        <g class="schematic-pin" tabindex="0" role="button" data-pin-id="${esc(f.id)}" aria-label="${esc(f.name)}">
          <circle cx="${pt.x}" cy="${pt.y}" r="11" fill="${fill}" stroke="#FFFFFF" stroke-width="2"></circle>
          <text x="${pt.x}" y="${pt.y + 4}" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700">${idx + 1}</text>
        </g>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="schematic-map-grid">
      <div class="schematic-canvas">
        <svg viewBox="0 0 600 340" width="100%" height="340" role="img" aria-label="Bengaluru facility locations">
          <rect width="600" height="340" fill="transparent"></rect>
          <text x="14" y="22" fill="currentColor" font-size="11" font-weight="700">Bengaluru Area Map</text>
          ${BENGALURU_AREAS.map(a => {
            const pt = project(a.lat, a.lng);
            return `<text x="${pt.x}" y="${pt.y - 14}" text-anchor="middle" fill="#747D76" font-size="10">${esc(a.name)}</text>`;
          }).join('')}
          ${pins}
        </svg>
      </div>
      <div class="schematic-sidebar">
        ${facilities
          .map(
            (f, i) => `
          <div class="map-pin-item">
            <div>
              <strong>${i + 1}. ${esc(f.name)}</strong>
              <div class="field-hint">${esc(f.area)} &bull; ${esc(translateValue(f.availability_status))}</div>
            </div>
            <a href="#details/${encodeURIComponent(f.id)}" class="btn btn-secondary btn-sm">${esc(t('finder.viewDetails'))}</a>
          </div>`
          )
          .join('')}
      </div>
    </div>
  `;

  container.querySelectorAll('[data-pin-id]').forEach(el => {
    const go = () => {
      window.location.hash = `#details/${encodeURIComponent(el.getAttribute('data-pin-id'))}`;
    };
    el.addEventListener('click', go);
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        go();
      }
    });
  });
}

function mountMap(facilities) {
  const mapRoot = document.getElementById('ts-map-container');
  if (!mapRoot) return;

  if (state.leafletMap) {
    state.leafletMap.remove();
    state.leafletMap = null;
  }

  if (typeof window.L === 'undefined' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    renderSchematicMap(mapRoot, facilities);
    return;
  }

  mapRoot.innerHTML = `<div id="ts-leaflet-canvas" class="leaflet-map-box"></div>`;
  try {
    const center = state.userGeo ? [state.userGeo.lat, state.userGeo.lng] : [12.935, 77.59];
    const map = window.L.map(document.getElementById('ts-leaflet-canvas')).setView(center, 12);
    state.leafletMap = map;

    let errors = 0;
    const tiles = window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors'
    });
    tiles.on('tileerror', () => {
      errors++;
      if (errors >= 3 && state.leafletMap === map) {
        map.remove();
        state.leafletMap = null;
        renderSchematicMap(mapRoot, facilities);
      }
    });
    tiles.addTo(map);

    const bounds = [];
    facilities.forEach(f => {
      if (f.latitude == null || f.longitude == null) return;
      const fill =
        f.availability_status === 'Closed' || f.verification_status === 'Reported'
          ? '#BF5555'
          : f.verification_status === 'Verified'
          ? '#477A62'
          : '#D7A34A';
      const marker = window.L.circleMarker([f.latitude, f.longitude], {
        radius: 8,
        fillColor: fill,
        color: '#FFFFFF',
        weight: 2,
        fillOpacity: 0.95
      }).addTo(map);

      const ratingLine =
        f.ratingStats?.count > 0
          ? `${t('finder.sortRating')}: ${f.ratingStats.average.toFixed(1)}/5 (${f.ratingStats.count})`
          : t('card.notRated');
      marker.bindPopup(
        `<strong>${Utils.escapeHTML(f.name)}</strong><br>${Utils.escapeHTML(f.area)} &bull; ${Utils.escapeHTML(translateValue(f.availability_status))}<br>${Utils.escapeHTML(ratingLine)}<br><a href="#details/${encodeURIComponent(f.id)}">${Utils.escapeHTML(t('finder.viewDetails'))} &rarr;</a>`
      );
      bounds.push([f.latitude, f.longitude]);
    });
    if (bounds.length) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
  } catch {
    renderSchematicMap(mapRoot, facilities);
  }
}

function renderResults() {
  const area = document.getElementById('finder-results-area');
  const countEl = document.getElementById('finder-count');
  const clearBtn = document.getElementById('clear-filters-btn');
  if (!area) return;

  const filtered = filterAndSort(state.facilitiesCache);
  const activeCount = activeFilterCount();

  if (countEl) {
    countEl.textContent =
      filtered.length === 1 ? t('finder.shownOne') : t('finder.shown', { count: filtered.length });
  }
  if (clearBtn) {
    clearBtn.hidden = activeCount === 0;
    clearBtn.textContent = `${t('finder.clearFilters')} (${activeCount})`;
  }

  if (!filtered.length) {
    area.innerHTML = `
      <div class="empty-state">
        <h3>${Utils.escapeHTML(t('finder.emptyTitle'))}</h3>
        <p>${Utils.escapeHTML(t('finder.emptyBody'))}</p>
        <button type="button" class="btn btn-primary" id="empty-reset-btn">${Utils.escapeHTML(t('finder.resetFilters'))}</button>
      </div>
    `;
    document.getElementById('empty-reset-btn')?.addEventListener('click', () => {
      resetFilters();
      renderResults();
    });
    return;
  }

  if (state.viewMode === 'map') {
    area.innerHTML = `
      <div class="map-wrapper">
        <div class="map-notice">
          <span>Bengaluru facility locations</span>
          <span>Green = ${Utils.escapeHTML(t('status.verified'))} &bull; Amber = ${Utils.escapeHTML(t('status.unverified'))} &bull; Red = ${Utils.escapeHTML(t('status.reported'))} / ${Utils.escapeHTML(t('status.closed'))}</span>
        </div>
        <div id="ts-map-container"></div>
      </div>
    `;
    mountMap(filtered);
  } else {
    area.innerHTML = `<div class="facilities-grid">${filtered.map(renderFacilityCard).join('')}</div>`;
  }
}

export async function renderWorkerView(container, scrollToFinder = false) {
  const esc = Utils.escapeHTML;

  container.innerHTML = `
    <section class="hero-section">
      <div class="container hero-layout">
        <div>
          <div class="hero-eyebrow">${Icons.shieldCheck(13)} ${esc(t('hero.eyebrow'))}</div>
          <h1 class="hero-title">${esc(t('hero.title'))}</h1>
          <p class="hero-subtitle">${esc(t('hero.subtitle'))}</p>
        </div>

        <div class="search-box">
          <form id="worker-search-form" class="search-row" role="search">
            <div class="search-input-wrap">
              <span class="search-input-icon">${Icons.search(16)}</span>
              <label for="worker-search-input" class="sr-only">${esc(t('hero.searchPlaceholder'))}</label>
              <input
                id="worker-search-input"
                type="search"
                class="search-input"
                placeholder="${esc(t('hero.searchPlaceholder'))}"
                value="${esc(state.searchQuery)}"
              >
            </div>
            <button type="submit" class="btn btn-primary">${esc(t('hero.searchBtn'))}</button>
            <button type="button" class="btn btn-secondary" id="near-me-btn">${Icons.locate(15)} ${esc(t('hero.nearMe'))}</button>
          </form>

          <div class="quick-areas" aria-label="Bengaluru areas">
            <span class="quick-areas-label">${esc(t('hero.areasLabel'))}</span>
            ${BENGALURU_AREAS.map(a => {
              const active = state.searchQuery.trim().toLowerCase() === a.name.toLowerCase();
              return `<button type="button" class="area-chip ${active ? 'is-selected' : ''}" data-area-chip="${esc(a.name)}">${esc(a.name)}</button>`;
            }).join('')}
          </div>
          ${state.geoNoteKey ? `<p class="field-hint" id="geo-status-note" style="margin: 6px 0 0;" aria-live="polite">${esc(t(state.geoNoteKey))}</p>` : '<p class="field-hint" id="geo-status-note" style="margin: 6px 0 0;" aria-live="polite"></p>'}
        </div>
      </div>
    </section>

    <section class="finder-section" id="finder-section">
      <div class="container">
        <div id="offline-cache-banner"></div>

        <div class="finder-controls">
          <div class="finder-top-bar">
            <div>
              <div class="results-title" id="finder-count">${esc(t('finder.loading'))}</div>
              <div class="results-meta" id="finder-mode-meta"></div>
            </div>

            <div class="finder-actions-right">
              <label for="sort-select" class="sr-only">Sort facilities</label>
              <select id="sort-select" class="select-control">
                <option value="distance" ${state.sortBy === 'distance' ? 'selected' : ''}>${esc(t('finder.sortNearest'))}</option>
                <option value="rating" ${state.sortBy === 'rating' ? 'selected' : ''}>${esc(t('finder.sortRating'))}</option>
                <option value="recent" ${state.sortBy === 'recent' ? 'selected' : ''}>${esc(t('finder.sortRecent'))}</option>
                <option value="cleanliness" ${state.sortBy === 'cleanliness' ? 'selected' : ''}>${esc(t('finder.sortClean'))}</option>
              </select>

              <div class="view-toggle" role="group" aria-label="View mode">
                <button type="button" class="view-toggle-btn ${state.viewMode === 'list' ? 'is-active' : ''}" data-view="list">${Icons.list(14)} ${esc(t('finder.list'))}</button>
                <button type="button" class="view-toggle-btn ${state.viewMode === 'map' ? 'is-active' : ''}" data-view="map">${Icons.map(14)} ${esc(t('finder.map'))}</button>
              </div>
            </div>
          </div>

          <div class="filters-row">
            <div class="filter-item">
              <label for="f-avail">${esc(t('finder.filterAvail'))}</label>
              <select id="f-avail" class="select-control">
                <option value="All" ${state.availability === 'All' ? 'selected' : ''}>${esc(t('finder.all'))}</option>
                <option value="Open" ${state.availability === 'Open' ? 'selected' : ''}>${esc(t('status.open'))}</option>
                <option value="Closed" ${state.availability === 'Closed' ? 'selected' : ''}>${esc(t('status.closed'))}</option>
                <option value="Unknown" ${state.availability === 'Unknown' ? 'selected' : ''}>${esc(t('status.unknown'))}</option>
              </select>
            </div>
            <div class="filter-item">
              <label for="f-verif">${esc(t('finder.filterVerif'))}</label>
              <select id="f-verif" class="select-control">
                <option value="All" ${state.verification === 'All' ? 'selected' : ''}>${esc(t('finder.all'))}</option>
                <option value="Verified" ${state.verification === 'Verified' ? 'selected' : ''}>${esc(t('status.verified'))}</option>
                <option value="Unverified" ${state.verification === 'Unverified' ? 'selected' : ''}>${esc(t('status.unverified'))}</option>
                <option value="Reported" ${state.verification === 'Reported' ? 'selected' : ''}>${esc(t('status.reported'))}</option>
              </select>
            </div>
            <div class="filter-item">
              <label for="f-water">${esc(t('finder.filterWater'))}</label>
              <select id="f-water" class="select-control">
                <option value="All" ${state.water === 'All' ? 'selected' : ''}>${esc(t('finder.all'))}</option>
                <option value="Available" ${state.water === 'Available' ? 'selected' : ''}>${esc(t('status.available'))}</option>
                <option value="Unavailable" ${state.water === 'Unavailable' ? 'selected' : ''}>${esc(t('status.unavailable'))}</option>
                <option value="Unknown" ${state.water === 'Unknown' ? 'selected' : ''}>${esc(t('status.unknown'))}</option>
              </select>
            </div>
            <div class="filter-item">
              <label for="f-clean">${esc(t('finder.filterClean'))}</label>
              <select id="f-clean" class="select-control">
                <option value="All" ${state.cleanliness === 'All' ? 'selected' : ''}>${esc(t('finder.all'))}</option>
                <option value="Good" ${state.cleanliness === 'Good' ? 'selected' : ''}>${esc(t('status.good'))}</option>
                <option value="Average" ${state.cleanliness === 'Average' ? 'selected' : ''}>${esc(t('status.average'))}</option>
                <option value="Poor" ${state.cleanliness === 'Poor' ? 'selected' : ''}>${esc(t('status.poor'))}</option>
              </select>
            </div>
          </div>

          <div class="filters-checks">
            <div class="checkbox-group">
              <label class="checkbox-label">
                <input type="checkbox" id="f-womens" ${state.womensOnly ? 'checked' : ''}>
                <span>${esc(t('finder.womens'))}</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" id="f-access" ${state.accessibleOnly ? 'checked' : ''}>
                <span>${esc(t('finder.accessible'))}</span>
              </label>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="clear-filters-btn" hidden>${esc(t('finder.clearFilters'))}</button>
          </div>
        </div>

        <div id="finder-results-area">
          <div class="loading-panel">${esc(t('finder.loading'))}</div>
        </div>

        <section class="compact-how-section" aria-label="How ToiletSure works">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <h2 style="margin-bottom:0;">${esc(t('nav.howItWorks'))}</h2>
            <a href="#how-it-works" class="btn btn-ghost btn-sm">${esc(t('finder.viewDetails'))} &rarr;</a>
          </div>
          <div class="compact-steps">
            <div class="compact-step">
              <div class="compact-step-head">
                <span class="compact-step-num">1</span>
                <strong>Search your area</strong>
              </div>
              Filter nearby facilities by open status, running water, cleanliness, women's access, and step-free entry.
            </div>
            <div class="compact-step">
              <div class="compact-step-head">
                <span class="compact-step-num">2</span>
                <strong>Check verification &amp; ratings</strong>
              </div>
              See when a facility was last checked alongside real ratings and recent user check-ins.
            </div>
            <div class="compact-step">
              <div class="compact-step-head">
                <span class="compact-step-num">3</span>
                <strong>Confirm, rate or report</strong>
              </div>
              Share a quick check-in, rate your experience, or report locked gates and water shortages.
            </div>
          </div>
        </section>
      </div>
    </section>
  `;

  bindWorkerEvents(container);

  if (scrollToFinder) {
    document.getElementById('finder-section')?.scrollIntoView({ behavior: 'smooth' });
  }

  await loadFacilitiesAndRender();
}

async function loadFacilitiesAndRender() {
  const area = document.getElementById('finder-results-area');
  const metaEl = document.getElementById('finder-mode-meta');
  const offlineEl = document.getElementById('offline-cache-banner');
  if (!area) return;

  try {
    state.facilitiesCache = await DataService.fetchFacilitiesWithRatings();
    const cacheState = DataService.getCacheState();
    const modeInfo = DataService.getModeInfo();

    if (offlineEl) {
      if (cacheState.fromCache) {
        const timeStr = cacheState.cachedAt
          ? new Date(cacheState.cachedAt).toLocaleString('en-IN')
          : 'earlier';
        offlineEl.innerHTML = `
          <div class="alert-banner alert-warning" role="status">
            ${Icons.wifiOff(17)}
            <div>${Utils.escapeHTML(t('offline.banner', { time: timeStr }))}</div>
          </div>
        `;
      } else {
        offlineEl.innerHTML = '';
      }
    }

    if (metaEl) {
      metaEl.textContent = cacheState.fromCache
        ? 'Offline cached view'
        : modeInfo.isLiveDatabase
        ? 'Showing nearby public and partner toilet listings.'
        : 'Showing illustrative Bengaluru listings.';
    }
    renderResults();
  } catch (err) {
    area.innerHTML = `
      <div class="alert-banner alert-warning" role="alert">
        ${Icons.alertTriangle(18)}
        <div>
          <strong>Live facility updates are currently unavailable.</strong>
          <div>${Utils.escapeHTML(err.message || 'Please check your connection and try again.')}</div>
          <div style="margin-top:8px;">
            <button type="button" class="btn btn-secondary btn-sm" id="switch-demo-fallback-btn">
              View Illustrative Directory
            </button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('switch-demo-fallback-btn')?.addEventListener('click', () => {
      DataService.enableDemoFallback(err.message);
      loadFacilitiesAndRender();
    });
  }
}

function bindWorkerEvents() {
  const input = document.getElementById('worker-search-input');

  document.getElementById('worker-search-form')?.addEventListener('submit', e => {
    e.preventDefault();
    state.searchQuery = input ? input.value : '';
    renderResults();
    updateChips();
  });

  input?.addEventListener('input', e => {
    state.searchQuery = e.target.value;
    renderResults();
    updateChips();
  });

  document.querySelectorAll('[data-area-chip]').forEach(btn => {
    btn.addEventListener('click', () => {
      const areaName = btn.getAttribute('data-area-chip');
      state.searchQuery =
        state.searchQuery.trim().toLowerCase() === areaName.toLowerCase() ? '' : areaName;
      if (input) input.value = state.searchQuery;
      updateChips();
      renderResults();
    });
  });

  document.getElementById('near-me-btn')?.addEventListener('click', () => {
    const noteEl = document.getElementById('geo-status-note');
    if (!navigator.geolocation) {
      state.geoNoteKey = 'hero.geoUnsupported';
      if (noteEl) noteEl.textContent = t(state.geoNoteKey);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      pos => {
        state.userGeo = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        state.sortBy = 'distance';
        const sortSel = document.getElementById('sort-select');
        if (sortSel) sortSel.value = 'distance';
        state.geoNoteKey = 'hero.geoGranted';
        if (noteEl) noteEl.textContent = t(state.geoNoteKey);
        renderResults();
      },
      err => {
        state.userGeo = null;
        if (err.code === 1) state.geoNoteKey = 'hero.geoDenied';
        else if (err.code === 3) state.geoNoteKey = 'hero.geoTimeout';
        else state.geoNoteKey = 'hero.geoUnavailable';
        if (noteEl) noteEl.textContent = t(state.geoNoteKey);
        renderResults();
      },
      { timeout: 7000, maximumAge: 60000 }
    );
  });

  const selects = [
    ['f-avail', 'availability'],
    ['f-verif', 'verification'],
    ['f-water', 'water'],
    ['f-clean', 'cleanliness'],
    ['sort-select', 'sortBy']
  ];
  selects.forEach(([id, key]) => {
    document.getElementById(id)?.addEventListener('change', e => {
      state[key] = e.target.value;
      renderResults();
    });
  });

  document.getElementById('f-womens')?.addEventListener('change', e => {
    state.womensOnly = e.target.checked;
    renderResults();
  });

  document.getElementById('f-access')?.addEventListener('change', e => {
    state.accessibleOnly = e.target.checked;
    renderResults();
  });

  document.querySelectorAll('[data-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.viewMode = btn.getAttribute('data-view');
      document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('is-active', b === btn));
      renderResults();
    });
  });

  document.getElementById('clear-filters-btn')?.addEventListener('click', () => {
    resetFilters();
    renderResults();
  });
}

function updateChips() {
  const q = state.searchQuery.trim().toLowerCase();
  document.querySelectorAll('[data-area-chip]').forEach(btn => {
    btn.classList.toggle('is-selected', q === btn.getAttribute('data-area-chip').toLowerCase());
  });
}

export function renderHowItWorksView(container) {
  const esc = Utils.escapeHTML;
  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="page-header-bar">
          <div>
            <h1>${esc(t('nav.howItWorks'))}</h1>
            <p class="page-intro">
              Find clean, open, and water-equipped toilets across Bengaluru without guesswork.
            </p>
          </div>
          <a href="#home" class="btn btn-primary btn-sm">${esc(t('nav.findToilets'))}</a>
        </div>

        <div class="compact-steps" style="margin-bottom: 18px;">
          <div class="compact-step">
            <div class="compact-step-head">
              <span class="compact-step-num">1</span>
              <strong>Search Before You Walk</strong>
            </div>
            Enter your work area or tap Near Me to calculate accurate distances to nearby public and partner toilets.
          </div>
          <div class="compact-step">
            <div class="compact-step-head">
              <span class="compact-step-num">2</span>
              <strong>Confirm Water &amp; Schedule</strong>
            </div>
            See opening hours calculated in Bengaluru local time alongside recent community check-ins and user reviews.
          </div>
          <div class="compact-step">
            <div class="compact-step-head">
              <span class="compact-step-num">3</span>
              <strong>Keep Information Fresh</strong>
            </div>
            Submit a quick check-in, rate your experience, or report locked gates and water shortages.
          </div>
        </div>

        <div class="details-grid">
          <div class="card">
            <h2 class="card-title">Understanding Status Labels</h2>
            <div style="display:flex; flex-direction:column; gap:10px; font-size:0.88rem;">
              <div><strong>${esc(t('status.verified'))}:</strong> ${esc(STATUS_DEFINITIONS.Verified)}</div>
              <div><strong>${esc(t('status.unverified'))}:</strong> ${esc(STATUS_DEFINITIONS.Unverified)}</div>
              <div><strong>${esc(t('status.reported'))}:</strong> ${esc(STATUS_DEFINITIONS.Reported)}</div>
              <div><strong>${esc(t('status.closed'))}:</strong> ${esc(STATUS_DEFINITIONS.Closed)}</div>
            </div>
          </div>

          <div class="card-subtle">
            <h2 class="card-title">For Local Businesses</h2>
            <p style="font-size:0.88rem; color:var(--color-text-muted); margin-bottom:12px;">
              Petrol pumps, restaurants, and commercial complexes can list their washrooms for outdoor workers with clear opening hours and access terms.
            </p>
            <div class="action-btn-group">
              <a href="#partner" class="btn btn-secondary btn-sm">${esc(t('nav.partner'))}</a>
              <a href="#report" class="btn btn-ghost btn-sm">${esc(t('nav.report'))}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}
