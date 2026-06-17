/*
# Add helper function to look up auth user email by UUID

This function allows the frontend to resolve the actual auth email
for a given user ID, needed for the User ID + Password login flow.
*/

CREATE OR REPLACE FUNCTION get_auth_email_by_id(p_user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = auth, public
AS $$
DECLARE
    v_email text;
BEGIN
    SELECT email INTO v_email
    FROM auth.users
    WHERE id = p_user_id;
    RETURN v_email;
END;
$$;

-- Grant execute to authenticated and anon so the frontend can call it
GRANT EXECUTE ON FUNCTION get_auth_email_by_id(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_auth_email_by_id(uuid) TO anon;
