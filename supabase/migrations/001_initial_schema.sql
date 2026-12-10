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
