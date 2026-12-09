# ToiletSure — Civic-Tech Frontend Prototype

**Tagline:** *Reliable toilet access, wherever work takes you.*  
**Problem Domain:** Public sanitation and drinking-water predictability for outdoor workers in Bengaluru, India (street vendors, delivery riders, auto/cab drivers, construction workers, traffic & sanitation workers).  
**Core Design Thinking Insight:** *"Doubt changes behaviour before access fails."*

---

## 1. How to Run Locally

This prototype uses **HTML5, CSS3, and Vanilla JavaScript** only — no build step, backend server, API keys, or external database required.

### Option A: Python Built-in HTTP Server (Recommended)
1. Open a terminal in the `ToiletSure` folder.
2. Run:
   ```bash
   python -m http.server 8080
   ```
3. Open `http://localhost:8080` in your browser.

### Option B: VS Code Live Server
1. Open the `ToiletSure` folder in VS Code.
2. Right-click `index.html` and select **Open with Live Server**.

---

## 2. Project Structure

```text
ToiletSure/
├── index.html          # Shared SPA shell, semantic header, navigation, footer, modal & toast regions
├── README.md           # Documentation, run instructions, testing protocol & demo guide
├── css/
│   └── style.css       # Civic-tech design tokens, responsive layouts, accessible status styles
├── js/
│   ├── data.js         # Central sample Bengaluru facilities, reports, partners, i18n keys & LocalStorage helpers
│   ├── worker.js       # Module 1: Worker Home, search, filters, sorting, List/Map view & How It Works
│   ├── details.js      # Module 2: Toilet Details, reliability indicator, QR sticker sim & alternatives
│   ├── reports.js      # Module 3: Report an Issue form, validation, LocalStorage updates & history
│   ├── partner.js      # Module 4: Business Partner registration, workflow statuses & management view
│   ├── admin.js        # Module 5: Admin Demo KPIs, live charts, facility & complaint management
│   └── app.js          # Hash router, mobile nav toggle, modal dialogs & demo reset controller
└── assets/
    ├── images/
    └── icons/
```

---

## 3. Five Connected Modules

1. **Worker Home & Toilet Finder (`#home`, `#finder` — `js/worker.js`):**
   - Area search and quick-select chips for 8 Bengaluru areas (`Jayanagar`, `BTM Layout`, `JP Nagar`, `Basavanagudi`, `Banashankari`, `Koramangala`, `Indiranagar`, `Malleshwaram`).
   - Optional browser geolocation sorting (`Find Nearby (Demo)`) with graceful manual fallback.
   - Multi-criteria filters: Availability, Verification status, Water availability, Cleanliness, Women's facilities, Step-free accessibility, plus Clear All Filters and empty-state recovery.
   - Sorting by Nearest first, Recently verified, or Best cleanliness.
   - List/Map view toggle using Leaflet when online and an interactive SVG Bengaluru schematic map fallback when offline.
