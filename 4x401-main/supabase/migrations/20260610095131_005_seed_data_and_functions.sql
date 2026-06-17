/*
# Seed default data and create helper functions
*/

-- Seed service categories
INSERT INTO service_categories (name, description) VALUES
('Government Services', 'All government related services like PAN, Aadhaar, Voter ID, Passport'),
('Business Services', 'Business registration and compliance services'),
('Tax Services', 'Income tax and GST related services'),
('Loan Services', 'All types of loan services'),
('Insurance Services', 'Life, health and vehicle insurance services'),
('Printing Services', 'ID card, photo, xerox and printing services'),
('Education Services', 'Computer courses and exam form services'),
('Digital Services', 'Recharge, bill payment and ticket booking'),
('Custom Services', 'Admin created custom services')
ON CONFLICT (name) DO NOTHING;

-- Seed default settings
INSERT INTO settings (key, value, description) VALUES
('company_name', 'Bawri Online', 'Company name displayed on platform'),
('founder_name', 'Nitin Rathod', 'Founder name'),
('website_url', 'https://bawri-online.odoo.com/', 'Company website URL'),
('support_whatsapp', '8866934855', 'Support WhatsApp number'),
('primary_email', 'Believe.team@zohomail.in', 'Primary support email'),
('work_email', 'Believedigital05@gmail.com', 'Work email'),
('receipt_header', 'Bawri Online', 'Receipt header text'),
('receipt_footer', 'Thank you for choosing Bawri Online!', 'Receipt footer text')
ON CONFLICT (key) DO NOTHING;

-- Seed default SMS templates
INSERT INTO sms_templates (name, template, variables, is_active) VALUES
('Customer Registration', 'Dear {customer_name}, welcome to Bawri Online! Your registration is complete. Customer ID: {customer_id}. - Bawri Online', ARRAY['customer_name','customer_id'], true),
('Service Created', 'Dear {customer_name}, your {service_name} service has been created. Service ID: {service_id}. Status: {status}. - Bawri Online', ARRAY['customer_name','service_name','service_id','status'], true),
('Documents Pending', 'Dear {customer_name}, documents pending for {service_name}. Please submit required documents at earliest. - Bawri Online', ARRAY['customer_name','service_name'], true),
('Application Submitted', 'Dear {customer_name}, your {service_name} application has been submitted successfully. - Bawri Online', ARRAY['customer_name','service_name'], true),
('Service Completed', 'Dear {customer_name}, your {service_name} is now completed. Please collect your documents. - Bawri Online', ARRAY['customer_name','service_name'], true),
('Payment Received', 'Dear {customer_name}, payment of Rs.{amount} received for {service_name}. Thank you! - Bawri Online', ARRAY['customer_name','amount','service_name'], true)
ON CONFLICT DO NOTHING;

-- Create function to generate customer ID
CREATE OR REPLACE FUNCTION generate_customer_id()
RETURNS text AS $$
DECLARE
  new_id text;
  exists_check boolean;
BEGIN
  LOOP
    new_id := 'CUST' || LPAD(FLOOR(RANDOM() * 100000)::text, 5, '0');
    SELECT EXISTS(SELECT 1 FROM customers WHERE customer_id = new_id) INTO exists_check;
    EXIT WHEN NOT exists_check;
  END LOOP;
  RETURN new_id;
END;
$$ LANGUAGE plpgsql;

-- Create function to generate service ID
CREATE OR REPLACE FUNCTION generate_service_id()
RETURNS text AS $$
DECLARE
  new_id text;
  exists_check boolean;
BEGIN
  LOOP
    new_id := 'SRV' || LPAD(FLOOR(RANDOM() * 100000)::text, 5, '0');
    SELECT EXISTS(SELECT 1 FROM services WHERE service_id = new_id) INTO exists_check;
    EXIT WHEN NOT exists_check;
  END LOOP;
  RETURN new_id;
END;
$$ LANGUAGE plpgsql;

-- Create function to generate user ID
CREATE OR REPLACE FUNCTION generate_user_id()
RETURNS text AS $$
DECLARE
  new_id text;
  exists_check boolean;
BEGIN
  LOOP
    new_id := 'USR' || LPAD(FLOOR(RANDOM() * 100000)::text, 5, '0');
    SELECT EXISTS(SELECT 1 FROM profiles WHERE user_id = new_id) INTO exists_check;
    EXIT WHEN NOT exists_check;
  END LOOP;
  RETURN new_id;
END;
$$ LANGUAGE plpgsql;
