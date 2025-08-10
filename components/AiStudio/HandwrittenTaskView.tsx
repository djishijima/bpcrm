
import React, { useState, useRef, useEffect } from 'react';
import Card from '../ui/Card.tsx';
import Button from '../ui/Button.tsx';
import { streamHandwrittenTasks } from '../../services/geminiService.ts';
import { Input } from '../ui/Form.tsx';

// Icons
const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" /></svg>);
const DocumentArrowUpIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>);

// Types
type Step = 'initial' | 'awaiting_instructions' | 'awaiting_original' | 'analyzing' | 'confirming_tasks' | 'executing' | 'done';
interface Message {
  id: string;
  sender: 'bot' | 'user';
  content: React.ReactNode;
  actions?: React.ReactNode;
}
type EditableTask = {
  id: string;
  no: string;
  page: string;
  location: string;
  content: string;
  basis: string;
};

// Markdown and Table Components
const SimpleMarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
    const lines = content.split('\n');
    const elements: JSX.Element[] = [];
    
    lines.forEach((line, lineIndex) => {
        if (line.startsWith('###')) elements.push(<h3 key={lineIndex} className="text-xl font-semibold mt-6 mb-2">{line.replace('###', '').trim()}</h3>);
        else if (line.trim().startsWith('|') && line.trim().endsWith('|')) return; // Ignore table lines, as they are handled by EditableTaskTable
        else if (line.trim().startsWith('|-') || line.trim().startsWith('|:')) return; // Ignore table separator
        else if (line.trim() !== '') {
            const pContent = line.split(/(\*\*.*?\*\*)/g).map((part, partIndex) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={partIndex}>{part.slice(2, -2)}</strong>;
                }
                return part.split(/(\`.*?\`)/g).map((codePart, codeIndex) => {
                    if (codePart.startsWith('`') && codePart.endsWith('`')) {
                        return <code key={codeIndex} className="bg-slate-200 dark:bg-slate-700 text-red-500 dark:text-red-400 text-xs px-1 py-0.5 rounded-sm">{codePart.slice(1, -1)}</code>;
                    }
                    return codePart;
                })
            });
            elements.push(<p key={lineIndex} className="my-2 leading-relaxed">{pContent}</p>);
        }
    });
    return <div>{elements}</div>;
};

const EditableTaskTable: React.FC<{ tasks: EditableTask[], setTasks: React.Dispatch<React.SetStateAction<EditableTask[]>> }> = ({ tasks, setTasks }) => {
    const handleTaskChange = (index: number, field: keyof EditableTask, value: string) => {
        const newTasks = [...tasks];
        newTasks[index] = { ...newTasks[index], [field]: value };
        setTasks(newTasks);
    };

    const addTask = () => {
        setTasks([...tasks, { id: crypto.randomUUID(), no: String(tasks.length + 1), page: '', location: '', content: '', basis: '' }]);
    };

    const removeTask = (id: string) => {
        setTasks(tasks.filter(task => task.id !== id));
    };

    return (
        <div className="overflow-x-auto my-4 border border-slate-300 dark:border-slate-600 rounded-md">
            <table className="w-full text-sm border-collapse min-w-[600px]">
                <thead className="bg-slate-100 dark:bg-slate-800">
                    <tr className="text-left">
                        {['No.', 'ページ', '場所', '修正内容', '根拠', ''].map(h => <th key={h} className="p-2 font-medium">{h}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {tasks.map((task, index) => (
                        <tr key={task.id} className="border-t border-slate-200 dark:border-slate-700">
                            <td className="p-1 w-12"><Input value={task.no} onChange={(e) => handleTaskChange(index, 'no', e.target.value)} className="w-full"/></td>
                            <td className="p-1 w-16"><Input value={task.page} onChange={(e) => handleTaskChange(index, 'page', e.target.value)} className="w-full"/></td>
                            <td className="p-1 w-40"><Input value={task.location} onChange={(e) => handleTaskChange(index, 'location', e.target.value)} className="w-full"/></td>
                            <td className="p-1"><Input value={task.content} onChange={(e) => handleTaskChange(index, 'content', e.target.value)} className="w-full"/></td>
                            <td className="p-1 w-40"><Input value={task.basis} onChange={(e) => handleTaskChange(index, 'basis', e.target.value)} className="w-full"/></td>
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

const ChatMessage: React.FC<{ message: Message }> = ({ message }) => {
  const isBot = message.sender === 'bot';
  return (
    <div className={`flex items-start gap-3 my-4 ${isBot ? '' : 'flex-row-reverse'}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold shrink-0 ${isBot ? 'bg-sky-500' : 'bg-slate-500'}`}>
        {isBot ? <SparklesIcon className="w-5 h-5" /> : 'U'}
      </div>
      <div className={`p-3 rounded-lg max-w-2xl ${isBot ? 'bg-slate-100 dark:bg-slate-700' : 'bg-sky-100 dark:bg-sky-900/50'}`}>
        <div className="text-sm prose prose-sm dark:prose-invert max-w-none">{message.content}</div>
        {message.actions && <div className="mt-3">{message.actions}</div>}
      </div>
    </div>
  );
};

const parseMarkdownTable = (markdown: string): EditableTask[] => {
    const tableRegex = /\|(.+)\|\n\|(?::?-+:?\|)+/s;
    const match = markdown.match(tableRegex);
    if (!match) return [];
    
    const tableBlock = markdown.substring(match.index!);
    const rows = tableBlock.split('\n').slice(2); 

    return rows
        .map(row => row.trim())
        .filter(row => row.startsWith('|') && row.endsWith('|'))
        .map((row): EditableTask | null => {
            const cells = row.split('|').slice(1, -1).map(c => c.trim());
            if (cells.length >= 5) {
                return { id: crypto.randomUUID(), no: cells[0], page: cells[1], location: cells[2], content: cells[3], basis: cells[4] };
            }
            return null;
        })
        .filter((task): task is EditableTask => task !== null);
};


const HandwrittenTaskView: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [step, setStep] = useState<Step>('initial');
    const [files, setFiles] = useState<{ instructions?: File, original?: File }>({});
    const [isLoading, setIsLoading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [analysisResult, setAnalysisResult] = useState('');
    const [editableTasks, setEditableTasks] = useState<EditableTask[]>([]);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [currentUploadKey, setCurrentUploadKey] = useState<'instructions' | 'original' | null>(null);
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading, progress]);

    useEffect(() => {
      let timer: any;
      if (isLoading && step === 'analyzing') {
        setProgress(0);
        const duration = 30000; // 30 seconds simulation
        const interval = 100;
        const increment = (interval / duration) * 100;

        const intervalId = setInterval(() => {
          setProgress(prev => {
            if (prev >= 99) { // Stop just before 100 to wait for actual completion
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
    }, [isLoading, step]);

    const addMessage = (sender: 'bot' | 'user', content: React.ReactNode, actions?: React.ReactNode) => {
        setMessages(prev => [...prev.map(m => ({ ...m, actions: undefined })), { id: crypto.randomUUID(), sender, content, actions }]);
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
    
    const handleDownloadCorrectedPdf = () => {
        if (files.original) {
            const url = URL.createObjectURL(files.original);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'corrected_output.pdf'; // Download original file with a new name
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            addMessage('bot', '修正済みPDF（シミュレーション）をダウンロードしました。');
        } else {
            addMessage('bot', '元のPDFファイルが見つからないため、ダウンロードできませんでした。');
        }
    };

    const handleDownloadReport = () => {
        let reportContent = "手書き指示タスクレポート\n===================\n\n";
        reportContent += analysisResult.split(/\|.*\|/)[0].trim(); // Get summary before table
        
        reportContent += "\n\n■ 確定タスク一覧\n\n";
        editableTasks.forEach(task => {
            reportContent += `#${task.no} (P.${task.page} - ${task.location})\n`;
            reportContent += `  - 修正内容: ${task.content}\n`;
            reportContent += `  - 根拠: ${task.basis}\n\n`;
        });
        
        downloadFile(reportContent, 'task_report.txt', 'text/plain');
        addMessage('bot', 'タスクレポートをダウンロードしました。');
    };

    const handleStartOver = () => {
        setMessages([]);
        setStep('initial');
        setFiles({});
        setEditableTasks([]);
        setAnalysisResult('');
        addMessage('bot', '手書きの指示書からタスクを抽出し、元のドキュメントに修正を反映します。開始しますか？',
          <div className="flex gap-2">
            <Button size="sm" onClick={() => handleAction('start_yes')}>はい</Button>
            <Button size="sm" variant="secondary" onClick={() => handleAction('start_no')}>いいえ</Button>
          </div>
        );
    };
  
    useEffect(() => {
        addMessage('bot', '手書きの指示書からタスクを抽出し、元のドキュメントに修正を反映します。開始しますか？',
          <div className="flex gap-2">
            <Button size="sm" onClick={() => handleAction('start_yes')}>はい</Button>
            <Button size="sm" variant="secondary" onClick={() => handleAction('start_no')}>いいえ</Button>
          </div>
        );
    }, []);

    const handleAction = async (action: string) => {
        switch (action) {
            case 'start_yes':
                addMessage('user', 'はい');
                addMessage('bot', '承知いたしました。まず、手書きの指示が書かれたPDFをアップロードしてください。');
                setStep('awaiting_instructions');
                break;
            case 'start_no':
                addMessage('user', 'いいえ');
                addMessage('bot', '承知いたしました。何かご用がありましたら、いつでもお声がけください。');
                setStep('initial');
                break;
            case 'confirm_tasks_yes':
                addMessage('user', 'はい、この内容で実行してください');
                setStep('executing');
                setIsLoading(true);
                addMessage('bot', '修正を実行しています...');
                await new Promise(res => setTimeout(res, 2000));
                setIsLoading(false);
                addMessage('bot', '修正が完了しました。成果物をダウンロードしてください。',
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => handleAction('download_pdf')}>修正済みPDFをダウンロード</Button>
                    <Button size="sm" variant="secondary" onClick={() => handleAction('download_report')}>タスクレポートをダウンロード</Button>
                    <Button size="sm" variant="secondary" onClick={handleStartOver}>最初からやり直す</Button>
                  </div>
                );
                setStep('done');
                break;
            case 'confirm_tasks_no':
                addMessage('user', 'いいえ、キャンセルします');
                addMessage('bot', '承知いたしました。操作をキャンセルしました。', <Button size="sm" variant="secondary" onClick={handleStartOver}>最初からやり直す</Button>);
                setStep('initial');
                break;
            case 'download_pdf':
                handleDownloadCorrectedPdf();
                break;
            case 'download_report':
                handleDownloadReport();
                break;
            default:
                addMessage('bot', `「${action}」機能は現在準備中です。`);
                break;
        }
    };

    const triggerFileInput = (key: 'instructions' | 'original') => {
        setCurrentUploadKey(key);
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !currentUploadKey) return;
        
        const currentFiles = { ...files, [currentUploadKey]: file };
        setFiles(currentFiles);
        addMessage('user', <div className="flex items-center gap-2"><DocumentArrowUpIcon className="w-5 h-5" /> {file.name}</div>);

        if (currentUploadKey === 'instructions') {
            setStep('awaiting_original');
            addMessage('bot', 'ありがとうございます。次に、修正を適用する元のPDFをアップロードしてください。');
        } else if (currentUploadKey === 'original') {
            setStep('analyzing');
            addMessage('bot', 'ありがとうございます。両方のファイルを元に解析を開始します。これには数分かかる場合があります...');
            setIsLoading(true);
            setAnalysisResult('');
            
            try {
                const stream = streamHandwrittenTasks({ instructionsPdf: currentFiles.instructions!, originalPdf: file });
                let fullText = '';
                for await (const chunk of stream) {
                    if (chunk.type === 'chunk') {
                        fullText += chunk.data;
                        setAnalysisResult(fullText);
                    } else if (chunk.type === 'error') throw new Error(chunk.data);
                }
                setProgress(100);
                setIsLoading(false);
                const tasks = parseMarkdownTable(fullText);
                setEditableTasks(tasks);

                addMessage('bot', 
                    <div>
                        <SimpleMarkdownRenderer content={fullText} />
                        <h3 className="text-lg font-semibold mt-6 mb-2">タスクの確認・編集</h3>
                        <p className="text-sm mb-2">AIが抽出したタスクです。内容を修正・追加・削除できます。</p>
                        <EditableTaskTable tasks={tasks} setTasks={setEditableTasks} />
                    </div>,
                    <div>
                        <p className="text-sm font-semibold mb-2">上記タスクリストの内容で修正を実行しますか？</p>
                        <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleAction('confirm_tasks_yes')}>はい、実行します</Button>
                            <Button size="sm" variant="secondary" onClick={() => handleAction('confirm_tasks_no')}>いいえ、キャンセル</Button>
                        </div>
                    </div>
                );
                setStep('confirming_tasks');

            } catch(err: any) {
                setIsLoading(false);
                addMessage('bot', `エラーが発生しました: ${err.message}`);
                setStep('initial');
            }
        }
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const getFooterContent = () => {
        if (isLoading) return null;
        switch (step) {
            case 'awaiting_instructions':
                return <Button onClick={() => triggerFileInput('instructions')} icon={<DocumentArrowUpIcon className="w-5 h-5"/>}>指示書PDFをアップロード</Button>;
            case 'awaiting_original':
                return <Button onClick={() => triggerFileInput('original')} icon={<DocumentArrowUpIcon className="w-5 h-5"/>}>元のPDFをアップロード</Button>;
            default:
                return <p className="text-sm text-slate-500">AIからの応答をお待ちください...</p>;
        }
    };

    const estimatedTime = (30 * (1 - progress / 100)).toFixed(0);

    return (
        <Card className="h-[80vh] flex flex-col">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">AIアシスタント (手書き書類タスク化)</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
                {messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)}
                <div ref={chatEndRef} />
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".pdf" className="hidden" />
                {isLoading && step === 'analyzing' ? (
                     <div className="w-full">
                        <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">AIが解析中... ({Math.floor(progress)}%)</span>
                            <span className="text-sm text-slate-500 dark:text-slate-400">残り約 {estimatedTime} 秒</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2.5 dark:bg-slate-700">
                            <div className="bg-sky-500 h-2.5 rounded-full" style={{ width: `${progress}%`, transition: 'width 0.1s linear' }}></div>
                        </div>
                    </div>
                ) : (
                    getFooterContent()
                )}
            </div>
        </Card>
    );
};

export default HandwrittenTaskView;