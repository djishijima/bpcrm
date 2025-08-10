// components/WorkLogsView.tsx
import React, { useState, useEffect } from 'react';
import type { User as SupabaseUser } from '@supabase/auth-js';
import { supabase } from '../lib/supabase.ts';
import { type PrintJob, type WorkLog } from '../types.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import { FormRow, FormLabel, FormControl, Input, Select, Textarea } from './ui/Form.tsx';
import { useFeedback } from '../lib/feedback.ts';

interface WorkLogsViewProps {
  currentUser: SupabaseUser;
}

const WorkLogsView: React.FC<WorkLogsViewProps> = ({ currentUser }) => {
  const { showFeedback } = useFeedback();
  const [printJobs, setPrintJobs] = useState<PrintJob[]>([]);
  const [formState, setFormState] = useState({
    print_job_id: '',
    work_date: new Date().toISOString().split('T')[0],
    work_duration_hours: '',
    activity_description: ''
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchJobs = async () => {
      const { data, error } = await (supabase.from('print_jobs') as any)
        .select('id, job_name')
        .in('status', ['pending', 'in_progress'])
        .order('created_at', { ascending: false });
      
      if (error) {
        showFeedback('生産ジョブの読み込みに失敗しました。', 'error');
      } else {
        setPrintJobs(data as PrintJob[]);
      }
    };
    fetchJobs();
  }, [showFeedback]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormState(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const durationMinutes = Math.round(parseFloat(formState.work_duration_hours) * 60);

    if (isNaN(durationMinutes) || durationMinutes <= 0) {
      showFeedback('作業時間を正しい形式で入力してください。', 'error');
      setIsLoading(false);
      return;
    }

    const payload: Omit<WorkLog, 'id' | 'created_at'> = {
      print_job_id: formState.print_job_id,
      user_id: currentUser.id,
      work_date: formState.work_date,
      work_duration_minutes: durationMinutes,
      activity_description: formState.activity_description,
    };

    const { error } = await (supabase.from('work_logs') as any).insert([payload]);

    setIsLoading(false);
    if (error) {
      showFeedback(`実績の登録に失敗しました: ${error.message}`, 'error');
    } else {
      showFeedback('作業実績を正常に登録しました。', 'success');
      // Reset form
      setFormState({
        print_job_id: '',
        work_date: new Date().toISOString().split('T')[0],
        work_duration_hours: '',
        activity_description: ''
      });
    }
  };

  return (
    <Card>
      <div className="p-5 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">作業実績入力</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">生産ジョブに対する作業実績を登録します。</p>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="p-6 space-y-6">
          <FormRow>
            <FormLabel htmlFor="print_job_id" required>生産ジョブ</FormLabel>
            <FormControl>
              <Select id="print_job_id" name="print_job_id" value={formState.print_job_id} onChange={handleInputChange} required>
                <option value="" disabled>ジョブを選択...</option>
                {printJobs.map(job => (
                  <option key={job.id} value={job.id}>{job.job_name}</option>
                ))}
              </Select>
            </FormControl>
          </FormRow>
          <FormRow>
            <FormLabel htmlFor="work_date" required>作業日</FormLabel>
            <FormControl>
              <Input id="work_date" name="work_date" type="date" value={formState.work_date} onChange={handleInputChange} required />
            </FormControl>
          </FormRow>
          <FormRow>
            <FormLabel htmlFor="work_duration_hours" required>作業時間 (時間)</FormLabel>
            <FormControl>
              <Input id="work_duration_hours" name="work_duration_hours" type="number" step="0.1" value={formState.work_duration_hours} onChange={handleInputChange} required placeholder="例: 2.5" />
            </FormControl>
          </FormRow>
          <FormRow>
            <FormLabel htmlFor="activity_description" required>作業内容</FormLabel>
            <FormControl>
              <Textarea id="activity_description" name="activity_description" value={formState.activity_description} onChange={handleInputChange} required rows={4} placeholder="段取り、印刷、後加工など具体的な作業内容を記述してください。" />
            </FormControl>
          </FormRow>
        </div>
        <div className="flex items-center justify-end gap-4 p-5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? '登録中...' : '実績を登録'}
          </Button>
        </div>
      </form>
    </Card>
  );
};

export default WorkLogsView;
