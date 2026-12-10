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
