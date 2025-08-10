
import React, { useState } from 'react';
import { supabase } from '../lib/supabase.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import { Input, Textarea, FormRow, FormLabel, FormControl } from './ui/Form.tsx';
import { type Lead } from '../types.ts';

const EntryFormView: React.FC = () => {
    const [formState, setFormState] = useState({
        name: '',
        company_name: '',
        email: '',
        phone: '',
        inquiry: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setMessage(null);

        try {
            const leadData: Partial<Lead> = {
                name: formState.name,
                email: formState.email || null,
                phone: formState.phone || null,
                company: formState.company_name || null,
                source: "Webフォーム",
                message: formState.inquiry || null,
            };

            const { error } = await supabase.from('leads').insert([leadData] as any);

            if (error) throw error;

            setMessage({ type: 'success', text: 'お問い合わせありがとうございます。内容を確認の上、担当者よりご連絡いたします。' });
            // Reset form
            setFormState({
                name: '',
                company_name: '',
                email: '',
                phone: '',
                inquiry: '',
            });
        } catch (error: any) {
            setMessage({ type: 'error', text: `送信に失敗しました。しばらくしてから再度お試しください。(${error.message})` });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 dark:bg-slate-900 py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
            <div className="w-full max-w-2xl">
                <Card>
                    <div className="p-6 sm:p-8">
                        <div className="text-center">
                            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">お問い合わせフォーム</h1>
                            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                                必要事項をご入力の上、送信してください。
                            </p>
                        </div>

                        {message && message.type === 'success' ? (
                            <div className="mt-8 text-center p-6 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                <h3 className="text-lg font-medium text-green-800 dark:text-green-300">送信完了</h3>
                                <p className="mt-2 text-green-700 dark:text-green-400">{message.text}</p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                                <FormRow>
                                    <FormLabel htmlFor="company_name">会社名</FormLabel>
                                    <FormControl>
                                        <Input id="company_name" name="company_name" value={formState.company_name} onChange={handleInputChange} placeholder="株式会社 Example"/>
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="name" required>お名前</FormLabel>
                                    <FormControl>
                                        <Input id="name" name="name" value={formState.name} onChange={handleInputChange} required placeholder="山田 太郎"/>
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="email" required>メールアドレス</FormLabel>
                                    <FormControl>
                                        <Input id="email" name="email" type="email" value={formState.email} onChange={handleInputChange} required placeholder="your.email@example.com"/>
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="phone">電話番号</FormLabel>
                                    <FormControl>
                                        <Input id="phone" name="phone" value={formState.phone} onChange={handleInputChange} placeholder="03-1234-5678"/>
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="inquiry" required>お問い合わせ内容</FormLabel>
                                    <FormControl>
                                        <Textarea id="inquiry" name="inquiry" value={formState.inquiry} onChange={handleInputChange} required rows={5} placeholder="製品についてのご質問、お見積もりのご依頼などをご記入ください。"/>
                                    </FormControl>
                                </FormRow>

                                {message && message.type === 'error' && (
                                     <p className="text-sm text-center text-red-500">{message.text}</p>
                                )}

                                <div className="pt-5">
                                    <Button type="submit" className="w-full" disabled={isLoading}>
                                        {isLoading ? '送信中...' : '送信する'}
                                    </Button>
                                </div>
                            </form>
                        )}
                    </div>
                </Card>
                 <footer className="mt-8 text-center text-sm text-slate-500">
                    <p>&copy; {new Date().getFullYear()} 文唱堂印刷. All rights reserved.</p>
                </footer>
            </div>
        </div>
    );
};

export default EntryFormView;
