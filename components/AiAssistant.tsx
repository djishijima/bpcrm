import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Chat } from "@google/genai";
import Button from './ui/Button.tsx';
import { Input } from './ui/Form.tsx';
import { type User as SupabaseUser } from '@supabase/auth-js';
import { supabase, type Database } from '../lib/supabase.ts';

const PaperAirplaneIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" /></svg>
);

interface AiAssistantProps {
  pageTitle: string;
  currentUser: SupabaseUser | null;
  isOpen: boolean;
  onClose: () => void;
}

type ChatMessage = {
  id: string;
  role: 'user' | 'model';
  text: string;
};

type AiChatLogInsert = Database['public']['Tables']['ai_chat_logs']['Insert'];

const AiAssistant: React.FC<AiAssistantProps> = ({ pageTitle, currentUser, isOpen, onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [chat, setChat] = useState<Chat | null>(null);
  const [reportableMessageId, setReportableMessageId] = useState<string | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const addMessage = (role: 'user' | 'model', text: string) => {
    setMessages(prev => [...prev, { id: crypto.randomUUID(), role, text }]);
  };

  useEffect(() => {
    chatContainerRef.current?.scrollTo({ top: chatContainerRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading]);
  
  useEffect(() => {
      if (isOpen) {
          setSessionId(crypto.randomUUID());
          // Only initialize if it hasn't been already.
          if (!chat) {
              try {
                  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
                  const newChat = ai.chats.create({
                      model: 'gemini-2.5-flash',
                      config: {
                          systemInstruction: `あなたはCRM上のエラー報告受付専用AIです。ユーザーが報告する内容（バグ、操作上の困りごと、改善要望など）をヒアリングし、ユーザーが報告したい内容を簡潔にまとめてください。最後に「この内容で報告しますか？」と確認してください。`,
                      },
                  });
                  setChat(newChat);
              } catch(e) {
                  console.error("Failed to initialize Gemini", e);
                   setMessages(prev => [...prev, {
                      id: crypto.randomUUID(),
                      role: 'model',
                      text: "AIアシスタントの初期化に失敗しました。APIキーが設定されているか確認してください。"
                  }]);
              }
          }
           // Reset messages only if it's a new session opening
          if (messages.length === 0) {
            setMessages([{
                id: crypto.randomUUID(),
                role: 'model',
                text: `こんにちは！何かお困りのことや改善してほしい点はありますか？\n現在開いているページは「${pageTitle}」です。`
            }]);
          }

      } else {
        // Reset state when closing, except for the chat instance itself.
        setMessages([]);
        setInput('');
        setIsLoading(false);
        setIsSubmitting(false);
        setReportableMessageId(null);
        setSessionId(null);
      }
  }, [isOpen, pageTitle, chat]);

  const handleSend = async () => {
    if (!input.trim() || isLoading || !chat) return;

    const userMessageText = input;
    setInput('');
    setIsLoading(true);
    setReportableMessageId(null);

    setMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'user', text: userMessageText }]);

    try {
        const response = await chat.sendMessageStream({ message: userMessageText });
        let modelResponseText = '';
        const modelMessageId = crypto.randomUUID();
        
        setMessages(prev => [...prev, { id: modelMessageId, role: 'model', text: '' }]);
        
        for await (const chunk of response) {
          modelResponseText += chunk.text;
          setMessages(prev => prev.map(m => m.id === modelMessageId ? { ...m, text: modelResponseText } : m));
        }

        if (modelResponseText.includes('報告しますか？')) {
            setReportableMessageId(modelMessageId);
        }

        // After stream ends, log the conversation
        setMessages(currentMessages => {
            if (sessionId && currentUser) {
                const payload: AiChatLogInsert = {
                    session_id: sessionId,
                    user_id: currentUser.id,
                    user_email: currentUser.email || null,
                    page_title: pageTitle,
                    messages: currentMessages.map(({role, text}) => ({role, text})),
                    updated_at: new Date().toISOString(),
                };
                (supabase.from('ai_chat_logs') as any).upsert([payload], { onConflict: 'session_id' }).then(({ error }: any) => {
                    if (error) console.error('Failed to log chat conversation:', error);
                });
            }
            return currentMessages;
        });

    } catch (error) {
        console.error("Gemini API error:", error);
        addMessage('model', '申し訳ありません、エラーが発生しました。');
    } finally {
        setIsLoading(false);
    }
  };
  
  const handleReportSubmit = async () => {
    const reportableMessage = messages.find(m => m.id === reportableMessageId);
    if (!reportableMessage || !currentUser) return;

    setIsSubmitting(true);
    try {
        // 1. Categorize the report
        const categorizationPrompt = `以下のユーザー報告を、「バグ」「操作ミス」「改善要望」「その他」のいずれか一つに分類してください。分類名のみを回答してください。\n\n報告内容：\n${reportableMessage.text}`;
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: categorizationPrompt });
        
        const categoryText = response.text.trim();
        type ReportType = Database['public']['Tables']['ai_error_reports']['Row']['report_type'];
        const validCategories: ReportType[] = ['バグ', '操作ミス', '改善要望', 'その他'];
        const category: ReportType = validCategories.includes(categoryText as ReportType) ? categoryText as ReportType : 'その他';

        // 2. Get user name
        const { data: userData, error: userError } = await supabase.from('users').select('name').eq('id', currentUser.id).single();
        if (userError) throw new Error('ユーザー情報の取得に失敗しました。');
        const userName = userData?.name || currentUser.email || '不明';

        // 3. Insert into DB
        const payload: Database['public']['Tables']['ai_error_reports']['Insert'] = {
            user_id: currentUser.id,
            user_name: userName,
            report_type: category,
            report_content: reportableMessage.text,
        };
        const { error: insertError } = await (supabase.from('ai_error_reports') as any).insert([payload]);
        if (insertError) throw insertError;
        
        // 4. Create and open mailto link
        const recipientEmail = 'shoichi@b-p.co.jp';
        const subject = `【不具合報告】${userName}より`;
        const body = `橋本社長

お疲れ様です。${userName}です。

システムにて以下の問題が発生しましたので、ご報告いたします。

---
[報告内容]
${reportableMessage.text}
---

ご確認のほど、よろしくお願いいたします。

--
${userName}
`;
        
        const mailtoLink = `mailto:${recipientEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        window.location.href = mailtoLink;
        
        addMessage('model', 'ご報告ありがとうございます！開発チームに内容を共有し、橋本社長への報告メールを作成しました。メールクライアントが起動します。');
        setReportableMessageId(null);

    } catch (error: any) {
        console.error("Failed to submit report:", error);
        addMessage('model', `申し訳ありません、報告の送信中にエラーが発生しました。\n${error.message}`);
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
    }
  };

  return (
    <>
      <div 
        className={`fixed inset-0 bg-black bg-opacity-50 z-50 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      >
        <div 
            onClick={e => e.stopPropagation()}
            className={`fixed bottom-6 right-6 w-full max-w-md bg-white dark:bg-slate-800 rounded-xl shadow-2xl flex flex-col h-[70vh] max-h-[600px] transition-transform duration-300 ${isOpen ? 'transform-none' : 'translate-y-10'}`}
        >
            <div className="flex-shrink-0 flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">AI不具合報告アシスタント</h3>
                <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
            </div>

            <div ref={chatContainerRef} className="flex-1 p-4 overflow-y-auto space-y-4">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                         <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold shrink-0 ${msg.role === 'model' ? 'bg-sky-500' : 'bg-slate-500'}`}>
                            {msg.role === 'model' ? 'AI' : 'U'}
                         </div>
                         <div className={`p-3 rounded-lg max-w-xs md:max-w-sm ${msg.role === 'model' ? 'bg-slate-100 dark:bg-slate-700' : 'bg-sky-100 dark:bg-sky-900/50 text-slate-800 dark:text-slate-100'}`}>
                             <div className="whitespace-pre-wrap">{msg.text}</div>
                             {isLoading && msg.role === 'model' && messages[messages.length - 1].id === msg.id && <span className="inline-block w-2 h-4 bg-slate-700 dark:bg-slate-200 ml-1 animate-pulse" />}
                             {reportableMessageId === msg.id && (
                                <div className="mt-3">
                                    <Button size="sm" onClick={handleReportSubmit} disabled={isSubmitting}>
                                        {isSubmitting ? '送信中...' : 'はい、この内容で報告します'}
                                    </Button>
                                </div>
                             )}
                         </div>
                    </div>
                ))}
            </div>

            <div className="flex-shrink-0 p-4 border-t border-slate-200 dark:border-slate-700">
                <div className="relative">
                    <Input
                        type="text"
                        placeholder="お困りの内容を入力..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={isLoading || isSubmitting}
                        className="pr-12"
                    />
                    <Button 
                        size="sm" 
                        className="absolute right-1 top-1/2 -translate-y-1/2 p-2 h-8 w-10" 
                        onClick={handleSend}
                        disabled={isLoading || isSubmitting || !input.trim()}
                        aria-label="送信"
                    >
                       <PaperAirplaneIcon className="w-5 h-5" />
                    </Button>
                </div>
            </div>
        </div>
      </div>
    </>
  );
};

export default AiAssistant;