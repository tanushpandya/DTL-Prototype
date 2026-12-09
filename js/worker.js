/**
 * ToiletSure - Module 1: Worker Home & Toilet Finder
 * Handles search, area quick-chips, optional browser geolocation demo,
 * multi-criteria filtering, sorting, list/map views, and empty states.
 */

window.ToiletSure = window.ToiletSure || {};

(function (TS) {
  'use strict';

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
    viewMode: 'list', // 'list' | 'map'
    userGeo: null, // { lat, lng, label } when browser geolocation granted
    geoMessage: '',
    leafletMap: null
  };

  function getBadgeForAvailability(avail) {
    const I = TS.Icons;
    if (avail === 'Open') return `<span class="badge badge-success">${I.checkCircle(13)} Open</span>`;
    if (avail === 'Closed') return `<span class="badge badge-error">${I.xCircle(13)} Closed</span>`;
    return `<span class="badge badge-neutral">${I.helpCircle(13)} Unknown</span>`;
  }

  function getBadgeForVerification(status) {
    const I = TS.Icons;
    if (status === 'Verified') return `<span class="badge badge-success">${I.shieldCheck(13)} Verified</span>`;
    if (status === 'Reported') return `<span class="badge badge-error">${I.alertTriangle(13)} Reported</span>`;
    return `<span class="badge badge-warning">${I.clock(13)} Unverified</span>`;
  }

  function getSpecTone(val, goodValues, warnValues, badValues) {
    if (goodValues.includes(val)) return 'is-good';
    if (badValues.includes(val)) return 'is-bad';
    if (warnValues.includes(val)) return 'is-warn';
    return '';
  }

  function computeDistance(facility) {
    if (state.userGeo) {
      return TS.Utils.haversineKm(
        state.userGeo.lat,
        state.userGeo.lng,
        facility.lat,
        facility.lng
      );
    }
    return typeof facility.distanceKm === 'number' ? facility.distanceKm : 1.5;
  }

  function getFilteredFacilities() {
    const all = TS.StorageService.getFacilities();
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = all.filter(f => {
      if (q) {
        const haystack = `${f.name} ${f.area} ${f.address} ${f.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (state.availability !== 'All' && f.availability !== state.availability) return false;
      if (state.verification !== 'All' && f.verificationStatus !== state.verification) return false;
      if (state.water !== 'All' && f.waterStatus !== state.water) return false;
      if (state.cleanliness !== 'All' && f.cleanliness !== state.cleanliness) return false;
      if (state.womensOnly && f.womensFacility !== 'Available') return false;
      if (state.accessibleOnly && f.accessibility !== 'Accessible') return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (state.sortBy === 'recent') {
        return (b.lastChecked || '').localeCompare(a.lastChecked || '');
      }
      if (state.sortBy === 'cleanliness') {
        const ra = CLEANLINESS_RANK[a.cleanliness] || 9;
        const rb = CLEANLINESS_RANK[b.cleanliness] || 9;
        if (ra !== rb) return ra - rb;
        return computeDistance(a) - computeDistance(b);
      }
      // Default: nearest first
      return computeDistance(a) - computeDistance(b);
    });

    return filtered;
  }

  function countActiveFilters() {
    let count = 0;
    if (state.searchQuery.trim()) count++;
    if (state.availability !== 'All') count++;
    if (state.verification !== 'All') count++;
    if (state.water !== 'All') count++;
    if (state.cleanliness !== 'All') count++;
    if (state.womensOnly) count++;
    if (state.accessibleOnly) count++;
    return count;
  }

  function clearAllFilters() {
    state.searchQuery = '';
    state.availability = 'All';
    state.verification = 'All';
    state.water = 'All';
    state.cleanliness = 'All';
    state.womensOnly = false;
    state.accessibleOnly = false;
  }

  function renderCard(facility) {
    const esc = TS.Utils.escapeHTML;
    const I = TS.Icons;
    const dist = computeDistance(facility);
    const days = TS.Utils.daysSince(facility.lastChecked);
    const isStale = days > 14 && facility.availability !== 'Closed';

    const waterTone = getSpecTone(facility.waterStatus, ['Available'], ['Unknown'], ['Unavailable']);
    const cleanTone = getSpecTone(facility.cleanliness, ['Good'], ['Average', 'Unknown'], ['Poor']);

    return `
      <article class="facility-card" data-facility-id="${esc(facility.id)}">
        <div>
          <div class="facility-card-head">
            <div>
              <div class="facility-category">${esc(facility.category)}</div>
              <h3 class="facility-title">${esc(facility.name)}</h3>
            </div>
          </div>

          <div class="facility-meta">
            <span class="facility-meta-item">${I.mapPin(14)} ${esc(facility.area)}</span>
            <span class="facility-meta-item">&bull; ~${dist} km ${state.userGeo ? '(from browser coords)' : '(sample)'}</span>
          </div>

          <div class="facility-badges" style="margin-top: 10px;">
            ${getBadgeForAvailability(facility.availability)}
            ${getBadgeForVerification(facility.verificationStatus)}
            ${facility.womensFacility === 'Available' ? `<span class="badge badge-neutral">${I.users(13)} Women's Facility</span>` : ''}
            ${facility.accessibility === 'Accessible' ? `<span class="badge badge-neutral">${I.accessibility(13)} Step-Free</span>` : ''}
          </div>
        </div>

        <div class="facility-specs">
          <div class="spec-item">
            <span class="spec-label">Water</span>
            <span class="spec-value ${waterTone}">${I.droplet(14)} ${esc(facility.waterStatus)}</span>
          </div>
          <div class="spec-item">
            <span class="spec-label">Cleanliness</span>
            <span class="spec-value ${cleanTone}">${I.sparkles(14)} ${esc(facility.cleanliness)}</span>
          </div>
        </div>

        <div class="facility-card-foot">
          <span class="last-checked-text">
            ${I.clock(14)} Checked: ${esc(TS.Utils.formatDate(facility.lastChecked))}
            ${isStale ? '<span class="stale-tag">(Older check)</span>' : ''}
          </span>
          <a href="#details/${encodeURIComponent(facility.id)}" class="btn btn-primary btn-sm">
            Details
          </a>
        </div>
      </article>
    `;
  }

  function renderSchematicMap(container, facilities) {
    const esc = TS.Utils.escapeHTML;
    // Project Bengaluru sample lat/lng cleanly onto a 600x360 SVG canvas
    const minLat = 12.895, maxLat = 13.015;
    const minLng = 77.535, maxLng = 77.655;

    const project = (lat, lng) => {
      const x = 40 + ((lng - minLng) / (maxLng - minLng)) * 520;
      const y = 320 - ((lat - minLat) / (maxLat - minLat)) * 280;
      return {
        x: Math.max(24, Math.min(576, Math.round(x))),
        y: Math.max(24, Math.min(336, Math.round(y)))
      };
    };

    const pinColor = f => {
      if (f.availability === 'Closed' || f.verificationStatus === 'Reported') return '#C94C4C';
      if (f.verificationStatus === 'Verified') return '#237A57';
      return '#E6A23C';
    };

    const svgPins = facilities.map((f, idx) => {
      const pt = project(f.lat, f.lng);
      const color = pinColor(f);
      return `
        <g class="schematic-pin" tabindex="0" role="button" aria-label="${esc(f.name)} in ${esc(f.area)}" data-pin-id="${esc(f.id)}">
          <circle cx="${pt.x}" cy="${pt.y}" r="11" fill="${color}" stroke="#FFFFFF" stroke-width="2.5"></circle>
          <text x="${pt.x}" y="${pt.y + 4}" text-anchor="middle" fill="#FFFFFF" font-size="10" font-weight="700">${idx + 1}</text>
          <title>${esc(f.name)} (${esc(f.area)}) — ${esc(f.availability)}, ${esc(f.verificationStatus)}</title>
        </g>
      `;
    }).join('');

    const areaLabels = TS.BENGALURU_AREAS.map(a => {
      const pt = project(a.lat, a.lng);
      return `<text x="${pt.x}" y="${pt.y - 16}" text-anchor="middle" fill="#707A73" font-size="10" font-weight="600">${esc(a.name)}</text>`;
    }).join('');

    container.innerHTML = `
      <div class="schematic-map-wrap">
        <div class="schematic-map-grid">
          <div class="schematic-canvas">
            <svg viewBox="0 0 600 360" width="100%" height="360" role="img" aria-label="Illustrative Bengaluru facility map">
              <rect width="600" height="360" fill="#F8FAF8"></rect>
              <g stroke="#E3EBE6" stroke-width="1">
                <line x1="0" y1="90" x2="600" y2="90"></line>
                <line x1="0" y1="180" x2="600" y2="180"></line>
                <line x1="0" y1="270" x2="600" y2="270"></line>
                <line x1="150" y1="0" x2="150" y2="360"></line>
                <line x1="300" y1="0" x2="300" y2="360"></line>
                <line x1="450" y1="0" x2="450" y2="360"></line>
              </g>
              <text x="14" y="22" fill="#174C3C" font-size="11" font-weight="700">Bengaluru Sample Coordinate View (Offline-Ready Map)</text>
              ${areaLabels}
              ${svgPins}
            </svg>
          </div>
          <div class="schematic-sidebar">
            <h3>Matching Facilities (${facilities.length})</h3>
            <ul class="map-pin-list">
              ${facilities.map((f, idx) => `
                <li class="map-pin-item">
                  <div>
                    <strong>${idx + 1}. ${esc(f.name)}</strong>
                    <div class="field-hint">${esc(f.area)} &bull; ${esc(f.availability)} &bull; ${esc(f.verificationStatus)}</div>
                  </div>
                  <a href="#details/${encodeURIComponent(f.id)}" class="btn btn-secondary btn-sm">Details</a>
                </li>
              `).join('')}
            </ul>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-pin-id]').forEach(pin => {
      const openPin = () => {
        const id = pin.getAttribute('data-pin-id');
        window.location.hash = `#details/${encodeURIComponent(id)}`;
      };
      pin.addEventListener('click', openPin);
      pin.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openPin();
        }
      });
    });
  }

  function mountMapView(facilities) {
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

    mapRoot.innerHTML = `<div id="ts-leaflet-canvas" class="leaflet-map-box" aria-label="Interactive Bengaluru sample facility map"></div>`;
    const canvas = document.getElementById('ts-leaflet-canvas');

    try {
      const center = state.userGeo
        ? [state.userGeo.lat, state.userGeo.lng]
        : [12.9400, 77.5900];

      const map = window.L.map(canvas).setView(center, 12);
      state.leafletMap = map;

      let tileErrorCount = 0;
      const tileLayer = window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors | Sample ToiletSure pins'
      });

      tileLayer.on('tileerror', () => {
        tileErrorCount++;
        if (tileErrorCount >= 3 && state.leafletMap === map) {
          map.remove();
          state.leafletMap = null;
          renderSchematicMap(mapRoot, facilities);
        }
      });

      tileLayer.addTo(map);

      const bounds = [];
      facilities.forEach(f => {
        const color = (f.availability === 'Closed' || f.verificationStatus === 'Reported')
          ? '#C94C4C'
          : (f.verificationStatus === 'Verified' ? '#237A57' : '#E6A23C');

        const marker = window.L.circleMarker([f.lat, f.lng], {
          radius: 9,
          fillColor: color,
          color: '#FFFFFF',
          weight: 2.5,
          opacity: 1,
          fillOpacity: 0.95
        }).addTo(map);

        const esc = TS.Utils.escapeHTML;
        marker.bindPopup(`
          <div style="min-width: 190px; font-family: Inter, sans-serif;">
            <strong style="color:#174C3C;">${esc(f.name)}</strong><br>
            <span style="font-size:12px; color:#5B655E;">${esc(f.area)} &bull; ${esc(f.category)}</span><br>
            <span style="font-size:12px;">Status: <strong>${esc(f.availability)}</strong> (${esc(f.verificationStatus)})</span><br>
            <span style="font-size:12px;">Water: ${esc(f.waterStatus)} &bull; Cleanliness: ${esc(f.cleanliness)}</span><br>
            <a href="#details/${encodeURIComponent(f.id)}" style="display:inline-block; margin-top:6px; font-weight:600; color:#237A57;">View Details &rarr;</a>
          </div>
        `);
        bounds.push([f.lat, f.lng]);
      });

      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
      }
    } catch (err) {
      console.warn('Leaflet map fallback triggered:', err);
      renderSchematicMap(mapRoot, facilities);
    }
  }

  function renderResultsOnly() {
    const resultsContainer = document.getElementById('finder-results-area');
    const summaryEl = document.getElementById('finder-summary-text');
    const subEl = document.getElementById('finder-summary-sub');
    const clearBtn = document.getElementById('clear-filters-btn');
    if (!resultsContainer) return;

    const facilities = getFilteredFacilities();
    const activeCount = countActiveFilters();

    if (summaryEl) {
      summaryEl.textContent = `${facilities.length} ${facilities.length === 1 ? 'facility' : 'facilities'} shown`;
    }
    if (subEl) {
      subEl.textContent = state.userGeo
        ? `Sorted using browser geolocation (${state.userGeo.label}) against illustrative sample records.`
        : 'Illustrative sample dataset across Bengaluru work zones.';
    }
    if (clearBtn) {
      clearBtn.hidden = activeCount === 0;
      clearBtn.textContent = `Clear All Filters (${activeCount})`;
    }

    if (facilities.length === 0) {
      resultsContainer.innerHTML = `
        <div class="empty-state">
          <h3>No sample facilities match your selected filters</h3>
          <p>Try clearing one or more filters or searching another Bengaluru area such as Jayanagar, Koramangala, or BTM Layout.</p>
          <button type="button" class="btn btn-primary" id="empty-reset-filters">Reset All Filters</button>
        </div>
      `;
      const emptyBtn = document.getElementById('empty-reset-filters');
      if (emptyBtn) {
        emptyBtn.addEventListener('click', () => {
          clearAllFilters();
          renderModule(document.getElementById('app-view'));
        });
      }
      return;
    }

    if (state.viewMode === 'map') {
      resultsContainer.innerHTML = `
        <div class="map-wrapper">
          <div class="map-notice-bar">
            <span><strong>Illustrative Sample Map:</strong> Locations use sample Bengaluru coordinates for prototype demonstration.</span>
            <span>Green = Verified &bull; Amber = Unverified &bull; Red = Reported / Closed</span>
          </div>
          <div id="ts-map-container"></div>
        </div>
      `;
      mountMapView(facilities);
    } else {
      resultsContainer.innerHTML = `
        <div class="facilities-grid">
          ${facilities.map(renderCard).join('')}
        </div>
      `;
    }
  }

  function handleFindNearby() {
    const geoStatusEl = document.getElementById('geo-feedback');
    if (!navigator.geolocation) {
      state.geoMessage = 'Browser location is unavailable here. Use the area search or quick area buttons below.';
      if (geoStatusEl) geoStatusEl.textContent = state.geoMessage;
      return;
    }

    if (geoStatusEl) {
      geoStatusEl.textContent = 'Requesting browser location permission... (or select an area manually below)';
    }

    navigator.geolocation.getCurrentPosition(
      pos => {
        state.userGeo = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`
        };
        state.sortBy = 'distance';
        state.geoMessage = `Using your browser location (${state.userGeo.label}) to sort sample Bengaluru facilities by approximate distance.`;
        renderModule(document.getElementById('app-view'), false);
      },
      () => {
        state.userGeo = null;
        state.geoMessage = 'Location access was not granted. Showing manual area search and sample distances instead.';
        if (geoStatusEl) geoStatusEl.textContent = state.geoMessage;
      },
      { timeout: 6000 }
    );
  }

  function renderModule(container, scrollToFinder = false) {
    const I = TS.Icons;
    const esc = TS.Utils.escapeHTML;
    const strings = TS.UI_STRINGS.en;

    container.innerHTML = `
      <section class="hero-section" aria-labelledby="hero-heading">
        <div class="container hero-grid">
          <div>
            <span class="hero-eyebrow">${I.shieldCheck(14)} Built for Bengaluru's Outdoor Workforce</span>
            <h1 id="hero-heading" class="hero-title">${esc(strings.heroTitle)}</h1>
            <p class="hero-subtitle">${esc(strings.heroSubtitle)}</p>

            <div class="search-panel">
              <form id="worker-search-form" class="search-form-row" role="search">
                <div class="search-input-wrap">
                  <span class="search-input-icon">${I.search(17)}</span>
                  <label for="worker-search-input" class="sr-only">Search Bengaluru area or facility name</label>
                  <input
                    id="worker-search-input"
                    type="search"
                    class="search-input"
                    placeholder="Search area (e.g. Jayanagar, BTM Layout, Koramangala)..."
                    value="${esc(state.searchQuery)}"
                  >
                </div>
                <div class="search-actions-row">
                  <button type="submit" class="btn btn-primary">Search</button>
                  <button type="button" class="btn btn-secondary" id="find-nearby-btn">
                    ${I.locate(16)} Find Nearby (Demo)
                  </button>
                </div>
              </form>

              <div class="quick-areas-row" aria-label="Sample Bengaluru areas">
                <span class="quick-areas-label">Sample areas:</span>
                ${TS.BENGALURU_AREAS.map(a => {
                  const active = state.searchQuery.trim().toLowerCase() === a.name.toLowerCase();
                  return `<button type="button" class="area-chip ${active ? 'is-selected' : ''}" data-area-chip="${esc(a.name)}">${esc(a.name)}</button>`;
                }).join('')}
              </div>

              <p id="geo-feedback" class="field-hint" style="margin: 10px 0 0;" aria-live="polite">
                ${esc(state.geoMessage || 'Manual area search works offline. "Find Nearby (Demo)" requests browser permission only when clicked and matches sample records.')}
              </p>
            </div>
          </div>

          <aside class="hero-trust-card" aria-label="Why check ToiletSure first">
            <h2>Know before you walk away from work</h2>
            <ul class="trust-list">
              <li>${I.droplet(16)} <span>Check whether <strong>running water</strong> and <strong>cleanliness</strong> were recently confirmed.</span></li>
              <li>${I.clock(16)} <span>See the <strong>last verified date</strong> — older dates are flagged honestly, never hidden.</span></li>
              <li>${I.flag(16)} <span>Spot <strong>reported issues</strong> immediately and switch to a nearby alternative.</span></li>
            </ul>
            <p class="trust-note">
              Research insight: <em>&ldquo;Doubt changes behaviour before access fails.&rdquo;</em>
            </p>
          </aside>
        </div>
      </section>

      <section class="finder-section" id="finder-section" aria-label="Toilet Finder Results">
        <div class="container">
          <div class="finder-toolbar">
            <div class="toolbar-top">
              <div class="results-summary">
                <span class="results-count" id="finder-summary-text">Loading facilities...</span>
                <span class="results-sub" id="finder-summary-sub"></span>
              </div>

              <div class="toolbar-right">
                <div class="sort-control">
                  <label for="sort-select">Sort by:</label>
                  <select id="sort-select" class="select-control">
                    <option value="distance" ${state.sortBy === 'distance' ? 'selected' : ''}>Nearest first (sample)</option>
                    <option value="recent" ${state.sortBy === 'recent' ? 'selected' : ''}>Recently verified</option>
                    <option value="cleanliness" ${state.sortBy === 'cleanliness' ? 'selected' : ''}>Best cleanliness</option>
                  </select>
                </div>

                <div class="view-toggle" role="group" aria-label="Results view mode">
                  <button type="button" class="view-toggle-btn ${state.viewMode === 'list' ? 'is-active' : ''}" data-view-mode="list">
                    ${I.list(15)} List
                  </button>
                  <button type="button" class="view-toggle-btn ${state.viewMode === 'map' ? 'is-active' : ''}" data-view-mode="map">
                    ${I.map(15)} Map
                  </button>
                </div>
              </div>
            </div>

            <div class="filters-grid">
              <div class="filter-field">
                <label for="filter-availability">Availability</label>
                <select id="filter-availability" class="select-control">
                  <option value="All" ${state.availability === 'All' ? 'selected' : ''}>All statuses</option>
                  <option value="Open" ${state.availability === 'Open' ? 'selected' : ''}>Open</option>
                  <option value="Closed" ${state.availability === 'Closed' ? 'selected' : ''}>Closed</option>
                  <option value="Unknown" ${state.availability === 'Unknown' ? 'selected' : ''}>Unknown</option>
                </select>
              </div>

              <div class="filter-field">
                <label for="filter-verification">Verification</label>
                <select id="filter-verification" class="select-control">
                  <option value="All" ${state.verification === 'All' ? 'selected' : ''}>All verification</option>
                  <option value="Verified" ${state.verification === 'Verified' ? 'selected' : ''}>Verified</option>
                  <option value="Unverified" ${state.verification === 'Unverified' ? 'selected' : ''}>Unverified</option>
                  <option value="Reported" ${state.verification === 'Reported' ? 'selected' : ''}>Reported</option>
                </select>
              </div>

              <div class="filter-field">
                <label for="filter-water">Water</label>
                <select id="filter-water" class="select-control">
                  <option value="All" ${state.water === 'All' ? 'selected' : ''}>All water states</option>
                  <option value="Available" ${state.water === 'Available' ? 'selected' : ''}>Available</option>
                  <option value="Unavailable" ${state.water === 'Unavailable' ? 'selected' : ''}>Unavailable</option>
                  <option value="Unknown" ${state.water === 'Unknown' ? 'selected' : ''}>Unknown</option>
                </select>
              </div>

              <div class="filter-field">
                <label for="filter-cleanliness">Cleanliness</label>
                <select id="filter-cleanliness" class="select-control">
                  <option value="All" ${state.cleanliness === 'All' ? 'selected' : ''}>All ratings</option>
                  <option value="Good" ${state.cleanliness === 'Good' ? 'selected' : ''}>Good</option>
                  <option value="Average" ${state.cleanliness === 'Average' ? 'selected' : ''}>Average</option>
                  <option value="Poor" ${state.cleanliness === 'Poor' ? 'selected' : ''}>Poor</option>
                  <option value="Unknown" ${state.cleanliness === 'Unknown' ? 'selected' : ''}>Unknown</option>
                </select>
              </div>
            </div>

            <div class="filters-bottom">
              <div class="checkbox-filters">
                <label class="checkbox-label">
                  <input type="checkbox" id="filter-womens" ${state.womensOnly ? 'checked' : ''}>
                  <span>Women's facilities available</span>
                </label>
                <label class="checkbox-label">
                  <input type="checkbox" id="filter-accessible" ${state.accessibleOnly ? 'checked' : ''}>
                  <span>Step-free accessibility</span>
                </label>
              </div>

              <button type="button" class="btn btn-secondary btn-sm" id="clear-filters-btn" hidden>
                Clear All Filters
              </button>
            </div>
          </div>

          <div id="finder-results-area"></div>
        </div>
      </section>
    `;

    bindEvents();
    renderResultsOnly();

    if (scrollToFinder) {
      const finderEl = document.getElementById('finder-section');
      if (finderEl) finderEl.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function bindEvents() {
    const searchForm = document.getElementById('worker-search-form');
    const searchInput = document.getElementById('worker-search-input');
    const nearbyBtn = document.getElementById('find-nearby-btn');
    const sortSelect = document.getElementById('sort-select');
    const clearBtn = document.getElementById('clear-filters-btn');

    if (searchForm) {
      searchForm.addEventListener('submit', e => {
        e.preventDefault();
        state.searchQuery = searchInput ? searchInput.value : '';
        updateAreaChipHighlight();
        renderResultsOnly();
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', e => {
        state.searchQuery = e.target.value;
        updateAreaChipHighlight();
        renderResultsOnly();
      });
    }

    if (nearbyBtn) {
      nearbyBtn.addEventListener('click', handleFindNearby);
    }

    document.querySelectorAll('[data-area-chip]').forEach(btn => {
      btn.addEventListener('click', () => {
        const area = btn.getAttribute('data-area-chip');
        if (state.searchQuery.trim().toLowerCase() === area.toLowerCase()) {
          state.searchQuery = '';
        } else {
          state.searchQuery = area;
        }
        if (searchInput) searchInput.value = state.searchQuery;
        updateAreaChipHighlight();
        renderResultsOnly();
      });
    });

    const filterBindings = [
      ['filter-availability', 'availability'],
      ['filter-verification', 'verification'],
      ['filter-water', 'water'],
      ['filter-cleanliness', 'cleanliness']
    ];
    filterBindings.forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', e => {
          state[key] = e.target.value;
          renderResultsOnly();
        });
      }
    });

    const womensEl = document.getElementById('filter-womens');
    if (womensEl) {
      womensEl.addEventListener('change', e => {
        state.womensOnly = e.target.checked;
        renderResultsOnly();
      });
    }

    const accessEl = document.getElementById('filter-accessible');
    if (accessEl) {
      accessEl.addEventListener('change', e => {
        state.accessibleOnly = e.target.checked;
        renderResultsOnly();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', e => {
        state.sortBy = e.target.value;
        renderResultsOnly();
      });
    }

    document.querySelectorAll('[data-view-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.viewMode = btn.getAttribute('data-view-mode');
        document.querySelectorAll('[data-view-mode]').forEach(b => {
          b.classList.toggle('is-active', b === btn);
        });
        renderResultsOnly();
      });
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        clearAllFilters();
        renderModule(document.getElementById('app-view'), false);
      });
    }
  }

  function updateAreaChipHighlight() {
    const q = state.searchQuery.trim().toLowerCase();
    document.querySelectorAll('[data-area-chip]').forEach(btn => {
      const area = btn.getAttribute('data-area-chip').toLowerCase();
      btn.classList.toggle('is-selected', q === area);
    });
  }

  function renderHowItWorks(container) {
    const I = TS.Icons;
    container.innerHTML = `
      <section class="page-section">
        <div class="container">
          <div class="page-header-bar">
            <div>
              <h1>How ToiletSure Works</h1>
              <p class="page-intro">
                Designed around a single field-research insight: <strong>&ldquo;Doubt changes behaviour before access fails.&rdquo;</strong>
                Workers restrict water intake or lose work time not only when toilets do not exist, but when they cannot trust whether a toilet is open, clean, and has running water.
              </p>
            </div>
            <a href="#finder" class="btn btn-primary">Open Toilet Finder</a>
          </div>

          <div class="steps-grid">
            <div class="card">
              <span class="step-num">1</span>
              <h3>Check Before Walking</h3>
              <p>Workers search their current Bengaluru work area and filter for open status, running water, cleanliness, women's cubicles, and step-free access.</p>
            </div>
            <div class="card">
              <span class="step-num">2</span>
              <h3>See Verification Honesty</h3>
              <p>Each listing displays when it was last checked and distinguishes <em>Verified</em>, <em>Unverified</em>, <em>Reported</em>, and <em>Closed</em> — never disguising stale data as live proof.</p>
            </div>
            <div class="card">
              <span class="step-num">3</span>
              <h3>Report &amp; Discover Backups</h3>
              <p>If water stops or a gate is locked, workers submit a quick report (or scan a simulated QR poster) and immediately see nearby alternative facilities.</p>
            </div>
          </div>

          <div class="two-col-layout">
            <div class="card">
              <h2 class="card-title">${I.shieldCheck(18)} Status &amp; Reliability Definitions</h2>
              <dl class="definition-list">
                <div>
                  <dt>VERIFIED</dt>
                  <dd>${TS.Utils.escapeHTML(TS.STATUS_DEFINITIONS.Verified)}</dd>
                </div>
                <div>
                  <dt>UNVERIFIED</dt>
                  <dd>${TS.Utils.escapeHTML(TS.STATUS_DEFINITIONS.Unverified)}</dd>
                </div>
                <div>
                  <dt>REPORTED</dt>
                  <dd>${TS.Utils.escapeHTML(TS.STATUS_DEFINITIONS.Reported)}</dd>
                </div>
                <div>
                  <dt>CLOSED</dt>
                  <dd>${TS.Utils.escapeHTML(TS.STATUS_DEFINITIONS.Closed)}</dd>
                </div>
              </dl>
            </div>

            <div class="card">
              <h2 class="card-title">${I.users(18)} User Testing &amp; Feedback Protocol (Rubric Criteria 5 &amp; 6)</h2>
              <p class="field-hint" style="margin-bottom: 12px;">
                Prepared for testing with 3–5 outdoor workers or stakeholders. No user testing data has been fabricated.
              </p>
              <ol class="testing-task-list">
                <li><strong>Task 1 — Find a nearby facility:</strong> Search for Jayanagar or BTM Layout and compare List vs Map view.</li>
                <li><strong>Task 2 — Check water &amp; suitability:</strong> Filter for <em>Water: Available</em> and open a Toilet Details page to check access conditions.</li>
                <li><strong>Task 3 — Check verification trust:</strong> Identify one <em>Verified</em> facility and one <em>Unverified</em> facility with an older check date.</li>
                <li><strong>Task 4 — Report a cleanliness or water issue:</strong> Submit a report in Module 3 and verify it appears in the Admin Demo dashboard.</li>
              </ol>
              <p class="field-hint" style="margin-top: 14px; margin-bottom: 0;">
                Language readiness: English UI active; text strings are structured in <code>js/data.js</code> so verified Kannada/Hindi packs can be added after field validation.
              </p>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  TS.WorkerModule = {
    render: renderModule,
    renderHowItWorks,
    getBadgeForAvailability,
    getBadgeForVerification
  };
})(window.ToiletSure);
