// components/AiStudio/AiAutoTypesettingAgentView.tsx

import React, { useState, useRef } from 'react';
import Card from '../ui/Card.tsx';
import Button from '../ui/Button.tsx';
import { Textarea } from '../ui/Form.tsx';

// Icons
const CheckIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>);
const DocumentArrowUpIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>);
const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" /></svg>);

const steps = [
  '1. 原稿データ入力',
  '2. テンプレート選択',
  '3. AIエージェント実行',
  '4. 結果確認 & ダウンロード',
];

const defaultManuscript = `# 新製品のご案内

## 概要
この度、弊社では最新のデジタル印刷機を導入いたしました。これにより、これまで以上に高品質な印刷物を、より短納期でご提供することが可能となります。

## 特長
- **高精細印刷**: 従来比200%の解像度を実現。
- **短納期対応**: A4カラー1000部が最短3時間で完成。
- **バリアブル印刷**: 一枚一枚内容の異なる印刷にも対応。
`;

const mockReport = `
### AI組版処理レポート

**処理日時:** ${new Date().toLocaleString('ja-JP')}

**サマリー:**
- 原稿データ（Markdown形式）を解析し、3つのセクションを認識しました。
- InDesignテンプレート（template.idml）のテキストフレーム「main_content」に内容を流し込みました。
- 見出しレベルに応じて段落スタイル「見出し1」「見出し2」「箇条書き」を適用しました。
- 処理は正常に完了しました。

**変更ログ:**
- \`Story_u123.xml\`: テキストコンテンツを更新。
- \`Styles/ParagraphStyle_見出し1.xml\`: スタイルが適用されました。
- \`Styles/ParagraphStyle_見出し2.xml\`: スタイルが適用されました。
`;