2. **Toilet Details (`#details/<id>` — `js/details.js`):**
   - Full suitability breakdown (opening hours, water, cleanliness, women's cubicles, accessibility, access conditions).
   - Dynamic Reliability Indicator and explicit stale-date warning (older verification dates are never presented as proof of current openness).
   - Recent reports, worker feedback, simulated directions, **On-Site QR Feedback Sticker Simulation**, and **Nearby Alternative Facilities**.
3. **Report an Issue (`#report` — `js/reports.js`):**
   - 8 structured issue categories, facility selector (pre-filled from Toilet Details or QR Scan), optional description, and 1–5 rating.
   - Persists reports to LocalStorage, updates the facility's `Reported` status, and shows recent report history.
4. **Business Partner Portal (`#partner` — `js/partner.js`):**
   - Functional 12-field partner registration form with validation and clear progression (`Registered` → `Pending review` → `Verified`). Newly registered facilities are never auto-marked `Verified`.
   - Management view to edit details and toggle live availability.
5. **Admin Demo Dashboard (`#admin` — `js/admin.js`):**
   - Live dynamic KPI counters and CSS bar visualisations computed directly from LocalStorage records.
   - Searchable/filterable facility table (`View`, `Update Status`, `Mark Verified`, `Mark Unverified`, `Mark Closed`) and complaint queue (`Mark Reviewed`, `Mark Resolved`, `Reopen`).

---

## 4. LocalStorage Persistence

ToiletSure persists state across browser refreshes using three JSON keys in `window.localStorage`:
- `toiletsure_facilities_v1`: All sample and partner-added toilet facilities and their latest availability/verification/water/cleanliness states.
- `toiletsure_reports_v1`: Initial sample reports plus worker-submitted reports and admin review statuses.
- `toiletsure_partners_v1`: Initial sample partners plus newly registered business partner entries.

Malformed or missing LocalStorage values automatically fall back to the clean default sample arrays in `js/data.js`. Use **Reset Demo Data** (in the Admin Demo header or page footer) to restore the default dataset after confirmation.

---

## 5. Genuinely Implemented vs. Simulated Features

| Feature | Implementation Status |
| :--- | :--- |
| Search, multi-filtering, sorting, List/Map toggle | **Genuinely implemented** in client-side JS |
| Hash-based SPA routing & mobile responsive UI | **Genuinely implemented** |
| Form validation, error states, and LocalStorage persistence | **Genuinely implemented** |
| Dynamic Admin KPI counters, charts & complaint lifecycle | **Genuinely implemented** against LocalStorage state |
| Facility locations, distances, and coordinates | **Simulated** (fictional Bengaluru sample data) |
| Directions & On-site QR scan trigger | **Simulated** (demo route text + `#report?source=qr` flow) |
| Partner onboarding & admin verification | **Simulated** (browser-only state; no real field inspection) |

### Known Limitations
- Data is local to the current browser and device; there is no multi-user backend sync.
- Distances are sample figures (or straight-line Haversine estimates if the user grants browser location permission).
- Language pack architecture is structured in `js/data.js` (`UI_STRINGS`), with English active and Kannada/Hindi packs left as future validated translations.

---

## 6. User Testing Protocol & Feedback Log (Rubric Criteria 5 & 6)

> **Note:** No user testing results are fabricated here. Conduct testing with 3–5 target users (e.g., delivery riders, vendors, auto drivers, or faculty evaluators) and record genuine observations below.

### Task List for Testers
1. **Find a nearby facility:** Search for `Jayanagar` or `Koramangala` and toggle between List and Map views.
2. **Check water availability:** Filter for `Water: Available` and open a facility's Details view to inspect water and access conditions.
3. **Verify trust signals:** Compare a `Verified` facility with an `Unverified` facility that has an older verification date.
4. **Report an issue:** Submit a cleanliness or water problem in **Report an Issue** and verify that it appears under **Admin Demo**.

### Template for Recording Before-and-After Improvements (Criterion 6)
1. **Improvement #1:** *(Record tester observation, e.g., button size or filter wording confusion -> describe UI/code edit made -> note post-change observation)*
2. **Improvement #2:** *(Record second tester observation -> describe edit made -> note post-change observation)*

---

## 7. Recommended Faculty Demonstration Sequence

1. **Start on Worker Home (`#home`):** Explain the insight *"Doubt changes behaviour before access fails"* and search for `JP Nagar` or `BTM Layout`.
2. **Demonstrate Filters & Map Toggle:** Filter by `Water: Available` and `Women's facilities`, then toggle between **List** and **Map**.
3. **Open Toilet Details (`#details/TS-F03` or `#details/TS-F04`):** Show the Reliability Indicator, older-date honesty warning, Nearby Alternatives, and **Simulate QR Scan**.
4. **Submit a Report (`#report`):** Submit a water or cleanliness report and show the confirmation ID.
5. **Open Admin Demo (`#admin`):** Show the updated KPI counter, the newly submitted complaint in the queue, mark it **Reviewed** / **Resolved**, and mark a facility **Verified**.
6. **Register a Business Partner (`#partner`):** Submit a new partner entry, show it starts as **Pending review** (never auto-verified), and toggle its availability.
7. **Refresh & Reset:** Refresh the page to prove LocalStorage persistence, then click **Reset Demo Data** to return to the clean baseline.
