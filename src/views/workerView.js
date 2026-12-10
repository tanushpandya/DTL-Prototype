/**
 * ToiletSure 2.0 — Worker Home, Toilet Finder & How It Works Views
 * Redesigned to eliminate homepage clutter while preserving search, filters,
 * rating-aware sorting, map/list toggle, and geolocation fallback.
 */

import { DataService } from '../services/dataService.js';
import { BENGALURU_AREAS, STATUS_DEFINITIONS, Icons, Utils } from '../services/sampleData.js';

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
  geoNote: '',
  leafletMap: null,
  facilitiesCache: []
};

export function badgeAvailability(status) {
  if (status === 'Open') return `<span class="badge badge-success">${Icons.checkCircle(13)} Open</span>`;
  if (status === 'Closed') return `<span class="badge badge-error">${Icons.xCircle(13)} Closed</span>`;
  return `<span class="badge badge-neutral">Unknown</span>`;
}

export function badgeVerification(status) {
  if (status === 'Verified') return `<span class="badge badge-success">${Icons.shieldCheck(13)} Verified</span>`;
  if (status === 'Reported') return `<span class="badge badge-error">${Icons.alertTriangle(13)} Reported</span>`;
  return `<span class="badge badge-warning">${Icons.clock(13)} Unverified</span>`;
}

function badgeWater(water) {
  if (water === 'Available') return `<span class="badge badge-success">${Icons.droplet(13)} Water</span>`;
  if (water === 'Unavailable') return `<span class="badge badge-error">${Icons.droplet(13)} No Water</span>`;
  return `<span class="badge badge-neutral">${Icons.droplet(13)} Water Unknown</span>`;
}

