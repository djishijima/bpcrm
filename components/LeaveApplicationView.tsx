import React, { useState, useEffect } from 'react';
import { type LeaveFormData, type Application, type ApprovalStep } from '../types.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import { FormRow, FormLabel, FormControl, Input, Select, Textarea } from './ui/Form.tsx';
import { useApplicationForm } from '../hooks/useApplicationForm.ts';
import { supabase } from '../lib/supabase.ts';

interface LeaveApplicationViewProps {
  currentUser: SupabaseUser;
  editingDraft: Application | null;
  onClearDraft: () => void;
  onSubmitSuccess: () => void;
}

// Form state用の型。daysをstringとして扱う
interface LeaveApplicationFormState extends Omit<LeaveFormData, 'title' | 'approver_id' | 'days'> {
  days: string;
}

const getTomorrow = (): string => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split('T')[0];
};

const initialFormState: LeaveApplicationFormState = {
  leave_category: '有給休暇' as const,
  day_span_type: '全日' as const,
  start_date: getTomorrow(),
  end_date: '',
  days: '',
  reason: '',
  contact_info: '',
};

const LeaveApplicationView: React.FC<LeaveApplicationViewProps> = ({ currentUser, editingDraft, onClearDraft, onSubmitSuccess }) => {
  const { approvers, finalApprover, isLoading, message, handleSubmit, handleSaveDraft, setMessage } = useApplicationForm(currentUser);
  const [formState, setFormState] = useState(initialFormState);
  const [approver1Id, setApprover1Id] = useState('');
  const [approver2Id, setApprover2Id] = useState('');
  
  useEffect(() => {
    if (editingDraft?.form_data) {
        const data = editingDraft.form_data as LeaveFormData;
        setFormState({
            leave_category: data.leave_category,
            day_span_type: data.day_span_type,
            start_date: data.start_date,
            end_date: data.end_date,
            days: String(data.days),
            reason: data.reason,
            contact_info: data.contact_info,
        });
        const route = editingDraft.approval_route as ApprovalStep[] | null;
        if (route && route[0]) setApprover1Id(route[0].user_id);
        if (route && route[1]) setApprover2Id(route[1].user_id);
    }
  }, [editingDraft]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
     // 日数が0未満にならないようにする
    if (name === 'days' && Number(value) < 0) {
        return;
    }
    setFormState(prev => ({ ...prev, [name]: value }));
  };

  useEffect(() => {
    const daysNum = Number(formState.days);
    if (formState.start_date && daysNum > 0) {
      try {
        const startDate = new Date(formState.start_date);
        // DateオブジェクトはUTCで解釈されるため、タイムゾーンオフセットを考慮してローカル日付を正しく扱う
        const timeZoneOffset = startDate.getTimezoneOffset() * 60000;
        const startDateLocal = new Date(startDate.getTime() + timeZoneOffset);
        
        startDateLocal.setDate(startDateLocal.getDate() + daysNum - 1);
        
        const endDateString = startDateLocal.toISOString().split('T')[0];
        setFormState(prev => ({ ...prev, end_date: endDateString }));
      } catch (e) {
        setFormState(prev => ({ ...prev, end_date: '' }));
      }
    } else {
      setFormState(prev => ({ ...prev, end_date: '' }));
    }
  }, [formState.start_date, formState.days]);
  
  const prepareFormData = (): LeaveFormData => {
    return {
      ...formState,
      days: Number(formState.days),
      approver_id: approver1Id,
      title: `${formState.leave_category}申請 (${formState.start_date}〜${formState.end_date})`
    };
  };

  const onFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.start_date || !formState.end_date || Number(formState.days) <= 0 || !formState.reason) {
        setMessage({ type: 'error', text: '必須項目をすべて入力してください。' });
        return;
    }
     if (new Date(formState.end_date) < new Date(formState.start_date)) {
        setMessage({ type: 'error', text: '終了日は開始日以降に設定してください。' });
        return;
    }
    
    const finalFormData = prepareFormData();
    const approverIds = [approver1Id, approver2Id];
    const success = await handleSubmit('LEV', finalFormData, approverIds, '休暇申請が正常に送信されました。', editingDraft?.id || null);

    if (success) {
      handleClear();
      onSubmitSuccess();
    }
  };
  
  const onSaveDraft = async () => {
    const finalFormData = prepareFormData();
    const approverIds = [approver1Id, approver2Id];
    const success = await handleSaveDraft('LEV', finalFormData, approverIds, editingDraft?.id || null);
    if (success) {
      handleClear();
      onSubmitSuccess();
    }
  };

  const handleClear = () => {
    onClearDraft();
    setMessage(null);
    setFormState(initialFormState);
    setApprover1Id('');
    setApprover2Id('');
  };

  return (
    <Card className="flex flex-col h-full overflow-hidden">
      <div className="p-5 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">休暇申請フォーム</h2>
      </div>
      <form onSubmit={onFormSubmit} className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 p-6 space-y-6 overflow-y-auto">
            <FormRow>
                <FormLabel htmlFor="leave_category" required>休暇の種類</FormLabel>
                <FormControl>
                    <Select id="leave_category" name="leave_category" value={formState.leave_category} onChange={handleInputChange} required>
                         <option value="有給休暇">有給休暇</option>
                         <option value="特別休暇">特別休暇</option>
                         <option value="病気休暇">病気休暇</option>
                         <option value="その他">その他</option>
                    </Select>
                </FormControl>
            </FormRow>

            <FormRow>
                <FormLabel htmlFor="day_span_type" required>時間単位</FormLabel>
                <FormControl>
                    <Select id="day_span_type" name="day_span_type" value={formState.day_span_type} onChange={handleInputChange} required>
                         <option value="全日">全日</option>
                         <option value="午前半休">午前半休</option>
                         <option value="午後半休">午後半休</option>
                    </Select>
                </FormControl>
            </FormRow>
            
            <FormRow>
                <FormLabel htmlFor="start_date" required>開始日</FormLabel>
                <FormControl>
                    <Input id="start_date" name="start_date" type="date" value={formState.start_date} onChange={handleInputChange} required />
                </FormControl>
            </FormRow>
            
            <FormRow>
                <FormLabel htmlFor="days" required>休暇日数</FormLabel>
                <FormControl>
                    <Input id="days" name="days" type="number" value={formState.days} onChange={handleInputChange} required min="1" placeholder="例: 3" />
                </FormControl>
            </FormRow>

            <FormRow>
                <FormLabel htmlFor="end_date" required>終了日</FormLabel>
                <FormControl>
                    <Input id="end_date" name="end_date" type="date" value={formState.end_date} readOnly required className="bg-slate-100 dark:bg-slate-700 cursor-not-allowed" />
                </FormControl>
            </FormRow>

            <FormRow>
                <FormLabel htmlFor="reason" required>理由</FormLabel>
                <FormControl>
                    <Textarea id="reason" name="reason" value={formState.reason} onChange={handleInputChange} required rows={4} placeholder="例: 私用のため" />
                </FormControl>
            </FormRow>
            
            <FormRow>
                <FormLabel htmlFor="contact_info">代理連絡先</FormLabel>
                <FormControl>
                     <Textarea id="contact_info" name="contact_info" value={formState.contact_info || ''} onChange={handleInputChange} rows={3} placeholder="休暇中の緊急連絡先や業務代理担当者名を記入してください。" />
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
                    <Button type="button" variant="secondary" onClick={onSaveDraft} disabled={isLoading}>下書き保存</Button>
                    <Button type="submit" disabled={isLoading}>{isLoading ? '送信中...' : '申請を送信する'}</Button>
                </div>
            </div>
        </div>
      </form>
    </Card>
  );
};

export default LeaveApplicationView;