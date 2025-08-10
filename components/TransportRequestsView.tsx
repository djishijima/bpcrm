


import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase.ts';
import { APPLICATION_STATUS_MAP, ApplicationStatus, ApplicationCodeId, Application } from '../types.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import Badge from './ui/Badge.tsx';
import { ApplicationDetails } from './ApplicationDetails.tsx';

const EyeIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>);

// Skeleton Loader
const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-md ${className}`} />
);

const TransportRequestsView: React.FC = () => {
    const [requests, setRequests] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState<Application | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchRequests = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        // Step 1: Get the UUID for the 'TRP' application code to avoid a JOIN.
        const codeQueryBuilder = supabase.from('application_codes');
        const { data: codeData, error: codeError } = await (codeQueryBuilder as any)
            .select('id')
            .eq('code', 'TRP')
            .single();

        if (codeError || !codeData) {
            setError('交通費申請タイプの取得に失敗しました: ' + (codeError?.message || 'Not found'));
            setIsLoading(false);
            return;
        }

        // Step 2: Fetch all applications matching that UUID.
        const appQueryBuilder = supabase.from('applications');
        const { data, error: fetchError } = await (appQueryBuilder
            .select('*') as any)
            .eq('application_code_id', codeData.id)
            .order('created_at', { ascending: false });
        
        if (fetchError) {
            setError('データの取得に失敗しました: ' + fetchError.message);
        } else {
            setRequests(data || []);
        }
        setIsLoading(false);
    }, []);

    useEffect(() => {
        fetchRequests();
    }, [fetchRequests]);

    const openModal = (req: Application) => {
        setSelectedRequest(req);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedRequest(null);
    };

    const getApplicationTitle = (formData: any): string => {
        if (formData && typeof formData === 'object' && 'title' in formData) {
            return formData.title;
        }
        return '無題の交通費申請';
    }

    const filteredRequests = requests.filter((req: Application) => {
        const title = getApplicationTitle(req.form_data);
        const statusLabel = APPLICATION_STATUS_MAP[req.status as keyof typeof APPLICATION_STATUS_MAP] || req.status;
        const term = searchTerm.toLowerCase();
        
        return title.toLowerCase().includes(term) ||
               (req.application_number || '').toLowerCase().includes(term) ||
               statusLabel.toLowerCase().includes(term);
    });
    
    const renderLoadingSkeleton = () => (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                    <tr>
                        <th scope="col" className="px-6 py-3">件名</th>
                        <th scope="col" className="px-6 py-3">申請番号</th>
                        <th scope="col" className="px-6 py-3">ステータス</th>
                        <th scope="col" className="px-6 py-3">申請日</th>
                        <th scope="col" className="px-6 py-3 text-right">操作</th>
                    </tr>
                </thead>
                <tbody>
                    {Array.from({ length: 5 }).map((_, index) => (
                        <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                            <td className="px-6 py-4"><Skeleton className="h-4 w-48" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-5 w-20 rounded-full" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-20" /></td>
                            <td className="px-6 py-4 text-right">
                                <Skeleton className="h-5 w-5 rounded-full inline-block" />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );

    return (
        <>
            <Card>
                 <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <div className="flex-1">
                      <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">交通費申請履歴</h2>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">過去に提出された交通費申請の一覧です。</p>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full sm:w-auto">
                        <input
                            id="transport-request-search"
                            name="transport-request-search"
                            type="text"
                            placeholder="件名, 番号, ステータスで検索..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full sm:w-64 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-200 rounded-md shadow-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                        />
                    </div>
                </div>
                {isLoading ? renderLoadingSkeleton() :
                 error ? <div className="p-6 text-center text-red-500">{error}</div> :
                (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                            <tr>
                                <th scope="col" className="px-6 py-3">件名</th>
                                <th scope="col" className="px-6 py-3">申請番号</th>
                                <th scope="col" className="px-6 py-3">ステータス</th>
                                <th scope="col" className="px-6 py-3">申請日</th>
                                <th scope="col" className="px-6 py-3 text-right">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredRequests.length > 0 ? (
                                filteredRequests.map((req) => (
                                    <tr key={req.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700">
                                         <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">{getApplicationTitle(req.form_data)}</td>
                                         <td className="px-6 py-4">{req.application_number}</td>
                                         <td className="px-6 py-4"><Badge status={APPLICATION_STATUS_MAP[req.status as keyof typeof APPLICATION_STATUS_MAP] || req.status} /></td>
                                         <td className="px-6 py-4">{new Date(req.created_at).toLocaleDateString()}</td>
                                         <td className="px-6 py-4 text-right">
                                             <button onClick={() => openModal(req)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-500" aria-label="詳細"><EyeIcon className="w-5 h-5" /></button>
                                         </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={5} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                        表示する申請がありません。
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                )}
            </Card>

            <Modal 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                title={selectedRequest ? getApplicationTitle(selectedRequest.form_data) : '申請詳細'}
                footer={<Button variant="secondary" onClick={closeModal}>閉じる</Button>}
            >
                {selectedRequest && <ApplicationDetails application={{...selectedRequest, application_code_id: 'TRP'} as any} />}
            </Modal>
        </>
    );
};

export default TransportRequestsView;