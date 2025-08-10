import { useState, useEffect } from 'react';
import { supabase, type Database } from '../lib/supabase.ts';
import { type User, type ApprovalStep, type ApplicationCodeId, type ApplicationFormData, type Json, Application, ApplicationStatus } from '../types.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import { useFeedback } from '../lib/feedback.ts';

// A more specific type for the approver objects to include employee_id
type ApproverInfo = Pick<User, 'id' | 'email' | 'name' | 'employee_id'>;

type ApplicationInsert = Database['public']['Tables']['applications']['Insert'];
type ApplicationUpdate = Database['public']['Tables']['applications']['Update'];


export function useApplicationForm(currentUser: SupabaseUser) {
  const [approvers, setApprovers] = useState<ApproverInfo[]>([]);
  const [finalApprover, setFinalApprover] = useState<ApproverInfo | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showFeedback } = useFeedback();
  const [message, _setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const setMessage = (msg: { type: 'success' | 'error' | 'info'; text: string } | null) => {
    _setMessage(msg);
    if (msg) {
      setTimeout(() => {
        _setMessage(null);
      }, 5000);
    }
  };

  useEffect(() => {
    const fetchApprovers = async () => {
      try {
        const { data: users, error } = await supabase
          .from('users')
          .select('id, email, name, employee_id') // Fetch employee_id
          .or('role.eq.approver,role.eq.admin');
        
        if (error) throw error;
        
        const allPotentialApprovers = (users as ApproverInfo[]) ?? [];
        
        const finalApproverEmail = 'shoichi@b-p.co.jp';
        // Find the final approver by email, trimming whitespace to handle data inconsistencies.
        const finalApproverUser = allPotentialApprovers.find(u => u.email && u.email.trim() === finalApproverEmail);

        if (finalApproverUser) {
            setFinalApprover(finalApproverUser);
            // Exclude the final approver from the list of selectable approvers
            setApprovers(allPotentialApprovers.filter(u => u.id !== finalApproverUser.id));
        } else {
            console.warn(`Final approver with email '${finalApproverEmail}' not found.`);
            showFeedback(`システムエラー: 最終決裁者(${finalApproverEmail})が見つかりません。`, 'error');
            setApprovers(allPotentialApprovers);
        }

      } catch (error: any) {
        showFeedback('承認者リストの取得に失敗しました。', 'error');
        console.error("Error fetching approvers:", error);
      }
    };
    fetchApprovers();
  }, [currentUser.id, showFeedback]);

  const handleSubmit = async (
    applicationCodeId: ApplicationCodeId,
    formData: ApplicationFormData,
    selectedApproverIds: string[],
    successMessage: string,
    draftId: string | null = null
  ) => {
    setIsSubmitting(true);

    try {
        const { data: codeData, error: codeError } = await supabase
            .from('application_codes')
            .select('id')
            .eq('code', applicationCodeId)
            .single();

        if (codeError || !codeData) throw new Error(`無効な申請コードです: ${applicationCodeId}`);
        const applicationCodeUUID = codeData.id;

        const validApproverIds = selectedApproverIds.filter(Boolean);
        if (finalApprover && !validApproverIds.includes(finalApprover.id)) {
            validApproverIds.push(finalApprover.id);
        }
        if (validApproverIds.length === 0) throw new Error('少なくとも1人の承認者を選択してください。');

        const allAvailableApprovers = [...approvers, ...(finalApprover ? [finalApprover] : [])];
        const approval_route = validApproverIds
          .map((approverId, index) => {
            const approver = allAvailableApprovers.find(a => a.id === approverId);
            if (!approver) return null;
            return {
              level: index + 1,
              user_id: approver.id,
              user_email: approver.email,
              status: 'pending',
              acted_at: null,
            } as ApprovalStep;
          })
          .filter((step): step is ApprovalStep => step !== null);

        let opError;
        if (draftId) {
            const payload: ApplicationUpdate = {
                application_code_id: applicationCodeUUID,
                form_data: formData as Json,
                status: 'pending_approval',
                submitted_at: new Date().toISOString(),
                approval_route: approval_route as Json,
                current_level: 1,
            };
            const { error } = await (supabase.from('applications') as any).update(payload as any).eq('id', draftId);
            opError = error;
        } else {
            const payload: ApplicationInsert = {
                application_code_id: applicationCodeUUID,
                form_data: formData as Json,
                status: 'pending_approval',
                submitted_at: new Date().toISOString(),
                approval_route: approval_route as Json,
                current_level: 1,
                applicant_id: currentUser.id,
                application_number: `${applicationCodeId}-${new Date().getTime()}`
            };
            const { error } = await (supabase.from('applications') as any).insert([payload] as any);
            opError = error;
        }

        if (opError) throw opError;
        showFeedback(successMessage, 'success');
        return true;

    } catch (error: any) {
        showFeedback(`申請に失敗しました: ${error.message}`, 'error');
        return false;
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleSaveDraft = async (
    applicationCodeId: ApplicationCodeId,
    formData: ApplicationFormData,
    selectedApproverIds: string[],
    draftId: string | null = null
  ) => {
    setIsSubmitting(true);
    try {
        const { data: codeData, error: codeError } = await supabase.from('application_codes').select('id').eq('code', applicationCodeId).single();
        if (codeError || !codeData) throw new Error(`無効な申請コードです: ${applicationCodeId}`);
        
        const validApproverIds = selectedApproverIds.filter(Boolean);
        if (finalApprover && !validApproverIds.includes(finalApprover.id)) {
            validApproverIds.push(finalApprover.id);
        }
        
        const allAvailableApprovers = [...approvers, ...(finalApprover ? [finalApprover] : [])];
        const approval_route = validApproverIds
            .map((approverId, index) => {
                const approver = allAvailableApprovers.find(a => a.id === approverId);
                if (!approver) return null;
                return {
                    level: index + 1,
                    user_id: approver.id,
                    user_email: approver.email,
                    status: 'pending',
                    acted_at: null,
                } as ApprovalStep;
            })
            .filter((step): step is ApprovalStep => step !== null);
        
        let opError;
        if (draftId) {
            const payload: ApplicationUpdate = {
                application_code_id: codeData.id,
                form_data: formData as Json,
                status: 'draft',
                approval_route: approval_route as Json,
                current_level: null
            };
            const { error } = await (supabase.from('applications') as any).update(payload as any).eq('id', draftId);
            opError = error;
        } else {
            const payload: ApplicationInsert = {
                application_code_id: codeData.id,
                form_data: formData as Json,
                status: 'draft',
                approval_route: approval_route as Json,
                current_level: null,
                applicant_id: currentUser.id,
                application_number: `${applicationCodeId}-${new Date().getTime()}`,
                submitted_at: new Date().toISOString(),
            };
            const { error } = await (supabase.from('applications') as any).insert([payload] as any);
            opError = error;
        }

        if (opError) throw opError;
        showFeedback('下書きを保存しました。', 'success');
        return true;
    } catch (error: any) {
        showFeedback(`下書きの保存に失敗しました: ${error.message}`, 'error');
        return false;
    } finally {
        setIsSubmitting(false);
    }
  };

  return {
    approvers,
    finalApprover,
    isLoading: isSubmitting,
    isSubmitting,
    message,
    setMessage,
    handleSubmit,
    handleSaveDraft,
    showFeedback,
  };
}