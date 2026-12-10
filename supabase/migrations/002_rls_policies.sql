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
