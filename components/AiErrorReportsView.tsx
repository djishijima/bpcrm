// components/AiErrorReportsView.tsx
import React, { useState } from 'react';
import { useCrud } from '../hooks/useCrud.ts';
import { type AiErrorReport } from '../types.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { Input } from './ui/Form.tsx';

// Icons
const ChevronDownIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" /></svg>
);

// Skeleton Loader
const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-md ${className}`} />
);

const formatDate = (dateString: string) => new Date(dateString).toLocaleString('ja-JP');

const AiErrorReportsView: React.FC = () => {
    const { items: filteredReports, isLoading, error, isModalOpen, modalMode, currentItem, searchTerm, setSearchTerm, openModal, closeModal, deleteItem, feedback } = useCrud(
        'ai_error_reports',
        'id',
        (item: AiErrorReport, term) =>
            item.user_name.toLowerCase().includes(term.toLowerCase()) ||
            item.report_type.toLowerCase().includes(term.toLowerCase()) ||
            item.report_content.toLowerCase().includes(term.toLowerCase()),
        { column: 'created_at', ascending: false }
    );
    
    const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

    const toggleExpand = (id: string) => {
        setExpandedIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
                newSet.delete(id);
            } else {
                newSet.add(id);
            }
            return newSet;
        });
    };
    
    const renderLoadingSkeleton = () => (
         <tbody>
            {Array.from({ length: 5 }).map((_, index) => (
                <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                    <td className="px-2 py-4"><Skeleton className="h-5 w-5 rounded-full" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-4 w-16" /></td>
                    <td className="px-6 py-4 text-right">
                        <div className="flex justify-end items-center space-x-2">
                           <Skeleton className="h-7 w-16" />
                        </div>
                    </td>
                </tr>
            ))}
        </tbody>
    );
    
    const getModalContent = () => {
        if (modalMode === 'delete') {
             return {
                title: '報告の削除',
                body: <p>本当にこの報告を削除しますか？</p>,
                footer: (
                    <div className="flex space-x-2">
                        <Button variant="secondary" onClick={closeModal}>キャンセル</Button>
                        <Button variant="danger" onClick={() => deleteItem()}>削除</Button>
                    </div>
                )
            };
        }
        return { title: '', body: null, footer: null };
    };
    
    const { title, body, footer } = getModalContent();

    return (
        <div className="space-y-4">
             {feedback && (
                <div className={`p-4 rounded-md text-sm ${feedback.type === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200'}`}>
                    {feedback.text}
                </div>
            )}
            <Card>
                <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">AI不具合報告ログ</h2>
                     <Input
                        type="text"
                        placeholder="報告者、種別、内容で検索..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full sm:w-64"
                    />
                </div>
                
                {error && <div className="p-6 text-center text-red-500">{error}</div>}

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                            <tr>
                                <th scope="col" className="px-2 py-3 w-12" aria-label="展開/折りたたみ"></th>
                                <th scope="col" className="px-6 py-3">報告日時</th>
                                <th scope="col" className="px-6 py-3">報告者</th>
                                <th scope="col" className="px-6 py-3">種別</th>
                                <th scope="col" className="px-6 py-3 text-right">操作</th>
                            </tr>
                        </thead>
                         {isLoading ? renderLoadingSkeleton() : (
                            <tbody>
                                {(filteredReports as AiErrorReport[]).length > 0 ? (
                                    (filteredReports as AiErrorReport[]).map((report) => {
                                        const isExpanded = expandedIds.has(report.id);
                                        return (
                                            <React.Fragment key={report.id}>
                                                <tr className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                                    <td className="px-2 py-2 text-center">
                                                        <button 
                                                            onClick={() => toggleExpand(report.id)} 
                                                            className="p-1 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                                                            aria-expanded={isExpanded}
                                                            aria-controls={`report-content-${report.id}`}
                                                        >
                                                            <ChevronDownIcon className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                                        </button>
                                                    </td>
                                                    <td className="px-6 py-4">{formatDate(report.created_at)}</td>
                                                    <td className="px-6 py-4">{report.user_name}</td>
                                                    <td className="px-6 py-4">{report.report_type}</td>
                                                    <td className="px-6 py-4 text-right">
                                                        <div className="flex justify-end gap-2">
                                                            <Button variant="danger" size="sm" onClick={() => openModal('delete', report)}>削除</Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                                {isExpanded && (
                                                    <tr id={`report-content-${report.id}`}>
                                                        <td colSpan={5} className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50">
                                                            <div className="pl-8">
                                                                <strong className="text-slate-600 dark:text-slate-300 text-xs uppercase">報告内容</strong>
                                                                <pre className="mt-1 p-3 bg-white dark:bg-slate-900 rounded text-sm whitespace-pre-wrap font-sans">
                                                                    {report.report_content}
                                                                </pre>
                                                                {report.screenshot_url && (
                                                                    <div className="mt-2">
                                                                        <strong className="text-slate-600 dark:text-slate-300 text-xs uppercase">スクリーンショット</strong>
                                                                        <a href={report.screenshot_url} target="_blank" rel="noopener noreferrer" className="text-sky-500 hover:underline block mt-1">
                                                                            画像を表示
                                                                        </a>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                            報告はありません。
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        )}
                    </table>
                </div>
            </Card>
            <Modal isOpen={isModalOpen && modalMode === 'delete'} onClose={closeModal} title={title} footer={footer}>
                {body}
            </Modal>
        </div>
    );
};

export default AiErrorReportsView;