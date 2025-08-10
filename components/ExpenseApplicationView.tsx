// components/ExpenseApplicationView.tsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { type ExpenseFormData, type ExpenseDetail, type OcrResult, type AccountItem, type PaymentRecipient, type Customer, type UserRole, type Application, type ApprovalStep, type AllocationMaster } from '../types.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { FormRow, FormLabel, FormControl, Input, Select, Textarea } from './ui/Form.tsx';
import { useApplicationForm } from '../hooks/useApplicationForm.ts';
import { supabase } from '../lib/supabase.ts';
import { extractReceiptInfo } from '../services/geminiService.ts';
import { ExpenseTable } from './ExpenseTable.tsx';

// Helper function for fuzzy Japanese search
const katakanaToHiragana = (str: string): string => {
  return str.replace(/[\u30a1-\u30f6]/g, match => String.fromCharCode(match.charCodeAt(0) - 0x60));
};

const fuzzyMatch = (term: string, target: string | null) => {
  // Add a more robust check to prevent crashes if target is null or not a string.
  if (typeof target !== 'string' || target === null) {
    return false;
  }
  if (typeof term !== 'string' || term === null) {
    return false; // Should not happen based on types, but safe to check.
  }
  return katakanaToHiragana(target.toLowerCase()).includes(katakanaToHiragana(term.toLowerCase()));
};


// --- Main View ---
interface ExpenseApplicationViewProps {
  currentUser: SupabaseUser;
  userRole: UserRole | null;
  editingDraft: Application | null;
  onClearDraft: () => void;
  onSubmitSuccess: () => void;
}

