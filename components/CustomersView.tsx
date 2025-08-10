import React, { useState, useEffect, useCallback } from 'react';
import { type Customer } from '../types.ts';
import { useCrud } from '../hooks/useCrud.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { Input, Textarea, FormSection, FormRow, FormLabel, FormControl } from './ui/Form.tsx';
import { generateCustomerSummary } from '../services/geminiService.ts';
import { type User as SupabaseUser } from '@supabase/auth-js';
import { supabase } from '../lib/supabase.ts';

// Icons
const EyeIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>);
const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" /></svg>);
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.124-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.077-2.09.921-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>);
const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" /></svg>);

// Skeleton Loader
const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-md ${className}`} />
);

const DetailItem: React.FC<{ label: string; children: React.ReactNode; fullWidth?: boolean }> = ({ label, children, fullWidth = false }) => (
    <div className={`py-1 ${fullWidth ? 'sm:col-span-2' : ''}`}>
        <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</dt>
        <dd className="mt-1 text-sm text-slate-900 dark:text-slate-200 whitespace-pre-wrap">{children || '-'}</dd>
    </div>
);

interface CustomersViewProps {
  currentUser: SupabaseUser;
}

const customersViewSelect = 'id, created_at, updated_at, company_name, person_in_charge, tel, address, business_summary, needs';

const CustomersView: React.FC<CustomersViewProps> = ({ currentUser }) => {
    const { items: filteredCustomers, isLoading, error, isModalOpen, modalMode, currentItem, searchTerm, setSearchTerm, openModal, closeModal, createItem, updateItem, deleteItem, feedback } = useCrud(
        'customers',
        'id',
        (item: Customer, term) => 
            (item.company_name || '').toLowerCase().includes(term.toLowerCase()) ||
            (item.person_in_charge || '').toLowerCase().includes(term.toLowerCase()),
        undefined,
        customersViewSelect
    );

    const [formState, setFormState] = useState<Partial<Customer>>({});
    
    // For AI summary
    const [summary, setSummary] = useState('');
    const [isSummaryLoading, setIsSummaryLoading] = useState(false);
    
    const handleOpenModal = useCallback(async (mode: 'detail' | 'edit' | 'create' | 'delete', customer: Customer | null) => {
        setSummary(''); // Reset summary when opening modal
        if (mode === 'detail' && customer) {
            setIsSummaryLoading(true);
            generateCustomerSummary(customer)
                .then(setSummary)
                .finally(() => setIsSummaryLoading(false));
        }
        openModal(mode, customer as any);
    }, [openModal]);


    useEffect(() => {
        if ((modalMode === 'edit' || modalMode === 'create') && currentItem) {
            setFormState(currentItem);
        } else {
            setFormState({});
        }
    }, [modalMode, currentItem]);
    
    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const payload: any = { ...formState };
        // Clean up empty strings to be null
        Object.keys(payload).forEach(key => {
            if (payload[key] === '') {
                payload[key] = null;
            }
        });
        delete payload.id;
        delete payload.created_at;
        delete payload.updated_at;

        if (modalMode === 'create') {
            await createItem(payload);
        } else if (modalMode === 'edit') {
            await updateItem(payload);
        }
    };
    
    const getModalContent = () => {
        const customerFields = [
          { name: 'company_name', label: '会社名', required: true },
          { name: 'person_in_charge', label: '担当者名' },
          { name: 'tel', label: '電話番号' },
          { name: 'address', label: '住所', type: 'textarea' },
          { name: 'business_summary', label: '事業内容', type: 'textarea' },
          { name: 'needs', label: 'ニーズ', type: 'textarea' },
        ];

        switch (modalMode) {
            case 'create':
            case 'edit':
                return {
                    title: modalMode === 'create' ? '新規顧客作成' : '顧客編集',
                    body: (
                        <form id="customer-form" onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                           {customerFields.map(field => (
                                <FormRow key={field.name}>
                                    <FormLabel htmlFor={field.name} required={field.required}>{field.label}</FormLabel>
                                    <FormControl>
                                        {field.type === 'textarea' ? (
                                            <Textarea id={field.name} name={field.name} value={(formState as any)[field.name] || ''} onChange={handleFormChange} rows={3} />
                                        ) : (
                                            <Input id={field.name} name={field.name} type={field.type || 'text'} value={(formState as any)[field.name] || ''} onChange={handleFormChange} required={field.required} />
                                        )}
                                    </FormControl>
                                </FormRow>
                           ))}
                        </form>
                    ),
                    footer: (
                        <div className="flex space-x-2">
                            <Button variant="secondary" onClick={closeModal}>キャンセル</Button>
                            <Button variant="primary" type="submit" form="customer-form">{modalMode === 'create' ? '保存' : '更新'}</Button>
                        </div>
                    )
                };
            case 'detail':
                return {
                    title: '顧客詳細',
                    body: (
                        <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
                            <div className="p-4 bg-slate-100 dark:bg-slate-900/50 rounded-lg">
                                <h4 className="flex items-center text-md font-semibold text-slate-800 dark:text-slate-200 mb-2">
                                    <SparklesIcon className="w-5 h-5 mr-2 text-sky-500" />
                                    AIサマリー
                                </h4>
                                {isSummaryLoading ? (
                                    <div className="space-y-2">
                                        <Skeleton className="h-4 w-full" />
                                        <Skeleton className="h-4 w-5/6" />
                                        <Skeleton className="h-4 w-4/6" />
                                    </div>
                                ) : (
                                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{summary || 'サマリーを生成できませんでした。'}</p>
                                )}
                            </div>
                            <dl>
                               {customerFields.map(field => (
                                   <DetailItem key={field.name} label={field.label}>{(currentItem as any)?.[field.name]}</DetailItem>
                               ))}
                            </dl>
                        </div>
                    ),
                    footer: <Button variant="secondary" onClick={closeModal}>閉じる</Button>
                };
            case 'delete':
                return {
                    title: '顧客削除',
                    body: <p>本当に「{currentItem?.company_name}」を削除しますか？この操作は取り消せません。</p>,
                    footer: (
                        <div className="flex space-x-2">
                            <Button variant="secondary" onClick={closeModal}>キャンセル</Button>
                            <Button variant="danger" onClick={() => deleteItem()}>削除</Button>
                        </div>
                    )
                };
            default: return { title: '', body: null, footer: null };
        }
    };
    
    const { title, body, footer } = getModalContent();

    return (
        <div className="space-y-4">
            {feedback && (
                <div className={`p-4 rounded-md text-sm ${feedback.type === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200'}`}>
                    {feedback.text}
                </div>
            )}
            <Card>
                <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">顧客管理一覧</h2>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full sm:w-auto">
                        <Input
                            id="customer-search"
                            name="customer-search"
                            type="text"
                            placeholder="会社名, 担当者名で検索..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full sm:w-64"
                        />
                        <Button onClick={() => openModal('create', null)} className="w-full sm:w-auto">新規作成</Button>
                    </div>
                </div>
                {isLoading ? (
                     <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                                <tr>
                                    <th scope="col" className="px-6 py-3">会社名</th>
                                    <th scope="col" className="px-6 py-3">担当者名</th>
                                    <th scope="col" className="px-6 py-3 text-right">操作</th>
                                </tr>
                            </thead>
                            <tbody>
                                {Array.from({ length: 5 }).map((_, index) => (
                                    <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                                        <td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td>
                                        <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end items-center space-x-2">
                                                <Skeleton className="h-5 w-5 rounded-full" />
                                                <Skeleton className="h-5 w-5 rounded-full" />
                                                <Skeleton className="h-5 w-5 rounded-full" />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) :
                 error ? <div className="p-6 text-center text-red-500">{error}</div> :
                (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                            <tr>
                                <th scope="col" className="px-6 py-3">会社名</th>
                                <th scope="col" className="px-6 py-3">担当者名</th>
                                <th scope="col" className="px-6 py-3 text-right">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredCustomers.length > 0 ? (
                                filteredCustomers.map((customer) => (
                                    <tr key={customer.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700">
                                        <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">{customer.company_name}</td>
                                        <td className="px-6 py-4">{customer.person_in_charge || '-'}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end items-center space-x-1">
                                                <button onClick={() => handleOpenModal('detail', customer as any)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-500" aria-label="詳細"><EyeIcon className="w-5 h-5" /></button>
                                                <button onClick={() => handleOpenModal('edit', customer as any)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-green-500" aria-label="編集"><PencilIcon className="w-5 h-5" /></button>
                                                <button onClick={() => handleOpenModal('delete', customer as any)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-red-500" aria-label="削除"><TrashIcon className="w-5 h-5" /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={3} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                        表示する顧客がありません。
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                )}
            </Card>
            <Modal isOpen={isModalOpen} onClose={closeModal} title={title} footer={footer}>
                {body}
            </Modal>
        </div>
    );
};

export default CustomersView;
