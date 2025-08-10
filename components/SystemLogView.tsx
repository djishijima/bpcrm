// components/SystemLogView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase.ts';
import { type SystemErrorLog } from '../types.ts';
import Card from './ui/Card.tsx';
import Modal from './ui/Modal.tsx';
import Button from './ui/Button.tsx';
import { Input } from './ui/Form.tsx';

// Skeleton Loader
const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-md ${className}`} />
);

const formatDate = (dateString: string) => new Date(dateString).toLocaleString('ja-JP');

const SystemLogView: React.FC = () => {
    const [errorLogs, setErrorLogs] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedError, setSelectedError] = useState<SystemErrorLog | null>(null);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        setError('');
        try {
            const { data, error: dbError } = await supabase
                .from('system_error_logs')
                .select('*, user:users(name)')
                .order('created_at', { ascending: false })
                .limit(100);
            if (dbError) throw dbError;
            setErrorLogs(data || []);
        } catch (err: any) {
            setError('エラーログの読み込みに失敗しました: ' + err.message);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const filteredErrorLogs = errorLogs.filter(log =>
      (log.user_email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.user?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.error_message.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    const renderLoadingSkeleton = (columns: string[]) => (
         <tbody>
            {Array.from({ length: 5 }).map((_, index) => (
                <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                    {columns.map(col => <td key={col} className="px-6 py-4"><Skeleton className="h-4 w-full" /></td>)}
                </tr>
            ))}
        </tbody>
    );

    return (
        <>
        <Card>
            <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">システムエラーログ</h2>
                <Input
                    type="text"
                    placeholder="キーワードで検索..."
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
                            <th scope="col" className="px-6 py-3">日時</th>
                            <th scope="col" className="px-6 py-3">ユーザー</th>
                            <th scope="col" className="px-6 py-3">エラーメッセージ</th>
                            <th scope="col" className="px-6 py-3"></th>
                        </tr>
                    </thead>
                        {isLoading ? renderLoadingSkeleton(['date', 'user', 'msg', 'action']) : (
                        <tbody>
                            {filteredErrorLogs.length > 0 ? (
                                filteredErrorLogs.map(log => (
                                    <tr key={log.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                                        <td className="px-6 py-4">{formatDate(log.created_at)}</td>
                                        <td className="px-6 py-4">{log.user?.name || log.user_email || '不明'}</td>
                                        <td className="px-6 py-4 max-w-lg truncate" title={log.error_message}>{log.error_message}</td>
                                        <td className="px-6 py-4">
                                            <Button variant="secondary" size="sm" onClick={() => { setSelectedError(log); setIsModalOpen(true); }}>詳細</Button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={4} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                        エラーログはありません。
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    )}
                </table>
            </div>
        </Card>
        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="エラー詳細" footer={<Button variant="secondary" onClick={() => setIsModalOpen(false)}>閉じる</Button>}>
            {selectedError && (
                <div className="space-y-4 text-sm">
                    <div><strong className="text-slate-500">日時:</strong> {formatDate(selectedError.created_at)}</div>
                    <div><strong className="text-slate-500">ユーザー:</strong> {selectedError.user?.name || selectedError.user_email || '不明'}</div>
                    <div><strong className="text-slate-500">メッセージ:</strong> {selectedError.error_message}</div>
                    <div><strong className="text-slate-500">ユーザーエージェント:</strong></div>
                    <pre className="p-2 bg-slate-100 dark:bg-slate-900 rounded text-xs whitespace-pre-wrap">{selectedError.user_agent}</pre>
                    <div><strong className="text-slate-500">スタックトレース:</strong></div>
                    <pre className="p-2 bg-slate-100 dark:bg-slate-900 rounded text-xs whitespace-pre-wrap">{selectedError.stack_trace || 'スタックトレースはありません'}</pre>
                </div>
            )}
        </Modal>
        </>
    );
};

export default SystemLogView;