-- ============================================================================
-- ToiletSure 2.0 — Migration 001: Initial Relational Schema, Constraints & Indexes
-- Target: Supabase PostgreSQL
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared trigger function to automatically maintain updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. User Roles (Role-Based Access Control linked to Supabase Auth)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'moderator', 'worker')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_user_roles_updated_at ON public.user_roles;
CREATE TRIGGER trg_user_roles_updated_at
  BEFORE UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Facilities Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.facilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN (
      'Public Toilet',
      'Petrol Pump Partner',
      'Restaurant Partner',
      'Commercial Establishment'
    )
  ),
  area TEXT NOT NULL,
  address TEXT NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  opening_hours TEXT NOT NULL,
  availability_status TEXT NOT NULL DEFAULT 'Open' CHECK (
    availability_status IN ('Open', 'Closed', 'Unknown')
  ),
  verification_status TEXT NOT NULL DEFAULT 'Unverified' CHECK (
    verification_status IN ('Verified', 'Unverified', 'Reported')
  ),
  water_available TEXT NOT NULL DEFAULT 'Unknown' CHECK (
    water_available IN ('Available', 'Unavailable', 'Unknown')
  ),
  cleanliness_status TEXT NOT NULL DEFAULT 'Unknown' CHECK (
    cleanliness_status IN ('Good', 'Average', 'Poor', 'Unknown')
  ),
  womens_facility TEXT NOT NULL DEFAULT 'Unknown' CHECK (
    womens_facility IN ('Available', 'Unavailable', 'Unknown')
  ),
  accessibility_information TEXT NOT NULL DEFAULT 'Unknown' CHECK (
    accessibility_information IN ('Accessible', 'Partial', 'Not Accessible', 'Unknown')
  ),
  access_conditions TEXT NOT NULL DEFAULT 'Standard public access',
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_facilities_area ON public.facilities (area);
CREATE INDEX IF NOT EXISTS idx_facilities_availability ON public.facilities (availability_status);
CREATE INDEX IF NOT EXISTS idx_facilities_verification ON public.facilities (verification_status);
CREATE INDEX IF NOT EXISTS idx_facilities_water ON public.facilities (water_available);
CREATE INDEX IF NOT EXISTS idx_facilities_last_verified ON public.facilities (last_verified_at DESC NULLS LAST);

