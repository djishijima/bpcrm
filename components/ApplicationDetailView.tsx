// components/ApplicationDetailView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { supabase, type Database } from '../lib/supabase.ts';
import { type User, type Application, APPLICATION_STATUS_MAP, type ApprovalStep, type ApplicationStatus, type Json, type ApplicationCodeId, type UserRole } from '../types.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import { ApplicationDetails } from './ApplicationDetails.tsx';
import { Textarea } from './ui/Form.tsx';
import Modal from './ui/Modal.tsx';

// Icons
const CheckCircleIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" {...props}><path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/><path d="M10.97 4.97a.235.235 0 0 0-.02.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-1.071-1.05z"/></svg>);
const XCircleIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16" {...props}><path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/><path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z"/></svg>);
const DocumentPlusIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m.75 12 3 3m0 0 3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>);
const ArrowUturnLeftIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3" /></svg>);
const ArrowLeftIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" /></svg>);

// --- Component Props & Types ---
interface ApplicationDetailViewProps {
  applicationId: string;
  currentUser: SupabaseUser;
  userRole: UserRole | null;
  onBackToList: () => void;
}

type ApplicationWithCode = Application & {
  code: ApplicationCodeId;
}
type ApplicationWithDetails = Application & {
  applicant: { id: string; name: string | null; email: string } | null;
  application_code: { code: ApplicationCodeId } | null;
};

type ApplicationUpdate = Database['public']['Tables']['applications']['Update'];

interface HistoryEvent {
  type: 'submitted' | 'approved' | 'rejected' | 'canceled' | 'retracted';
  actor: string;
  date: string;
  comment?: string;
}

const getApplicationTitle = (formData: unknown): string => {
    if (formData && typeof formData === 'object' && !Array.isArray(formData) && 'title' in formData && typeof (formData as {title: unknown}).title === 'string') {
        return (formData as {title: string}).title;
    }
    return '申請詳細';
}