function getDistance(f) {
  if (state.userGeo && f.latitude != null && f.longitude != null) {
    return Utils.haversineKm(state.userGeo.lat, state.userGeo.lng, f.latitude, f.longitude);
  }
  return typeof f.distanceKm === 'number' ? f.distanceKm : 1.5;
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
      return getDistance(a) - getDistance(b);
    }
    if (state.sortBy === 'recent') {
      return (b.last_verified_at || '').localeCompare(a.last_verified_at || '');
    }
    if (state.sortBy === 'cleanliness') {
      const ra = CLEANLINESS_RANK[a.cleanliness_status] || 9;
      const rb = CLEANLINESS_RANK[b.cleanliness_status] || 9;
      return ra !== rb ? ra - rb : getDistance(a) - getDistance(b);
    }
    return getDistance(a) - getDistance(b);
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
  const dist = getDistance(f);
  const stats = f.ratingStats || { average: null, count: 0 };
  const ratingHTML =
    stats.count > 0
      ? `<span class="stars-inline" aria-hidden="true">${Utils.renderStarsText(stats.average)}</span>
         <strong>${stats.average.toFixed(1)}</strong>
         <span class="field-hint">(${stats.count} ${stats.count === 1 ? 'review' : 'reviews'})</span>`
      : `<span class="field-hint">Not rated yet</span>`;

  return `
    <article class="facility-card" data-facility-id="${esc(f.id)}">
      <div>
        <div class="facility-card-eyebrow">${esc(f.category)}</div>
        <h3 class="facility-card-title">${esc(f.name)}</h3>
        <div class="facility-card-sub">
          ${Icons.mapPin(14)} <span>${esc(f.area)}</span> &bull; <span>~${dist} km away</span>
        </div>
      </div>

      <div class="facility-badges">
        ${badgeAvailability(f.availability_status)}
        ${badgeVerification(f.verification_status)}
        ${badgeWater(f.water_available)}
      </div>

      <div class="facility-card-footer">
        <div class="card-rating-summary">${ratingHTML}</div>
        <a href="#details/${encodeURIComponent(f.id)}" class="btn btn-secondary btn-sm">View Details &rarr;</a>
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
          <rect width="600" height="340" fill="#F8F8F4"></rect>
          <text x="14" y="22" fill="#193D35" font-size="11" font-weight="700">Bengaluru Area Map (Offline-Ready View)</text>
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
              <div class="field-hint">${esc(f.area)} &bull; ${esc(f.availability_status)}</div>
            </div>
            <a href="#details/${encodeURIComponent(f.id)}" class="btn btn-secondary btn-sm">Details</a>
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

  if (typeof window.L === 'undefined') {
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
          ? `Rating: ${f.ratingStats.average.toFixed(1)}/5 (${f.ratingStats.count})`
          : 'Not rated yet';
      marker.bindPopup(
        `<strong>${Utils.escapeHTML(f.name)}</strong><br>${Utils.escapeHTML(f.area)} &bull; ${Utils.escapeHTML(f.availability_status)}<br>${ratingLine}<br><a href="#details/${encodeURIComponent(f.id)}">Details &rarr;</a>`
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
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'facility' : 'facilities'} shown`;
  }
  if (clearBtn) {
    clearBtn.hidden = activeCount === 0;
    clearBtn.textContent = `Clear Filters (${activeCount})`;
  }

  if (!filtered.length) {
    area.innerHTML = `
      <div class="empty-state">
        <h3>No facilities match your selected filters</h3>
        <p>Try clearing filters or searching another Bengaluru area such as Jayanagar, BTM Layout, or Koramangala.</p>
        <button type="button" class="btn btn-primary" id="empty-reset-btn">Reset All Filters</button>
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
          <span>Green = Verified &bull; Amber = Unverified &bull; Red = Reported / Closed</span>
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
          <div class="hero-eyebrow">${Icons.shieldCheck(13)} Bengaluru Public &amp; Partner Directory</div>
          <h1 class="hero-title">A clean toilet, when you need one.</h1>
          <p class="hero-subtitle">
            Check opening status, running water, and community reviews before stepping away from work.
          </p>
        </div>

        <div class="search-box">
          <form id="worker-search-form" class="search-row" role="search">
            <div class="search-input-wrap">
              <span class="search-input-icon">${Icons.search(16)}</span>
              <label for="worker-search-input" class="sr-only">Search Bengaluru area or toilet name</label>
              <input
                id="worker-search-input"
                type="search"
                class="search-input"
                placeholder="Search area (e.g. Jayanagar, Koramangala)..."
                value="${esc(state.searchQuery)}"
              >
            </div>
            <button type="submit" class="btn btn-primary">Search</button>
            <button type="button" class="btn btn-secondary" id="near-me-btn">${Icons.locate(15)} Near Me</button>
          </form>

          <div class="quick-areas" aria-label="Popular Bengaluru areas">
            <span class="quick-areas-label">Areas:</span>
            ${BENGALURU_AREAS.map(a => {
              const active = state.searchQuery.trim().toLowerCase() === a.name.toLowerCase();
              return `<button type="button" class="area-chip ${active ? 'is-selected' : ''}" data-area-chip="${esc(a.name)}">${esc(a.name)}</button>`;
            }).join('')}
          </div>
          ${state.geoNote ? `<p class="field-hint" style="margin: 6px 0 0;">${esc(state.geoNote)}</p>` : ''}
        </div>
      </div>
    </section>

    <section class="finder-section" id="finder-section">
      <div class="container">
        <div class="finder-controls">
          <div class="finder-top-bar">
            <div>
              <div class="results-title" id="finder-count">Loading facilities...</div>
              <div class="results-meta" id="finder-mode-meta"></div>
            </div>

            <div class="finder-actions-right">
              <label for="sort-select" class="sr-only">Sort facilities</label>
              <select id="sort-select" class="select-control">
                <option value="distance" ${state.sortBy === 'distance' ? 'selected' : ''}>Nearest first</option>
                <option value="rating" ${state.sortBy === 'rating' ? 'selected' : ''}>Highest rated</option>
                <option value="recent" ${state.sortBy === 'recent' ? 'selected' : ''}>Recently verified</option>
                <option value="cleanliness" ${state.sortBy === 'cleanliness' ? 'selected' : ''}>Best cleanliness</option>
              </select>

              <div class="view-toggle" role="group" aria-label="View mode">
                <button type="button" class="view-toggle-btn ${state.viewMode === 'list' ? 'is-active' : ''}" data-view="list">${Icons.list(14)} List</button>
                <button type="button" class="view-toggle-btn ${state.viewMode === 'map' ? 'is-active' : ''}" data-view="map">${Icons.map(14)} Map</button>
              </div>
            </div>
          </div>

          <div class="filters-row">
            <div class="filter-item">
              <label for="f-avail">Availability</label>
              <select id="f-avail" class="select-control">
                <option value="All" ${state.availability === 'All' ? 'selected' : ''}>All</option>
                <option value="Open" ${state.availability === 'Open' ? 'selected' : ''}>Open</option>
                <option value="Closed" ${state.availability === 'Closed' ? 'selected' : ''}>Closed</option>
                <option value="Unknown" ${state.availability === 'Unknown' ? 'selected' : ''}>Unknown</option>
              </select>
            </div>
            <div class="filter-item">
              <label for="f-verif">Verification</label>
              <select id="f-verif" class="select-control">
                <option value="All" ${state.verification === 'All' ? 'selected' : ''}>All</option>
                <option value="Verified" ${state.verification === 'Verified' ? 'selected' : ''}>Verified</option>
                <option value="Unverified" ${state.verification === 'Unverified' ? 'selected' : ''}>Unverified</option>
                <option value="Reported" ${state.verification === 'Reported' ? 'selected' : ''}>Reported</option>
              </select>
            </div>
            <div class="filter-item">
              <label for="f-water">Water</label>
              <select id="f-water" class="select-control">
                <option value="All" ${state.water === 'All' ? 'selected' : ''}>All</option>
                <option value="Available" ${state.water === 'Available' ? 'selected' : ''}>Available</option>
                <option value="Unavailable" ${state.water === 'Unavailable' ? 'selected' : ''}>Unavailable</option>
                <option value="Unknown" ${state.water === 'Unknown' ? 'selected' : ''}>Unknown</option>
              </select>
            </div>
            <div class="filter-item">
              <label for="f-clean">Cleanliness</label>
              <select id="f-clean" class="select-control">
                <option value="All" ${state.cleanliness === 'All' ? 'selected' : ''}>All</option>
                <option value="Good" ${state.cleanliness === 'Good' ? 'selected' : ''}>Good</option>
                <option value="Average" ${state.cleanliness === 'Average' ? 'selected' : ''}>Average</option>
                <option value="Poor" ${state.cleanliness === 'Poor' ? 'selected' : ''}>Poor</option>
              </select>
            </div>
          </div>

          <div class="filters-checks">
            <div class="checkbox-group">
              <label class="checkbox-label">
                <input type="checkbox" id="f-womens" ${state.womensOnly ? 'checked' : ''}>
                <span>Women's facilities</span>
              </label>
              <label class="checkbox-label">
                <input type="checkbox" id="f-access" ${state.accessibleOnly ? 'checked' : ''}>
                <span>Step-free access</span>
              </label>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="clear-filters-btn" hidden>Clear Filters</button>
          </div>
        </div>

        <div id="finder-results-area">
          <div class="loading-panel">Loading toilet facilities...</div>
        </div>

        <section class="compact-how-section" aria-label="How ToiletSure works">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <h2 style="margin-bottom:0;">How ToiletSure Works</h2>
            <a href="#how-it-works" class="btn btn-ghost btn-sm">Learn More &rarr;</a>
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
              See when a facility was last checked alongside real ratings and feedback from fellow workers.
            </div>
            <div class="compact-step">
              <div class="compact-step-head">
                <span class="compact-step-num">3</span>
                <strong>Rate or report issues</strong>
              </div>
              Leave a 1–5 star review or report water shortages and locked doors to keep listings accurate.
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
  if (!area) return;

  try {
    state.facilitiesCache = await DataService.fetchFacilitiesWithRatings();
    const modeInfo = DataService.getModeInfo();
    if (metaEl) {
      metaEl.textContent = modeInfo.isLiveDatabase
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
          <div>Please try again in a moment, or view our illustrative directory below.</div>
          <div style="margin-top:8px;">
            <button type="button" class="btn btn-secondary btn-sm" id="switch-demo-fallback-btn">
              View Directory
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

function bindWorkerEvents(container) {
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
    if (!navigator.geolocation) {
      state.geoNote = 'Browser geolocation unavailable; please select an area above.';
      renderWorkerView(container, false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        state.userGeo = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        state.sortBy = 'distance';
        state.geoNote = `Sorting by distance from browser coordinates (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}).`;
        renderWorkerView(container, false);
      },
      () => {
        state.geoNote = 'Location permission declined; showing sample distances.';
        renderWorkerView(container, false);
      },
      { timeout: 6000 }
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
            <h1>How ToiletSure Works</h1>
            <p class="page-intro">
              Find clean, open, and water-equipped toilets across Bengaluru without guesswork.
            </p>
          </div>
          <a href="#home" class="btn btn-primary">Find Toilets Nearby</a>
        </div>

        <div class="compact-steps" style="margin-bottom: 24px;">
          <div class="compact-step">
            <span class="compact-step-num">1</span>
            <strong>Search Before You Walk</strong>
            Enter your work area or use location search to see nearby public toilets and partner establishments.
          </div>
          <div class="compact-step">
            <span class="compact-step-num">2</span>
            <strong>Confirm Water &amp; Condition</strong>
            Review running water status, cleanliness, women's access, step-free entry, and community star ratings.
          </div>
          <div class="compact-step">
            <span class="compact-step-num">3</span>
            <strong>Keep Information Fresh</strong>
            Share a rating after your visit or report locked gates and water shortages so others avoid wasted trips.
          </div>
        </div>

        <div class="details-grid">
          <div class="card">
            <h2 class="card-title">Understanding Status Labels</h2>
            <div style="display:flex; flex-direction:column; gap:12px; font-size:0.9rem;">
              <div><strong>Verified:</strong> ${esc(STATUS_DEFINITIONS.Verified)}</div>
              <div><strong>Unverified:</strong> ${esc(STATUS_DEFINITIONS.Unverified)}</div>
              <div><strong>Reported:</strong> ${esc(STATUS_DEFINITIONS.Reported)}</div>
              <div><strong>Closed:</strong> ${esc(STATUS_DEFINITIONS.Closed)}</div>
            </div>
          </div>

          <div class="card">
            <h2 class="card-title">For Local Businesses</h2>
            <p style="font-size:0.9rem; color:var(--color-text-muted); margin-bottom:14px;">
              Petrol pumps, restaurants, and commercial complexes can list their washrooms for outdoor workers with clear opening hours and access terms.
            </p>
            <div class="action-btn-group">
              <a href="#partner" class="btn btn-secondary btn-sm">Partner With Us</a>
              <a href="#report" class="btn btn-ghost btn-sm">Report an Issue</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}
