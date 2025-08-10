import React, { useState, useRef, useEffect } from 'react';
import Card from '../ui/Card.tsx';
import Button from '../ui/Button.tsx';
import { streamTranscription } from '../../services/geminiService.ts';

const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" /></svg>);
const DocumentArrowUpIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>);

const TranscriptionView: React.FC = () => {
    const [audioFile, setAudioFile] = useState<File | null>(null);
    const [generatedText, setGeneratedText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [copySuccess, setCopySuccess] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        let timer: any;
        if (isLoading && audioFile) {
            setProgress(0);
            // Simulate duration: 3 seconds per MB, with a minimum of 15 seconds.
            const durationInSeconds = Math.max(15, (audioFile.size / (1024 * 1024)) * 3);
            const durationInMillis = durationInSeconds * 1000;
            const interval = 100;
            const increment = (interval / durationInMillis) * 100;

            timer = setInterval(() => {
                setProgress(prev => {
                    if (prev >= 99.9) { // Stop just before 100
                        clearInterval(timer);
                        return 99.9;
                    }
                    return prev + increment;
                });
            }, interval);
        }
        return () => {
            if (timer) clearInterval(timer);
        };
    }, [isLoading, audioFile]);


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!audioFile) {
            setError('文字起こしする音声または動画ファイルを選択してください。');
            return;
        }

        setIsLoading(true);
        setError('');
        setGeneratedText('');
        setCopySuccess(false);

        try {
            const stream = streamTranscription({ audioFile });

            let fullText = '';
            for await (const chunk of stream) {
                if (chunk.type === 'chunk') {
                    let text = chunk.data;
                    if (text.includes('終了')) {
                        text = text.replace(/終了/g, ''); // Remove all occurrences of the end token
                        fullText += text;
                        setGeneratedText(fullText);
                        break; 
                    }
                    fullText += text;
                    setGeneratedText(fullText);
                } else if (chunk.type === 'error') {
                    throw new Error(chunk.data);
                }
            }
            setProgress(100);
            await new Promise(res => setTimeout(res, 200)); // UI update delay
        } catch (err: any) {
            setError(err.message || '文字起こしに失敗しました。');
        } finally {
            setIsLoading(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setAudioFile(e.target.files[0]);
            setError('');
        }
    };
    
    const handleCopy = () => {
        if (generatedText) {
            navigator.clipboard.writeText(generatedText);
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
        }
    };

    const estimatedTime = audioFile && isLoading ? ((Math.max(15, (audioFile.size / (1024 * 1024)) * 3)) * (100 - progress) / 100).toFixed(0) : 0;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <Card>
                <div className="p-5 border-b border-slate-200 dark:border-slate-700">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">AI 文字起こし</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">音声・動画ファイルから高精度な文字起こしを行います。</p>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-6">
                        <div>
                            <label htmlFor="audio-file" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                音声・動画ファイル
                            </label>
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="audio/*,video/*" className="hidden" id="audio-file" />
                            <div className="flex items-center gap-4">
                                <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()} icon={<DocumentArrowUpIcon className="w-5 h-5"/>}>
                                    {audioFile ? "ファイルを変更" : "ファイルを選択"}
                                </Button>
                                {audioFile && <span className="text-sm text-slate-600 dark:text-slate-400 truncate">{audioFile.name}</span>}
                            </div>
                            <p className="text-xs text-slate-500 mt-2">対応形式: MP3, WAV, MP4, MOVなど</p>
                        </div>
                    </div>
                    <div className="flex items-center justify-end gap-4 p-5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700">
                        {error && <p className="text-sm text-red-500">{error}</p>}
                        <Button type="submit" disabled={isLoading || !audioFile} icon={<SparklesIcon className="w-5 h-5"/>}>
                            {isLoading ? '文字起こし中...' : '文字起こしを開始'}
                        </Button>
                    </div>
                </form>
            </Card>

            <Card className="flex flex-col min-h-[500px]">
                <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">生成結果</h2>
                    <Button variant="secondary" size="sm" onClick={handleCopy} disabled={!generatedText || isLoading}>
                        {copySuccess ? 'コピーしました' : 'コピー'}
                    </Button>
                </div>
                <div className="p-6 flex-1 overflow-y-auto">
                    {isLoading ? (
                        <div className="w-full">
                            <div className="flex justify-between mb-1">
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">AIが文字起こし中... ({Math.floor(progress)}%)</span>
                                <span className="text-sm text-slate-500 dark:text-slate-400">残り約 {estimatedTime} 秒</span>
                            </div>
                            <div className="w-full bg-slate-200 rounded-full h-2.5 dark:bg-slate-700">
                                <div className="bg-sky-500 h-2.5 rounded-full" style={{ width: `${progress}%`, transition: 'width 0.1s linear' }}></div>
                            </div>
                            <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap font-sans mt-4">
                                {generatedText}
                                <span className="inline-block w-2 h-4 bg-slate-700 dark:bg-slate-200 ml-1 animate-pulse" />
                            </div>
                        </div>
                    ) : (
                        <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap font-sans">
                            {generatedText || <p className="text-slate-500">ここに文字起こし結果が表示されます。</p>}
                        </div>
                    )}
                </div>
            </Card>
        </div>
    );
};

export default TranscriptionView;