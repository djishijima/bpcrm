import React from 'react';

// Standard type for Supabase JSONB columns.
export type Json = Record<string, any> | any[] | null;


export type Theme = 'light' | 'dark';

export enum ProjectStatus {
  Planning = '計画中',
  InProgress = '進行中',
  Proofing = '校正中',
  Printing = '印刷中',
  Completed = '完了',
  OnHold = '保留',
}

export const APPLICATION_STATUS_MAP = {
  draft: '下書き',
  submitted: '提出済',
  pending_approval: '承認待ち',
  approved: '承認済',
  rejected: '却下済',
  canceled: '取り消し済',
} as const;
export type ApplicationStatus = keyof typeof APPLICATION_STATUS_MAP;

export const TASK_STATUSES = ["未着手", "進行中", "完了", "保留"] as const;
export type TaskStatus = typeof TASK_STATUSES[number];


export interface Project {
  id: string;
  name: string;
  client: string;
  dueDate: string;
  status: ProjectStatus;
  manager: string;
}

export type ApplicationCodeId = 'EXP' | 'TRP' | 'LEV' | 'NOC' | 'DRP';

export type NavItemType =
  | 'dashboard'
  | 'analysis'
  | 'approvals'
  | 'requests'
  | 'sales'
  | 'ops'
  | 'ai'
  | 'shortcuts'
  | 'admin'
  | 'application-detail'
  // Sales
  | 'sales-orders'
  | 'ar-invoices'
  | 'customers'
  | 'estimates'
  // Ops
  | 'print-jobs'
  | 'work-logs'
  | 'purchase-orders'
  | 'inventory-items'
  | 'inventory-lots'
  | 'stock-ledger'
  | 'inventory-management'
  | 'product-inventory'
  | 'plate-management'
  | 'stock-movement'
  | 'cost-profit-management'
  | 'schedule'
  // Master Data
  | 'vendors' // payment_recipients
  | 'allocation-masters'
  | 'gl-accounts'
  | 'process-master'
  // Analytics
  | 'activity-kpi'
  | 'sales-kpi'
  | 'purchase-kpi'
  | 'production-kpi'
  | 'inventory-dashboard'
  | 'budget-actual-management'
  | 'kpi-trends'
  | 'cost-estimate-analysis'
  // Admin Sub-pages
  | 'admin-users'
  | 'approvers-admin'
  | 'admin-routes'
  | 'admin-masters'
  | 'notification-settings'
  | 'system-log'
  // AI Studio Sub-pages
  | 'ai-writer'
  | 'ai-proof'
  | 'ai-stt'
  // Requests Sub-pages
  | 'expense-application'
  | 'transport-application'
  | 'leave-application'
  | 'no-cost-application'
  | 'daily-report'
  | 'vendor-registration'
  | 'terms-change'
  // Shortcuts
  | 'cybozu'
  | 'chatwork'
  // Old IDs for compatibility (can be pruned later)
  | 'cases'
  | 'leads'
  | 'tasks'
  | 'transport-requests'
  | 'profile'
  | 'users'
  | 'ai-studio-mail'
  | 'ai-studio-proofreading'
  | 'ai-studio-transcription'
  | 'ai-error-reports'
  | 'ai-chat-logs'
  | 'system-usage'
  | 'account-items'
  // Authentication
  | 'update-password';


export type NavLink = {
  id: NavItemType | string; // Allow string for external link IDs
  label: string;
  icon: React.ReactNode;
  type: 'link';
  href?: string; // Add href for external links
};

export type NavItem = NavLink | NavCategory;

export type NavCategory = {
  id: string;
  label: string;
  icon: React.ReactNode;
  type: 'category';
  children: NavItem[];
};

export type TopLevelNavItem = NavLink | NavCategory;

export const USER_ROLE_MAP = {
  admin: '管理者',
  approver: '承認者',
  user: 'ユーザー',
  guest: 'ゲスト',
} as const;
export type UserRole = keyof typeof USER_ROLE_MAP;
export const USER_ROLES = Object.keys(USER_ROLE_MAP) as UserRole[];

export type LeadStatus = "新規" | "連絡中" | "提案中" | "交渉中" | "受注" | "失注";
export const LEAD_STATUSES: LeadStatus[] = ["新規", "連絡中", "提案中", "交渉中", "受注", "失注"];


// --- ERP DATA MODEL INTERFACES ---

export interface SalesOrder {
  id: string;
  order_date: string;
  customer_id: string;
  title: string;
  status: 'draft' | 'confirmed' | 'in_production' | 'shipped' | 'invoiced' | 'completed';
  total_amount: number;
  delivery_date: string;
  created_at: string;
}

