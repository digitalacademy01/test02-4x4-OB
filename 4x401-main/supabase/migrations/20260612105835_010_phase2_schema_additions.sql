-- Phase 2: Add missing columns for full business operations

-- Customers: add KYC fields
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS aadhaar_number text,
  ADD COLUMN IF NOT EXISTS pan_number text,
  ADD COLUMN IF NOT EXISTS whatsapp text,
  ADD COLUMN IF NOT EXISTS photo_url text;

-- Service templates: add service URL and company commission
ALTER TABLE service_templates
  ADD COLUMN IF NOT EXISTS service_url text,
  ADD COLUMN IF NOT EXISTS company_commission numeric DEFAULT 0;

-- Services: add service URL, company commission, priority, tags, assignment, dates
ALTER TABLE services
  ADD COLUMN IF NOT EXISTS service_url text,
  ADD COLUMN IF NOT EXISTS company_commission numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS priority text DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS tags text[],
  ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES profiles(id),
  ADD COLUMN IF NOT EXISTS estimated_completion_date date,
  ADD COLUMN IF NOT EXISTS reminder_date date;

-- Login history table for audit trail
CREATE TABLE IF NOT EXISTS login_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  login_at timestamptz DEFAULT now(),
  ip_address text,
  user_agent text
);

ALTER TABLE login_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_login_history" ON login_history FOR SELECT
  TO authenticated USING (user_id = auth.uid() OR is_super_admin());

CREATE POLICY "insert_login_history" ON login_history FOR INSERT
  TO authenticated WITH CHECK (true);

-- Update policies on dependent tables to use is_super_admin() helper (avoids recursion)
DROP POLICY IF EXISTS "select_customers" ON customers;
CREATE POLICY "select_customers" ON customers FOR SELECT
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR
    is_super_admin() OR
    EXISTS (SELECT 1 FROM distributor_retailers WHERE distributor_id = auth.uid() AND retailer_id = customers.retailer_id)
  );

DROP POLICY IF EXISTS "insert_customers" ON customers;
CREATE POLICY "insert_customers" ON customers FOR INSERT
  TO authenticated WITH CHECK (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "update_customers" ON customers;
CREATE POLICY "update_customers" ON customers FOR UPDATE
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR is_super_admin()
  ) WITH CHECK (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "delete_customers" ON customers;
CREATE POLICY "delete_customers" ON customers FOR DELETE
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "insert_service_categories" ON service_categories;
CREATE POLICY "insert_service_categories" ON service_categories FOR INSERT
  TO authenticated WITH CHECK (is_super_admin());

DROP POLICY IF EXISTS "update_service_categories" ON service_categories;
CREATE POLICY "update_service_categories" ON service_categories FOR UPDATE
  TO authenticated USING (is_super_admin()) WITH CHECK (is_super_admin());

DROP POLICY IF EXISTS "delete_service_categories" ON service_categories;
CREATE POLICY "delete_service_categories" ON service_categories FOR DELETE
  TO authenticated USING (is_super_admin());

DROP POLICY IF EXISTS "insert_service_templates" ON service_templates;
CREATE POLICY "insert_service_templates" ON service_templates FOR INSERT
  TO authenticated WITH CHECK (is_super_admin());

DROP POLICY IF EXISTS "update_service_templates" ON service_templates;
CREATE POLICY "update_service_templates" ON service_templates FOR UPDATE
  TO authenticated USING (is_super_admin()) WITH CHECK (is_super_admin());

DROP POLICY IF EXISTS "delete_service_templates" ON service_templates;
CREATE POLICY "delete_service_templates" ON service_templates FOR DELETE
  TO authenticated USING (is_super_admin());

DROP POLICY IF EXISTS "select_services" ON services;
CREATE POLICY "select_services" ON services FOR SELECT
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR is_super_admin() OR
    EXISTS (SELECT 1 FROM distributor_retailers WHERE distributor_id = auth.uid() AND retailer_id = services.retailer_id)
  );

DROP POLICY IF EXISTS "insert_services" ON services;
CREATE POLICY "insert_services" ON services FOR INSERT
  TO authenticated WITH CHECK (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "update_services" ON services;
CREATE POLICY "update_services" ON services FOR UPDATE
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR is_super_admin() OR
    EXISTS (SELECT 1 FROM distributor_retailers WHERE distributor_id = auth.uid() AND retailer_id = services.retailer_id)
  ) WITH CHECK (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR is_super_admin() OR
    EXISTS (SELECT 1 FROM distributor_retailers WHERE distributor_id = auth.uid() AND retailer_id = services.retailer_id)
  );

DROP POLICY IF EXISTS "delete_services" ON services;
CREATE POLICY "delete_services" ON services FOR DELETE
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "select_documents" ON documents;
CREATE POLICY "select_documents" ON documents FOR SELECT
  TO authenticated USING (
    uploaded_by = auth.uid() OR is_super_admin() OR
    EXISTS (SELECT 1 FROM customers c WHERE c.id = documents.customer_id AND (c.retailer_id = auth.uid() OR c.distributor_id = auth.uid()))
  );

