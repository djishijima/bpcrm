import React, { useState, useRef, useEffect } from 'react';
import type { User as SupabaseUser } from '@supabase/auth-js';
import { supabase } from '../../lib/supabase.ts';
import Card from '../ui/Card.tsx';
import Button from '../ui/Button.tsx';
import { FormRow, FormLabel, FormControl, Textarea, Input } from '../ui/Form.tsx';
import { streamManuscript } from '../../services/geminiService.ts';
import { useCrud } from '../../hooks/useCrud.ts';
import { type AiPromptLog } from '../../types.ts';

const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" /></svg>);
const ClockIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>);
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.124-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.077-2.09.921-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>);

interface TextGenerationViewProps {
  currentUser: SupabaseUser;
}

const TextGenerationView: React.FC<TextGenerationViewProps> = ({ currentUser }) => {
    const [prompt, setPrompt] = useState('');
    const [style, setStyle] = useState('');
    const [wordCount, setWordCount] = useState('1000');

    const [generatedText, setGeneratedText] = useState('');
    
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const [copySuccess, setCopySuccess] = useState(false);
    
    const [activeTab, setActiveTab] = useState<'result' | 'history'>('result');
    const { items: history, isLoading: isHistoryLoading, createItem: createHistory, deleteItem: deleteHistory, feedback: historyFeedback } = useCrud(
      'ai_prompt_logs', 'id', 
      (item: AiPromptLog) => item.user_id === currentUser.id && item.page_path === 'ai-studio-mail', 
      { column: 'created_at', ascending: false }
    );

    const handleHistorySelect = (item: AiPromptLog) => {
        setPrompt(item.prompt);
        const meta: any = item.metadata || {};
        setStyle(meta.style || '');
        setWordCount(meta.wordCount || '1000');
        setGeneratedText(item.response || '');
        setActiveTab('result');
    };

    const handleHistoryDelete = (item: AiPromptLog) => {
        if (window.confirm('この履歴を削除しますか？')) {
            deleteHistory(item);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!prompt) {
            setError('指示内容を入力してください。');
            return;
        }
        setIsLoading(true);
        setError('');
        setGeneratedText('');

        let fullText = '';

        try {
            const stream = streamManuscript({
                topic: prompt,
                wordCount: parseInt(wordCount, 10) || 1000,
                style: style,
            });

            for await (const chunk of stream) {
                if (chunk.type === 'chunk') {
                    fullText += chunk.data;
                    setGeneratedText(fullText);
                } else if (chunk.type === 'error') {
                    throw new Error(chunk.data as string);
                }
            }
            
            await createHistory({
                user_id: currentUser.id,
                page_path: 'ai-studio-mail', // Keep page_path for backward compatibility
                prompt: prompt,
                response: fullText,
                metadata: {
                    style: style || null,
                    wordCount: wordCount,
                }
            });

        } catch (err: any) {
            setError(err.message || 'テキストの生成に失敗しました。');
             await createHistory({
                user_id: currentUser.id,
                page_path: 'ai-studio-mail',
                prompt: prompt,
                response: `エラー: ${err.message}`,
                metadata: {
                    style: style || null,
                    wordCount: wordCount,
                    error: true
                }
            });
        } finally {
            setIsLoading(false);
        }
    };
    
    const copyToClipboard = (text: string) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
    };
    
    return (
        <div className="space-y-4">
            {historyFeedback && (
                <div className={`p-4 rounded-md text-sm ${historyFeedback.type === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200'}`}>
                    {historyFeedback.text}
                </div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                <Card>
                    <div className="p-5 border-b border-slate-200 dark:border-slate-700">
                        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">AI 原稿作成</h2>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div className="p-6 space-y-6">
                            <FormRow><FormLabel htmlFor="prompt" required>原稿のテーマ・指示</FormLabel><FormControl><Textarea id="prompt" rows={8} value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="例: 「印刷業界の未来とDXの役割」についてのブログ記事" /></FormControl></FormRow>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                <FormRow><FormLabel htmlFor="style">スタイル・文体</FormLabel><FormControl><Input id="style" value={style} onChange={e => setStyle(e.target.value)} placeholder="例: 丁寧、カジュアル" /></FormControl></FormRow>
                                <FormRow><FormLabel htmlFor="wordCount">目標文字数</FormLabel><FormControl><Input id="wordCount" type="number" value={wordCount} onChange={e => setWordCount(e.target.value)} /></FormControl></FormRow>
                            </div>
                        </div>
                        <div className="flex items-center justify-end gap-4 p-5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
                            {error && <p className="text-sm text-red-500">{error}</p>}
                            <Button type="submit" disabled={isLoading} icon={<SparklesIcon className="w-5 h-5"/>}>{isLoading ? '生成中...' : '原稿を生成'}</Button>
                        </div>
                    </form>
                </Card>

                <Card className="flex flex-col min-h-[550px]">
                    <div className="p-1 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                        <nav className="flex space-x-1">
                            {(['result', 'history'] as const).map(tab => (
                                <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === tab ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-400 shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'}`}>
                                    {tab === 'result' ? '生成結果' : `履歴 (${(history as AiPromptLog[]).length})`}
                                </button>
                            ))}
                        </nav>
                    </div>
                    {activeTab === 'result' ? (
                        <div className="flex-1 flex flex-col min-h-0">
                             <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-end">
                                <Button size="sm" variant="secondary" onClick={() => copyToClipboard(generatedText)}>{copySuccess ? "コピー済" : "コピー"}</Button>
                            </div>
                            <div className="p-4 flex-1 overflow-y-auto">
                                <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap font-sans">
                                    {isLoading && !generatedText ? <div className="animate-pulse h-4 bg-slate-300 dark:bg-slate-600 rounded w-3/4"></div> : generatedText || "ここに原稿が生成されます。"}
                                </div>
                            </div>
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
        </div>
    );
};

export default TextGenerationView;