export interface ARInvoice {
  id: string;
  invoice_date: string;
  customer_id: string;
  sales_order_id: string;
  due_date: string;
  total_amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  created_at: string;
}

export interface PurchaseOrder {
    id: string;
    order_date: string;
    vendor_id: string; // payment_recipient_id
    status: 'draft' | 'ordered' | 'partially_received' | 'fully_received' | 'closed';
    total_amount: number;
    expected_delivery_date: string;
    created_at: string;
}

export interface PrintJob {
    id: string;
    sales_order_id: string;
    job_name: string;
    status: 'pending' | 'in_progress' | 'on_hold' | 'completed';
    start_date: string;
    end_date: string;
    quantity: number;
    created_at: string;
}

export interface WorkLog {
    id: string;
    print_job_id: string;
    user_id: string;
    work_date: string;
    work_duration_minutes: number;
    activity_description: string;
    created_at: string;
}

export interface InventoryItem {
    id: string;
    item_code: string;
    item_name: string;
    description: string | null;
    unit: 'sheets' | 'kg' | 'rolls' | 'each';
    quantity_on_hand: number;
    reorder_level: number;
    created_at: string;
}

export interface GLAccount {
    id: string;
    code: string;
    name: string;
    type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
    is_active: boolean;
    created_at: string;
}

// --- DATA MODEL INTERFACES (Existing) ---

export interface User {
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
}

export interface PaymentRecipient {
    id: string;
    created_at: string;
    updated_at: string;
    recipient_name: string;
    recipient_code: string | null;
    company_name: string | null;
    postal_code: string | null;
    address1: string | null;
    address2: string | null;
    branch_or_department: string | null;
    contact_person: string | null;
    phone_number: string | null;
    fax_number: string | null;
    bank_name: string | null;
    bank_code: string | null;
    branch_name: string | null;
    branch_code: string | null;
    account_type: string | null;
    account_number: string | null;
    account_holder: string | null;
    remarks: string | null;
    transfer_type: string | null;
    line_group: string | null;
    bank_subject_code: string | null;
    bank_subsidiary_code: string | null;
    payment_category: string | null;
    payment_month: string | null;
    allocation: string | null;
    liability_category: string | null;
}

export interface AccountItem {
  id: string;
  created_at: string;
  updated_at: string;
  code: string;
  name: string;
  category_code: string | null;
  is_active: boolean;
  sort_order: number | null;
}

export interface Task {
  id: string;
  created_at: string;
  updated_at: string;
  case_id: string | null;
  title: string;
  assigned_to: string | null;
  due_date: string | null;
  status: TaskStatus;
}

export interface Report {
  id: string;
  created_at: string;
  updated_at: string;
  title: string;
  content: string | null;
  published_at: string | null;
}

export interface NotificationSetting {
  id: string;
  created_at: string | null;
  updated_at: string | null;
  name: string;
  trigger_event: string;
  subject_template: string;
  body_template: string;
  description: string | null;
  is_enabled: boolean;
  recipient_user_ids: string[] | null;
}

export interface ApplicationCode {
  id: string;
  created_at: string;
  updated_at: string;
  code: ApplicationCodeId;
  name: string;
  description: string | null;
  category: string;
  is_active: boolean;
}

export interface AiTextGenerationLog {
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
}

export interface Lead {
  id: string;
  created_at: string;
  updated_at: string | null;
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
  status: LeadStatus;
}

export interface Subject {
  id: string;
  created_at: string;
  name: string;
  code: string;
}

export interface TransportRequest {
  id: string;
  created_at: string;
  updated_at: string;
  applicant_id: string;
  form_data: Json;
  status: ApplicationStatus;
}

export interface DailyReportAnalysisResult {
    id: string;
    created_at: string;
    created_by: string;
    analysis_title: string;
    filter_user_id: string | null;
    filter_start_date: string | null;
    filter_end_date: string | null;
    total_working_hours: number | null;
    average_working_hours: number | null;
    total_activity_duration_minutes: number | null;
    category_breakdown: Json | null;
    customer_visit_breakdown: Json | null;
    source_report_ids: string[] | null;
}

export interface AiActivityCategorization {
  id: string;
  created_at: string;
  activity_content: string;
  category: string;
  model_version: string | null;
}

export interface AiPromptLog {
  id: string;
  created_at: string;
  user_id: string;
  page_path: string;
  prompt: string;
  response: string;
  metadata: Json | null;
}

export interface AiErrorReport {
  id: string;
  user_id: string;
  user_name: string;
  timestamp: string;
  report_type: 'バグ' | '操作ミス' | '改善要望' | 'その他';
  report_content: string;
  screenshot_url: string | null;
  created_at: string;
}