DROP POLICY IF EXISTS "select_wallets" ON wallets;
CREATE POLICY "select_wallets" ON wallets FOR SELECT
  TO authenticated USING (
    user_id = auth.uid() OR is_super_admin() OR
    EXISTS (SELECT 1 FROM distributor_retailers WHERE distributor_id = auth.uid() AND retailer_id = wallets.user_id)
  );

DROP POLICY IF EXISTS "insert_wallets" ON wallets;
CREATE POLICY "insert_wallets" ON wallets FOR INSERT
  TO authenticated WITH CHECK (
    user_id = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "update_wallets" ON wallets;
CREATE POLICY "update_wallets" ON wallets FOR UPDATE
  TO authenticated USING (
    user_id = auth.uid() OR is_super_admin()
  ) WITH CHECK (
    user_id = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "select_wallet_transactions" ON wallet_transactions;
CREATE POLICY "select_wallet_transactions" ON wallet_transactions FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM wallets w WHERE w.id = wallet_transactions.wallet_id AND w.user_id = auth.uid()) OR
    is_super_admin()
  );

DROP POLICY IF EXISTS "insert_wallet_transactions" ON wallet_transactions;
CREATE POLICY "insert_wallet_transactions" ON wallet_transactions FOR INSERT
  TO authenticated WITH CHECK (
    created_by = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "select_payments" ON payments;
CREATE POLICY "select_payments" ON payments FOR SELECT
  TO authenticated USING (
    received_by = auth.uid() OR is_super_admin() OR
    EXISTS (SELECT 1 FROM services s WHERE s.id = payments.service_id AND (s.retailer_id = auth.uid() OR s.distributor_id = auth.uid()))
  );

DROP POLICY IF EXISTS "insert_payments" ON payments;
CREATE POLICY "insert_payments" ON payments FOR INSERT
  TO authenticated WITH CHECK (
    received_by = auth.uid() OR is_super_admin()
  );

DROP POLICY IF EXISTS "update_payments" ON payments;
CREATE POLICY "update_payments" ON payments FOR UPDATE
  TO authenticated USING (received_by = auth.uid() OR is_super_admin())
  WITH CHECK (received_by = auth.uid() OR is_super_admin());

DROP POLICY IF EXISTS "select_commissions" ON commissions;
CREATE POLICY "select_commissions" ON commissions FOR SELECT
  TO authenticated USING (
    user_id = auth.uid() OR is_super_admin() OR
    EXISTS (SELECT 1 FROM distributor_retailers WHERE distributor_id = auth.uid() AND retailer_id = commissions.user_id)
  );

DROP POLICY IF EXISTS "insert_commissions" ON commissions;
CREATE POLICY "insert_commissions" ON commissions FOR INSERT
  TO authenticated WITH CHECK (is_super_admin());

DROP POLICY IF EXISTS "update_commissions" ON commissions;
CREATE POLICY "update_commissions" ON commissions FOR UPDATE
  TO authenticated USING (is_super_admin()) WITH CHECK (is_super_admin());

DROP POLICY IF EXISTS "select_ledgers" ON ledgers;
CREATE POLICY "select_ledgers" ON ledgers FOR SELECT
  TO authenticated USING (
    entity_id = auth.uid() OR is_super_admin() OR
    EXISTS (SELECT 1 FROM customers WHERE id = ledgers.entity_id AND (retailer_id = auth.uid() OR distributor_id = auth.uid()))
  );

DROP POLICY IF EXISTS "insert_ledgers" ON ledgers;
CREATE POLICY "insert_ledgers" ON ledgers FOR INSERT
  TO authenticated WITH CHECK (
    created_by = auth.uid() OR is_super_admin()
  );

-- Seed AI settings
INSERT INTO settings (key, value) VALUES
  ('ai_name', 'Believe Genie AI'),
  ('ai_url', 'https://chatgpt.com/g/g-69ca64dfcf688191b3f500364e2d7c29-believe-digital-smart-assistant'),
  ('ai_enabled', 'true')
ON CONFLICT (key) DO NOTHING;

-- Storage bucket for documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  false,
  10485760,
  ARRAY['image/jpeg','image/jpg','image/png','application/pdf']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "auth_upload_docs" ON storage.objects;
CREATE POLICY "auth_upload_docs" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documents');

DROP POLICY IF EXISTS "auth_read_docs" ON storage.objects;
CREATE POLICY "auth_read_docs" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'documents');

DROP POLICY IF EXISTS "auth_delete_docs" ON storage.objects;
CREATE POLICY "auth_delete_docs" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'documents');

DROP POLICY IF EXISTS "auth_update_docs" ON storage.objects;
CREATE POLICY "auth_update_docs" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'documents');