DROP TRIGGER IF EXISTS trg_facilities_updated_at ON public.facilities;
CREATE TRIGGER trg_facilities_updated_at
  BEFORE UPDATE ON public.facilities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Reviews Table (Moderated Community Ratings)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  facility_id UUID NOT NULL REFERENCES public.facilities(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  display_name TEXT,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_title TEXT,
  review_text TEXT,
  moderation_status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    moderation_status IN ('Pending', 'Approved', 'Rejected')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_facility_status ON public.reviews (facility_id, moderation_status);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON public.reviews (created_at DESC);

DROP TRIGGER IF EXISTS trg_reviews_updated_at ON public.reviews;
CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Complaints Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  facility_id UUID NOT NULL REFERENCES public.facilities(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  issue_category TEXT NOT NULL CHECK (
    issue_category IN (
      'Toilet is locked or closed',
      'No water available',
      'Poor cleanliness',
      'Damaged facility',
      'Incorrect opening hours',
      'Women''s facility unavailable',
      'Accessibility problem',
      'Other'
    )
  ),
  description TEXT,
  complaint_status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    complaint_status IN ('Pending', 'Reviewed', 'Resolved')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_complaints_facility_id ON public.complaints (facility_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints (complaint_status);
CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON public.complaints (created_at DESC);

DROP TRIGGER IF EXISTS trg_complaints_updated_at ON public.complaints;
CREATE TRIGGER trg_complaints_updated_at
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Partner Registrations Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.partner_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  business_category TEXT NOT NULL CHECK (
    business_category IN (
      'Petrol Pump Partner',
      'Restaurant Partner',
      'Commercial Establishment'
    )
  ),
  area TEXT NOT NULL,
  address TEXT NOT NULL,
  opening_hours TEXT NOT NULL,
  water_available TEXT NOT NULL DEFAULT 'Unknown' CHECK (
    water_available IN ('Available', 'Unavailable', 'Unknown')
  ),
  cleanliness_status TEXT NOT NULL DEFAULT 'Average' CHECK (
    cleanliness_status IN ('Good', 'Average', 'Poor', 'Unknown')
  ),
  womens_facility TEXT NOT NULL DEFAULT 'Unknown' CHECK (
    womens_facility IN ('Available', 'Unavailable', 'Unknown')
  ),
  accessibility_information TEXT NOT NULL DEFAULT 'Unknown' CHECK (
    accessibility_information IN ('Accessible', 'Partial', 'Not Accessible', 'Unknown')
  ),
  access_conditions TEXT NOT NULL,
  contact_information TEXT NOT NULL,
  registration_status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    registration_status IN ('Pending', 'Approved', 'Rejected')
  ),
  facility_id UUID REFERENCES public.facilities(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_reg_status ON public.partner_registrations (registration_status);
CREATE INDEX IF NOT EXISTS idx_partner_reg_created_at ON public.partner_registrations (created_at DESC);

DROP TRIGGER IF EXISTS trg_partner_reg_updated_at ON public.partner_registrations;
CREATE TRIGGER trg_partner_reg_updated_at
  BEFORE UPDATE ON public.partner_registrations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- ToiletSure 2.0 — Migration 002: Row Level Security (RLS) & Role Policies
-- ============================================================================

-- Helper function to verify whether the signed-in user holds an admin role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- Enable RLS across all tables
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_registrations ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- user_roles policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own role" ON public.user_roles;
CREATE POLICY "Users can view their own role"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

-- Writes to user_roles must happen via Supabase Dashboard / SQL Editor (service role)

-- ----------------------------------------------------------------------------
-- facilities policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read facilities" ON public.facilities;
CREATE POLICY "Public can read facilities"
  ON public.facilities
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can insert facilities" ON public.facilities;
CREATE POLICY "Admins can insert facilities"
  ON public.facilities
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update facilities" ON public.facilities;
CREATE POLICY "Admins can update facilities"
  ON public.facilities
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete facilities" ON public.facilities;
CREATE POLICY "Admins can delete facilities"
  ON public.facilities
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- reviews policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read approved reviews" ON public.reviews;
CREATE POLICY "Public can read approved reviews"
  ON public.reviews
  FOR SELECT
  TO anon, authenticated
  USING (moderation_status = 'Approved' OR public.is_admin());

DROP POLICY IF EXISTS "Public can submit pending reviews" ON public.reviews;
CREATE POLICY "Public can submit pending reviews"
  ON public.reviews
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    moderation_status = 'Pending'
    AND rating BETWEEN 1 AND 5
    AND (user_id IS NULL OR user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Admins can moderate reviews" ON public.reviews;
CREATE POLICY "Admins can moderate reviews"
  ON public.reviews
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete reviews" ON public.reviews;
CREATE POLICY "Admins can delete reviews"
  ON public.reviews
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- complaints policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can read complaints" ON public.complaints;
CREATE POLICY "Admins can read complaints"
  ON public.complaints
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Public can submit pending complaints" ON public.complaints;
CREATE POLICY "Public can submit pending complaints"
  ON public.complaints
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    complaint_status = 'Pending'
    AND (user_id IS NULL OR user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Admins can update complaints" ON public.complaints;
CREATE POLICY "Admins can update complaints"
  ON public.complaints
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete complaints" ON public.complaints;
CREATE POLICY "Admins can delete complaints"
  ON public.complaints
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- partner_registrations policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can read partner registrations" ON public.partner_registrations;
CREATE POLICY "Admins can read partner registrations"
  ON public.partner_registrations
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Public can submit pending partner registrations" ON public.partner_registrations;
CREATE POLICY "Public can submit pending partner registrations"
  ON public.partner_registrations
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    registration_status = 'Pending'
    AND facility_id IS NULL
  );

DROP POLICY IF EXISTS "Admins can update partner registrations" ON public.partner_registrations;
CREATE POLICY "Admins can update partner registrations"
  ON public.partner_registrations
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete partner registrations" ON public.partner_registrations;
CREATE POLICY "Admins can delete partner registrations"
  ON public.partner_registrations
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- ToiletSure 2.0 — Migration 003: Initial Sample Bengaluru Facilities Seed
-- Note: Illustrative sample facilities only. No fabricated user reviews seeded.
-- ============================================================================

INSERT INTO public.facilities (
  id, name, category, area, address, latitude, longitude, opening_hours,
  availability_status, verification_status, water_available, cleanliness_status,
  womens_facility, accessibility_information, access_conditions, last_verified_at
)
SELECT * FROM (
  VALUES
    (
      '11111111-1111-4111-8111-111111111101'::uuid,
      'Jayanagar 4th Block Complex Public Toilet',
      'Public Toilet',
      'Jayanagar',
      'Near BMTC Bus Stand, 11th Main Rd, 4th Block, Jayanagar',
      12.9288, 77.5835,
      '05:30 AM – 10:30 PM',
      'Open', 'Verified', 'Available', 'Good',
      'Available', 'Accessible',
      'Free for outdoor workers and general public; drinking water tap outside.',
      NOW() - INTERVAL '1 day'
    ),
    (
      '11111111-1111-4111-8111-111111111102'::uuid,
      'BTM 2nd Stage Highway Fuel Station Partner',
      'Petrol Pump Partner',
      'BTM Layout',
      '16th Main Rd, BTM 2nd Stage, Bengaluru',
      12.9152, 77.6092,
      '06:00 AM – 11:00 PM',
      'Open', 'Verified', 'Available', 'Good',
      'Available', 'Partial',
      'Free for auto/cab drivers, delivery riders, and fuel customers.',
      NOW() - INTERVAL '2 days'
    ),
    (
      '11111111-1111-4111-8111-111111111103'::uuid,
      'JP Nagar 3rd Phase Metro Approach Facility',
      'Public Toilet',
      'JP Nagar',
      'Outer Ring Rd Service Lane, JP Nagar 3rd Phase',
      12.9078, 77.5904,
      '06:00 AM – 09:30 PM',
      'Open', 'Reported', 'Unavailable', 'Poor',
      'Available', 'Accessible',
      'Nominal Rs. 5 maintenance fee; currently flagged for water shortage.',
      NOW() - INTERVAL '1 day'
    ),
    (
      '11111111-1111-4111-8111-111111111104'::uuid,
      'Gandhi Bazaar Market Commercial Arcade',
      'Commercial Establishment',
      'Basavanagudi',
      'DVG Road Junction, Gandhi Bazaar, Basavanagudi',
      12.9424, 77.5719,
      '08:00 AM – 09:00 PM',
      'Open', 'Unverified', 'Available', 'Average',
      'Unavailable', 'Not Accessible',
      'Free for market vendors and delivery staff during shop hours.',
      NOW() - INTERVAL '42 days'
    ),
    (
      '11111111-1111-4111-8111-111111111105'::uuid,
      'Banashankari TTMC Side Public Toilet',
      'Public Toilet',
      'Banashankari',
      'Kanakapura Rd, near BSK 2nd Stage Bus Terminus',
      12.9248, 77.5479,
      '05:30 AM – 10:00 PM (Maintenance Closure)',
      'Closed', 'Unverified', 'Unknown', 'Unknown',
      'Available', 'Accessible',
      'Temporarily closed for plumbing maintenance.',
      NOW() - INTERVAL '21 days'
    ),
    (
      '11111111-1111-4111-8111-111111111106'::uuid,
      'Koramangala 80 Feet Road Darshini Partner',
      'Restaurant Partner',
      'Koramangala',
      '4th Block, 80 Feet Rd, Koramangala',
      12.9345, 77.6261,
      '07:00 AM – 10:30 PM',
      'Open', 'Verified', 'Available', 'Good',
      'Available', 'Not Accessible',
      'Open to delivery partners and outdoor workers without purchase required.',
      NOW() - INTERVAL '2 days'
    ),
    (
      '11111111-1111-4111-8111-111111111107'::uuid,
      'Indiranagar 100 Feet Road Fuel Partner',
      'Petrol Pump Partner',
      'Indiranagar',
      '100 Feet Rd near 12th Main, Indiranagar',
      12.9765, 77.6412,
      '06:00 AM – 11:30 PM',
      'Open', 'Unverified', 'Unknown', 'Average',
      'Available', 'Accessible',
      'Free access for workers; last verification is older than two weeks.',
      NOW() - INTERVAL '28 days'
    ),
    (
      '11111111-1111-4111-8111-111111111108'::uuid,
      'Malleshwaram 8th Cross Market Public Facility',
      'Public Toilet',
      'Malleshwaram',
      '8th Cross Market Lane, Malleshwaram',
      13.0021, 77.5656,
      '06:00 AM – 09:00 PM',
      'Open', 'Reported', 'Available', 'Poor',
      'Available', 'Not Accessible',
      'Free public access; flagged for cleaning and latch repair.',
      NOW() - INTERVAL '2 days'
    ),
    (
      '11111111-1111-4111-8111-111111111109'::uuid,
      'Jayanagar 9th Block East End Trade Hub',
      'Commercial Establishment',
      'Jayanagar',
      'East End Main Rd, 9th Block, Jayanagar',
      12.9195, 77.5923,
      '09:00 AM – 08:30 PM',
      'Unknown', 'Unverified', 'Unknown', 'Unknown',
      'Unknown', 'Unknown',
      'Basement parking utility block; check with security desk.',
      NOW() - INTERVAL '55 days'
    ),
    (
      '11111111-1111-4111-8111-111111111110'::uuid,
      'Koramangala Sony Signal Partner Station',
      'Petrol Pump Partner',
      'Koramangala',
      '100 Feet Rd, near Sony World Junction, Koramangala',
      12.9369, 77.6285,
      '24 Hours (Attendant 6 AM – 10 PM)',
      'Open', 'Verified', 'Available', 'Average',
      'Available', 'Accessible',
      'Free for drivers, delivery riders, and sanitation workers.',
      NOW() - INTERVAL '4 days'
    )
) AS seed_rows
WHERE NOT EXISTS (SELECT 1 FROM public.facilities LIMIT 1);

-- ============================================================================
-- ToiletSure — Migration 004: Repeated-Complaint Trigger, Crowd Check-Ins,
-- In-App Feedback, Rate Limiting & Aggregate Public Summaries
-- Target: Supabase PostgreSQL (Sequential & Idempotent)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend facilities with rolling 24-hour repeated-complaint metadata
-- ----------------------------------------------------------------------------
ALTER TABLE public.facilities
  ADD COLUMN IF NOT EXISTS repeated_complaint_warning BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS recent_complaint_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_complaint_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_facilities_repeated_warning
  ON public.facilities (repeated_complaint_warning)
  WHERE repeated_complaint_warning = TRUE;

-- Prevent accidental duplicate rapid double-click complaint submissions (within 60s)
CREATE OR REPLACE FUNCTION public.guard_duplicate_complaint()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.complaints c
    WHERE c.facility_id = NEW.facility_id
      AND c.issue_category = NEW.issue_category
      AND COALESCE(c.description, '') = COALESCE(NEW.description, '')
      AND c.created_at >= NOW() - INTERVAL '60 seconds'
  ) THEN
    RAISE EXCEPTION 'Duplicate complaint submitted too quickly. Please wait a moment.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_duplicate_complaint ON public.complaints;
CREATE TRIGGER trg_guard_duplicate_complaint
  BEFORE INSERT ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.guard_duplicate_complaint();

-- Automatically flag repeated complaints within a rolling 24-hour window (>= 2)
-- Never closes a facility permanently based solely on complaints.
CREATE OR REPLACE FUNCTION public.sync_facility_complaint_warning()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_facility_id UUID;
  active_24h_count INTEGER;
  latest_at TIMESTAMPTZ;
BEGIN
  target_facility_id := COALESCE(NEW.facility_id, OLD.facility_id);
  IF target_facility_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT
    COUNT(*)::INTEGER,
    MAX(created_at)
  INTO active_24h_count, latest_at
  FROM public.complaints
  WHERE facility_id = target_facility_id
    AND complaint_status IN ('Pending', 'Reviewed')
    AND created_at >= NOW() - INTERVAL '24 hours';

  UPDATE public.facilities
  SET
    recent_complaint_count = active_24h_count,
    last_complaint_at = COALESCE(latest_at, last_complaint_at),
    repeated_complaint_warning = (active_24h_count >= 2),
    verification_status = CASE
      WHEN active_24h_count >= 2 THEN 'Reported'
      ELSE verification_status
    END
  WHERE id = target_facility_id;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_facility_complaint_warning ON public.complaints;
CREATE TRIGGER trg_sync_facility_complaint_warning
  AFTER INSERT OR UPDATE OF complaint_status OR DELETE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.sync_facility_complaint_warning();

-- ----------------------------------------------------------------------------
-- 2. Crowd-Confirmed Facility Check-Ins Table & Rate-Limited RLS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.facility_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  facility_id UUID NOT NULL REFERENCES public.facilities(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (
    status IN ('Usable', 'Locked or closed', 'No water', 'Unclean')
  ),
  client_token_hash TEXT NOT NULL CHECK (
    char_length(client_token_hash) BETWEEN 16 AND 128
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_checkins_facility_created
  ON public.facility_checkins (facility_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_checkins_rate_limit
  ON public.facility_checkins (facility_id, client_token_hash, created_at DESC);

-- Server-side cooldown: 30 minutes per client token per facility
CREATE OR REPLACE FUNCTION public.enforce_checkin_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.facility_checkins fc
    WHERE fc.facility_id = NEW.facility_id
      AND fc.client_token_hash = NEW.client_token_hash
      AND fc.created_at >= NOW() - INTERVAL '30 minutes'
  ) THEN
    RAISE EXCEPTION 'Please wait 30 minutes before submitting another status confirmation for this facility.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_checkin_rate_limit ON public.facility_checkins;
CREATE TRIGGER trg_enforce_checkin_rate_limit
  BEFORE INSERT ON public.facility_checkins
  FOR EACH ROW EXECUTE FUNCTION public.enforce_checkin_rate_limit();

ALTER TABLE public.facility_checkins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can submit facility check-ins" ON public.facility_checkins;
CREATE POLICY "Public can submit facility check-ins"
  ON public.facility_checkins
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status IN ('Usable', 'Locked or closed', 'No water', 'Unclean')
    AND char_length(client_token_hash) BETWEEN 16 AND 128
  );

DROP POLICY IF EXISTS "Admins can read raw facility check-ins" ON public.facility_checkins;
CREATE POLICY "Admins can read raw facility check-ins"
  ON public.facility_checkins
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete facility check-ins" ON public.facility_checkins;
CREATE POLICY "Admins can delete facility check-ins"
  ON public.facility_checkins
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Public-safe aggregate RPC (exposes counts & timestamps without client_token_hash)
CREATE OR REPLACE FUNCTION public.get_facility_checkin_summaries()
RETURNS TABLE (
  facility_id UUID,
  latest_usable_at TIMESTAMPTZ,
  recent_usable_count BIGINT,
  recent_issue_count BIGINT,
  latest_checkin_at TIMESTAMPTZ,
  latest_checkin_status TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH recent AS (
    SELECT
      fc.facility_id,
      fc.status,
      fc.created_at,
      ROW_NUMBER() OVER (PARTITION BY fc.facility_id ORDER BY fc.created_at DESC) AS rn
    FROM public.facility_checkins fc
    WHERE fc.created_at >= NOW() - INTERVAL '7 days'
  )
  SELECT
    r.facility_id,
    MAX(r.created_at) FILTER (WHERE r.status = 'Usable') AS latest_usable_at,
    COUNT(*) FILTER (WHERE r.status = 'Usable') AS recent_usable_count,
    COUNT(*) FILTER (WHERE r.status <> 'Usable') AS recent_issue_count,
    MAX(r.created_at) AS latest_checkin_at,
    MAX(r.status) FILTER (WHERE r.rn = 1) AS latest_checkin_status
  FROM recent r
  GROUP BY r.facility_id;
$$;

REVOKE ALL ON FUNCTION public.get_facility_checkin_summaries() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_facility_checkin_summaries() TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. In-App User Feedback Table & Rate-Limited RLS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT CHECK (comment IS NULL OR char_length(comment) <= 500),
  page_context TEXT CHECK (page_context IS NULL OR char_length(page_context) <= 80),
  client_token_hash TEXT NOT NULL CHECK (
    char_length(client_token_hash) BETWEEN 16 AND 128
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_feedback_rate_limit
  ON public.app_feedback (client_token_hash, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_app_feedback_created_at
  ON public.app_feedback (created_at DESC);

CREATE OR REPLACE FUNCTION public.enforce_feedback_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.app_feedback af
    WHERE af.client_token_hash = NEW.client_token_hash
      AND af.created_at >= NOW() - INTERVAL '10 minutes'
  ) THEN
    RAISE EXCEPTION 'Feedback already received recently. Please wait 10 minutes before submitting again.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_feedback_rate_limit ON public.app_feedback;
CREATE TRIGGER trg_enforce_feedback_rate_limit
  BEFORE INSERT ON public.app_feedback
  FOR EACH ROW EXECUTE FUNCTION public.enforce_feedback_rate_limit();

ALTER TABLE public.app_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can submit app feedback" ON public.app_feedback;
CREATE POLICY "Public can submit app feedback"
  ON public.app_feedback
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    rating BETWEEN 1 AND 5
    AND (comment IS NULL OR char_length(comment) <= 500)
    AND char_length(client_token_hash) BETWEEN 16 AND 128
  );

DROP POLICY IF EXISTS "Admins can read app feedback" ON public.app_feedback;
CREATE POLICY "Admins can read app feedback"
  ON public.app_feedback
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete app feedback" ON public.app_feedback;
CREATE POLICY "Admins can delete app feedback"
  ON public.app_feedback
  FOR DELETE
  TO authenticated
  USING (public.is_admin());
