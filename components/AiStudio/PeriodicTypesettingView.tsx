import React, { useState, useRef } from 'react';
import Card from '../ui/Card.tsx';
import Button from '../ui/Button.tsx';
import { Textarea } from '../ui/Form.tsx';

// Icons
const CheckIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>);
const DocumentArrowUpIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>);
const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" /></svg>);

const steps = [
  '1. 過去原稿読み取り',
  '2. 新規原稿アップロード',
  '3. 修正指示タスク化',
  '4. 修正タスク実行',
  '5. 最終確認・書き出し',
];

type Task = { id: number; description: string; status: '未実行' | '実行中' | '完了' };

const defaultInstructions = `【PDF自動組版エージェント用プロンプト】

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


const PeriodicTypesettingView: React.FC = () => {
    const [currentStep, setCurrentStep] = useState(0);
    const [files, setFiles] = useState<{ [key: string]: File | null }>({
        previousPdf: null,
        newPdf: null,
        instructions: null,
    });
    const [textInstructions, setTextInstructions] = useState(defaultInstructions);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState('');
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [fileInputKey, setFileInputKey] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0] && fileInputKey) {
            setFiles(prev => ({ ...prev, [fileInputKey]: e.target.files![0] }));
        }
    };
    
    const triggerFileInput = (key: string) => {
        setFileInputKey(key);
        fileInputRef.current?.click();
    };

    const handleNextStep = async () => {
        setError('');
        setIsProcessing(true);
        
        // Mock API calls and processing
        await new Promise(res => setTimeout(res, 1500));

        if (currentStep === 2) { // After generating tasks
            const mockTasks: Task[] = [
                { id: 1, description: 'P.5のタイトルを「新春のご挨拶」に変更', status: '未実行' },
                { id: 2, description: 'ロゴ画像を「logo_2025.ai」に差し替え', status: '未実行' },
                { id: 3, description: 'P.8の写真のキャプションを修正', status: '未実行' },
            ];
            setTasks(mockTasks);
        }

        if (currentStep === 3) { // After executing tasks
            setTasks(prev => prev.map(task => ({ ...task, status: '完了' })));
        }

        setIsProcessing(false);
        if (currentStep < steps.length - 1) {
            setCurrentStep(currentStep + 1);
        }
    };

    const isNextStepDisabled = () => {
        if (isProcessing) return true;
        switch (currentStep) {
            case 0: return !files.previousPdf;
            case 1: return !files.newPdf;
            case 2: return !files.instructions && !textInstructions.trim();
            case 3: return tasks.length === 0;
            case 4: return tasks.some(t => t.status !== '完了');
            default: return true;
        }
    };

    const getStepContent = () => {
        switch (currentStep) {
            case 0:
                return (
                    <div className="text-center">
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">基準となる前回のPDFをアップロードしてください。</p>
                        <Button variant="secondary" onClick={() => triggerFileInput('previousPdf')} icon={<DocumentArrowUpIcon className="w-5 h-5"/>}>
                            {files.previousPdf ? "ファイルを変更" : "PDFを選択"}
                        </Button>
                        {files.previousPdf && <p className="mt-2 text-sm text-slate-500">{files.previousPdf.name}</p>}
                    </div>
                );
            case 1:
                return (
                    <div className="text-center">
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">今回の新しい原稿（PDFまたはテキスト）をアップロードしてください。</p>
                        <Button variant="secondary" onClick={() => triggerFileInput('newPdf')} icon={<DocumentArrowUpIcon className="w-5 h-5"/>}>
                            {files.newPdf ? "ファイルを変更" : "ファイルを選択"}
                        </Button>
                         {files.newPdf && <p className="mt-2 text-sm text-slate-500">{files.newPdf.name}</p>}
                    </div>
                );
            case 2:
                return (
                    <div className="text-center w-full">
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">手書きの修正指示書（画像）またはテキストで修正内容を指示してください。</p>
                        <Button variant="secondary" onClick={() => triggerFileInput('instructions')} icon={<DocumentArrowUpIcon className="w-5 h-5"/>}>
                            {files.instructions ? "指示ファイルを変更" : "指示ファイルを選択"}
                        </Button>
                        {files.instructions && <p className="mt-2 text-sm text-slate-500">{files.instructions.name}</p>}
                         <p className="text-center my-2 text-xs text-slate-500">または</p>
                        <Textarea
                            value={textInstructions}
                            onChange={(e) => setTextInstructions(e.target.value)}
                            rows={15}
                            className="text-left"
                        />
                    </div>
                );
            case 3:
                return (
                    <div className="w-full">
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 text-center">以下のタスクが生成されました。「タスク実行」ボタンを押すと自動組版を開始します。</p>
                        <div className="border border-slate-200 dark:border-slate-700 rounded-lg max-h-64 overflow-y-auto">
                           <table className="w-full text-sm">
                               <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800"><tr className="text-left"><th className="p-2 font-medium">タスク</th><th className="p-2 font-medium">ステータス</th></tr></thead>
                               <tbody>
                                   {tasks.map(task => (<tr key={task.id} className="border-t border-slate-200 dark:border-slate-700"><td className="p-2">{task.description}</td><td className="p-2">{task.status}</td></tr>))}
                               </tbody>
                           </table>
                        </div>
                    </div>
                );
             case 4:
                return (
                     <div className="text-center">
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">全ての修正タスクが完了しました。最終確認の上、印刷入稿用のPDF/Xを書き出してください。</p>
                        <div className="p-4 bg-green-50 dark:bg-green-900/30 rounded-lg">
                            <CheckIcon className="w-12 h-12 text-green-500 mx-auto" />
                            <p className="mt-2 font-semibold text-green-800 dark:text-green-300">自動組版が完了しました</p>
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };
    
    const getButtonText = () => {
        if (isProcessing) return '処理中...';
        switch (currentStep) {
            case 0: return '読み取り開始';
            case 1: return '差分解析';
            case 2: return 'タスク生成';
            case 3: return 'タスク実行';
            case 4: return 'PDF/Xで書き出し';
            default: return '次へ';
        }
    };

    return (
        <Card>
            <div className="p-5 border-b border-slate-200 dark:border-slate-700">
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">定期自動組版ワークフロー</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">定期刊行物の組版プロセスをステップバイステップで自動化します。</p>
            </div>
             <div className="p-6">
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                {/* Stepper */}
                <ol className="flex items-center w-full text-sm font-medium text-center text-slate-500 dark:text-slate-400 sm:text-base mb-8">
                    {steps.map((step, index) => (
                        <li key={step} className={`flex md:w-full items-center ${index < steps.length - 1 ? "after:content-[''] after:w-full after:h-1 after:border-b after:border-slate-200 after:border-1 after:hidden sm:after:inline-block after:mx-6 xl:after:mx-10 dark:after:border-slate-700" : ''} ${currentStep >= index ? 'text-sky-600 dark:text-sky-500' : ''}`}>
                            <span className="flex items-center shrink-0">
                                {currentStep > index ? (
                                    <CheckIcon className="w-4 h-4 sm:w-5 sm:h-5 me-2.5" />
                                ) : (
                                    <span className="me-2">{index + 1}.</span>
                                )}
                                {step}
                            </span>
                        </li>
                    ))}
                </ol>

                {/* Step Content */}
                <div className="p-6 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50 min-h-[200px] flex items-center justify-center">
                   {getStepContent()}
                </div>

                 {error && <p className="text-sm text-red-500 text-center mt-4">{error}</p>}
                
                {/* Actions */}
                <div className="flex justify-between items-center mt-6">
                    <Button variant="secondary" onClick={() => setCurrentStep(currentStep - 1)} disabled={currentStep === 0 || isProcessing}>
                        戻る
                    </Button>
                     <Button onClick={handleNextStep} disabled={isNextStepDisabled()} icon={<SparklesIcon className="w-5 h-5"/>}>
                        {getButtonText()}
                    </Button>
                </div>
             </div>
        </Card>
    );
};

export default PeriodicTypesettingView;