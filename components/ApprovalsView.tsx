import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase.ts';
import { type Application, APPLICATION_STATUS_MAP, type ApplicationWithCode } from '../types.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import Card from './ui/Card.tsx';
import Badge from './ui/Badge.tsx';
import Button from './ui/Button.tsx';

// --- Skeleton Loader ---
const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-md ${className}`} />
);

interface ApprovalsViewProps {
  currentUser: SupabaseUser;
  onViewDetails: (applicationId: string) => void;
  onEditDraft: (draft: ApplicationWithCode) => void;
}

// A standalone type for applications that include the joined applicant and code data
type ApplicationWithDetails = Application & {
  applicant: { id: string; name: string | null; email: string } | null;
  application_code: { code: string } | null;
};

const getApplicationTitle = (formData: unknown): string => {
    if (formData && typeof formData === 'object' && 'title' in formData && typeof (formData as {title: unknown}).title === 'string') {
        return (formData as {title: string}).title;
    }
    return '無題の申請';
}

const formatDateWithDay = (dateString: string | null): string => {
    if (!dateString) return '-';
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) { // Check for invalid date
            return dateString;
        }
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const dayOfWeek = ['日', '月', '火', '水', '木', '金', '土'][date.getDay()];
        return `${year}/${month}/${day}(${dayOfWeek})`;
    } catch (e) {
        return dateString; // fallback to original string if parsing fails
    }
};

const ApprovalsView: React.FC<ApprovalsViewProps> = ({ currentUser, onViewDetails, onEditDraft }) => {
  const [applications, setApplications] = useState<ApplicationWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'my' | 'all'>('my');
  
  const fetchApplications = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
        // Step 1: Fetch all application codes and create a map for quick lookup.
        const { data: codesData, error: codesError } = await supabase.from('application_codes').select('id, code');
        if (codesError) throw codesError;
        const codeMap = new Map((codesData || []).map((c: { id: string; code: string }) => [c.id, c.code]));

        // Step 2: Build the query for applications.
        const selectColumns = '*, applicant:users!applicant_id(id, name, email)';
        let query: any = supabase.from('applications').select(selectColumns);

        if (activeTab === 'my') {
            query = query.eq('applicant_id', currentUser.id);
        }

        query = query.order('created_at', { ascending: false });

        const { data: applicationsData, error: dbError } = await query;
        if (dbError) throw dbError;

        // Step 3: Manually join the application code on the client side.
        const applicationsWithDetails = (applicationsData || []).map((app: any) => ({
            ...app,
            application_code: {
                code: codeMap.get(app.application_code_id) || 'UNKNOWN'
            }
        }));

        setApplications((applicationsWithDetails as ApplicationWithDetails[]) || []);
    } catch (err: any) {
        setError('データの取得に失敗しました: ' + err.message);
        setApplications([]);
    } finally {
        setIsLoading(false);
    }
  }, [activeTab, currentUser.id]);

  useEffect(() => {
    fetchApplications();
    const subscription = supabase
        .channel('public:applications')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'applications' }, () => fetchApplications())
        .subscribe();
    return () => {
        supabase.removeChannel(subscription);
    };
  }, [fetchApplications]);

  const renderTabs = () => (
    <div className="border-b border-slate-200 dark:border-slate-700">
      <nav className="-mb-px flex space-x-8" aria-label="Tabs">
        {(['my', 'all'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`${
              activeTab === tab
                ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:border-slate-600'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            { {my: '申請履歴', all: '全申請履歴'}[tab] }
          </button>
        ))}
      </nav>
    </div>
  );
  
  const renderLoadingSkeleton = () => (
    <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                <tr>
                    <th scope="col" className="px-6 py-3">件名</th>
                    <th scope="col" className="px-6 py-3">申請者</th>
                    <th scope="col" className="px-6 py-3">申請日</th>
                    <th scope="col" className="px-6 py-3">ステータス</th>
                    <th scope="col" className="px-6 py-3">操作</th>
                </tr>
            </thead>
            <tbody>
                {Array.from({ length: 5 }).map((_, index) => (
                    <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                        <td className="px-6 py-4"><Skeleton className="h-4 w-48" /></td>
                        <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                        <td className="px-6 py-4"><Skeleton className="h-4 w-20" /></td>
                        <td className="px-6 py-4"><Skeleton className="h-5 w-20 rounded-full" /></td>
                        <td className="px-6 py-4"><Skeleton className="h-7 w-16" /></td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
  );

  return (
    <>
      <Card>
        <div className="p-5 border-b border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">承認管理</h2>
        </div>
        <div className="px-5 pt-5">
            {renderTabs()}
        </div>
        
        {isLoading ? renderLoadingSkeleton() :
         error ? <div className="p-6 text-center text-red-500">{error}</div> :
        (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                    <tr>
                        <th scope="col" className="px-6 py-3">件名</th>
                        <th scope="col" className="px-6 py-3">申請者</th>
                        <th scope="col" className="px-6 py-3">申請日</th>
                        <th scope="col" className="px-6 py-3">ステータス</th>
                        <th scope="col" className="px-6 py-3 text-right">操作</th>
                    </tr>
                </thead>
                <tbody>
                    {applications.length > 0 ? applications.map((app) => (
                        <tr key={app.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700">
                            <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {getApplicationTitle(app.form_data)}
                            </td>
                            <td className="px-6 py-4">{app.applicant?.name || app.applicant?.email || 'N/A'}</td>
                            <td className="px-6 py-4">{formatDateWithDay(app.submitted_at || app.created_at)}</td>
                            <td className="px-6 py-4">
                                <Badge status={APPLICATION_STATUS_MAP[app.status as keyof typeof APPLICATION_STATUS_MAP] || app.status} />
                            </td>
                            <td className="px-6 py-4 text-right">
                                {app.status === 'draft' && app.applicant_id === currentUser.id ? (
                                    <Button size="sm" onClick={() => onEditDraft(app as any)}>編集を再開</Button>
                                ) : (
                                    <Button variant="secondary" size="sm" onClick={() => onViewDetails(app.id)}>詳細</Button>
                                )}
                            </td>
                        </tr>
                    )) : (
                        <tr>
                            <td colSpan={5} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                対象の申請はありません。
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
        )}
      </Card>
    </>
  );
};

export default ApprovalsView;