import React, { useState, useRef } from 'react';
import Card from '../ui/Card.tsx';
import Button from '../ui/Button.tsx';
import { FormRow, FormLabel, FormControl, Textarea } from '../ui/Form.tsx';
import { streamInDesignScript } from '../../services/geminiService.ts';

const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" /></svg>);
const PaperClipIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m18.375 12.739-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l10.94-10.94A3 3 0 1 1 19.5 7.372L8.552 18.32m.009-.01-.01.01m5.699-9.941-7.81 7.81a1.5 1.5 0 0 0 2.122 2.122l7.81-7.81" /></svg>);

const defaultPrompt = `【PDF自動組版エージェント用プロンプト】

以下のフォーマットで指示を入力してください。  
（★マークは必須項目です）

---
PDF自動組版  
PDFファイル ★：<アップロード済みPDFのパスまたはファイル選択>  
テキストソース ★：Shift_JISエンコードのテキストを読み込む場合は「/data/text.txt」  
画像フォルダー ★：画像を配置する場合は「/images/」  
InDesignテンプレート ★：使用するIDMLファイルのパス（例：\`C:/Templates/weekly.indd\`）  
出力先PDF ★：書き出すPDFパス（例：\`/output/result.pdf\`）  

▼追加オプション・指示例（任意）  
– OCR済みPDFから直接テキスト抽出して組版してください。  
– 文字スタイル「本文」「キャプション」を自動生成／適用してください。  
– ページ見開き設定は「facingPages: true」で。  
– PDF配置はトリムボックスに合わせ、ページごとに\`place()\`で配置してください。  
– すべてファイル読み込み時にShift_JIS→UTF‑16BE変換を自動で行ってください。  

例：  
\`\`\`
PDFファイル：/data/source.pdf
テキストソース：/data/text.txt
画像フォルダー：/data/images/
InDesignテンプレート：C:/Templates/magazine.idml
出力先PDF：/output/final.pdf
追加指示：文字スタイル「見出し」は14pt Bold、「本文」は10pt Leading16で適用してください。
\`\`\`
---

上記をもとに、InDesignで構文エラーゼロのExtendScriptを自動生成します。`;


const AutoPdfTypesettingView: React.FC = () => {
    const [prompt, setPrompt] = useState(defaultPrompt);
    const [pdfFile, setPdfFile] = useState<File | null>(null);
    const [generatedScript, setGeneratedScript] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [copySuccess, setCopySuccess] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!prompt || !pdfFile) {
            setError('PDFファイルと指示内容の両方を入力してください。');
            return;
        }

        setIsLoading(true);
        setError('');
        setGeneratedScript('');
        setCopySuccess(false);

        try {
            const stream = streamInDesignScript({ prompt, pdfFile });

            let fullText = '';
            for await (const chunk of stream) {
                if (chunk.type === 'chunk') {
                    fullText += chunk.data;
                    setGeneratedScript(fullText);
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

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setPdfFile(e.target.files[0]);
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
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">PDF自動組版</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">PDFを元にInDesignの自動組版用スクリプトを生成します。</p>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-6">
                        <FormRow>
                            <FormLabel htmlFor="pdf-file" required>PDFファイル</FormLabel>
                            <FormControl>
                                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".pdf" className="hidden" id="pdf-file" />
                                <div className="flex items-center gap-4">
                                    <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()} icon={<PaperClipIcon className="w-4 h-4"/>}>
                                        {pdfFile ? "ファイルを変更" : "ファイルを選択"}
                                    </Button>
                                    {pdfFile && <span className="text-sm text-slate-600 dark:text-slate-400 truncate">{pdfFile.name}</span>}
                                </div>
                            </FormControl>
                        </FormRow>
                        <FormRow>
                            <FormLabel htmlFor="prompt" required>指示内容</FormLabel>
                            <FormControl>
                                <Textarea id="prompt" rows={15} value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="例: テキストはShift_JISエンコードの /data/text.txt から読み込んでください。画像は /images/ FFFにあります。" />
                            </FormControl>
                        </FormRow>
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
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">生成されたExtendScript</h2>
                    <Button variant="secondary" size="sm" onClick={handleCopy} disabled={!generatedScript || isLoading}>
                        {copySuccess ? 'コピーしました' : 'コピー'}
                    </Button>
                </div>
                <div className="p-1 flex-1 overflow-auto bg-slate-900 text-white rounded-b-xl">
                    <pre className="p-4 text-xs font-mono whitespace-pre-wrap">
                        <code>
                            {isLoading && !generatedScript 
                                ? <span className="text-slate-400">AIがスクリプトを生成中です...</span>
                                : generatedScript || <span className="text-slate-400">ここにExtendScript（.jsx）コードが生成されます。</span>
                            }
                        </code>
                    </pre>
                </div>
            </Card>
        </div>
    );
};

export default AutoPdfTypesettingView;