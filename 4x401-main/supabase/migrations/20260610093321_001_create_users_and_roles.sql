/*
# Create users and roles tables

1. New Tables
- `profiles` - Extended user profiles linked to auth.users
  - `id` (uuid, primary key, references auth.users)
  - `user_id` (text, unique, auto-generated login ID)
  - `full_name` (text)
  - `role` (text: super_admin, distributor, retailer, staff)
  - `mobile` (text)
  - `is_active` (boolean)
  - `created_by` (uuid, references profiles)
  - `created_at` (timestamp)
  - `updated_at` (timestamp)

- `distributor_retailers` - Maps distributors to their retailers
  - `id` (uuid, primary key)
  - `distributor_id` (uuid, references profiles)
  - `retailer_id` (uuid, references profiles)
  - `created_at` (timestamp)

2. Security
- Enable RLS on both tables
- Policies for authenticated users based on role
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('super_admin', 'distributor', 'retailer', 'staff')),
  mobile text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS distributor_retailers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  distributor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  retailer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(distributor_id, retailer_id)
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_distributor_retailers_distributor ON distributor_retailers(distributor_id);
CREATE INDEX IF NOT EXISTS idx_distributor_retailers_retailer ON distributor_retailers(retailer_id);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE distributor_retailers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_profiles" ON profiles;
CREATE POLICY "select_profiles" ON profiles FOR SELECT
  TO authenticated USING (
    id = auth.uid() OR
    role = 'super_admin' OR
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM distributor_retailers 
      WHERE distributor_id = auth.uid() AND retailer_id = profiles.id
    ) OR
    EXISTS (
      SELECT 1 FROM distributor_retailers dr
      JOIN profiles p ON p.id = dr.distributor_id
      WHERE dr.retailer_id = profiles.id AND p.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "insert_profiles" ON profiles;
CREATE POLICY "insert_profiles" ON profiles FOR INSERT
  TO authenticated WITH CHECK (
    role = 'super_admin' OR created_by = auth.uid()
  );

DROP POLICY IF EXISTS "update_profiles" ON profiles;
CREATE POLICY "update_profiles" ON profiles FOR UPDATE
  TO authenticated USING (
    id = auth.uid() OR role = 'super_admin' OR created_by = auth.uid()
  ) WITH CHECK (
    id = auth.uid() OR role = 'super_admin' OR created_by = auth.uid()
  );

DROP POLICY IF EXISTS "delete_profiles" ON profiles;
CREATE POLICY "delete_profiles" ON profiles FOR DELETE
  TO authenticated USING (role = 'super_admin');

DROP POLICY IF EXISTS "select_distributor_retailers" ON distributor_retailers;
CREATE POLICY "select_distributor_retailers" ON distributor_retailers FOR SELECT
  TO authenticated USING (
    distributor_id = auth.uid() OR retailer_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "insert_distributor_retailers" ON distributor_retailers;
CREATE POLICY "insert_distributor_retailers" ON distributor_retailers FOR INSERT
  TO authenticated WITH CHECK (
    distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "update_distributor_retailers" ON distributor_retailers;
CREATE POLICY "update_distributor_retailers" ON distributor_retailers FOR UPDATE
  TO authenticated USING (
    distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  ) WITH CHECK (
    distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "delete_distributor_retailers" ON distributor_retailers;
CREATE POLICY "delete_distributor_retailers" ON distributor_retailers FOR DELETE
  TO authenticated USING (
    distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );
