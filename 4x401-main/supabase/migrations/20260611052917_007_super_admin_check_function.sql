-- RPC function to check if any super_admin exists (callable with anon key)
CREATE OR REPLACE FUNCTION has_super_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS(SELECT 1 FROM profiles WHERE role = 'super_admin')::boolean;
$$;
