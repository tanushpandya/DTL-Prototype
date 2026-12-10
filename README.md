# ToiletSure — Bengaluru Toilet Access Directory

**Tagline:** *Reliable toilet access, wherever work takes you.*  
Find nearby public and partner toilet facilities across Bengaluru, check live opening schedules, water availability, community check-ins, and verified reviews.

---

## Key Capabilities

- **Accurate Distance Calculation:** Uses browser Geolocation (`Near Me`) with Haversine distance and approximate walking-time estimates only when coordinates and user location are available; shows `"Distance unavailable"` otherwise.
- **Automatic Open-Now Schedule Status:** Parses 12h/24h opening hours, `24 Hours`, and overnight ranges crossing midnight using Bengaluru local time (`Asia/Kolkata`), kept distinct from manual status overrides.
- **Crowd-Confirmed Facility Status:** Visitors can submit `Usable`, `Locked or closed`, `No water`, or `Unclean` check-ins (`facility_checkins`) with 30-minute per-client rate limiting and aggregate 7-day summaries (`get_facility_checkin_summaries`).
- **Repeated-Complaint Warning:** PostgreSQL trigger (`sync_facility_complaint_warning`) counts active complaints over a rolling 24-hour window and automatically flags facilities receiving 2+ complaints (`repeated_complaint_warning = true`, `verification_status = 'Reported'`) without permanently closing them.
- **Functional QR Codes & Printable Placards:** Generates real scannable QR codes (`qrcode`) linking directly to `#details/<id>?source=qr`, with PNG download and printable placard export.
- **Ratings & Moderated Reviews:** Interactive 1–5 star selector, star breakdown, and admin moderation queue (`Pending` → `Approved` / `Rejected`).
- **In-App Experience Feedback:** Privacy-safe feedback modal (`app_feedback`) with 10-minute rate limiting and Admin Feedback review tab.
- **Multilingual UI (`EN` / `ಕನ್ನಡ` / `हिन्दी`):** Central dictionary in `src/i18n/translations.js` keeping database enums untranslated.
- **Light & Dark Mode:** Accessible sun/moon toggle (`src/utils/theme.js`), zero-FOUC initial load script, system theme preference on first visit, and `localStorage` persistence.
- **Offline Support & PWA:** Configured with `vite-plugin-pwa`, valid manifest + PNG icons, app-shell caching, and public-only facility cache with explicit offline timestamp disclosure (never caching private admin/auth endpoints).

---

## Database Setup & Migrations (Supabase PostgreSQL)

Run the SQL migrations in `supabase/migrations/` in exact order in your **Supabase SQL Editor**:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_seed_sample_data.sql`
4. `supabase/migrations/004_enhancements_schema_rls.sql` *(adds `facility_checkins`, `app_feedback`, rolling 24h repeated-complaint trigger, rate limits, and `get_facility_checkin_summaries` RPC)*

*(Or paste `supabase/setup_all_in_one.sql` for a fresh database.)*

Create an admin user in **Supabase Auth → Users** and grant role:
```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('<USER-UUID>', 'admin');
```

---

## Environment Variables

Copy `.env.example` to `.env`:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
```
> Never expose `service_role` keys or database passwords in `.env` or frontend code.

---

## Running & Building Locally

```bash
npm install
npm run dev      # Start local development server
npm run build    # Production build + PWA service worker into dist/
npm run preview  # Preview production build locally
```
