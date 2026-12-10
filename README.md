# ToiletSure 2.0 — Public Sanitation & Community Rating Prototype

**Tagline:** *Reliable toilet access, wherever work takes you.*  
**Problem Domain:** Public sanitation predictability and drinking-water confidence for outdoor workers in Bengaluru, India.  
**Core Insight:** *"Doubt changes behaviour before access fails."*

---

## 1. Technology Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES Modules, zero frontend framework)
- **Build & Env Tooling:** Vite (`vite`)
- **Database & Auth:** Supabase PostgreSQL (`@supabase/supabase-js`) with Row Level Security (RLS)
- **Offline / Fallback Mode:** LocalStorage Sample Demonstration Mode (explicitly separated from live database data)
- **Map:** Leaflet (OpenStreetMap tiles) with an automatic offline SVG Bengaluru schematic fallback

---

## 2. Project Structure

```text
ToiletSure/
├── index.html                  # SPA shell, status bar, header, footer, modal & toast regions
├── package.json                # Vite + @supabase/supabase-js scripts & dependencies
├── vite.config.js              # Static production build config (dist/)
├── vercel.json                 # Vercel SPA rewrite configuration
├── .env.example                # Required public environment variable template
├── .gitignore                  # Excludes node_modules/, dist/, and .env* secrets
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql   # tables, constraints, triggers & indexes
│       ├── 002_rls_policies.sql     # RLS policies & public.is_admin() check
│       └── 003_seed_sample_data.sql # Idempotent Bengaluru sample facilities
└── src/
    ├── main.js                 # Hash router, status indicator & modal/toast shell
    ├── styles/
    │   └── main.css            # Redesigned calm civic-tech UI design system
    ├── services/
    │   ├── supabaseClient.js   # Supabase client initialisation from Vite env vars
    │   ├── sampleData.js       # Sample facilities, constants, SVG icons & utilities
    │   └── dataService.js      # Unified data-access layer (Supabase + Demo fallback)
    └── views/
        ├── workerView.js       # Find Toilets (search, filters, rating sort, map/list) & How It Works
        ├── detailsView.js      # Facility details, 1-5 star ratings, review breakdown & submission
        ├── reportView.js       # Issue reporting form (Pending queue)
        ├── partnerView.js      # Partner registration form (Pending -> Approved / Rejected)
        └── adminView.js        # Role-protected 5-tab Admin Dashboard
```

---

## 3. Supabase Setup & SQL Migrations

1. Create a free project at [supabase.com](https://supabase.com).
2. In the **Supabase SQL Editor**, run the migration files in exact order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_seed_sample_data.sql` *(optional sample facilities)*
3. Create an Admin user in **Supabase Auth → Users**, copy their UUID, and grant admin role in SQL Editor:
   ```sql
   INSERT INTO public.user_roles (user_id, role)
   VALUES ('<USER-UUID-FROM-AUTH-USERS>', 'admin');
   ```
4. Copy `.env.example` to `.env` and add your **Project URL** and **anon / publishable key** (from *Project Settings → API*):
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
   ```
   > **Security note:** Never place `service_role` keys or database passwords in `.env` or frontend code.

---

## 4. Row Level Security (RLS) Summary

- **`facilities`**: Publicly readable (`SELECT`). Only verified `admin` users (`public.is_admin()`) can `INSERT`, `UPDATE`, or `DELETE`.
- **`reviews`**: Public can `SELECT` **only** `moderation_status = 'Approved'` reviews, and can `INSERT` **only** with `moderation_status = 'Pending'`. Only admins can `Approve`, `Reject`, or `DELETE` reviews.
- **`complaints`**: Public can `INSERT` **only** with `complaint_status = 'Pending'`. Only admins can `SELECT`, `UPDATE`, or `DELETE` complaints.
- **`partner_registrations`**: Public can `INSERT` **only** with `registration_status = 'Pending'` and `facility_id IS NULL`. Only admins can `SELECT`, `Approve`, or `Reject`.
- **`user_roles`**: Users can read their own role row; role assignment is managed strictly in the Supabase Dashboard / SQL Editor.

---

## 5. Local Development & Production Build

```bash
npm install
npm run dev      # Local dev server (Vite)
npm run build    # Builds production bundle into dist/
npm run preview  # Previews production dist/ locally
```

When `.env` is not configured, ToiletSure runs honestly in **Sample Demo Mode** using browser LocalStorage (`toiletsure_v2_*`) so all features can be demonstrated offline.

---

## 6. Deployment (Vercel / Netlify)

### Vercel (Preferred)
1. Push repository to GitHub.
2. Import the repository in Vercel (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
3. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Vercel Project Settings → Environment Variables**.
4. Deploy. `vercel.json` handles SPA rewrites cleanly.

### Netlify (Alternative)
1. Connect repository in Netlify (`Build Command: npm run build`, `Publish Directory: dist`).
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Site Settings → Environment Variables**.

---

## 7. Faculty Evaluation Sequence (11 Steps)

1. Open Worker Homepage (`#home`).
2. Search for a Bengaluru area (e.g., `Jayanagar`).
3. Filter facilities by `Water: Available` and `Verification: Verified`.
4. Open a facility's **Details & Ratings** page.
5. Inspect suitability details and community ratings (shows `"No reviews yet"` if unapproved/empty).
6. Submit a 1–5 star rating with title and written feedback (enters `Pending` moderation).
7. Submit a cleanliness or water complaint on **Report Issue** (`#report`).
8. Open **Admin** (`#admin`) and sign in (Supabase Admin Auth or Demo Admin Mode).
9. View the submitted review under **Reviews** and complaint under **Complaints**.
10. **Approve** the review and mark the complaint **Reviewed / Resolved**.
11. Return to the Worker view to see the updated public rating average, review count, and facility status.

---

## 8. User Testing & Feedback Iteration Log (Rubric Criteria 5 & 6)

> No user testing results have been fabricated. Record genuine observations from 3–5 target users (outdoor workers / faculty evaluators) before submission:

- **Testing Tasks:** (1) Search area & check water/verification, (2) Check rating & suitability on Details, (3) Submit a star rating, (4) Report an issue.
- **Before-and-After Improvements:** Document at least two concrete UI or workflow refinements made after collecting real feedback.