const ApplicationDetailView: React.FC<ApplicationDetailViewProps> = ({ applicationId, currentUser, userRole, onBackToList }) => {
  const [application, setApplication] = useState<ApplicationWithDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEvent[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'retract' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const fetchApplication = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const { data: appData, error: appError } = await supabase
      .from('applications')
      .select('*, applicant:users!applicant_id(id, name, email)')
      .eq('id', applicationId)
      .single();

    if (appError) {
      setError('申請の読み込みに失敗しました: ' + appError.message);
      setIsLoading(false);
      return;
    }

    const { data: codeData, error: codeError } = await supabase
      .from('application_codes')
      .select('code')
      .eq('id', appData.application_code_id)
      .single();

    if (codeError) {
      setError('申請タイプの読み込みに失敗しました: ' + codeError.message);
      setIsLoading(false);
      return;
    }
    
    setApplication({ ...appData, application_code: codeData } as ApplicationWithDetails);
    setIsLoading(false);
  }, [applicationId]);

  useEffect(() => {
    fetchApplication();
  }, [fetchApplication]);

  const buildHistory = useCallback(async (app: ApplicationWithDetails) => {
    if (!app) return;
    setIsHistoryLoading(true);
    const historyEvents: HistoryEvent[] = [];
    const route = (app.approval_route as ApprovalStep[] | null) || [];
    
    const userIds = [app.applicant_id, ...route.map(step => step.user_id)];
    if(app.rejected_by) userIds.push(app.rejected_by);
    
    type UserInfo = Pick<User, 'id' | 'name' | 'email'>;
    const { data: users } = await supabase.from('users').select('id, name, email').in('id', [...new Set(userIds)]);
    const userMap = (users as UserInfo[] | null)?.reduce((acc, user) => {
        acc[user.id] = user.name || user.email || '不明なユーザー';
        return acc;
    }, {} as Record<string, string>) ?? {};

    if(app.submitted_at) {
      historyEvents.push({ type: 'submitted', actor: userMap[app.applicant_id] || '不明な申請者', date: app.submitted_at });
    }
    
    for (const step of route) {
        if (step.acted_at && (step.status === 'approved' || step.status === 'rejected')) {
            historyEvents.push({ type: step.status, actor: userMap[step.user_id] || step.user_email, date: step.acted_at });
        }
    }
    
    if (app.status === 'canceled' && app.updated_at) {
      historyEvents.push({ type: 'canceled', actor: userMap[app.applicant_id], date: app.updated_at });
    }
    
    setHistory(historyEvents.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
    setIsHistoryLoading(false);
  }, []);

  useEffect(() => {
    if (application) {
      buildHistory(application);
    }
  }, [application, buildHistory]);
  
  const openActionModal = (type: 'approve' | 'reject' | 'retract') => {
    setActionType(type);
    setRejectionReason('');
    setIsActionModalOpen(true);
  };

  const handleAction = async () => {
    if (!application || !actionType) return;

    if (actionType === 'retract') {
        const { error } = await (supabase.from('applications') as any).update({ status: 'canceled', updated_at: new Date().toISOString() }).eq('id', application.id);
        if (error) {
            showFeedback('error', '取り消しに失敗しました: ' + error.message);
        } else {
            showFeedback('success', '申請が正常に取り消されました。');
            setIsActionModalOpen(false);
            await fetchApplication();
        }
        return;
    }

    try {
        const route = (application.approval_route as ApprovalStep[] | null) || [];
        const currentStepIndex = route.findIndex(step => step.status === 'pending');
        
        if (currentStepIndex === -1) {
            // This can happen if an admin acts on a stuck application.
            if (actionType === 'reject' && userRole === 'admin') {
                const { error: updateError } = await (supabase.from('applications') as any).update({ 
                    status: 'rejected',
                    rejected_at: new Date().toISOString(),
                    rejected_by: currentUser.id
                }).eq('id', application.id);
                if (updateError) throw updateError;
            } else {
                throw new Error("対応可能な承認ステップが見つかりません。");
            }
        } else {
            // Normal flow where a pending step exists.
            const newRoute: ApprovalStep[] = JSON.parse(JSON.stringify(route));
            const newStepStatus = actionType === 'approve' ? 'approved' : 'rejected';
            newRoute[currentStepIndex] = { ...newRoute[currentStepIndex], status: newStepStatus, acted_at: new Date().toISOString() };

            const isFinalApproval = actionType === 'approve' && currentStepIndex === newRoute.length - 1;
            const nextStatus: ApplicationStatus = actionType === 'reject' ? 'rejected' : isFinalApproval ? 'approved' : 'pending_approval';
            
            let finalStatusUpdate: Partial<ApplicationUpdate> = {};
            if (nextStatus === 'approved') finalStatusUpdate.approved_at = new Date().toISOString();
            if (nextStatus === 'rejected') {
                finalStatusUpdate.rejected_at = new Date().toISOString();
                finalStatusUpdate.rejected_by = currentUser.id;
            }
            
            const updatePayload: ApplicationUpdate = {
                status: nextStatus,
                approval_route: newRoute as unknown as Json,
                ...finalStatusUpdate
            };

            if (actionType === 'approve') {
                updatePayload.current_level = (application.current_level || 0) + 1;
            }
            
            const { error: updateError } = await (supabase.from('applications') as any).update(updatePayload).eq('id', application.id);
            if (updateError) throw updateError;
        }
        
        showFeedback('success', '操作が正常に完了しました。');
        setIsActionModalOpen(false);
        await fetchApplication();

    } catch (error: any) {
        showFeedback('error', `操作に失敗しました: ${error.message}`);
    }
  };
  
  const isActionable = (app: ApplicationWithDetails): boolean => {
    if (app.status !== 'pending_approval') return false;
    // Admins can always take action on pending approvals
    if (userRole === 'admin') return true;
    const route = (app.approval_route as ApprovalStep[] | null) || [];
    const currentStep = route.find(step => step.status === 'pending');
    return !!currentStep && currentStep.user_id === currentUser.id;
  };
  
  const isRetractable = (app: ApplicationWithDetails): boolean => {
      return app.applicant_id === currentUser.id && (app.status === 'pending_approval' || app.status === 'submitted');
  };

  if (isLoading) {
    return <div className="text-center p-8">読み込み中...</div>;
  }

  if (error || !application) {
    return <div className="text-center p-8 text-red-500">{error || '申請が見つかりません。'}</div>;
  }
  
  const eventTypeMap = { submitted: '申請提出', approved: '承認', rejected: '却下', canceled: '取り消し', retracted: '差し戻し' };
  
  const modalConfig = {
      approve: { title: "承認の確認", body: `「${getApplicationTitle(application.form_data)}」を承認しますか？`, buttonText: "承認する", variant: "primary" as const },
      reject: { title: "却下の確認", body: `「${getApplicationTitle(application.form_data)}」を却下しますか？`, buttonText: "却下する", variant: "danger" as const },
      retract: { title: "申請の取り消し", body: "この申請を取り消しますか？この操作は元に戻せません。", buttonText: "取り消す", variant: "danger" as const },
  };

  return (
    <div className="space-y-6">
       {feedback && (
        <div className={`p-4 rounded-md text-sm ${feedback.type === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200'}`}>
          {feedback.text}
        </div>
      )}
      <div>
        <Button variant="secondary" onClick={onBackToList} icon={<ArrowLeftIcon className="w-4 h-4"/>}>
          一覧に戻る
        </Button>
      </div>
      <Card>
        <div className="p-5 border-b border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">{getApplicationTitle(application.form_data)}</h2>
        </div>
        <div className="p-6 space-y-8">
            {userRole === 'admin' && application.applicant && (
               <div className="pb-4 border-b border-slate-200 dark:border-slate-700">
                 <p className="text-sm font-medium text-slate-500 dark:text-slate-400">申請者</p>
                 <p className="text-base font-semibold text-slate-800 dark:text-slate-200">{application.applicant.name || application.applicant.email}</p>
               </div>
            )}
            <ApplicationDetails application={{...application, application_code_id: application.application_code?.code} as any} />
            
            <div>
              <h4 className="text-md font-semibold text-slate-800 dark:text-slate-200 mb-4">申請履歴</h4>
              {isHistoryLoading ? <p>履歴を読み込み中...</p> : (
                  <ol className="relative border-l border-slate-200 dark:border-slate-700 ml-2">
                  {history.map((event, index) => (
                      <li key={index} className="mb-6 ml-6">
                          <span className="absolute flex items-center justify-center w-6 h-6 bg-slate-200 rounded-full -left-3 ring-8 ring-white dark:ring-slate-800 dark:bg-slate-700">
                              {event.type === 'approved' && <CheckCircleIcon className="w-4 h-4 text-green-500" />}
                              {event.type === 'rejected' && <XCircleIcon className="w-4 h-4 text-red-500" />}
                              {event.type === 'submitted' && <DocumentPlusIcon className="w-4 h-4 text-sky-500" />}
                              {event.type === 'canceled' && <ArrowUturnLeftIcon className="w-4 h-4 text-slate-500" />}
                          </span>
                          <h3 className="flex items-center mb-1 text-base font-semibold text-slate-900 dark:text-white">{eventTypeMap[event.type]}</h3>
                          <time className="block mb-2 text-sm font-normal leading-none text-slate-400 dark:text-slate-500">{new Date(event.date).toLocaleString()} by {event.actor}</time>
                      </li>
                  ))}
                  </ol>
              )}
            </div>
        </div>
        <div className="flex items-center justify-between gap-4 p-5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
            <div>
                {isRetractable(application) && <Button variant="danger" onClick={() => openActionModal('retract')}>申請を取り消す</Button>}
            </div>
            <div className="flex items-center justify-end gap-2">
                {isActionable(application) && (
                    <>
                        <Button variant="danger" onClick={() => openActionModal('reject')}>却下</Button>
                        <Button variant="primary" onClick={() => openActionModal('approve')}>承認</Button>
                    </>
                )}
            </div>
        </div>
      </Card>

      <Modal 
        isOpen={isActionModalOpen} 
        onClose={() => setIsActionModalOpen(false)} 
        title={actionType ? modalConfig[actionType].title : ''}
        footer={(
            <div className="flex space-x-2">
                <Button variant="secondary" onClick={() => setIsActionModalOpen(false)}>キャンセル</Button>
                <Button variant={actionType ? modalConfig[actionType].variant : 'primary'} onClick={handleAction}>
                    {actionType ? modalConfig[actionType].buttonText : ''}
                </Button>
            </div>
        )}
      >
        <div className="space-y-4">
            <p>{actionType ? modalConfig[actionType].body : ''}</p>
            {actionType === 'reject' && (
                <Textarea value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="却下理由（任意）" rows={3}/>
            )}
        </div>
      </Modal>
    </>
  );
};

export default ApplicationDetailView;