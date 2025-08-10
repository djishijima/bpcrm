import React, { useState, useMemo, useEffect, useRef } from 'react';
import { type TransportFormData, type TransportDetail, type Application, type ApprovalStep } from '../types.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import { FormRow, FormLabel, FormControl, Input, Select, Textarea } from './ui/Form.tsx';
import { TransportTable } from './TransportTable.tsx';
import { useApplicationForm } from '../hooks/useApplicationForm.ts';
import { supabase } from '../lib/supabase.ts';
import { extractTransportInfo } from '../services/geminiService.ts';

interface TransportApplicationViewProps {
  currentUser: SupabaseUser;
  editingDraft: Application | null;
  onClearDraft: () => void;
  onSubmitSuccess: () => void;
}

const TransportApplicationView: React.FC<TransportApplicationViewProps> = ({ currentUser, editingDraft, onClearDraft, onSubmitSuccess }) => {
  const { approvers, finalApprover, isLoading, message, handleSubmit, handleSaveDraft, setMessage } = useApplicationForm(currentUser);
  const [applicantName, setApplicantName] = useState('');
  const [remarks, setRemarks] = useState('');
  const [approver1Id, setApprover1Id] = useState('');
  const [approver2Id, setApprover2Id] = useState('');
  
  const [details, setDetails] = useState<TransportDetail[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isOcrLoading, setIsOcrLoading] = useState(false);

  useEffect(() => {
    const fetchApplicantName = async () => {
        if (currentUser?.id) {
            const { data, error } = await supabase
                .from('users')
                .select('name, email')
                .eq('id', currentUser.id)
                .maybeSingle();

            if (error) {
                console.error('Error fetching applicant name:', error);
                setApplicantName(currentUser.email || '不明なユーザー');
                return;
            }

            if (data) {
                setApplicantName(data.name || data.email || '');
            } else {
                setApplicantName(currentUser.email || '不明なユーザー');
            }
        }
    };
    fetchApplicantName();
  }, [currentUser]);

  useEffect(() => {
    if (editingDraft?.form_data) {
      const data = editingDraft.form_data as TransportFormData;
      setRemarks(data.remarks || '');
      setDetails(data.details || []);
      const route = editingDraft.approval_route as ApprovalStep[] | null;
      if (route && route[0]) setApprover1Id(route[0].user_id);
      if (route && route[1]) setApprover2Id(route[1].user_id);
    }
  }, [editingDraft]);

  const totalAmount = useMemo(() => {
    return details.reduce((sum, detail) => sum + (Number(detail.amount) || 0), 0);
  }, [details]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsOcrLoading(true);
    setMessage({ type: 'info', text: `AI-OCRで ${files.length}件のファイルを解析中...` });

    let newDetails: TransportDetail[] = [];

    for (const file of Array.from(files)) {
      try {
        const result = await extractTransportInfo(file);
        if (result.details && result.details.length > 0) {
          newDetails = [...newDetails, ...result.details];
        }
      } catch (error: any) {
        setMessage({ type: 'error', text: `ファイル「${file.name}」の解析に失敗しました: ${error.message}` });
        // Continue with the next file
      }
    }
    
    if (newDetails.length > 0) {
      // Append new details, removing any empty initial rows
      setDetails(prev => [...prev.filter(d => d.date || d.origin || d.destination || d.amount > 0), ...newDetails]);
      setMessage({ type: 'success', text: 'AI-OCRによる解析が完了しました。内容を確認してください。' });
    } else {
      setMessage({ type: 'error', text: 'ファイルから交通費明細を抽出できませんでした。' });
    }

    setIsOcrLoading(false);
    if(fileInputRef.current) fileInputRef.current.value = '';
  };
  
  const prepareFormData = (): TransportFormData => {
    const autoTitle = `${applicantName} の交通費申請 (${new Date().toLocaleDateString()})`;
    return {
      approver_id: approver1Id,
      remarks,
      title: autoTitle,
      details: details,
    };
  };

  const onFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (details.length === 0) {
        setMessage({ type: 'error', text: '少なくとも1つの明細は必須です。' });
        return;
    }
    const finalFormData = prepareFormData();
    const approverIds = [approver1Id, approver2Id];
    const success = await handleSubmit('TRP', finalFormData, approverIds, '交通費申請が正常に送信されました。', editingDraft?.id || null);
    if (success) {
        handleClear();
        onSubmitSuccess();
    }
  };
  
  const onSaveDraft = async () => {
    const finalFormData = prepareFormData();
    const approverIds = [approver1Id, approver2Id];
    const success = await handleSaveDraft('TRP', finalFormData, approverIds, editingDraft?.id || null);
    if (success) {
      handleClear();
      onSubmitSuccess();
    }
  };

  const handleClear = () => {
    onClearDraft();
    setMessage(null);
    setRemarks('');
    setApprover1Id('');
    setApprover2Id('');
    setDetails([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <Card className="flex flex-col h-full overflow-hidden">
      <div className="p-5 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">交通費申請フォーム (Excel & OCR対応)</h2>
      </div>
      <form onSubmit={onFormSubmit} className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 p-6 space-y-6 overflow-y-auto">
            <FormRow>
              <FormLabel htmlFor="receipt-upload">領収書/利用履歴 (AI-OCR)</FormLabel>
              <FormControl>
                <div className="flex items-center space-x-4">
                  <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*,application/pdf" className="hidden" id="receipt-upload" multiple />
                  <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={isOcrLoading || isLoading}>
                    {isOcrLoading ? '解析中...' : 'ファイルを選択'}
                  </Button>
                </div>
                <p className="text-xs text-slate-500 mt-2">交通系ICカードの利用履歴や領収書の画像・PDFを選択すると、下の表に自動で追加されます。</p>
              </FormControl>
            </FormRow>

            <div>
              <FormLabel htmlFor="details" required>交通費明細</FormLabel>
              <div className="mt-1 sm:col-span-2">
                <TransportTable details={details} onChange={setDetails} />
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
                    <Textarea id="remarks" name="remarks" value={remarks} onChange={e => setRemarks(e.target.value)} rows={3} placeholder="補足事項があれば入力してください。" />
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
            <div className="flex items-center justify-between gap-4 mt-4">
                <div className="flex-1">
                    {message && (
                        <p className={`text-sm ${message.type === 'success' ? 'text-green-600 dark:text-green-400' : message.type === 'error' ? 'text-red-600 dark:text-red-400' : 'text-slate-600 dark:text-slate-400'}`}>
                            {message.text}
                        </p>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <Button type="button" variant="secondary" onClick={handleClear}>内容をクリア</Button>
                    <Button type="button" variant="secondary" onClick={onSaveDraft} disabled={isLoading || isOcrLoading}>下書き保存</Button>
                    <Button type="submit" disabled={isLoading || isOcrLoading}>{isLoading || isOcrLoading ? '処理中...' : '申請を送信する'}</Button>
                </div>
            </div>
        </div>
      </form>
    </Card>
  );
};

export default TransportApplicationView;