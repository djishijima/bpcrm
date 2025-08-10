import React, { useState, useEffect } from 'react';
import { type DailyReportFormData, type DailyReportDetail, type Customer, type Application, type ScheduleDetail } from '../types.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import { FormRow, FormLabel, FormControl, Input, Select, Textarea } from './ui/Form.tsx';
import { useApplicationForm } from '../hooks/useApplicationForm.ts';
import { supabase } from '../lib/supabase.ts';
import { DailyReportTable } from './DailyReportTable.tsx';
import { ScheduleTable } from './ScheduleTable.tsx';

interface DailyReportViewProps {
  currentUser: SupabaseUser;
  editingDraft: Application | null;
  onClearDraft: () => void;
  onSubmitSuccess: () => void;
}

const DailyReportView: React.FC<DailyReportViewProps> = ({ currentUser, editingDraft, onClearDraft, onSubmitSuccess }) => {
  const { approvers, finalApprover, isLoading, message, handleSubmit, handleSaveDraft, setMessage } = useApplicationForm(currentUser);
  
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [summary, setSummary] = useState('');
  const [approver1Id, setApprover1Id] = useState('');
  const [approver2Id, setApprover2Id] = useState('');
  const [details, setDetails] = useState<DailyReportDetail[]>([]);
  const [scheduleDetails, setScheduleDetails] = useState<ScheduleDetail[]>([]);
  const [customers, setCustomers] = useState<Pick<Customer, 'id' | 'company_name'>[]>([]);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const { data, error } = await supabase.from('customers').select('id, company_name');
        if (error) throw error;
        setCustomers(data ?? []);
      } catch (error: any) {
        setMessage({ type: 'error', text: '顧客リストの読み込みに失敗しました。' });
      }
    };
    fetchCustomers();
  }, [setMessage]);
  
  useEffect(() => {
    if (editingDraft && editingDraft.form_data) {
        const data = editingDraft.form_data as DailyReportFormData;
        setReportDate(data.report_date || new Date().toISOString().split('T')[0]);
        setSummary(data.summary || '');
        setDetails(data.details.map(d => ({ ...d, id: crypto.randomUUID() })));
        setScheduleDetails((data.scheduleDetails || []).map(d => ({ ...d, id: crypto.randomUUID() })));
        if (editingDraft.approver_id) {
            setApprover1Id(editingDraft.approver_id);
        }
    }
  }, [editingDraft]);
  
  const prepareFormData = (): DailyReportFormData => {
    const applicantName = approvers.find(a => a.id === currentUser.id)?.name || currentUser.email;
    return {
      title: `${applicantName} の報告 (${reportDate})`,
      report_date: reportDate,
      summary,
      approver_id: approver1Id,
      details: details.map(({ id, ...rest }) => rest), // Remove temporary React key 'id'
      scheduleDetails: scheduleDetails.map(({ id, ...rest }) => rest),
    };
  };

  const onFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approver1Id || !reportDate) {
        setMessage({ type: 'error', text: '報告日と提出先は必須です。' });
        return;
    }
    const finalFormData = prepareFormData();
    const approverIds = [approver1Id, approver2Id];
    const success = await handleSubmit('DRP', finalFormData, approverIds, '報告が正常に提出されました。', editingDraft?.id || null);

    if (success) {
      if (scheduleDetails && scheduleDetails.length > 0) {
        const reportDt = new Date(reportDate);
        // Create date object for tomorrow, being careful about timezone
        const tomorrow = new Date(reportDt.getFullYear(), reportDt.getMonth(), reportDt.getDate() + 1);

        const calendarEvents = scheduleDetails
          .filter(s => s.title && s.start_time && s.end_time)
          .map(s => {
            const [startH, startM] = s.start_time.split(':');
            const startTime = new Date(tomorrow);
            startTime.setHours(parseInt(startH, 10), parseInt(startM, 10), 0, 0);

            const [endH, endM] = s.end_time.split(':');
            const endTime = new Date(tomorrow);
            endTime.setHours(parseInt(endH, 10), parseInt(endM, 10), 0, 0);

            return {
              user_id: currentUser.id,
              title: s.title,
              start_time: startTime.toISOString(),
              end_time: endTime.toISOString(),
              is_all_day: false,
            };
          });
        
        if (calendarEvents.length > 0) {
            const { error } = await (supabase.from('calendar_events') as any).insert(calendarEvents);
            if (error) {
                setMessage({ type: 'error', text: `報告は保存されましたが、予定の登録に失敗しました: ${error.message}` });
                // Don't short-circuit, let the rest of the success flow happen.
            }
        }
      }
      handleClear();
      onSubmitSuccess();
    }
  };
  
  const onSaveDraft = async () => {
    const finalFormData = prepareFormData();
    const approverIds = [approver1Id, approver2Id];
    const success = await handleSaveDraft('DRP', finalFormData, approverIds, editingDraft?.id || null);
    if (success) {
      handleClear();
      onSubmitSuccess();
    }
  };
  
  const handleClear = () => {
    onClearDraft();
    setReportDate(new Date().toISOString().split('T')[0]);
    setSummary('');
    setApprover1Id('');
    setApprover2Id('');
    setDetails([]);
    setScheduleDetails([]);
    setMessage(null);
  };

  return (
    <Card>
      <div className="p-5 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">報告作成</h2>
      </div>
      <form onSubmit={onFormSubmit}>
        <div className="p-6 space-y-6">
            <FormRow>
              <FormLabel htmlFor="report_date" required>報告日</FormLabel>
              <FormControl>
                <Input type="date" id="report_date" value={reportDate} onChange={e => setReportDate(e.target.value)} required />
              </FormControl>
            </FormRow>
          
          <FormRow>
            <FormLabel htmlFor="summary">本日のサマリー</FormLabel>
            <FormControl>
              <Textarea id="summary" name="summary" value={summary} onChange={e => setSummary(e.target.value)} rows={3} placeholder="今日の活動全体の要約や特記事項を記入してください。" />
            </FormControl>
          </FormRow>

          <div>
            <FormLabel htmlFor="activity-details">本日の活動内容</FormLabel>
            <div className="mt-2">
              <DailyReportTable
                details={details}
                onChange={setDetails}
                customers={customers}
              />
            </div>
          </div>
          
           <div className="pt-4">
            <FormLabel htmlFor="schedule-details">明日の予定</FormLabel>
            <div className="mt-2">
              <ScheduleTable
                details={scheduleDetails}
                onChange={setScheduleDetails}
              />
            </div>
          </div>
        </div>
        <div className="flex-shrink-0 p-5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
            <fieldset>
                <div className="grid grid-cols-1 sm:grid-cols-3 sm:gap-4 sm:items-center">
                    <legend className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                        承認ルート <span className="text-red-500">*</span>
                    </legend>
                    <div className="mt-1 sm:mt-0 sm:col-span-2">
                        <div className="flex items-center gap-2">
                            <Select id="approver1_id" value={approver1Id} onChange={e => setApprover1Id(e.target.value)} required>
                                 <option value="" disabled>承認者1を選択...</option>
                                 {approvers.map(user => <option key={user.id} value={user.id}>{user.name || user.email}</option>)}
                            </Select>
                            <span className="text-slate-500 dark:text-slate-400 font-semibold">→</span>
                             <Select id="approver2_id" value={approver2Id} onChange={e => setApprover2Id(e.target.value)}>
                                 <option value="">承認者2を選択 (任意)...</option>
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
                  <Button type="button" variant="secondary" onClick={onSaveDraft} disabled={isLoading}>下書き保存</Button>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading ? '提出中...' : '報告を提出する'}
                  </Button>
                </div>
            </div>
        </div>
      </form>
    </Card>
  );
};

export default DailyReportView;