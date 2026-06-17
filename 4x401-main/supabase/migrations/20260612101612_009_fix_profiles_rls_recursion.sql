-- Fix infinite recursion in profiles RLS policies
-- caused by self-referencing JOINs inside the policy conditions.
--
-- Solution: use SECURITY DEFINER helper functions that bypass RLS
-- so they can safely query profiles without triggering the policy again.

-- Helper: returns true if the current authenticated user is a super_admin
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS(
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin'
  )
$$;

-- Helper: returns all profile IDs that were created by the current user
CREATE OR REPLACE FUNCTION get_profile_ids_created_by_me()
RETURNS SETOF uuid
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT id FROM profiles WHERE created_by = auth.uid()
$$;

-- Rebuild select_profiles without self-referencing JOIN
DROP POLICY IF EXISTS "select_profiles" ON profiles;
CREATE POLICY "select_profiles" ON profiles FOR SELECT
  TO authenticated USING (
    id = auth.uid()
    OR is_super_admin()
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM distributor_retailers
      WHERE distributor_id = auth.uid() AND retailer_id = profiles.id
    )
    OR EXISTS (
      SELECT 1 FROM distributor_retailers dr
      WHERE dr.retailer_id = profiles.id
        AND dr.distributor_id = ANY(ARRAY(SELECT get_profile_ids_created_by_me()))
    )
  );

-- Fix insert_profiles to use helper instead of direct role check
DROP POLICY IF EXISTS "insert_profiles" ON profiles;
CREATE POLICY "insert_profiles" ON profiles FOR INSERT
  TO authenticated WITH CHECK (
    is_super_admin() OR created_by = auth.uid()
  );

-- Fix update_profiles
DROP POLICY IF EXISTS "update_profiles" ON profiles;
CREATE POLICY "update_profiles" ON profiles FOR UPDATE
  TO authenticated USING (
    id = auth.uid() OR is_super_admin() OR created_by = auth.uid()
  ) WITH CHECK (
    id = auth.uid() OR is_super_admin() OR created_by = auth.uid()
  );

-- Fix delete_profiles
DROP POLICY IF EXISTS "delete_profiles" ON profiles;
CREATE POLICY "delete_profiles" ON profiles FOR DELETE
  TO authenticated USING (is_super_admin());

-- Fix distributor_retailers policies (they also queried profiles directly)
DROP POLICY IF EXISTS "select_distributor_retailers" ON distributor_retailers;
CREATE POLICY "select_distributor_retailers" ON distributor_retailers FOR SELECT
  TO authenticated USING (
    distributor_id = auth.uid() OR retailer_id = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "insert_distributor_retailers" ON distributor_retailers;
CREATE POLICY "insert_distributor_retailers" ON distributor_retailers FOR INSERT
  TO authenticated WITH CHECK (
    distributor_id = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "update_distributor_retailers" ON distributor_retailers;
CREATE POLICY "update_distributor_retailers" ON distributor_retailers FOR UPDATE
  TO authenticated USING (
    distributor_id = auth.uid() OR is_super_admin()
  ) WITH CHECK (
    distributor_id = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "delete_distributor_retailers" ON distributor_retailers;
CREATE POLICY "delete_distributor_retailers" ON distributor_retailers FOR DELETE
  TO authenticated USING (
    distributor_id = auth.uid() OR is_super_admin()
  );
