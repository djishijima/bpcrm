


import React, { useState, useEffect, useMemo } from 'react';
import { type Lead, LEAD_STATUSES, type LeadStatus } from '../types.ts';
import { useCrud } from '../hooks/useCrud.ts';
import { supabase } from '../lib/supabase.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { Input, Textarea, FormRow, FormLabel, FormControl, FormSection, Select } from './ui/Form.tsx';
import Badge from './ui/Badge.tsx';

// Action Icons
const EyeIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>);
const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" /></svg>);
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.124-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.077-2.09.921-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>);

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

const leadsViewSelect = 'id, name, email, phone, company, source, tags, message, created_at, updated_at, referrer, referrer_url, landing_page_url, search_keywords, utm_source, utm_medium, utm_campaign, utm_term, utm_content, user_agent, ip_address, device_type, browser_name, os_name, country, city, region, status';

const LeadsView: React.FC = () => {
    const { items: filteredLeads, isLoading, error, isModalOpen, modalMode, currentItem, searchTerm, setSearchTerm, openModal, closeModal, createItem, updateItem, deleteItem, feedback } = useCrud(
        'leads',
        'id',
        (item: Lead, term: string) => 
            item.name.toLowerCase().includes(term.toLowerCase()) ||
            (item.company || '').toLowerCase().includes(term.toLowerCase()) ||
            (item.email || '').toLowerCase().includes(term.toLowerCase()) ||
            (item.source || '').toLowerCase().includes(term.toLowerCase()),
        undefined,
        leadsViewSelect
    );
    
    const initialFormState = {
        name: '', email: '', phone: '', company: '', source: '', status: '新規' as LeadStatus, tags: '', message: '',
        referrer: '', referrer_url: '', landing_page_url: '', search_keywords: '',
        utm_source: '', utm_medium: '', utm_campaign: '', utm_term: '', utm_content: '',
        user_agent: '', ip_address: '', device_type: '', browser_name: '', os_name: '',
        country: '', city: '', region: '',
    };
    const [formState, setFormState] = useState(initialFormState);
    
    const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
    const [copySuccess, setCopySuccess] = useState('');
    const entryFormUrl = `${window.location.origin}/entry-form`;

    // --- View Mode State ---
    const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
    const [draggedOverStatus, setDraggedOverStatus] = useState<LeadStatus | null>(null);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(entryFormUrl).then(() => {
            setCopySuccess('コピーしました！');
            setTimeout(() => setCopySuccess(''), 2000);
        }, () => {
            setCopySuccess('コピーに失敗しました。');
        });
    };

    useEffect(() => {
        if ((modalMode === 'edit' || modalMode === 'detail') && currentItem) {
            setFormState({
                name: currentItem.name || '',
                email: currentItem.email || '',
                phone: currentItem.phone || '',
                company: currentItem.company || '',
                source: currentItem.source || '',
                status: currentItem.status || '新規',
                tags: (currentItem.tags || []).join(', '),
                message: currentItem.message || '',
                referrer: currentItem.referrer || '',
                referrer_url: currentItem.referrer_url || '',
                landing_page_url: currentItem.landing_page_url || '',
                search_keywords: currentItem.search_keywords || '',
                utm_source: currentItem.utm_source || '',
                utm_medium: currentItem.utm_medium || '',
                utm_campaign: currentItem.utm_campaign || '',
                utm_term: currentItem.utm_term || '',
                utm_content: currentItem.utm_content || '',
                user_agent: currentItem.user_agent || '',
                ip_address: currentItem.ip_address || '',
                device_type: currentItem.device_type || '',
                browser_name: currentItem.browser_name || '',
                os_name: currentItem.os_name || '',
                country: currentItem.country || '',
                city: currentItem.city || '',
                region: currentItem.region || '',
            });
        } else if (modalMode === 'create') {
            setFormState(initialFormState);
        }
    }, [modalMode, currentItem]);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        const leadData = {
            name: formState.name,
            email: formState.email || null,
            phone: formState.phone || null,
            company: formState.company || null,
            source: formState.source || null,
            status: formState.status,
            tags: formState.tags.split(',').map(tag => tag.trim()).filter(Boolean),
            message: formState.message || null,
        };

        if (modalMode === 'create') {
            await createItem(leadData);
        } else if (modalMode === 'edit') {
            await updateItem(leadData as any);
        }
    };
    
    // --- Drag and Drop Handlers for Kanban ---
    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, leadId: string) => {
        e.dataTransfer.setData('leadId', leadId);
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
    };
    
    const handleDragEnter = (status: LeadStatus) => {
        setDraggedOverStatus(status);
    };

    const handleDrop = async (e: React.DragEvent<HTMLDivElement>, newStatus: LeadStatus) => {
        e.preventDefault();
        setDraggedOverStatus(null);
        const leadId = e.dataTransfer.getData('leadId');
        
        const { error } = await (supabase.from('leads') as any).update({ status: newStatus }).eq('id', leadId);
        if(error) {
            alert('ステータスの更新に失敗しました: ' + error.message);
        }
    };
    
    const renderLoadingSkeleton = () => (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                    <tr>
                        <th scope="col" className="px-6 py-3">氏名</th>
                        <th scope="col" className="px-6 py-3">会社名</th>
                        <th scope="col" className="px-6 py-3">ステータス</th>
                        <th scope="col" className="px-6 py-3">登録日時</th>
                        <th scope="col" className="px-6 py-3 text-right">操作</th>
                    </tr>
                </thead>
                <tbody>
                    {Array.from({ length: 5 }).map((_, index) => (
                        <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                            <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-5 w-20 rounded-full" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-28" /></td>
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
    );
    
    const getModalContent = () => {
        switch (modalMode) {
            case 'create':
            case 'edit':
                const isEdit = modalMode === 'edit';
                return {
                    title: isEdit ? 'リード編集' : '新規リード作成',
                    body: (
                        <form id="lead-form" onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                            <FormSection title="基本情報">
                                <FormRow>
                                    <FormLabel htmlFor="name" required>氏名</FormLabel>
                                    <FormControl><Input id="name" name="name" value={formState.name} onChange={handleFormChange} required /></FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="company">会社名</FormLabel>
                                    <FormControl><Input id="company" name="company" value={formState.company} onChange={handleFormChange} /></FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="email">メールアドレス</FormLabel>
                                    <FormControl><Input id="email" name="email" type="email" value={formState.email} onChange={handleFormChange} /></FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="phone">電話番号</FormLabel>
                                    <FormControl><Input id="phone" name="phone" value={formState.phone} onChange={handleFormChange} /></FormControl>
                                </FormRow>
                            </FormSection>

                            <FormSection title="問い合わせ内容">
                                <FormRow>
                                    <FormLabel htmlFor="source">ソース</FormLabel>
                                    <FormControl><Input id="source" name="source" value={formState.source} onChange={handleFormChange} /></FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="status">ステータス</FormLabel>
                                    <FormControl>
                                        <Select id="status" name="status" value={formState.status} onChange={handleFormChange}>
                                            {LEAD_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                                        </Select>
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="tags">タグ</FormLabel>
                                    <FormControl><Input id="tags" name="tags" value={formState.tags} onChange={handleFormChange} placeholder="カンマ区切りで入力" /></FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="message">メッセージ</FormLabel>
                                    <FormControl><Textarea id="message" name="message" value={formState.message} onChange={handleFormChange} rows={4} /></FormControl>
                                </FormRow>
                            </FormSection>
                            
                            {isEdit && (
                                <>
                                <FormSection title="トラッキング情報">
                                    <FormRow><FormLabel htmlFor="referrer_url">参照元URL</FormLabel><FormControl><Input id="referrer_url" value={formState.referrer_url} disabled /></FormControl></FormRow>
                                    <FormRow><FormLabel htmlFor="landing_page_url">ランディングページ</FormLabel><FormControl><Input id="landing_page_url" value={formState.landing_page_url} disabled /></FormControl></FormRow>
                                </FormSection>
                                <FormSection title="UTMパラメータ">
                                     <FormRow><FormLabel htmlFor="utm_source">utm_source</FormLabel><FormControl><Input id="utm_source" value={formState.utm_source} disabled/></FormControl></FormRow>
                                     <FormRow><FormLabel htmlFor="utm_medium">utm_medium</FormLabel><FormControl><Input id="utm_medium" value={formState.utm_medium} disabled/></FormControl></FormRow>
                                     <FormRow><FormLabel htmlFor="utm_campaign">utm_campaign</FormLabel><FormControl><Input id="utm_campaign" value={formState.utm_campaign} disabled/></FormControl></FormRow>
                                </FormSection>
                                </>
                            )}
                        </form>
                    ),
                    footer: (
                        <div className="flex space-x-2">
                            <Button variant="secondary" onClick={closeModal}>キャンセル</Button>
                            <Button variant="primary" type="submit" form="lead-form">{isEdit ? '更新' : '保存'}</Button>
                        </div>
                    )
                };
            case 'detail':
                return {
                    title: 'リード詳細',
                    body: (
                        <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
                            <FormSection title="基本情報">
                                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                                    <DetailItem label="氏名">{formState.name}</DetailItem>
                                    <DetailItem label="会社名">{formState.company}</DetailItem>
                                    <DetailItem label="メールアドレス">{formState.email}</DetailItem>
                                    <DetailItem label="電話番号">{formState.phone}</DetailItem>
                                    <DetailItem label="ステータス"><Badge status={formState.status}/></DetailItem>
                                </dl>
                            </FormSection>
                            <FormSection title="問い合わせ内容">
                                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                                    <DetailItem label="ソース">{formState.source}</DetailItem>
                                    <DetailItem label="タグ">{formState.tags}</DetailItem>
                                    <DetailItem label="メッセージ" fullWidth>{formState.message}</DetailItem>
                                </dl>
                            </FormSection>
                            <FormSection title="トラッキング情報">
                                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                                    <DetailItem label="参照元" fullWidth>{formState.referrer}</DetailItem>
                                    <DetailItem label="参照元URL" fullWidth>{formState.referrer_url}</DetailItem>
                                    <DetailItem label="ランディングページ" fullWidth>{formState.landing_page_url}</DetailItem>
                                    <DetailItem label="検索キーワード" fullWidth>{formState.search_keywords}</DetailItem>
                                </dl>
                            </FormSection>
                             <FormSection title="UTMパラメータ">
                                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                                    <DetailItem label="utm_source">{formState.utm_source}</DetailItem>
                                    <DetailItem label="utm_medium">{formState.utm_medium}</DetailItem>
                                    <DetailItem label="utm_campaign">{formState.utm_campaign}</DetailItem>
                                    <DetailItem label="utm_term">{formState.utm_term}</DetailItem>
                                    <DetailItem label="utm_content" fullWidth>{formState.utm_content}</DetailItem>
                                </dl>
                            </FormSection>
                            <FormSection title="技術情報">
                                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                                    <DetailItem label="IPアドレス">{formState.ip_address}</DetailItem>
                                    <DetailItem label="デバイス">{formState.device_type}</DetailItem>
                                    <DetailItem label="ブラウザ">{formState.browser_name}</DetailItem>
                                    <DetailItem label="OS">{formState.os_name}</DetailItem>
                                    <DetailItem label="国">{formState.country}</DetailItem>
                                    <DetailItem label="地域">{`${formState.region || ''}, ${formState.city || ''}`}</DetailItem>
                                    <DetailItem label="User Agent" fullWidth>{formState.user_agent}</DetailItem>
                                </dl>
                            </FormSection>
                        </div>
                    ),
                    footer: <Button variant="secondary" onClick={closeModal}>閉じる</Button>
                };
            case 'delete':
                return {
                    title: 'リード削除',
                    body: <p>本当に「{currentItem?.name}」を削除しますか？</p>,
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
                 <div className="p-5 border-b border-slate-200 dark:border-slate-700">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">リード管理一覧</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        通知設定は管理者メニューの「通知設定」ページから行えます。
                    </p>
                </div>
                <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <Input
                        id="lead-search"
                        name="lead-search"
                        type="text"
                        placeholder="氏名, 会社名, メール等で検索..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full sm:w-64"
                    />
                    <div className="flex items-center gap-2 w-full sm:w-auto flex-shrink-0">
                         <div className="flex items-center gap-1 bg-slate-200 dark:bg-slate-700 p-1 rounded-lg">
                            <Button size="sm" variant={viewMode === 'list' ? 'primary' : 'secondary'} onClick={() => setViewMode('list')} className="shadow-none">一覧</Button>
                            <Button size="sm" variant={viewMode === 'kanban' ? 'primary' : 'secondary'} onClick={() => setViewMode('kanban')} className="shadow-none">カンバン</Button>
                        </div>
                        <Button variant="secondary" onClick={() => setIsUrlModalOpen(true)} className="flex-1 sm:flex-none">公開フォームURL</Button>
                        <Button onClick={() => openModal('create')} className="flex-1 sm:flex-none">新規作成</Button>
                    </div>
                </div>
                {isLoading ? renderLoadingSkeleton() :
                 error ? <div className="p-6 text-center text-red-500">{error}</div> :
                 viewMode === 'list' ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                            <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                                <tr>
                                    <th scope="col" className="px-6 py-3">氏名</th>
                                    <th scope="col" className="px-6 py-3">会社名</th>
                                    <th scope="col" className="px-6 py-3">ステータス</th>
                                    <th scope="col" className="px-6 py-3">登録日時</th>
                                    <th scope="col" className="px-6 py-3 text-right">操作</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredLeads.length > 0 ? (
                                    filteredLeads.map((lead: Lead) => (
                                        <tr key={lead.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700">
                                            <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">{lead.name}</td>
                                            <td className="px-6 py-4">{lead.company || '-'}</td>
                                            <td className="px-6 py-4"><Badge status={lead.status} /></td>
                                            <td className="px-6 py-4">{new Date(lead.created_at).toLocaleString('ja-JP')}</td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex justify-end items-center space-x-2">
                                                    <button onClick={() => openModal('detail', lead)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-500"><EyeIcon className="w-5 h-5" /></button>
                                                    <button onClick={() => openModal('edit', lead)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-green-500"><PencilIcon className="w-5 h-5" /></button>
                                                    <button onClick={() => openModal('delete', lead)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-red-500"><TrashIcon className="w-5 h-5" /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                            表示するリードがありません。
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                ) : ( // Kanban View
                    <div className="flex gap-4 overflow-x-auto p-4 bg-slate-100 dark:bg-slate-900">
                        {LEAD_STATUSES.map(status => (
                            <div
                                key={status}
                                onDragOver={handleDragOver}
                                onDrop={(e) => handleDrop(e, status)}
                                onDragEnter={() => handleDragEnter(status)}
                                onDragLeave={() => setDraggedOverStatus(null)}
                                className={`w-72 flex-shrink-0 bg-slate-200/50 dark:bg-slate-800/50 rounded-lg transition-colors ${draggedOverStatus === status ? 'bg-sky-100 dark:bg-sky-900/50' : ''}`}
                            >
                                <h3 className="p-3 text-sm font-semibold text-slate-700 dark:text-slate-200 border-b border-slate-300 dark:border-slate-700 flex justify-between">
                                    <span>{status}</span>
                                    <span className="text-slate-500 dark:text-slate-400">{filteredLeads.filter((l:Lead) => l.status === status).length}</span>
                                </h3>
                                <div className="p-2 space-y-2 min-h-[100px]">
                                    {filteredLeads.filter((l: Lead) => l.status === status).map((lead: Lead) => (
                                        <div
                                            key={lead.id}
                                            draggable
                                            onDragStart={(e) => handleDragStart(e, lead.id)}
                                            className="bg-white dark:bg-slate-800 p-3 rounded-md shadow-sm cursor-grab active:cursor-grabbing"
                                        >
                                            <p className="font-semibold text-slate-800 dark:text-slate-200">{lead.name}</p>
                                            <p className="text-sm text-slate-500 dark:text-slate-400">{lead.company}</p>
                                            <div className="mt-2 flex justify-end">
                                                <button onClick={() => openModal('detail', lead)} className="p-1 text-slate-400 hover:text-sky-500"><EyeIcon className="w-4 h-4" /></button>
                                                <button onClick={() => openModal('edit', lead)} className="p-1 text-slate-400 hover:text-green-500"><PencilIcon className="w-4 h-4" /></button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Card>
            <Modal isOpen={isModalOpen} onClose={closeModal} title={title} footer={footer}>
                {body}
            </Modal>
            <Modal
                isOpen={isUrlModalOpen}
                onClose={() => setIsUrlModalOpen(false)}
                title="公開エントリーフォームURL"
            >
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                    このURLをウェブサイトに埋め込んだり、顧客に直接共有したりすることで、新しいリードを自動的に登録できます。
                </p>
                <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-900/50 p-3 rounded-md">
                    <input
                        type="text"
                        value={entryFormUrl}
                        readOnly
                        className="flex-1 bg-transparent border-none text-slate-800 dark:text-slate-200 focus:ring-0"
                    />
                    <Button onClick={copyToClipboard} size="sm">
                        {copySuccess ? copySuccess : 'コピー'}
                    </Button>
                </div>
            </Modal>
        </div>
    );
};

export default LeadsView;