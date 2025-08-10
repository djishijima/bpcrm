import React, { useState } from 'react';
import Card from '../ui/Card.tsx';
import Button from '../ui/Button.tsx';
import { Textarea } from '../ui/Form.tsx';
import { proofreadText } from '../../services/geminiService.ts';
import type { ProofreadingResult, AiPromptLog } from '../../types.ts';
import { useCrud } from '../../hooks/useCrud.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';

const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" /></svg>);
const ClockIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>);
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.124-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.077-2.09.921-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>);

interface ProofreadingViewProps {
    currentUser: SupabaseUser;
}

const ProofreadingView: React.FC<ProofreadingViewProps> = ({ currentUser }) => {
    const [originalText, setOriginalText] = useState('');
    const [result, setResult] = useState<ProofreadingResult | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'result' | 'history'>('result');

    const { items: history, isLoading: isHistoryLoading, createItem: createHistory, deleteItem: deleteHistory } = useCrud(
        'ai_prompt_logs', 'id',
        (item: AiPromptLog) => item.user_id === currentUser.id && item.page_path === 'ai-studio-proofreading',
        { column: 'created_at', ascending: false }
    );

    const handleSubmit = async () => {
        if (!originalText.trim()) {
            setError('校正するテキストを入力してください。');
            return;
        }
        setIsLoading(true);
        setError(null);
        setResult(null);
        try {
            const proofreadResult = await proofreadText(originalText);
            setResult(proofreadResult);
            await createHistory({
                user_id: currentUser.id,
                page_path: 'ai-studio-proofreading',
                prompt: originalText,
                response: JSON.stringify(proofreadResult),
                metadata: {}
            });
        } catch (err: any) {
            setError(err.message || '校正中に不明なエラーが発生しました。');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleCopy = () => {
        if (result?.correctedText) {
            navigator.clipboard.writeText(result.correctedText);
        }
    };
    
    const handleHistorySelect = (item: AiPromptLog) => {
        setOriginalText(item.prompt);
        try {
            const storedResult = JSON.parse(item.response);
            if (storedResult.correctedText && Array.isArray(storedResult.changes)) {
                setResult(storedResult);
            }
        } catch (e) {
            setResult({ correctedText: item.response, changes: [] });
        }
        setActiveTab('result');
    };

    const handleHistoryDelete = (item: AiPromptLog) => {
        if (window.confirm('この履歴を削除しますか？')) {
            deleteHistory(item);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <Card>
                <div className="p-5 border-b border-slate-200 dark:border-slate-700">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">校正・校閲アシスタント</h2>
                </div>
                <div className="p-6 space-y-6">
                    <div>
                        <label htmlFor="original-text" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            校正したい原文を入力してください
                        </label>
                        <Textarea
                            id="original-text"
                            rows={15}
                            value={originalText}
                            onChange={e => setOriginalText(e.target.value)}
                            placeholder="ここに文章を貼り付けます..."
                            className="font-mono"
                        />
                    </div>
                    {error && <p className="text-sm text-red-500 text-center">{error}</p>}
                    <div className="flex justify-center">
                        <Button onClick={handleSubmit} disabled={isLoading} icon={<SparklesIcon className="w-5 h-5"/>}>
                            {isLoading ? '校正を実行中...' : '校正を実行'}
                        </Button>
                    </div>
                </div>
            </Card>

            <Card className="flex flex-col min-h-[500px]">
                <div className="p-1 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                    <nav className="flex space-x-1">
                        {(['result', 'history'] as const).map(tab => (
                            <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === tab ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'}`}>
                                {tab === 'result' ? '校正結果' : `履歴 (${(history as AiPromptLog[]).length})`}
                            </button>
                        ))}
                    </nav>
                </div>
                {activeTab === 'result' ? (
                    <div className="p-6 space-y-6 overflow-y-auto">
                        {isLoading && (
                            <div className="text-center py-8">
                                <div className="inline-block animate-spin h-8 w-8 border-4 border-sky-500 rounded-full border-t-transparent" />
                                <p className="mt-4 text-slate-600 dark:text-slate-400">AIが文章を校正しています...</p>
                            </div>
                        )}
                        
                        {result && (
                            <div className="space-y-8">
                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <h3 className="font-semibold">校正結果</h3>
                                        <Button variant="secondary" size="sm" onClick={handleCopy}>コピー</Button>
                                    </div>
                                    <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md whitespace-pre-wrap text-sm max-h-64 overflow-y-auto">{result.correctedText}</div>
                                </div>

                                <div>
                                    <h3 className="font-semibold mb-4 text-lg">変更点の解説</h3>
                                    {result.changes.length > 0 ? (
                                        <ul className="space-y-4 max-h-96 overflow-y-auto pr-2">
                                            {result.changes.map((change, index) => (
                                                <li key={index} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                                                        <div><p className="text-xs font-semibold uppercase text-red-600 dark:text-red-400 mb-1">変更前</p><p className="text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded line-through text-slate-600 dark:text-slate-400">"{change.before}"</p></div>
                                                         <div><p className="text-xs font-semibold uppercase text-green-600 dark:text-green-400 mb-1">変更後</p><p className="text-sm bg-green-50 dark:bg-green-900/20 p-2 rounded text-slate-800 dark:text-slate-200">"{change.after}"</p></div>
                                                    </div>
                                                    <div className="mt-3"><p className="text-xs font-semibold uppercase text-sky-600 dark:text-sky-400 mb-1">理由</p><p className="text-sm text-slate-700 dark:text-slate-300">{change.reason}</p></div>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-slate-500 dark:text-slate-400 text-center py-4">AIによる修正点はありませんでした。</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex-1 overflow-y-auto">
                        {isHistoryLoading ? <div className="p-6 text-center">履歴を読み込み中...</div> : (history as AiPromptLog[]).length === 0 ? <div className="p-6 text-center text-slate-500">生成履歴はありません。</div> : (
                            <ul className="divide-y divide-slate-200 dark:divide-slate-700">
                                {(history as AiPromptLog[]).map((item) => (
                                    <li key={item.id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 group">
                                        <div className="flex justify-between items-start">
                                            <button onClick={() => handleHistorySelect(item)} className="text-left flex-1">
                                                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{item.prompt}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center"><ClockIcon className="w-3 h-3 mr-1.5"/>{new Date(item.created_at).toLocaleString()}</p>
                                            </button>
                                            <button onClick={() => handleHistoryDelete(item)} className="ml-4 p-1 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity" aria-label="履歴を削除"><TrashIcon className="w-4 h-4"/></button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </Card>
        </div>
    );
};

export default ProofreadingView;