const AiAutoTypesettingAgentView: React.FC = () => {
    const [currentStep, setCurrentStep] = useState(0);
    const [manuscript, setManuscript] = useState(defaultManuscript);
    const [templateFile, setTemplateFile] = useState<File | null>(null);
    const [processingLog, setProcessingLog] = useState<string[]>([]);
    const [report, setReport] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState('');
    
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleNextStep = async () => {
        setError('');
        
        if (currentStep === 2) { // AIエージェント実行
            setIsProcessing(true);
            setProcessingLog([]);
            setReport('');
            
            const logWithDelay = (message: string, delay: number) => {
                return new Promise(resolve => {
                    setTimeout(() => {
                        setProcessingLog(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
                        resolve(null);
                    }, delay);
                });
            };

            await logWithDelay('処理を開始します...', 0);
            await logWithDelay('原稿データを解析中...', 1000);
            await logWithDelay(`テンプレートファイル「${templateFile!.name}」を読み込み中...`, 1500);
            await logWithDelay('IDML構造を分析しています...', 1000);
            await logWithDelay('テキストフレームにコンテンツを流し込んでいます...', 2000);
            await logWithDelay('段落スタイルを適用中...', 1500);
            await logWithDelay('処理が完了しました。レポートを生成します。', 1000);
            
            setReport(mockReport);
            setIsProcessing(false);
        }

        if (currentStep < steps.length - 1) {
            setCurrentStep(currentStep + 1);
        }
    };
    
    const downloadFile = (content: string, fileName: string, mimeType: string) => {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const isNextStepDisabled = () => {
        if (isProcessing) return true;
        switch (currentStep) {
            case 0: return !manuscript.trim();
            case 1: return !templateFile;
            case 2: return false; // This is the processing step
            case 3: return !report;
            default: return true;
        }
    };

    const getStepContent = () => {
        switch (currentStep) {
            case 0:
                return (
                    <div>
                        <label htmlFor="manuscript-input" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            組版する原稿（Markdown形式）を入力してください。
                        </label>
                        <Textarea id="manuscript-input" rows={15} value={manuscript} onChange={e => setManuscript(e.target.value)} className="font-mono text-sm" />
                    </div>
                );
            case 1:
                return (
                     <div className="text-center">
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">ベースとなるInDesignテンプレートファイル（.idml）をアップロードしてください。</p>
                        <input type="file" ref={fileInputRef} onChange={(e) => setTemplateFile(e.target.files ? e.target.files[0] : null)} accept=".idml" className="hidden" />
                        <Button variant="secondary" onClick={() => fileInputRef.current?.click()} icon={<DocumentArrowUpIcon className="w-5 h-5"/>}>
                            {templateFile ? "ファイルを変更" : "IDMLファイルを選択"}
                        </Button>
                        {templateFile && <p className="mt-2 text-sm text-slate-500">{templateFile.name}</p>}
                    </div>
                );
            case 2:
                return (
                    <div className="w-full">
                        <h3 className="text-lg font-semibold text-center mb-4">処理ログ</h3>
                        <div className="bg-slate-900 text-white font-mono text-xs rounded-md p-4 h-64 overflow-y-auto">
                            {processingLog.map((log, i) => <p key={i}>{log}</p>)}
                            {isProcessing && <div className="animate-pulse">AIエージェントが思考中...</div>}
                        </div>
                    </div>
                );
             case 3:
                return (
                    <div className="w-full">
                         <h3 className="text-lg font-semibold mb-2">処理完了</h3>
                         <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">AIによる自動組版が完了しました。レポートを確認し、成果物をダウンロードしてください。</p>
                         <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 bg-slate-50 dark:bg-slate-800/50">
                             <h4 className="font-semibold mb-2">処理レポート</h4>
                             <pre className="whitespace-pre-wrap text-sm">{report}</pre>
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
            case 0: return '次へ: テンプレート選択';
            case 1: return '次へ: AIエージェント設定';
            case 2: return 'AIエージェント実行';
            case 3: return '完了';
            default: return '次へ';
        }
    };
    
    const handleReset = () => {
        setCurrentStep(0);
        setManuscript(defaultManuscript);
        setTemplateFile(null);
        setProcessingLog([]);
        setReport('');
        setError('');
    };

    return (
        <Card>
            <div className="p-5 border-b border-slate-200 dark:border-slate-700">
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">AI自動組版エージェント</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">原稿とテンプレートから、AIが自動でInDesignファイルを生成します。</p>
            </div>
             <div className="p-6">
                {/* Stepper */}
                <ol className="flex items-center w-full text-sm font-medium text-center text-slate-500 dark:text-slate-400 sm:text-base mb-8">
                    {steps.map((step, index) => (
                        <li key={step} className={`flex md:w-full items-center ${index < steps.length - 1 ? "after:content-[''] after:w-full after:h-1 after:border-b after:border-slate-200 after:border-1 after:hidden sm:after:inline-block after:mx-6 xl:after:mx-10 dark:after:border-slate-700" : ''} ${currentStep >= index ? 'text-sky-600 dark:text-sky-500' : ''}`}>
                            <span className="flex items-center shrink-0">
                                {currentStep > index ? (
                                    <CheckIcon className="w-4 h-4 sm:w-5 sm:h-5 me-2.5" />
                                ) : (
                                    <span className="me-2">{index + 1}</span>
                                )}
                                <span className="hidden sm:inline-flex">{step.substring(3)}</span>
                            </span>
                        </li>
                    ))}
                </ol>

                {/* Step Content */}
                <div className="p-6 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800/50 min-h-[400px] flex items-center justify-center">
                   {getStepContent()}
                </div>

                 {error && <p className="text-sm text-red-500 text-center mt-4">{error}</p>}
                
                {/* Actions */}
                <div className="flex justify-between items-center mt-6">
                    {currentStep === 3 ? (
                        <div className="flex gap-2">
                             <Button variant="secondary" onClick={() => downloadFile(mockReport, 'report.txt', 'text/plain')}>レポートをダウンロード</Button>
                             <Button variant="secondary" onClick={() => downloadFile('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', 'output.idml', 'application/vnd.adobe.indesign-idml-package')}>IDMLをダウンロード</Button>
                        </div>
                    ) : (
                        <Button variant="secondary" onClick={() => setCurrentStep(currentStep - 1)} disabled={currentStep === 0 || isProcessing}>
                            戻る
                        </Button>
                    )}
                     
                     {currentStep === 3 ? (
                         <Button onClick={handleReset}>
                            最初からやり直す
                         </Button>
                     ) : (
                        <Button onClick={handleNextStep} disabled={isNextStepDisabled()} icon={currentStep === 2 ? <SparklesIcon className="w-5 h-5"/> : undefined}>
                            {getButtonText()}
                        </Button>
                     )}
                </div>
             </div>
        </Card>
    );
};

export default AiAutoTypesettingAgentView;