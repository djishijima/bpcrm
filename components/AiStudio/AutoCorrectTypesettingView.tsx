
import React, { useState, useRef, useEffect } from 'react';
import Card from '../ui/Card.tsx';
import Button from '../ui/Button.tsx';
import { streamAutoCorrectTypesetting } from '../../services/geminiService.ts';
import { Input } from '../ui/Form.tsx';

// Icons
const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" /></svg>);
const DocumentArrowUpIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>);

// Types
type Step = 'initial' | 'analyzing' | 'confirming' | 'done';
type EditableTask = {
  id: string; // for React key
  page: number;
  location: string;
  action: string;
  original_text: string;
  corrected_text: string;
  reason: string;
};
type ProofingAlert = {
  page: number;
  text: string;
  issue: string;
};

// Parser for AI response
const parseAiResponse = (text: string) => {
  const jsonRegex = /```json\s*([\s\S]*?)\s*```/g;
  const matches = [...text.matchAll(jsonRegex)];
  
  let taskList: EditableTask[] = [];
  let updateJson: any = null;
  let proofingAlerts: ProofingAlert[] = [];

  matches.forEach(match => {
    try {
      const parsed = JSON.parse(match[1]);
      if (parsed.task_list) {
        taskList = parsed.task_list.map((t: any) => ({ ...t, id: crypto.randomUUID() }));
      }
      if (parsed.updates) {
        updateJson = parsed;
      }
      if (parsed.proofing_alerts) {
        proofingAlerts = parsed.proofing_alerts;
      }
    } catch (e) {
      console.error("Failed to parse a JSON block", e, match[1]);
    }
  });
  
  const summary = text.split('```')[0].trim();
  
  return { summary, taskList, updateJson, proofingAlerts };
};

