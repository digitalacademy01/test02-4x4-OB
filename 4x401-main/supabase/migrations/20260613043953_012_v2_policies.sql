-- V2 Policies (recreate after cleanup)

-- Leads policies
CREATE POLICY "select_leads" ON leads FOR SELECT
  TO authenticated USING (
    assigned_to = auth.uid() OR retailer_id = auth.uid() OR is_super_admin()
  );

CREATE POLICY "insert_leads" ON leads FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "update_leads" ON leads FOR UPDATE
  TO authenticated USING (
    assigned_to = auth.uid() OR retailer_id = auth.uid() OR is_super_admin()
  ) WITH CHECK (
    assigned_to = auth.uid() OR retailer_id = auth.uid() OR is_super_admin()
  );

CREATE POLICY "delete_leads" ON leads FOR DELETE
  TO authenticated USING (is_super_admin());

-- Commission Payments policies
CREATE POLICY "select_commission_payments" ON commission_payments FOR SELECT
  TO authenticated USING (user_id = auth.uid() OR is_super_admin());

CREATE POLICY "insert_commission_payments" ON commission_payments FOR INSERT
  TO authenticated WITH CHECK (is_super_admin() OR created_by = auth.uid());

CREATE POLICY "update_commission_payments" ON commission_payments FOR UPDATE
  TO authenticated USING (is_super_admin()) WITH CHECK (is_super_admin());

CREATE POLICY "delete_commission_payments" ON commission_payments FOR DELETE
  TO authenticated USING (is_super_admin());

-- Customer Notes policies
CREATE POLICY "select_customer_notes" ON customer_notes FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_notes.customer_id AND (c.retailer_id = auth.uid() OR c.distributor_id = auth.uid() OR is_super_admin()))
  );

CREATE POLICY "insert_customer_notes" ON customer_notes FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "update_customer_notes" ON customer_notes FOR UPDATE
  TO authenticated USING (created_by = auth.uid() OR is_super_admin());

CREATE POLICY "delete_customer_notes" ON customer_notes FOR DELETE
  TO authenticated USING (is_super_admin() OR created_by = auth.uid());

-- Customer Timeline policies
CREATE POLICY "select_customer_timeline" ON customer_timeline FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM customers c WHERE c.id = customer_timeline.customer_id AND (c.retailer_id = auth.uid() OR c.distributor_id = auth.uid() OR is_super_admin()))
  );

CREATE POLICY "insert_customer_timeline" ON customer_timeline FOR INSERT
  TO authenticated WITH CHECK (true);