/*
# Create customers, service categories, services, and service templates tables
*/

CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id text UNIQUE NOT NULL,
  name text NOT NULL,
  mobile text NOT NULL,
  alternate_mobile text,
  email text,
  address text,
  date_of_birth date,
  occupation text,
  retailer_id uuid REFERENCES profiles(id),
  distributor_id uuid REFERENCES profiles(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS service_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS service_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category_id uuid REFERENCES service_categories(id),
  purchase_cost numeric DEFAULT 0,
  min_selling_price numeric DEFAULT 0,
  recommended_selling_price numeric DEFAULT 0,
  retailer_commission numeric DEFAULT 0,
  distributor_commission numeric DEFAULT 0,
  processing_time text,
  required_documents text[],
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id text UNIQUE NOT NULL,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  template_id uuid REFERENCES service_templates(id),
  name text NOT NULL,
  category text,
  purchase_cost numeric DEFAULT 0,
  selling_price numeric DEFAULT 0,
  retailer_commission numeric DEFAULT 0,
  distributor_commission numeric DEFAULT 0,
  status text NOT NULL DEFAULT 'documents_pending' CHECK (status IN ('documents_pending','documents_received','documents_verified','application_created','submitted','under_process','query_raised','resubmitted','approved','completed','delivered')),
  payment_status text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','partial_paid','paid','refunded')),
  document_status text NOT NULL DEFAULT 'pending' CHECK (document_status IN ('pending','received','verified','rejected')),
  notes text,
  retailer_id uuid REFERENCES profiles(id),
  distributor_id uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customers_customer_id ON customers(customer_id);
CREATE INDEX IF NOT EXISTS idx_customers_mobile ON customers(mobile);
CREATE INDEX IF NOT EXISTS idx_customers_retailer ON customers(retailer_id);
CREATE INDEX IF NOT EXISTS idx_services_service_id ON services(service_id);
CREATE INDEX IF NOT EXISTS idx_services_customer ON services(customer_id);
CREATE INDEX IF NOT EXISTS idx_services_status ON services(status);
CREATE INDEX IF NOT EXISTS idx_services_payment ON services(payment_status);
CREATE INDEX IF NOT EXISTS idx_services_retailer ON services(retailer_id);
CREATE INDEX IF NOT EXISTS idx_service_templates_category ON service_templates(category_id);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_customers" ON customers;
CREATE POLICY "select_customers" ON customers FOR SELECT
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    EXISTS (SELECT 1 FROM distributor_retailers WHERE distributor_id = auth.uid() AND retailer_id = customers.retailer_id)
  );

DROP POLICY IF EXISTS "insert_customers" ON customers;
CREATE POLICY "insert_customers" ON customers FOR INSERT
  TO authenticated WITH CHECK (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "update_customers" ON customers;
CREATE POLICY "update_customers" ON customers FOR UPDATE
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  ) WITH CHECK (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "delete_customers" ON customers;
CREATE POLICY "delete_customers" ON customers FOR DELETE
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "select_service_categories" ON service_categories;
CREATE POLICY "select_service_categories" ON service_categories FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_service_categories" ON service_categories;
CREATE POLICY "insert_service_categories" ON service_categories FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "update_service_categories" ON service_categories;
CREATE POLICY "update_service_categories" ON service_categories FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "delete_service_categories" ON service_categories;
CREATE POLICY "delete_service_categories" ON service_categories FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "select_service_templates" ON service_templates;
CREATE POLICY "select_service_templates" ON service_templates FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_service_templates" ON service_templates;
CREATE POLICY "insert_service_templates" ON service_templates FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "update_service_templates" ON service_templates;
CREATE POLICY "update_service_templates" ON service_templates FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "delete_service_templates" ON service_templates;
CREATE POLICY "delete_service_templates" ON service_templates FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "select_services" ON services;
CREATE POLICY "select_services" ON services FOR SELECT
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    EXISTS (
      SELECT 1 FROM distributor_retailers 
      WHERE distributor_id = auth.uid() AND retailer_id = services.retailer_id
    )
  );

DROP POLICY IF EXISTS "insert_services" ON services;
CREATE POLICY "insert_services" ON services FOR INSERT
  TO authenticated WITH CHECK (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );

DROP POLICY IF EXISTS "update_services" ON services;
CREATE POLICY "update_services" ON services FOR UPDATE
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    EXISTS (
      SELECT 1 FROM distributor_retailers 
      WHERE distributor_id = auth.uid() AND retailer_id = services.retailer_id
    )
  ) WITH CHECK (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin') OR
    EXISTS (
      SELECT 1 FROM distributor_retailers 
      WHERE distributor_id = auth.uid() AND retailer_id = services.retailer_id
    )
  );

DROP POLICY IF EXISTS "delete_services" ON services;
CREATE POLICY "delete_services" ON services FOR DELETE
  TO authenticated USING (
    retailer_id = auth.uid() OR distributor_id = auth.uid() OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
  );
