// components/ChatLogsView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase.ts';
import { type AiChatLog, Json } from '../types.ts';
import Card from './ui/Card.tsx';
import Modal from './ui/Modal.tsx';
import Button from './ui/Button.tsx';
import { Input } from './ui/Form.tsx';

// Skeleton Loader
const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-md ${className}`} />
);

const formatDate = (dateString: string) => new Date(dateString).toLocaleString('ja-JP');

const ChatLogsView: React.FC = () => {
    const [chatLogs, setChatLogs] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedLog, setSelectedLog] = useState<AiChatLog | null>(null);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        setError('');
        try {
            const { data, error: dbError } = await supabase
                .from('ai_chat_logs')
                .select('*, user:users(name)')
                .order('updated_at', { ascending: false })
                .limit(100);
            if (dbError) throw dbError;
            setChatLogs(data || []);
        } catch (err: any) {
            setError('チャットログの読み込みに失敗しました: ' + err.message);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const filteredChatLogs = chatLogs.filter(log => {
        const term = searchTerm.toLowerCase();
        const firstUserMessage = (log.messages as {role: string, text: string}[])?.find(m => m.role === 'user')?.text || '';
        
        return (log.user_email || '').toLowerCase().includes(term) ||
               (log.user?.name || '').toLowerCase().includes(term) ||
               (log.page_title || '').toLowerCase().includes(term) ||
               firstUserMessage.toLowerCase().includes(term);
    });
    
    const renderLoadingSkeleton = () => (
         <tbody>
            {Array.from({ length: 5 }).map((_, index) => (
                <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                    <td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-4 w-48" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-7 w-16" /></td>
                </tr>
            ))}
        </tbody>
    );

    return (
        <>
        <Card>
            <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">AIチャットログ</h2>
                <Input
                    type="text"
                    placeholder="ユーザー, ページ, 内容で検索..."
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
                            <th scope="col" className="px-6 py-3">最終更新日時</th>
                            <th scope="col" className="px-6 py-3">ユーザー</th>
                            <th scope="col" className="px-6 py-3">ページ</th>
                            <th scope="col" className="px-6 py-3">最初のメッセージ</th>
                            <th scope="col" className="px-6 py-3"></th>
                        </tr>
                    </thead>
                        {isLoading ? renderLoadingSkeleton() : (
                        <tbody>
                            {filteredChatLogs.length > 0 ? (
                                filteredChatLogs.map(log => {
                                    const firstUserMessage = (log.messages as {role: string, text: string}[])?.find(m => m.role === 'user')?.text || '(メッセージなし)';
                                    return (
                                        <tr key={log.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                                            <td className="px-6 py-4 whitespace-nowrap">{formatDate(log.updated_at)}</td>
                                            <td className="px-6 py-4">{log.user?.name || log.user_email || '不明'}</td>
                                            <td className="px-6 py-4">{log.page_title}</td>
                                            <td className="px-6 py-4 max-w-md truncate" title={firstUserMessage}>{firstUserMessage}</td>
                                            <td className="px-6 py-4">
                                                <Button variant="secondary" size="sm" onClick={() => { setSelectedLog(log); setIsModalOpen(true); }}>詳細</Button>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={5} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                        チャットログはありません。
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    )}
                </table>
            </div>
        </Card>
        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="チャット履歴詳細" footer={<Button variant="secondary" onClick={() => setIsModalOpen(false)}>閉じる</Button>}>
            {selectedLog && (
                <div className="space-y-4 text-sm">
                    <div><strong className="text-slate-500 dark:text-slate-400">最終更新日時:</strong> {formatDate(selectedLog.updated_at)}</div>
                    <div><strong className="text-slate-500 dark:text-slate-400">ユーザー:</strong> {selectedLog.user?.name || selectedLog.user_email || '不明'}</div>
                    <div><strong className="text-slate-500 dark:text-slate-400">ページ:</strong> {selectedLog.page_title}</div>
                    <div className="mt-4 border-t border-slate-200 dark:border-slate-700 pt-4">
                        <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-2">
                        {(selectedLog.messages as {role: 'user' | 'model', text: string}[]).map((msg, index) => (
                            <div key={index} className={`flex items-start gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                                {msg.role === 'model' && <div className="w-8 h-8 rounded-full bg-sky-500 text-white flex items-center justify-center font-bold shrink-0 text-xs">AI</div>}
                                <div className={`p-3 rounded-lg max-w-md ${msg.role === 'model' ? 'bg-slate-100 dark:bg-slate-700' : 'bg-sky-100 dark:bg-sky-900/50'}`}>
                                    <p className="whitespace-pre-wrap text-slate-800 dark:text-slate-200">{msg.text}</p>
                                </div>
                                {msg.role === 'user' && <div className="w-8 h-8 rounded-full bg-slate-500 text-white flex items-center justify-center font-bold shrink-0 text-xs">U</div>}
                            </div>
                        ))}
                        </div>
                    </div>
                </div>
            )}
        </Modal>
        </>
    );
};

export default ChatLogsView;