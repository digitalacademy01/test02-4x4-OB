import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          full_name: string;
          role: 'super_admin' | 'distributor' | 'retailer' | 'staff';
          mobile: string | null;
          email: string | null;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          user_id?: string;
          full_name: string;
          role: 'super_admin' | 'distributor' | 'retailer' | 'staff';
          mobile?: string | null;
          email?: string | null;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          full_name?: string;
          role?: 'super_admin' | 'distributor' | 'retailer' | 'staff';
          mobile?: string | null;
          email?: string | null;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      customers: {
        Row: {
          id: string;
          customer_id: string;
          name: string;
          mobile: string;
          alternate_mobile: string | null;
          whatsapp: string | null;
          email: string | null;
          address: string | null;
          date_of_birth: string | null;
          occupation: string | null;
          aadhaar_number: string | null;
          pan_number: string | null;
          retailer_id: string | null;
          distributor_id: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id?: string;
          name: string;
          mobile: string;
          alternate_mobile?: string | null;
          whatsapp?: string | null;
          email?: string | null;
          address?: string | null;
          date_of_birth?: string | null;
          occupation?: string | null;
          aadhaar_number?: string | null;
          pan_number?: string | null;
          retailer_id?: string | null;
          distributor_id?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string;
          name?: string;
          mobile?: string;
          alternate_mobile?: string | null;
          whatsapp?: string | null;
          email?: string | null;
          address?: string | null;
          date_of_birth?: string | null;
          occupation?: string | null;
          aadhaar_number?: string | null;
          pan_number?: string | null;
          retailer_id?: string | null;
          distributor_id?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
      };
      services: {
        Row: {
          id: string;
          service_id: string;
          customer_id: string;
          template_id: string | null;
          name: string;
          category: string | null;
          selling_price: number;
          commission_amount: number;
          payment_mode: string | null;
          service_url: string | null;
          status: string;
          payment_status: string;
          document_status: string;
          notes: string | null;
          retailer_id: string | null;
          distributor_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          service_id?: string;
          customer_id: string;
          template_id?: string | null;
          name: string;
          category?: string | null;
          selling_price?: number;
          commission_amount?: number;
          payment_mode?: string | null;
          service_url?: string | null;
          status?: string;
          payment_status?: string;
          document_status?: string;
          notes?: string | null;
          retailer_id?: string | null;
          distributor_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          service_id?: string;
          customer_id?: string;
          template_id?: string | null;
          name?: string;
          category?: string | null;
          selling_price?: number;
          commission_amount?: number;
          payment_mode?: string | null;
          service_url?: string | null;
          status?: string;
          payment_status?: string;
          document_status?: string;
          notes?: string | null;
          retailer_id?: string | null;
          distributor_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      service_templates: {
        Row: {
          id: string;
          name: string;
          category_id: string | null;
          commission_amount: number;
          service_url: string | null;
          processing_time: string | null;
          required_documents: string[] | null;
          description: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          category_id?: string | null;
          commission_amount?: number;
          service_url?: string | null;
          processing_time?: string | null;
          required_documents?: string[] | null;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          category_id?: string | null;
          commission_amount?: number;
          service_url?: string | null;
          processing_time?: string | null;
          required_documents?: string[] | null;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
      };
      service_categories: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          created_at?: string;
        };
      };
      wallets: {
        Row: {
          id: string;
          user_id: string;
          balance: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          balance?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          balance?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      wallet_transactions: {
        Row: {
          id: string;
          wallet_id: string;
          transaction_type: string;
          amount: number;
          description: string | null;
          reference_id: string | null;
          service_id: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          wallet_id: string;
          transaction_type: string;
          amount: number;
          description?: string | null;
          reference_id?: string | null;
          service_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          wallet_id?: string;
          transaction_type?: string;
          amount?: number;
          description?: string | null;
          reference_id?: string | null;
          service_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
      };
      payments: {
        Row: {
          id: string;
          service_id: string | null;
          customer_id: string | null;
          amount: number;
          payment_method: string;
          transaction_id: string | null;
          notes: string | null;
          received_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          service_id?: string | null;
          customer_id?: string | null;
          amount: number;
          payment_method: string;
          transaction_id?: string | null;
          notes?: string | null;
          received_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          service_id?: string | null;
          customer_id?: string | null;
          amount?: number;
          payment_method?: string;
          transaction_id?: string | null;
          notes?: string | null;
          received_by?: string | null;
          created_at?: string;
        };
      };
      commissions: {
        Row: {
          id: string;
          service_id: string | null;
          user_id: string;
          user_role: string;
          amount: number;
          status: string;
          paid_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          service_id?: string | null;
          user_id: string;
          user_role: string;
          amount: number;
          status?: string;
          paid_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          service_id?: string | null;
          user_id?: string;
          user_role?: string;
          amount?: number;
          status?: string;
          paid_at?: string | null;
          created_at?: string;
        };
      };
      ledgers: {
        Row: {
          id: string;
          entity_type: string;
          entity_id: string;
          date: string;
          particulars: string;
          debit: number;
          credit: number;
          balance: number;
          reference_id: string | null;
          reference_type: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          entity_type: string;
          entity_id: string;
          date?: string;
          particulars: string;
          debit?: number;
          credit?: number;
          balance: number;
          reference_id?: string | null;
          reference_type?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          entity_type?: string;
          entity_id?: string;
          date?: string;
          particulars?: string;
          debit?: number;
          credit?: number;
          balance?: number;
          reference_id?: string | null;
          reference_type?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
      };
      documents: {
        Row: {
          id: string;
          customer_id: string | null;
          service_id: string | null;
          document_type: string;
          document_name: string;
          file_url: string;
          file_size: number | null;
          mime_type: string | null;
          uploaded_by: string | null;
          expiry_date: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id?: string | null;
          service_id?: string | null;
          document_type: string;
          document_name: string;
          file_url: string;
          file_size?: number | null;
          mime_type?: string | null;
          uploaded_by?: string | null;
          expiry_date?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string | null;
          service_id?: string | null;
          document_type?: string;
          document_name?: string;
          file_url?: string;
          file_size?: number | null;
          mime_type?: string | null;
          uploaded_by?: string | null;
          expiry_date?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
      };
      income_expenses: {
        Row: {
          id: string;
          type: string;
          category: string;
          amount: number;
          description: string | null;
          date: string;
          reference_id: string | null;
          service_id: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          type: string;
          category: string;
          amount: number;
          description?: string | null;
          date?: string;
          reference_id?: string | null;
          service_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          type?: string;
          category?: string;
          amount?: number;
          description?: string | null;
          date?: string;
          reference_id?: string | null;
          service_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
      };
      activity_logs: {
        Row: {
          id: string;
          user_id: string | null;
          action: string;
          entity_type: string | null;
          entity_id: string | null;
          details: Json | null;
          ip_address: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          action: string;
          entity_type?: string | null;
          entity_id?: string | null;
          details?: Json | null;
          ip_address?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          action?: string;
          entity_type?: string | null;
          entity_id?: string | null;
          details?: Json | null;
          ip_address?: string | null;
          created_at?: string;
        };
      };
      settings: {
        Row: {
          id: string;
          key: string;
          value: string | null;
          description: string | null;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          key: string;
          value?: string | null;
          description?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          key?: string;
          value?: string | null;
          description?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
      };
      sms_templates: {
        Row: {
          id: string;
          name: string;
          template: string;
          variables: string[] | null;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          template: string;
          variables?: string[] | null;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          template?: string;
          variables?: string[] | null;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
        };
      };
      customer_notes: {
        Row: {
          id: string;
          customer_id: string;
          note: string;
          note_type: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          note: string;
          note_type?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string;
          note?: string;
          note_type?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
      };
      distributor_retailers: {
        Row: {
          id: string;
          distributor_id: string;
          retailer_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          distributor_id: string;
          retailer_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          distributor_id?: string;
          retailer_id?: string;
          created_at?: string;
        };
      };
      leads: {
        Row: {
          id: string;
          lead_id: string;
          name: string;
          mobile: string;
          email: string | null;
          source: string;
          status: string;
          assigned_to: string | null;
          notes: string | null;
          retailer_id: string | null;
          distributor_id: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lead_id: string;
          name: string;
          mobile: string;
          email?: string | null;
          source?: string;
          status?: string;
          assigned_to?: string | null;
          notes?: string | null;
          retailer_id?: string | null;
          distributor_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          lead_id?: string;
          name?: string;
          mobile?: string;
          email?: string | null;
          source?: string;
          status?: string;
          assigned_to?: string | null;
          notes?: string | null;
          retailer_id?: string | null;
          distributor_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      commission_payments: {
        Row: {
          id: string;
          commission_id: string;
          service_id: string | null;
          customer_id: string | null;
          user_id: string;
          service_name: string | null;
          customer_name: string | null;
          commission_amount: number;
          reference_number: string | null;
          payment_date: string | null;
          payment_time: string | null;
          payment_screenshot_url: string | null;
          upi_id: string | null;
          qr_code_url: string | null;
          status: string;
          reviewed_by: string | null;
          reviewed_at: string | null;
          review_notes: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          commission_id: string;
          service_id?: string | null;
          customer_id?: string | null;
          user_id: string;
          service_name?: string | null;
          customer_name?: string | null;
          commission_amount: number;
          reference_number?: string | null;
          payment_date?: string | null;
          payment_time?: string | null;
          payment_screenshot_url?: string | null;
          upi_id?: string | null;
          qr_code_url?: string | null;
          status?: string;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_notes?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          commission_id?: string;
          service_id?: string | null;
          customer_id?: string | null;
          user_id?: string;
          service_name?: string | null;
          customer_name?: string | null;
          commission_amount?: number;
          reference_number?: string | null;
          payment_date?: string | null;
          payment_time?: string | null;
          payment_screenshot_url?: string | null;
          upi_id?: string | null;
          qr_code_url?: string | null;
          status?: string;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_notes?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
      };
      customer_timeline: {
        Row: {
          id: string;
          customer_id: string;
          event_type: string;
          description: string | null;
          performed_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          event_type: string;
          description?: string | null;
          performed_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          customer_id?: string;
          event_type?: string;
          description?: string | null;
          performed_by?: string | null;
          created_at?: string;
        };
      };
      login_history: {
        Row: {
          id: string;
          user_id: string | null;
          login_at: string;
          ip_address: string | null;
          user_agent: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          login_at?: string;
          ip_address?: string | null;
          user_agent?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          login_at?: string;
          ip_address?: string | null;
          user_agent?: string | null;
        };
      };
    };
  };
}