export const ExpenseApplicationView: React.FC<ExpenseApplicationViewProps> = ({ currentUser, userRole, editingDraft, onClearDraft, onSubmitSuccess }) => {
  const { approvers, finalApprover, isSubmitting, handleSubmit, handleSaveDraft, showFeedback } = useApplicationForm(currentUser);
  const [formState, setFormState] = useState<Omit<ExpenseFormData, 'details' | 'title'>>({
    approver_id: '', remarks: ''
  });
  const [applicantName, setApplicantName] = useState('');
  const [details, setDetails] = useState<ExpenseDetail[]>([]);
  const [approver1Id, setApprover1Id] = useState('');
  const [approver2Id, setApprover2Id] = useState('');

  const [accountItems, setAccountItems] = useState<any[]>([]);
  const [allVendors, setAllVendors] = useState<any[]>([]);
  const [allCustomers, setAllCustomers] = useState<any[]>([]);
  const [allocations, setAllocations] = useState<AllocationMaster[]>([]);
  const [userDepartment, setUserDepartment] = useState('');

  const [isDataLoading, setIsDataLoading] = useState(true);
  const [isOcrLoading, setIsOcrLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, Record<string, boolean>>>({});
  
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const getInitialDetails = useCallback(() => [{
    id: crypto.randomUUID(),
    application_date: new Date().toISOString().split('T')[0],
    account_item_id: '',
    vendor_id: '',
    description: '',
    amount: 0,
    amount_pre_tax: 0,
    tax_amount: 0,
    allocation: userDepartment ? [userDepartment] : [],
    customer_id: null,
    customer_name: '',
    project_name: '',
    pq: '',
    vq: '',
    mq: '',
    m_rate: ''
  }], [userDepartment]);

  useEffect(() => {
    const fetchInitialData = async () => {
      setIsDataLoading(true);
      const { data: userData } = await (supabase.from('users') as any).select('name, email, department').eq('id', currentUser.id).single();
      const userDept = (userData?.department || '');
      setApplicantName(userData?.name || userData?.email || '');
      setUserDepartment(userDept);
      setDetails([{ id: crypto.randomUUID(), application_date: new Date().toISOString().split('T')[0], account_item_id: '', vendor_id: '', description: '', amount: 0, amount_pre_tax: 0, tax_amount: 0, allocation: userDept ? [userDept] : [], customer_id: null, customer_name: '', project_name: '', pq: '', vq: '', mq: '', m_rate: '' }]);

      const { data: items } = await (supabase.from('account_items') as any).select('*').eq('is_active', true).order('sort_order');
      setAccountItems(items || []);
      
      type VendorInfo = { id: string; recipient_name: string; recipient_code: string | null };
      const { data: vendorsData } = await (supabase.from('payment_recipients') as any).select('id, recipient_name, recipient_code');
      const vendors = vendorsData as VendorInfo[] | null;
      setAllVendors((vendors || []).map(v => ({ id: v.id, name: v.recipient_name, code: v.recipient_code })));

      const { data: customers } = await (supabase.from('customers') as any).select('id, company_name');
      setAllCustomers(customers || []);
      
      const { data: allocs } = await (supabase.from('allocation_masters') as any).select('*').eq('is_active', true).order('name');
      setAllocations((allocs as AllocationMaster[]) || []);

      setIsDataLoading(false);
    };
    fetchInitialData();
  }, [currentUser.id]);
  
   useEffect(() => {
    if (editingDraft?.form_data) {
        const data = editingDraft.form_data as ExpenseFormData;
        setFormState(prev => ({ ...prev, remarks: data.remarks || '' }));
        setDetails(data.details.map(d => ({ ...d, id: crypto.randomUUID() })));
        const route = editingDraft.approval_route as ApprovalStep[] | null;
        if (route && route[0]) setApprover1Id(route[0].user_id);
        if (route && route[1]) setApprover2Id(route[1].user_id);
    }
  }, [editingDraft]);


  const totalAmount = useMemo(() => details.reduce((sum, d) => sum + (Number(d.amount) || 0), 0), [details]);

  const handleOcrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsOcrLoading(true);
    showFeedback(`AI-OCRで${files.length}件のファイルを解析中...`, 'info');
    
    const newDetails: ExpenseDetail[] = [];

    for (const file of Array.from(files)) {
        try {
            const result = await extractReceiptInfo(file);
            const matchedItem = accountItems.find(item => fuzzyMatch(result.account_item_name, item.name));
            const matchedVendor = allVendors.find(v => fuzzyMatch(result.vendor_name, v.name));

            const matchedCustomer = result.customer_name ? allCustomers.find(c => fuzzyMatch(result.customer_name!, c.company_name)) : null;

            const newDetail: ExpenseDetail = {
                id: crypto.randomUUID(),
                application_date: result.application_date || new Date().toISOString().split('T')[0],
                account_item_id: matchedItem?.id || '',
                vendor_id: matchedVendor?.id || '',
                vendor_name: result.vendor_name || '',
                description: result.description || '',
                amount: result.amount || 0,
                amount_pre_tax: Math.round((result.amount || 0) / 1.1),
                tax_amount: (result.amount || 0) - Math.round((result.amount || 0) / 1.1),
                file: file,
                filePreviewUrl: URL.createObjectURL(file),
                allocation: userDepartment ? [userDepartment] : [],
                customer_id: matchedCustomer?.id || null,
                customer_name: matchedCustomer?.company_name || result.customer_name || '',
                project_name: '',
                pq: '', vq: '', mq: '', m_rate: ''
            };
            newDetails.push(newDetail);
        } catch (error: any) {
            showFeedback(`ファイル「${file.name}」の解析失敗: ${error.message}`, 'error');
        }
    }
    
    setDetails(prev => [...prev.filter(d => d.description || d.amount > 0), ...newDetails]);
    showFeedback(`${newDetails.length}件の解析が完了しました。内容を確認・修正してください。`, 'success');

    setIsOcrLoading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validateDetails = () => {
    const errors: Record<string, Record<string, boolean>> = {};
    let isValid = true;
    details.forEach(d => {
      errors[d.id] = {};
      if (!d.account_item_id) { errors[d.id].account_item_id = true; isValid = false; }
      if (!d.vendor_name) { errors[d.id].vendor = true; isValid = false; }
      if (!d.description) { errors[d.id].description = true; isValid = false; }
      if (!d.amount || d.amount <= 0) { errors[d.id].amount = true; isValid = false; }
    });
    setValidationErrors(errors);
    return isValid;
  };
  
  const prepareFormData = async (): Promise<ExpenseFormData | null> => {
    const detailsToSubmit: Omit<ExpenseDetail, 'id' | 'filePreviewUrl' | 'file'>[] = [];
    for (const detail of details) {
        let attachmentInfo: { id: string, file_name: string } | null = detail.attachment || null;
        if (detail.file && !detail.attachment) {
            showFeedback(`添付ファイルをアップロード中: ${detail.file.name}`, 'info');
            const file = detail.file;
            const fileExt = file.name.split('.').pop();
            const filePath = `${currentUser.id}/${Date.now()}.${fileExt}`;
            const { error: uploadError } = await supabase.storage.from('doc').upload(filePath, file);
            if (uploadError) {
                showFeedback(`ファイルアップロード失敗: ${uploadError.message}`, 'error');
                return null;
            }
            attachmentInfo = { id: filePath, file_name: file.name };
        }
        detailsToSubmit.push({
            application_date: detail.application_date, account_item_id: detail.account_item_id, vendor_id: detail.vendor_id,
            vendor_name: detail.vendor_name, vendor_code: detail.vendor_code, description: detail.description, allocation: detail.allocation,
            amount_pre_tax: detail.amount_pre_tax, tax_amount: detail.tax_amount, amount: detail.amount, attachment: attachmentInfo,
            customer_id: detail.customer_id, customer_name: detail.customer_name, project_name: detail.project_name, pq: detail.pq,
            vq: detail.vq, mq: detail.mq, m_rate: detail.m_rate,
        });
    }
    const autoTitle = `${applicantName || '不明なユーザー'} の経費申請 (${new Date().toLocaleDateString()})`;
    return { ...formState, title: autoTitle, approver_id: approver1Id, details: detailsToSubmit };
  };

  const onFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateDetails()) {
        showFeedback('明細の必須項目（勘定科目, 支払先, 内容, 金額）を全て入力してください。', 'error');
        return;
    }
    const finalFormData = await prepareFormData();
    if (!finalFormData) return;
    const approverIds = [approver1Id, approver2Id];
    const success = await handleSubmit('EXP', finalFormData, approverIds, '経費精算申請が正常に送信されました。', editingDraft?.id || null);
    if (success) {
      handleClear();
      onSubmitSuccess();
    }
  };
  
  const onSaveDraft = async () => {
    const finalFormData = await prepareFormData();
    if (!finalFormData) return;
    const approverIds = [approver1Id, approver2Id];
    const success = await handleSaveDraft('EXP', finalFormData, approverIds, editingDraft?.id || null);
    if (success) {
      handleClear();
      onSubmitSuccess();
    }
  };

  const handleClear = useCallback(() => {
    onClearDraft();
    setFormState({ approver_id: '', remarks: '' });
    setDetails(getInitialDetails());
    setApprover1Id('');
    setApprover2Id('');
    setValidationErrors({});
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [getInitialDetails, onClearDraft]);

  const isLoading = isDataLoading || isOcrLoading;

  return (
    <>
      <Card className="flex flex-col h-full overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">経費精算申請フォーム</h2>
        </div>
        <form onSubmit={onFormSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 p-6 space-y-6 overflow-y-auto">
            <FormRow>
              <FormLabel htmlFor="receipt-upload">領収書 (AI-OCR)</FormLabel>
              <FormControl>
                <div className="flex items-center space-x-4">
                  <input type="file" ref={fileInputRef} onChange={handleOcrFileChange} accept="image/*,application/pdf" className="hidden" id="receipt-upload" multiple />
                  <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()} loading={isOcrLoading} disabled={isLoading}>
                    {isOcrLoading ? '解析中...' : 'ファイルから読み取り'}
                  </Button>
                   <p className="text-xs text-slate-500">複数ファイルを選択できます。領収書の画像・PDFを選択すると、下の表に自動で追加されます。</p>
                </div>
              </FormControl>
            </FormRow>

            <div>
              <FormLabel htmlFor="details" required>経費明細</FormLabel>
              <div className="mt-1">
                <ExpenseTable
                  details={details}
                  onChange={setDetails}
                  accountItems={accountItems as AccountItem[]}
                  allVendors={allVendors as { id: string; name: string, code: string | null }[]}
                  allCustomers={allCustomers as { id: string; company_name: string | null }[]}
                  validationErrors={validationErrors}
                  allocations={allocations}
                  userDepartment={userDepartment}
                  onPreview={(url) => setPreviewImageUrl(url)}
                />
              </div>
            </div>
            
            <div className="flex justify-end">
              <div className="text-lg font-bold text-slate-800 dark:text-slate-100">
                合計金額: <span className="text-sky-600 dark:text-sky-400">{totalAmount.toLocaleString()} 円</span>
              </div>
            </div>

            <FormRow>
              <FormLabel htmlFor="remarks">備考</FormLabel>
              <FormControl>
                <Textarea id="remarks" name="remarks" value={formState.remarks || ''} onChange={(e) => setFormState(p => ({...p, remarks: e.target.value}))} rows={3} placeholder="補足事項があれば入力してください。" />
              </FormControl>
            </FormRow>
          </div>
          <div className="flex-shrink-0 p-5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
            <fieldset>
                <div className="grid grid-cols-1 sm:grid-cols-3 sm:gap-4 sm:items-center">
                    <legend className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                        承認ルート
                    </legend>
                    <div className="mt-1 sm:mt-0 sm:col-span-2">
                        <div className="flex items-center gap-2">
                            <Select id="approver1_id" value={approver1Id} onChange={e => setApprover1Id(e.target.value)}>
                                <option value="">承認者1 (任意)...</option>
                                {approvers.map(user => <option key={user.id} value={user.id}>{user.name || user.email}</option>)}
                            </Select>
                            <span className="text-slate-500 dark:text-slate-400 font-semibold">→</span>
                            <Select id="approver2_id" value={approver2Id} onChange={e => setApprover2Id(e.target.value)}>
                                <option value="">承認者2 (任意)...</option>
                                {approvers.map(user => <option key={user.id} value={user.id}>{user.name || user.email}</option>)}
                            </Select>
                            <span className="text-slate-500 dark:text-slate-400 font-semibold">→</span>
                            <Input value={finalApprover?.name || '読み込み中...'} disabled className="bg-slate-100 dark:bg-slate-700 cursor-not-allowed" title="最終決裁者 (固定)" />
                        </div>
                    </div>
                </div>
            </fieldset>
            <div className="flex items-center justify-end gap-2 mt-4">
                <Button type="button" variant="secondary" onClick={handleClear}>内容をクリア</Button>
                <Button type="button" variant="secondary" onClick={onSaveDraft} loading={isSubmitting} disabled={isLoading}>下書き保存</Button>
                <Button type="submit" loading={isSubmitting} disabled={isLoading}>{isSubmitting ? '送信中...' : '申請を送信する'}</Button>
            </div>
          </div>
        </form>
      </Card>
      {previewImageUrl && createPortal(
          <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex justify-center items-center" onClick={() => setPreviewImageUrl(null)}>
              <img src={previewImageUrl} alt="添付ファイルプレビュー" className="max-w-[90vw] max-h-[90vh] object-contain" />
          </div>,
          document.body
      )}
    </>
  );
};