import { createClient } from '@supabase/supabase-js';
import { 
    type ApplicationCodeId, type ApplicationStatus, type Json, 
    type TaskStatus, type UserRole, type PaymentRecipient, 
    type AccountItem, type Task, 
    type Report, type NotificationSetting, type ApplicationCode,
    type AiTextGenerationLog, type Lead, type Subject, type TransportRequest,
    type DailyReportAnalysisResult,
    type AiActivityCategorization,
    type LeadStatus,
    type AiPromptLog,
    type AiErrorReport,
    type AllocationMaster,
    type SalesOrder,
    type ARInvoice,
    type PurchaseOrder,
    type PrintJob,
    type WorkLog,
    type InventoryItem,
    type GLAccount
} from '../types.ts';

// These values were provided in the prompt.
// In a real-world scenario, these should be environment variables.
const supabaseUrl = 'https://urkdedctyprcizhsvxma.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVya2RlZGN0eXByY2l6aHN2eG1hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMxMDY3MDIsImV4cCI6MjA2ODY4MjcwMn0.92wfgKwaW__VPa02IbIjKb_h6KK25fYmCchnT7Y8pFw';

export type Database = {
  public: {
    Tables: {
      account_items: {
        Row: AccountItem;
        Insert: {
          code: string;
          name: string;
          category_code: string | null;
          is_active?: boolean;
          sort_order?: number | null;
        };
        Update: {
          code?: string;
          name?: string;
          category_code?: string | null;
          is_active?: boolean;
          sort_order?: number | null;
          updated_at?: string;
        };
      };
      ai_text_generation_logs: {
        Row: {
          id: string;
          user_id: string;
          prompt_text: string;
          result_text: string | null;
          tone: string | null;
          format: string | null;
          word_count_hint: number | null;
          used_reference_file: boolean | null;
          reference_file_url: string | null;
          used_web_search: boolean | null;
          status: string;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          user_id: string;
          prompt_text: string;
          result_text?: string | null;
          tone?: string | null;
          format?: string | null;
          word_count_hint?: number | null;
          used_reference_file?: boolean | null;
          reference_file_url?: string | null;
          used_web_search?: boolean | null;
          status?: string;
        };
        Update: {
          user_id?: string;
          prompt_text?: string;
          result_text?: string | null;
          tone?: string | null;
          format?: string | null;
          word_count_hint?: number | null;
          used_reference_file?: boolean | null;
          reference_file_url?: string | null;
          used_web_search?: boolean | null;
          status?: string;
          updated_at?: string | null;
        };
      };
      application_attachments: {
        Row: {
          id: string;
          application_id: string;
          file_name: string;
          file_path: string;
          file_size: number | null;
          file_type: string | null;
          uploaded_by: string | null;
          upload_date: string;
          is_active: boolean;
        };
        Insert: {
          application_id: string;
          file_name: string;
          file_path: string;
          file_size?: number | null;
          file_type?: string | null;
          uploaded_by?: string | null;
          is_active?: boolean;
        };
        Update: {
          application_id?: string;
          file_name?: string;
          file_path?: string;
          file_size?: number | null;
          file_type?: string | null;
          uploaded_by?: string | null;
          is_active?: boolean;
        };
      };
      application_codes: {
        Row: {
          id: string;
          code: ApplicationCodeId;
          name: string;
          description: string | null;
          category: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          code: ApplicationCodeId;
          name: string;
          description?: string | null;
          category: string;
          is_active?: boolean;
        };
        Update: {
          code?: ApplicationCodeId;
          name?: string;
          description?: string | null;
          category?: string;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      applications: {
        Row: {
            id: string;
            created_at: string;
            updated_at: string;
            applicant_id: string;
            application_code_id: string;
            form_data: Json;
            status: ApplicationStatus;
            submitted_at: string;
            approved_at: string | null;
            rejected_at: string | null;
            rejected_by: string | null;
            approval_route: Json | null;
            current_level: number | null;
            application_number: string | null;
            approver_id: string | null;
            remarks: string | null;
            approved_by: string | null;
        };
        Insert: {
          application_number?: string;
          application_code_id: string;
          applicant_id: string;
          approver_id?: string | null;
          form_data: Json;
          status?: ApplicationStatus;
          remarks?: string | null;
          submitted_at?: string;
          approved_at?: string | null;
          current_level?: number | null;
          approval_route?: Json | null;
          approved_by?: string | null;
          rejected_at?: string | null;
          rejected_by?: string | null;
        };
        Update: {
          application_number?: string;
          application_code_id?: string;
          applicant_id?: string;
          approver_id?: string | null;
          form_data?: Json;
          status?: ApplicationStatus;
          remarks?: string | null;
          submitted_at?: string;
          approved_at?: string | null;
          updated_at?: string;
          current_level?: number | null;
          approval_route?: Json | null;
          approved_by?: string | null;
          rejected_at?: string | null;
          rejected_by?: string | null;
        };
      };
      calendar_event_participants: {
        Row: {
          id: string;
          event_id: string | null;
          user_id: string | null;
          role: string | null;
          created_at: string | null;
        };
        Insert: {
          event_id?: string | null;
          user_id?: string | null;
          role?: string | null;
        };
        Update: {
          event_id?: string | null;
          user_id?: string | null;
          role?: string | null;
        };
      };
      calendar_event_reminders: {
        Row: {
          id: string;
          event_id: string | null;
          remind_at: string;
          method: string | null;
          created_at: string | null;
        };
        Insert: {
          event_id?: string | null;
          remind_at: string;
          method?: string | null;
        };
        Update: {
          event_id?: string | null;
          remind_at?: string;
          method?: string | null;
        };
      };
      calendar_events: {
        Row: {
          id: string;
          project_id: string | null;
          customer_id: string | null;
          user_id: string | null;
          title: string;
          description: string | null;
          location: string | null;
          start_time: string;
          end_time: string;
          is_all_day: boolean;
          event_type: string | null;
          recurrence: Json | null;
          reminder_minutes_before: number | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          project_id?: string | null;
          customer_id?: string | null;
          user_id?: string | null;
          title: string;
          description?: string | null;
          location?: string | null;
          start_time: string;
          end_time: string;
          is_all_day?: boolean;
          event_type?: string | null;
          recurrence?: Json | null;
          reminder_minutes_before?: number | null;
        };
        Update: {
          project_id?: string | null;
          customer_id?: string | null;
          user_id?: string | null;
          title?: string;
          description?: string | null;
          location?: string | null;
          start_time?: string;
          end_time?: string;
          is_all_day?: boolean;
          event_type?: string | null;
          recurrence?: Json | null;
          reminder_minutes_before?: number | null;
          updated_at?: string | null;
        };
      };
      cases: {
        Row: {
          id: string;
          title: string;
          customer_id: string;
          assigned_to: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          title: string;
          customer_id: string;
          assigned_to?: string | null;
          status?: string;
        };
        Update: {
          title?: string;
          customer_id?: string;
          assigned_to?: string | null;
          status?: string;
          updated_at?: string;
        };
      };
      customers: {
        Row: {
            id: string;
            created_at: string;
            updated_at: string;
            company_name: string | null;
            person_in_charge: string | null;
            tel: string | null;
            address: string | null;
            business_summary: string | null;
            needs: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          company_name?: string | null;
          person_in_charge?: string | null;
          tel?: string | null;
          address?: string | null;
          business_summary?: string | null;
          needs?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          company_name?: string | null;
          person_in_charge?: string | null;
          tel?: string | null;
          address?: string | null;
          business_summary?: string | null;
          needs?: string | null;
        };
      };
      daily_report_activities: {
        Row: {
          id: string;
          daily_report_id: string;
          start_time: string | null;
          end_time: string | null;
          customer_id: string | null;
          content: string | null;
          created_at: string | null;
          user_id: string;
          customer_name: string | null;
        };
        Insert: {
          daily_report_id: string;
          start_time?: string | null;
          end_time?: string | null;
          customer_id?: string | null;
          content?: string | null;
          user_id: string;
          customer_name?: string | null;
        };
        Update: {
          daily_report_id?: string;
          start_time?: string | null;
          end_time?: string | null;
          customer_id?: string | null;
          content?: string | null;
          user_id?: string;
          customer_name?: string | null;
        };
      };
      daily_report_analysis_results: {
        Row: DailyReportAnalysisResult;
        Insert: {
          created_by: string;
          analysis_title: string;
          filter_user_id?: string | null;
          filter_start_date?: string | null;
          filter_end_date?: string | null;
          total_working_hours?: number | null;
          average_working_hours?: number | null;
          total_activity_duration_minutes?: number | null;
          category_breakdown?: Json | null;
          customer_visit_breakdown?: Json | null;
          source_report_ids?: string[] | null;
        };
        Update: {
          created_by?: string;
          analysis_title?: string;
          filter_user_id?: string | null;
          filter_start_date?: string | null;
          filter_end_date?: string | null;
          total_working_hours?: number | null;
          average_working_hours?: number | null;
          total_activity_duration_minutes?: number | null;
          category_breakdown?: Json | null;
          customer_visit_breakdown?: Json | null;
          source_report_ids?: string[] | null;
        };
      };
      daily_reports: {
        Row: {
          id: string;
          report_date: string;
          summary: string | null;
          created_at: string | null;
          updated_at: string | null;
          working_hours: number | null;
          sourceFile: string | null;
          content: string | null;
          user_id: string | null;
        };
        Insert: {
          report_date: string;
          summary?: string | null;
          working_hours?: number | null;
          sourceFile?: string | null;
          content?: string | null;
          user_id?: string | null;
        };
        Update: {
          report_date?: string;
          summary?: string | null;
          updated_at?: string | null;
          working_hours?: number | null;
          sourceFile?: string | null;
          content?: string | null;
          user_id?: string | null;
        };
      };
      leads: {
        Row: Lead;
        Insert: {
          name: string;
          email: string | null;
          phone?: string | null;
          company?: string | null;
          source: string | null;
          tags?: string[] | null;
          message?: string | null;
          referrer?: string | null;
          referrer_url?: string | null;
          landing_page_url?: string | null;
          search_keywords?: string | null;
          utm_source?: string | null;
          utm_medium?: string | null;
          utm_campaign?: string | null;
          utm_term?: string | null;
          utm_content?: string | null;
          user_agent?: string | null;
          ip_address?: string | null;
          device_type?: string | null;
          browser_name?: string | null;
          os_name?: string | null;
          country?: string | null;
          city?: string | null;
          region?: string | null;
          status?: LeadStatus;
        };
        Update: {
          name?: string;
          email?: string;
          phone?: string | null;
          company?: string | null;
          source?: string;
          tags?: string[] | null;
          message?: string | null;
          updated_at?: string | null;
          referrer?: string | null;
          referrer_url?: string | null;
          landing_page_url?: string | null;
          search_keywords?: string | null;
          utm_source?: string | null;
          utm_medium?: string | null;
          utm_campaign?: string | null;
          utm_term?: string | null;
          utm_content?: string | null;
          user_agent?: string | null;
          ip_address?: string | null;
          device_type?: string | null;
          browser_name?: string | null;
          os_name?: string | null;
          country?: string | null;
          city?: string | null;
          region?: string | null;
          status?: LeadStatus;
        };
      };
      notification_settings: {
        Row: {
          id: string;
          trigger_event: string;
          recipient_email: string;
          template_id: string | null;
          is_active: boolean;
          created_at: string | null;
          updated_at: string | null;
          subject_template: string | null;
          body_template: string | null;
          is_enabled: boolean;
          recipient_user_id: string | null;
          notification_type: string | null;
        };
        Insert: {
          trigger_event: string;
          recipient_email: string;
          template_id?: string | null;
          is_active?: boolean;
          subject_template?: string | null;
          body_template?: string | null;
          is_enabled?: boolean;
          recipient_user_id?: string | null;
          notification_type?: string | null;
        };
        Update: {
          trigger_event?: string;
          recipient_email?: string;
          template_id?: string | null;
          is_active?: boolean;
          updated_at?: string | null;
          subject_template?: string | null;
          body_template?: string | null;
          is_enabled?: boolean;
          recipient_user_id?: string | null;
          notification_type?: string | null;
        };
      };
      notification_templates: {
        Row: NotificationSetting;
        Insert: {
          name: string;
          trigger_event: string;
          subject_template: string;
          body_template: string;
          description?: string | null;
          is_enabled?: boolean;
          recipient_user_ids?: string[];
        };
        Update: {
          name?: string;
          trigger_event?: string;
          subject_template?: string;
          body_template?: string;
          updated_at?: string | null;
          description?: string | null;
          is_enabled?: boolean;
          recipient_user_ids?: string[];
        };
      };
      ocr_receipts: {
        Row: {
          id: string;
          file_path: string;
          application_id: string | null;
          recognized_vendor_name: string | null;
          recognized_payment_date: string | null;
          recognized_amount: number | null;
          recognized_account_item: string | null;
          ocr_result: Json | null;
          status: string;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          file_path: string;
          application_id?: string | null;
          recognized_vendor_name?: string | null;
          recognized_payment_date?: string | null;
          recognized_amount?: number | null;
          recognized_account_item?: string | null;
          ocr_result?: Json | null;
          status?: string;
        };
        Update: {
          file_path?: string;
          application_id?: string | null;
          recognized_vendor_name?: string | null;
          recognized_payment_date?: string | null;
          recognized_amount?: number | null;
          recognized_account_item?: string | null;
          ocr_result?: Json | null;
          status?: string;
          updated_at?: string | null;
        };
      };
      payment_recipients: {
        Row: PaymentRecipient;
        Insert: {
          recipient_code: string | null;
          company_name?: string | null;
          recipient_name: string;
          payment_amount?: number | null;
          transfer_fee?: number | null;
          transfer_amount?: number | null;
          bank_code?: string | null;
          bank_name?: string | null;
          branch_code?: string | null;
          branch_name?: string | null;
          account_type?: string | null;
          account_number?: string | null;
          account_holder?: string | null;
          transfer_type?: string | null;
          line_group?: string | null;
          bank_subject_code?: string | null;
          bank_subsidiary_code?: string | null;
          payment_category?: string | null;
          payment_month?: string | null;
          payment_date?: string | null;
          allocation?: string | null;
          cash_payment?: number | null;
          bill_payment?: number | null;
          endorsed_bill_payment?: number | null;
          beginning_balance?: number | null;
          recorded_amount?: number | null;
          payment_made?: number | null;
          ending_balance?: number | null;
          current_month_recorded?: number | null;
          current_month_paid?: number | null;
          current_month_balance?: number | null;
          liability_category?: string | null;
          postal_code?: string | null;
          address1?: string | null;
          address2?: string | null;
          branch_or_department?: string | null;
          contact_person?: string | null;
          phone_number?: string | null;
          fax_number?: string | null;
          remarks?: string | null;
        };
        Update: {
          recipient_code?: string | null;
          company_name?: string | null;
          recipient_name?: string;
          payment_amount?: number | null;
          transfer_fee?: number | null;
          transfer_amount?: number | null;
          bank_code?: string | null;
          bank_name?: string | null;
          branch_code?: string | null;
          branch_name?: string | null;
          account_type?: string | null;
          account_number?: string | null;
          account_holder?: string | null;
          transfer_type?: string | null;
          line_group?: string | null;
          bank_subject_code?: string | null;
          bank_subsidiary_code?: string | null;
          payment_category?: string | null;
          payment_month?: string | null;
          payment_date?: string | null;
          allocation?: string | null;
          cash_payment?: number | null;
          bill_payment?: number | null;
          endorsed_bill_payment?: number | null;
          beginning_balance?: number | null;
          recorded_amount?: number | null;
          payment_made?: number | null;
          ending_balance?: number | null;
          current_month_recorded?: number | null;
          current_month_paid?: number | null;
          current_month_balance?: number | null;
          liability_category?: string | null;
          postal_code?: string | null;
          address1?: string | null;
          address2?: string | null;
          branch_or_department?: string | null;
          contact_person?: string | null;
          phone_number?: string | null;
          fax_number?: string | null;
          remarks?: string | null;
          updated_at?: string;
        };
      };
      projects: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          status: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          name: string;
          description?: string | null;
          status?: string | null;
        };
        Update: {
          name?: string;
          description?: string | null;
          status?: string | null;
          updated_at?: string | null;
        };
      };
      reports: {
        Row: Report;
        Insert: {
          title: string;
          content?: string | null;
          published_at?: string | null;
        };
        Update: {
          title?: string;
          content?: string | null;
          published_at?: string | null;
          updated_at?: string;
        };
      };
      requests: {
        Row: {
          id: string;
          title: string;
          status: string;
          created_at: string;
        };
        Insert: {
          title: string;
          status: string;
        };
        Update: {
          title?: string;
          status?: string;
        };
      };
      subjects: {
        Row: Subject;
        Insert: {
          name: string;
          code: string;
        };
        Update: {
          name?: string;
          code?: string;
        };
      };
      tasks: {
        Row: Task;
        Insert: {
          case_id?: string | null;
          title: string;
          assigned_to?: string | null;
          due_date?: string | null;
          status?: TaskStatus;
        };
        Update: {
          case_id?: string | null;
          title?: string;
          assigned_to?: string | null;
          due_date?: string | null;
          status?: TaskStatus;
          updated_at?: string;
        };
      };
      transport_requests: {
        Row: TransportRequest;
        Insert: {
          applicant_id: string;
          form_data: Json;
          status?: ApplicationStatus;
        };
        Update: {
          applicant_id?: string;
          form_data?: Json;
          status?: ApplicationStatus;
          updated_at?: string;
        };
      };
      users: {
        Row: {
          id: string;
          created_at: string;
          email: string;
          name: string | null;
          role: UserRole;
          employee_id: number | null;
          employee_code: string | null;
          department: string | null;
          mobile: string | null;
          last_login_at: string | null;
        };
        Insert: {
          id: string;
          email: string;
          role?: UserRole;
          name?: string | null;
          employee_id?: number | null;
          department?: string | null;
          employee_code?: string | null;
          mobile?: string | null;
        };
        Update: {
          email?: string;
          role?: UserRole;
          name?: string | null;
          employee_id?: number | null;
          department?: string | null;
          employee_code?: string | null;
          mobile?: string | null;
        };
      };
      ai_activity_categorizations: {
        Row: AiActivityCategorization;
        Insert: {
            activity_content: string;
            category: string;
            model_version?: string | null;
        };
        Update: {
            activity_content?: string;
            category?: string;
            model_version?: string | null;
        };
      };
      ai_prompt_logs: {
        Row: AiPromptLog;
        Insert: {
          user_id: string;
          page_path: string;
          prompt: string;
          response: string;
          metadata?: Json | null;
        };
        Update: {
          prompt?: string;
          response?: string;
          metadata?: Json | null;
        };
      };
      ai_error_reports: {
        Row: AiErrorReport;
        Insert: {
          id?: string;
          user_id: string;
          user_name: string;
          timestamp?: string;
          report_type: 'バグ' | '操作ミス' | '改善要望' | 'その他';
          report_content: string;
          screenshot_url?: string | null;
          created_at?: string;
        };
        Update: {
          report_type?: 'バグ' | '操作ミス' | '改善要望' | 'その他';
          report_content?: string;
          screenshot_url?: string | null;
        };
      };
      page_access_logs: {
        Row: {
          id: string;
          user_id: string | null;
          user_email: string | null;
          page_id: string;
          page_label: string;
          accessed_at: string;
        };
        Insert: {
          user_id?: string | null;
          user_email?: string | null;
          page_id: string;
          page_label: string;
        };
        Update: {};
      };
      system_error_logs: {
        Row: {
          id: string;
          user_id: string | null;
          user_email: string | null;
          error_message: string;
          stack_trace: string | null;
          user_agent: string | null;
          created_at: string;
        };
        Insert: {
          user_id?: string | null;
          user_email?: string | null;
          error_message: string;
          stack_trace?: string | null;
          user_agent?: string | null;
        };
        Update: {};
      };
      ai_chat_logs: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          user_id: string;
          user_email: string | null;
          page_title: string | null;
          messages: Json;
          session_id: string;
        };
        Insert: {
          session_id: string;
          user_id: string;
          user_email?: string | null;
          page_title?: string | null;
          messages: Json;
          updated_at: string;
        };
        Update: {
          user_id?: string;
          user_email?: string | null;
          page_title?: string | null;
          messages?: Json;
          updated_at?: string;
        };
      };
      knowledge_base_completions: {
        Row: {
          id: string;
          user_id: string;
          item_id: string;
          completed_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          item_id: string;
          completed_at?: string;
        };
        Update: {};
      };
      allocation_masters: {
        Row: AllocationMaster;
        Insert: {
          name: string;
          code?: string | null;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          code?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      sales_orders: {
        Row: SalesOrder;
        Insert: {
          id?: string;
          order_date: string;
          customer_id: string;
          title: string;
          status: 'draft' | 'confirmed' | 'in_production' | 'shipped' | 'invoiced' | 'completed';
          total_amount: number;
          delivery_date: string;
        };
        Update: {
          order_date?: string;
          customer_id?: string;
          title?: string;
          status?: 'draft' | 'confirmed' | 'in_production' | 'shipped' | 'invoiced' | 'completed';
          total_amount?: number;
          delivery_date?: string;
        };
      };
      ar_invoices: {
        Row: ARInvoice;
        Insert: {
          id?: string;
          invoice_date: string;
          customer_id: string;
          sales_order_id: string;
          due_date: string;
          total_amount: number;
          status: 'draft' | 'sent' | 'paid' | 'overdue';
        };
        Update: {
          invoice_date?: string;
          customer_id?: string;
          sales_order_id?: string;
          due_date?: string;
          total_amount?: number;
          status?: 'draft' | 'sent' | 'paid' | 'overdue';
        };
      };
      purchase_orders: {
        Row: PurchaseOrder;
        Insert: {
          id?: string;
          order_date: string;
          vendor_id: string;
          status: 'draft' | 'ordered' | 'partially_received' | 'fully_received' | 'closed';
          total_amount: number;
          expected_delivery_date: string;
        };
        Update: {
          order_date?: string;
          vendor_id?: string;
          status?: 'draft' | 'ordered' | 'partially_received' | 'fully_received' | 'closed';
          total_amount?: number;
          expected_delivery_date?: string;
        };
      };
      print_jobs: {
        Row: PrintJob;
        Insert: {
          id?: string;
          sales_order_id: string;
          job_name: string;
          status: 'pending' | 'in_progress' | 'on_hold' | 'completed';
          start_date: string;
          end_date: string;
          quantity: number;
        };
        Update: {
          sales_order_id?: string;
          job_name?: string;
          status?: 'pending' | 'in_progress' | 'on_hold' | 'completed';
          start_date?: string;
          end_date?: string;
          quantity?: number;
        };
      };
      work_logs: {
        Row: WorkLog;
        Insert: {
          id?: string;
          print_job_id: string;
          user_id: string;
          work_date: string;
          work_duration_minutes: number;
          activity_description: string;
        };
        Update: {
          print_job_id?: string;
          user_id?: string;
          work_date?: string;
          work_duration_minutes?: number;
          activity_description?: string;
        };
      };
      inventory_items: {
        Row: InventoryItem;
        Insert: {
          id?: string;
          item_code: string;
          item_name: string;
          description?: string | null;
          unit: 'sheets' | 'kg' | 'rolls' | 'each';
          quantity_on_hand: number;
          reorder_level: number;
        };
        Update: {
          item_code?: string;
          item_name?: string;
          description?: string | null;
          unit?: 'sheets' | 'kg' | 'rolls' | 'each';
          quantity_on_hand?: number;
          reorder_level?: number;
        };
      };
      gl_accounts: {
        Row: GLAccount;
        Insert: {
          id?: string;
          code: string;
          name: string;
          type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
          is_active?: boolean;
        };
        Update: {
          code?: string;
          name?: string;
          type?: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
          is_active?: boolean;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      lead_status: "新規" | "連絡中" | "提案中" | "交渉中" | "受注" | "失注";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase URL and Anon Key must be provided.");
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);