-- Add email column to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email text;

-- Create leads table with RLS
CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id text UNIQUE NOT NULL,
  name text NOT NULL,
  mobile text NOT NULL,
  email text,
  source text NOT NULL DEFAULT 'website' CHECK (source IN ('website','whatsapp','phone_call','walk_in','reference')),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','assigned','in_progress','converted','closed')),
  assigned_to uuid REFERENCES profiles(id),
  notes text,
  retailer_id uuid REFERENCES profiles(id),
  distributor_id uuid REFERENCES profiles(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create commission_payments table with RLS
CREATE TABLE IF NOT EXISTS commission_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  commission_id uuid NOT NULL REFERENCES commissions(id) ON DELETE CASCADE,
  service_id uuid REFERENCES services(id),
  customer_id uuid REFERENCES customers(id),
  user_id uuid NOT NULL REFERENCES profiles(id),
  service_name text,
  customer_name text,
  commission_amount numeric NOT NULL,
  reference_number text,
  payment_date date,
  payment_time text,
  payment_screenshot_url text,
  upi_id text,
  qr_code_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_by uuid REFERENCES profiles(id),
  reviewed_at timestamptz,
  review_notes text,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

-- Create customer_notes table with RLS
CREATE TABLE IF NOT EXISTS customer_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  note text NOT NULL,
  note_type text DEFAULT 'staff' CHECK (note_type IN ('internal','staff','customer')),
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

-- Create customer_timeline table with RLS
CREATE TABLE IF NOT EXISTS customer_timeline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  description text,
  performed_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

-- Add commission_amount column to service_templates if not exists
ALTER TABLE service_templates ADD COLUMN IF NOT EXISTS commission_amount numeric DEFAULT 0;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_leads_assigned_to ON leads(assigned_to);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_retailer ON leads(retailer_id);
CREATE INDEX IF NOT EXISTS idx_commission_payments_status ON commission_payments(status);
CREATE INDEX IF NOT EXISTS idx_commission_payments_user ON commission_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_customer_notes_customer ON customer_notes(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_timeline_customer ON customer_timeline(customer_id);

-- Enable RLS on all new tables
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE commission_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_timeline ENABLE ROW LEVEL SECURITY;

-- RLS policies for leads table
CREATE POLICY leads_select ON leads FOR SELECT USING (
  assigned_to = auth.uid() OR 
  retailer_id = auth.uid() OR 
  is_super_admin()
);

CREATE POLICY leads_insert ON leads FOR INSERT WITH CHECK (true);

CREATE POLICY leads_update ON leads FOR UPDATE USING (
  assigned_to = auth.uid() OR 
  retailer_id = auth.uid() OR 
  is_super_admin()
);

CREATE POLICY leads_delete ON leads FOR DELETE USING (
  is_super_admin()
);

-- RLS policies for commission_payments table
CREATE POLICY commission_payments_select ON commission_payments FOR SELECT USING (
  user_id = auth.uid() OR 
  is_super_admin()
);

CREATE POLICY commission_payments_insert ON commission_payments FOR INSERT WITH CHECK (
  is_super_admin() OR 
  created_by = auth.uid()
);

CREATE POLICY commission_payments_update ON commission_payments FOR UPDATE USING (
  is_super_admin()
);

CREATE POLICY commission_payments_delete ON commission_payments FOR DELETE USING (
  is_super_admin()
);

-- RLS policies for customer_notes table
CREATE POLICY customer_notes_select ON customer_notes FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM customers c 
    WHERE c.id = customer_notes.customer_id 
    AND (c.retailer_id = auth.uid() OR c.distributor_id = auth.uid() OR is_super_admin())
  )
);

CREATE POLICY customer_notes_insert ON customer_notes FOR INSERT WITH CHECK (true);

CREATE POLICY customer_notes_delete ON customer_notes FOR DELETE USING (
  is_super_admin() OR 
  created_by = auth.uid()
);

-- RLS policies for customer_timeline table
CREATE POLICY customer_timeline_select ON customer_timeline FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM customers c 
    WHERE c.id = customer_timeline.customer_id 
    AND (c.retailer_id = auth.uid() OR c.distributor_id = auth.uid() OR is_super_admin())
  )
);

CREATE POLICY customer_timeline_insert ON customer_timeline FOR INSERT WITH CHECK (true);