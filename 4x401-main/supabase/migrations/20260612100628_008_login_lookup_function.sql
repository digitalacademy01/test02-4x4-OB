-- SECURITY DEFINER function to allow unauthenticated login lookup
-- Only returns the minimal fields needed to complete sign-in
CREATE OR REPLACE FUNCTION get_profile_for_login(p_user_id TEXT)
RETURNS TABLE(auth_id UUID, is_active BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
    SELECT p.id, p.is_active
    FROM profiles p
    WHERE p.user_id = p_user_id
    LIMIT 1;
END;
$$;

-- Allow anonymous (unauthenticated) callers to invoke this function
GRANT EXECUTE ON FUNCTION get_profile_for_login(TEXT) TO anon;