const EditableTaskTable: React.FC<{ tasks: EditableTask[], setTasks: React.Dispatch<React.SetStateAction<EditableTask[]>> }> = ({ tasks, setTasks }) => {
    const handleTaskChange = (index: number, field: keyof EditableTask, value: string | number) => {
        const newTasks = [...tasks];
        newTasks[index] = { ...newTasks[index], [field]: value };
        setTasks(newTasks);
    };

    const addTask = () => {
        setTasks([...tasks, { id: crypto.randomUUID(), page: 0, location: '', action: '', original_text: '', corrected_text: '', reason: '' }]);
    };

    const removeTask = (id: string) => {
        setTasks(tasks.filter(task => task.id !== id));
    };

    return (
        <div className="overflow-x-auto my-4 border border-slate-300 dark:border-slate-600 rounded-md">
            <table className="w-full text-sm border-collapse min-w-[800px]">
                <thead className="bg-slate-100 dark:bg-slate-800 text-left">
                    <tr>
                        {['Page', 'Location', 'Action', 'Original', 'Corrected', 'Reason', ''].map(h => <th key={h} className="p-2 font-medium">{h}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {tasks.map((task, index) => (
                        <tr key={task.id} className="border-t border-slate-200 dark:border-slate-700">
                            <td className="p-1 w-16"><Input type="number" value={task.page} onChange={(e) => handleTaskChange(index, 'page', e.target.valueAsNumber)} className="w-full"/></td>
                            <td className="p-1 w-32"><Input value={task.location} onChange={(e) => handleTaskChange(index, 'location', e.target.value)} className="w-full"/></td>
                            <td className="p-1 w-32"><Input value={task.action} onChange={(e) => handleTaskChange(index, 'action', e.target.value)} className="w-full"/></td>
                            <td className="p-1"><Input value={task.original_text} onChange={(e) => handleTaskChange(index, 'original_text', e.target.value)} className="w-full"/></td>
                            <td className="p-1"><Input value={task.corrected_text} onChange={(e) => handleTaskChange(index, 'corrected_text', e.target.value)} className="w-full"/></td>
                            <td className="p-1 w-40"><Input value={task.reason} onChange={(e) => handleTaskChange(index, 'reason', e.target.value)} className="w-full"/></td>
                            <td className="p-1 w-10 text-center">
                                <button onClick={() => removeTask(task.id)} className="text-slate-400 hover:text-red-500 p-1">✕</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="p-2 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
                <Button size="sm" variant="secondary" onClick={addTask}>タスクを追加</Button>
            </div>
        </div>
    );
};

const AutoCorrectTypesettingView: React.FC = () => {
    const [manuscriptPdf, setManuscriptPdf] = useState<File | null>(null);
    const [instructionsPdf, setInstructionsPdf] = useState<File | null>(null);
    
    const [step, setStep] = useState<Step>('initial');
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState('');

    const [analysisSummary, setAnalysisSummary] = useState('');
    const [editableTasks, setEditableTasks] = useState<EditableTask[]>([]);
    const [proofingAlerts, setProofingAlerts] = useState<ProofingAlert[]>([]);
    const [updateJson, setUpdateJson] = useState<any | null>(null);
    
    const manuscriptInputRef = useRef<HTMLInputElement>(null);
    const instructionsInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        let timer: any;
        if (step === 'analyzing') {
            setProgress(0);
            const duration = 45000; // 45 seconds simulation
            const interval = 100;
            const increment = (interval / duration) * 100;

            const intervalId = setInterval(() => {
                setProgress(prev => {
                    if (prev >= 99) {
                        clearInterval(intervalId);
                        return 99;
                    }
                    return prev + increment;
                });
            }, interval);
            timer = intervalId;
        }
        return () => {
            if (timer) clearInterval(timer);
        };
    }, [step]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!manuscriptPdf || !instructionsPdf) {
            setError('原稿PDFと指示書PDFの両方を選択してください。');
            return;
        }

        setStep('analyzing');
        setError('');
        setAnalysisSummary('');
        setEditableTasks([]);
        setProofingAlerts([]);
        setUpdateJson(null);

        try {
            const stream = streamAutoCorrectTypesetting({ manuscriptPdf, instructionsPdf });
            let fullText = '';
            for await (const chunk of stream) {
                if (chunk.type === 'chunk') {
                    fullText += chunk.data;
                } else if (chunk.type === 'error') {
                    throw new Error(chunk.data);
                }
            }
            const { summary, taskList, updateJson, proofingAlerts } = parseAiResponse(fullText);
            setAnalysisSummary(summary);
            setEditableTasks(taskList);
            setUpdateJson(updateJson);
            setProofingAlerts(proofingAlerts);
            setProgress(100);
            setStep('confirming');

        } catch (err: any) {
            setError(err.message || '解析に失敗しました。');
            setStep('initial');
        }
    };
    
    const handleExecute = () => {
        setStep('done');
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fileType: 'manuscript' | 'instructions') => {
        if (e.target.files && e.target.files[0]) {
            if (fileType === 'manuscript') setManuscriptPdf(e.target.files[0]);
            else setInstructionsPdf(e.target.files[0]);
            setError('');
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

    const handleDownloadIdml = () => {
        if (updateJson) {
            const idmlContent = `<!-- This is a simulated IDML file based on the correction data -->\n${JSON.stringify(updateJson, null, 2)}`;
            downloadFile(idmlContent, 'corrected_manuscript.idml', 'application/xml');
        } else {
            alert('IDMLデータが見つかりませんでした。');
        }
    };

    const handleDownloadPdf = () => {
        if (manuscriptPdf) {
            const url = URL.createObjectURL(manuscriptPdf);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'final_output.pdf';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } else {
            alert('元の原稿PDFが見つかりませんでした。');
        }
    };

    const handleDownloadReport = () => {
        let reportContent = "修正タスクレポート\n===================\n\n";
        reportContent += "■ 修正タスク一覧\n\n";
        editableTasks.forEach(task => {
            reportContent += `- Page ${task.page} (${task.location}): ${task.action}\n`;
            reportContent += `  - 変更前: ${task.original_text}\n`;
            reportContent += `  - 変更後: ${task.corrected_text}\n`;
            reportContent += `  - 理由: ${task.reason}\n\n`;
        });
        if (proofingAlerts.length > 0) {
            reportContent += "\n■ 自動校正アラート\n\n";
            proofingAlerts.forEach(alert => {
                reportContent += `- P.${alert.page}: 「${alert.text}」\n`;
                reportContent += `  - 指摘: ${alert.issue}\n\n`;
            });
        }
        downloadFile(reportContent, 'task_report.txt', 'text/plain');
    };

    const estimatedTime = (45 * (1 - progress / 100)).toFixed(0);

    return (
        <div className="space-y-6">
            <Card>
                <div className="p-5 border-b border-slate-200 dark:border-slate-700">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">自動修正組版</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">原稿PDFと指示書PDFから、修正タスクと成果物を生成します。</p>
                </div>
                {step === 'initial' && (
                    <form onSubmit={handleSubmit}>
                        <div className="p-6 space-y-6">
                             <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">1. 元になる原稿PDF</label>
                                <input type="file" ref={manuscriptInputRef} onChange={(e) => handleFileChange(e, 'manuscript')} accept=".pdf" className="hidden" />
                                <div className="flex items-center gap-4"><Button type="button" variant="secondary" onClick={() => manuscriptInputRef.current?.click()} icon={<DocumentArrowUpIcon className="w-5 h-5"/>}>{manuscriptPdf ? "ファイルを変更" : "ファイルを選択"}</Button>{manuscriptPdf && <span className="text-sm text-slate-600 dark:text-slate-400 truncate">{manuscriptPdf.name}</span>}</div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">2. 手書き修正指示書PDF</label>
                                <input type="file" ref={instructionsInputRef} onChange={(e) => handleFileChange(e, 'instructions')} accept=".pdf" className="hidden" />
                                <div className="flex items-center gap-4"><Button type="button" variant="secondary" onClick={() => instructionsInputRef.current?.click()} icon={<DocumentArrowUpIcon className="w-5 h-5"/>}>{instructionsPdf ? "ファイルを変更" : "ファイルを選択"}</Button>{instructionsPdf && <span className="text-sm text-slate-600 dark:text-slate-400 truncate">{instructionsPdf.name}</span>}</div>
                            </div>
                        </div>
                        <div className="flex items-center justify-end gap-4 p-5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
                            {error && <p className="text-sm text-red-500">{error}</p>}
                            <Button type="submit" disabled={!manuscriptPdf || !instructionsPdf} icon={<SparklesIcon className="w-5 h-5"/>}>組版タスクを生成</Button>
                        </div>
                    </form>
                )}

                {step === 'analyzing' && (
                     <div className="p-6">
                        <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">AIが解析中... ({Math.floor(progress)}%)</span>
                            <span className="text-sm text-slate-500 dark:text-slate-400">残り約 {estimatedTime} 秒</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2.5 dark:bg-slate-700">
                            <div className="bg-sky-500 h-2.5 rounded-full" style={{ width: `${progress}%`, transition: 'width 0.1s linear' }}></div>
                        </div>
                    </div>
                )}
            </Card>

            {step === 'confirming' && (
                <Card>
                    <div className="p-5 border-b border-slate-200 dark:border-slate-700"><h2 className="text-xl font-semibold">解析結果の確認</h2></div>
                    <div className="p-6 space-y-6">
                        <div><h3 className="text-lg font-semibold mb-2">分析概要</h3><p className="text-sm">{analysisSummary || '概要はありません。'}</p></div>
                        <div><h3 className="text-lg font-semibold">修正タスクリスト</h3><p className="text-sm text-slate-500 mb-2">AIが抽出したタスクです。内容を修正・追加・削除できます。</p><EditableTaskTable tasks={editableTasks} setTasks={setEditableTasks} /></div>
                        {proofingAlerts.length > 0 && (
                             <div><h3 className="text-lg font-semibold mb-2">誤字脱字チェック</h3>
                                <ul className="space-y-2 list-disc list-inside text-sm">{proofingAlerts.map((alert, i) => <li key={i}><strong>P.{alert.page}:</strong> 「{alert.text}」 → {alert.issue}</li>)}</ul>
                            </div>
                        )}
                    </div>
                    <div className="flex items-center justify-end gap-4 p-5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
                        <Button variant="secondary" onClick={() => setStep('initial')}>キャンセル</Button>
                        <Button onClick={handleExecute}>この内容で修正を実行</Button>
                    </div>
                </Card>
            )}

            {step === 'done' && (
                 <Card>
                    <div className="p-6 text-center">
                        <h2 className="text-xl font-semibold text-green-600">修正処理が完了しました</h2>
                        <p className="mt-2 text-slate-500">以下の成果物をダウンロードできます。</p>
                        <div className="mt-6 flex justify-center flex-wrap gap-4">
                            <Button variant="secondary" onClick={() => alert('差分プレビュー機能は現在準備中です。')}>差分をプレビュー</Button>
                            <Button variant="secondary" onClick={handleDownloadIdml} disabled={!updateJson}>最終IDMLをダウンロード</Button>
                            <Button variant="secondary" onClick={handleDownloadReport}>タスクレポートをダウンロード</Button>
                            <Button onClick={handleDownloadPdf}>最終PDFをダウンロード</Button>
                        </div>
                         <Button variant="secondary" onClick={() => {
                             setStep('initial');
                             setManuscriptPdf(null);
                             setInstructionsPdf(null);
                         }} className="mt-8">
                             新しいファイルでやり直す
                         </Button>
                    </div>
                </Card>
            )}

        </div>
    );
};

export default AutoCorrectTypesettingView;