export interface AllocationMaster {
  id: string;
  created_at: string;
  updated_at: string;
  name: string;
  code: string | null;
  is_active: boolean;
}

export interface SystemErrorLog {
    id: string;
    user_id: string | null;
    user_email: string | null;
    error_message: string;
    stack_trace: string | null;
    user_agent: string | null;
    created_at: string;
    user?: { name: string | null; } | null;
}

export interface KnowledgeBaseCompletion {
    id: string;
    user_id: string;
    item_id: string;
    completed_at: string;
}

export interface AiChatLog {
  id: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  user_email: string | null;
  page_title: string | null;
  messages: Json;
  session_id: string;
  user?: { name: string | null; } | null;
}

// --- Application & Form Types ---

export interface ApprovalStep {
  level: number;
  user_id: string;
  user_email: string;
  status: 'pending' | 'approved' | 'rejected';
  acted_at: string | null;
}

export interface Application {
    id: string;
    created_at: string;
    updated_at: string;
    applicant_id: string;
    application_code_id: string;
    form_data: Json;
    status: ApplicationStatus;
    submitted_at: string | null;
    approved_at: string | null;
    rejected_at: string | null;
    rejected_by: string | null;
    approval_route: Json | null;
    current_level: number | null;
    application_number: string | null;
    approver_id: string | null;
    remarks: string | null;
    approved_by: string | null;
}

export interface ApplicationWithCode extends Application {
  application_code: { code: ApplicationCodeId };
}

// --- Specific Form Data types ---
export interface ExpenseDetail {
  id: string; // for React key, not in DB
  application_date: string;
  account_item_id: string;
  vendor_id: string;
  vendor_name?: string;
  vendor_code?: string;
  description: string;
  allocation: string[];
  amount_pre_tax: number;
  tax_amount: number;
  amount: number;
  attachment?: { id: string, file_name: string } | null;
  file?: File;
  filePreviewUrl?: string;
  customer_id: string | null;
  customer_name?: string;
  project_name?: string;
  pq?: string;
  vq?: string;
  mq?: string;
  m_rate?: string;
}
export interface ExpenseFormData {
  title: string;
  details: Omit<ExpenseDetail, 'id' | 'file' | 'filePreviewUrl'>[];
  approver_id: string;
  remarks?: string;
}

export interface TransportDetail {
  date: string;
  origin: string;
  destination: string;
  method: string;
  amount: number;
}
export interface TransportFormData {
  title: string;
  details: TransportDetail[];
  approver_id: string;
  remarks?: string;
}

export interface LeaveFormData {
  title: string;
  leave_category: '有給休暇' | '特別休暇' | '病気休暇' | 'その他';
  day_span_type: '全日' | '午前半休' | '午後半休';
  start_date: string;
  end_date: string;
  days: number;
  reason: string;
  contact_info?: string;
  approver_id: string;
}

export interface NoCostFormData {
  title: string;
  details: string;
  attachments?: any; // To be defined if used
  remarks?: string;
  approver_id: string;
}

export interface DailyReportDetail {
  id: string; // for React key
  start_time: string;
  end_time: string;
  customer_id: string | null;
  customer_name: string | null;
  activity_content: string;
}
export interface ScheduleDetail {
  id: string; // for react key
  start_time: string;
  end_time: string;
  title: string;
}
export interface DailyReportFormData {
  title: string;
  report_date: string;
  summary: string;
  details: Omit<DailyReportDetail, 'id'>[];
  scheduleDetails: Omit<ScheduleDetail, 'id'>[];
  approver_id: string;
}

export type ApplicationFormData = ExpenseFormData | TransportFormData | LeaveFormData | NoCostFormData | DailyReportFormData;

// --- AI Service Types ---
export interface OcrResult {
  title: string;
  vendor_name: string;
  customer_name: string | null;
  application_date: string;
  amount: number;
  description: string;
  account_item_name: string;
}

export interface TransportOcrResult {
  details: TransportDetail[];
}

export interface Customer {
  id: string;
  created_at: string;
  updated_at: string;
  company_name: string | null;
  person_in_charge: string | null;
  tel: string | null;
  address: string | null;
  business_summary: string | null;
  needs: string | null;
}

export interface DailyReportOcrResult {
  // Not used yet, define if needed
}

export type GroundingSource = {
  web?: { uri: string; title: string; };
  [key: string]: any;
};

export interface ProofreadingResult {
  correctedText: string;
  changes: {
    before: string;
    after: string;
    reason: string;
  }[];
}