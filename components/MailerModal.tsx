

import React, { useState, useEffect } from 'react';
import Modal from './ui/Modal.tsx';
import Button from './ui/Button.tsx';
import { Input, Textarea } from './ui/Form.tsx';
import { streamGeneratedEmail } from '../services/geminiService.ts';
import { type GroundingSource } from '../types.ts';

// Icon for the generate button
const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" />
    </svg>
);

interface MailerModalProps {
    isOpen: boolean;
    onClose: () => void;
    recipientEmail?: string | null;
    customerName?: string | null;
    userName?: string | null;
    userEmail?: string | null;
}

const MailerModal: React.FC<MailerModalProps> = ({ isOpen, onClose, recipientEmail, customerName, userName, userEmail }) => {
    const [to, setTo] = useState('');
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [prompt, setPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            const recipientName = customerName?.replace(/\n/g, ' ').trim() || '';
            if (recipientEmail && recipientName) {
                setTo(`${recipientName} <${recipientEmail}>`);
            } else {
                setTo(recipientEmail || '');
            }
            setSubject('');
            setBody('');
            setPrompt('');
            setError('');
        }
    }, [isOpen, recipientEmail, customerName]);

    const handleGenerate = async () => {
        if (!prompt) {
            setError('AIへの指示を入力してください。');
            return;
        }
        setIsGenerating(true);
        setError('');
        setSubject('');
        setBody('');

        try {
            const stream = streamGeneratedEmail({
                prompt,
                to: customerName || 'お客様',
                fromName: userName || '担当者',
                userEmail: userEmail || '',
                tone: '',
                format: '',
                referenceUrls: [],
                files: [],
                useGoogleSearch: false
            });

            let currentBody = '';
            for await (const chunk of stream) {
                if (chunk.type === 'subject') {
                    setSubject(chunk.data as string);
                } else if (chunk.type === 'bodyChunk') {
                    currentBody += chunk.data as string;
                    setBody(currentBody);
                } else if (chunk.type === 'error') {
                    throw new Error(chunk.data as string);
                }
            }
        } catch (err: any) {
            setError(err.message || 'AIによる生成に失敗しました。');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSend = () => {
        const mailtoLink = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        window.location.href = mailtoLink;
        onClose();
    };

    const footer = (
        <div className="w-full">
            <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={onClose}>キャンセル</Button>
                <Button onClick={handleSend} disabled={!to || !subject || !body}>メーラーで開いて送信</Button>
            </div>
            <p className="text-right text-xs text-slate-500 dark:text-slate-400 mt-2">
                ※PCに設定されている標準のメールソフトが起動します。
            </p>
        </div>
    );

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`メール作成: ${customerName?.split('\n')[0] || ''}様`} footer={footer}>
            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                <div className="space-y-2 p-4 bg-slate-100 dark:bg-slate-900/50 rounded-lg">
                    <label htmlFor="ai-prompt" className="block text-sm font-medium text-slate-800 dark:text-slate-200">AIへの指示</label>
                    <Textarea
                        id="ai-prompt"
                        rows={2}
                        placeholder="例: 展示会のお礼と、新製品のパンフレットについての案内メールを作成して"
                        value={prompt}
                        onChange={e => setPrompt(e.target.value)}
                        className="text-sm"
                    />
                    <div className="flex justify-end items-center gap-4">
                         {error && <p className="text-xs text-red-500">{error}</p>}
                        <Button size="sm" onClick={handleGenerate} disabled={isGenerating} icon={<SparklesIcon className="w-4 h-4" />}>
                            {isGenerating ? '生成中...' : 'メールを生成'}
                        </Button>
                    </div>
                </div>
                
                <div className="space-y-4 pt-2">
                    <div>
                        <label htmlFor="email-to" className="block text-sm font-medium text-slate-700 dark:text-slate-300">宛先 (To)</label>
                        <Input id="email-to" type="text" value={to} onChange={e => setTo(e.target.value)} className="mt-1" />
                    </div>
                    <div>
                        <label htmlFor="email-subject" className="block text-sm font-medium text-slate-700 dark:text-slate-300">件名</label>
                        <Input id="email-subject" type="text" value={subject} onChange={e => setSubject(e.target.value)} className="mt-1" placeholder={isGenerating ? "件名を生成中..." : ""} />
                    </div>
                    <div>
                        <label htmlFor="email-body" className="block text-sm font-medium text-slate-700 dark:text-slate-300">本文</label>
                        <Textarea id="email-body" value={body} onChange={e => setBody(e.target.value)} rows={12} className="mt-1 font-mono text-sm" placeholder={isGenerating ? "本文を生成中..." : ""} />
                    </div>
                </div>
            </div>
        </Modal>
    );
};

export default MailerModal;
