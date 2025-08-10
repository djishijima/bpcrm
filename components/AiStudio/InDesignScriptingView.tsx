// components/AiStudio/InDesignScriptingView.tsx
import React, { useState } from 'react';
import Card from '../ui/Card.tsx';
import Button from '../ui/Button.tsx';
import { Textarea } from '../ui/Form.tsx';
import { streamInDesignScriptFromPrompt } from '../../services/geminiService.ts';

const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" /></svg>);

const defaultPrompt = `以下の情報に基づいて、InDesignの自動組版ExtendScriptを生成してください。

- **元原稿PDF**: C:/data/source.pdf
- **テキストファイル**: C:/data/text.txt (Shift_JIS)
- **InDesignテンプレート**: C:/Templates/magazine.idml
- **出力先PDF**: C:/output/final.pdf

**処理内容**:
1. テキストファイルを読み込み、テンプレートの「main」という名前のテキストフレームに流し込む。
2. 「〔」で始まる段落に「見出し」段落スタイルを適用する。
3. 元原稿PDFを各ページの背景として配置する。レイヤーは「PDF_Background」とする。
4. 処理完了後、指定されたパスに高品質PDFとして書き出す。
`;

const InDesignScriptingView: React.FC = () => {
    const [prompt, setPrompt] = useState(defaultPrompt);
    const [generatedScript, setGeneratedScript] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [copySuccess, setCopySuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!prompt) {
            setError('指示内容を入力してください。');
            return;
        }

        setIsLoading(true);
        setError('');
        setGeneratedScript('');
        setCopySuccess(false);

        try {
            const stream = streamInDesignScriptFromPrompt(prompt);
            let fullText = '';
            for await (const chunk of stream) {
                if (chunk.type === 'chunk') {
                    fullText += chunk.data;
                    setGeneratedScript(fullText.replace(/^```(jsx|javascript)?\n|```$/g, ''));
                } else if (chunk.type === 'error') {
                    throw new Error(chunk.data);
                }
            }
        } catch (err: any) {
            setError(err.message || 'スクリプトの生成に失敗しました。');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleCopy = () => {
        if (generatedScript) {
            navigator.clipboard.writeText(generatedScript);
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
        }
    };
    
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <Card>
                <div className="p-5 border-b border-slate-200 dark:border-slate-700">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">InDesignスクリプト生成</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">自然言語で指示するだけで、InDesignの自動組版用スクリプトを生成します。</p>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="p-6">
                        <label htmlFor="prompt" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            実行したい組版処理を指示してください
                        </label>
                        <Textarea id="prompt" rows={15} value={prompt} onChange={e => setPrompt(e.target.value)} />
                    </div>
                    <div className="flex items-center justify-end gap-4 p-5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
                        {error && <p className="text-sm text-red-500">{error}</p>}
                        <Button type="submit" disabled={isLoading} icon={<SparklesIcon className="w-5 h-5"/>}>
                            {isLoading ? '生成中...' : 'スクリプトを生成'}
                        </Button>
                    </div>
                </form>
            </Card>

            <Card className="flex flex-col min-h-[500px]">
                <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">生成されたExtendScript (.jsx)</h2>
                    <Button variant="secondary" size="sm" onClick={handleCopy} disabled={!generatedScript || isLoading}>
                        {copySuccess ? 'コピーしました' : 'コピー'}
                    </Button>
                </div>
                <div className="p-1 flex-1 overflow-auto bg-slate-900 text-white rounded-b-xl">
                    <pre className="p-4 text-xs font-mono whitespace-pre-wrap">
                        <code>
                            {isLoading && !generatedScript 
                                ? <span className="text-slate-400">AIがスクリプトを生成中です...</span>
                                : generatedScript || <span className="text-slate-400">ここにExtendScriptコードが生成されます。</span>
                            }
                        </code>
                    </pre>
                </div>
            </Card>
        </div>
    );
};

export default InDesignScriptingView;