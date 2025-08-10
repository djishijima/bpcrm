





import React, { useState, useEffect } from 'react';
import { type AccountItem } from '../types.ts';
import { useCrud } from '../hooks/useCrud.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { Input, FormRow, FormLabel, FormControl } from './ui/Form.tsx';
import Badge from './ui/Badge.tsx';

// Action Icons (can be moved to a shared file)
const EyeIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>);
const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" /></svg>);
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.124-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.077-2.09.921-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>);

// Skeleton Loader
const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-md ${className}`} />
);

const DetailItem: React.FC<{ label: string; children: React.ReactNode; }> = ({ label, children }) => (
    <div className="py-2">
        <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</dt>
        <dd className="mt-1 text-sm text-slate-900 dark:text-slate-200">{children || '-'}</dd>
    </div>
);


const AccountItemsView: React.FC = () => {
    const { items: filteredItems, isLoading, error, isModalOpen, modalMode, currentItem, searchTerm, setSearchTerm, openModal, closeModal, createItem, updateItem, deleteItem, feedback } = useCrud(
        'account_items', 
        'id', 
        (item: AccountItem, term: string) => 
            item.name.toLowerCase().includes(term.toLowerCase()) ||
            (item.code || '').toLowerCase().includes(term.toLowerCase()),
        { column: 'sort_order', ascending: true }
    );
    
    const [formState, setFormState] = useState({ 
        name: '', 
        code: '', 
        category_code: '', 
        sort_order: '', 
        is_active: true 
    });

    useEffect(() => {
        if (modalMode === 'edit' && currentItem) {
            setFormState({ 
                name: currentItem.name, 
                code: currentItem.code,
                category_code: currentItem.category_code || '',
                sort_order: currentItem.sort_order?.toString() || '',
                is_active: currentItem.is_active
            });
        } else if (modalMode === 'create') {
            setFormState({ name: '', code: '', category_code: '', sort_order: '', is_active: true });
        }
    }, [modalMode, currentItem]);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setFormState(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const itemData = {
            name: formState.name,
            code: formState.code,
            category_code: formState.category_code || null,
            sort_order: formState.sort_order ? parseInt(formState.sort_order, 10) : null,
            is_active: formState.is_active,
        };
        if (modalMode === 'create') {
            await createItem(itemData);
        } else if (modalMode === 'edit') {
            await updateItem(itemData);
        }
    };

    const renderLoadingSkeleton = () => (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                    <tr>
                        <th scope="col" className="px-6 py-3">勘定科目名</th>
                        <th scope="col" className="px-6 py-3">科目コード</th>
                        <th scope="col" className="px-6 py-3">カテゴリ</th>
                        <th scope="col" className="px-6 py-3">ステータス</th>
                        <th scope="col" className="px-6 py-3">作成日</th>
                        <th scope="col" className="px-6 py-3 text-right">操作</th>
                    </tr>
                </thead>
                <tbody>
                    {Array.from({ length: 5 }).map((_, index) => (
                        <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                            <td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-20" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-20" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-5 w-16 rounded-full" /></td>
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
    );
    
    const getModalContent = () => {
        switch (modalMode) {
            case 'create':
            case 'edit':
                return {
                    title: modalMode === 'create' ? '新規勘定科目作成' : '勘定科目編集',
                    body: (
                        <form id="accountitem-form" onSubmit={handleSubmit} className="space-y-6">
                            <FormRow>
                                <FormLabel htmlFor="name" required>勘定科目名</FormLabel>
                                <FormControl>
                                    <Input type="text" name="name" id="name" value={formState.name} onChange={handleFormChange} required />
                                </FormControl>
                            </FormRow>
                            <FormRow>
                                <FormLabel htmlFor="code" required>科目コード</FormLabel>
                                <FormControl>
                                    <Input type="text" name="code" id="code" value={formState.code} onChange={handleFormChange} required />
                                </FormControl>
                            </FormRow>
                             <FormRow>
                                <FormLabel htmlFor="category_code">カテゴリコード</FormLabel>
                                <FormControl>
                                    <Input type="text" name="category_code" id="category_code" value={formState.category_code} onChange={handleFormChange} />
                                </FormControl>
                            </FormRow>
                             <FormRow>
                                <FormLabel htmlFor="sort_order">表示順</FormLabel>
                                <FormControl>
                                    <Input type="number" name="sort_order" id="sort_order" value={formState.sort_order} onChange={handleFormChange} placeholder="小さい数字ほど先に表示されます"/>
                                </FormControl>
                            </FormRow>
                            <FormRow>
                                <FormLabel htmlFor="is_active">ステータス</FormLabel>
                                <FormControl>
                                    <div className="flex items-center">
                                        <input
                                            id="is_active"
                                            name="is_active"
                                            type="checkbox"
                                            checked={formState.is_active}
                                            onChange={handleFormChange}
                                            className="h-4 w-4 text-sky-600 focus:ring-sky-500 border-slate-300 dark:border-slate-600 rounded"
                                        />
                                        <label htmlFor="is_active" className="ml-2 block text-sm text-slate-700 dark:text-slate-300">有効な勘定科目として利用する</label>
                                    </div>
                                </FormControl>
                            </FormRow>
                        </form>
                    ),
                    footer: (
                        <div className="flex space-x-2">
                            <Button variant="secondary" onClick={closeModal}>キャンセル</Button>
                            <Button variant="primary" type="submit" form="accountitem-form">{modalMode === 'create' ? '保存' : '更新'}</Button>
                        </div>
                    )
                };
            case 'detail':
                return {
                    title: '勘定科目詳細',
                    body: (
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                            <DetailItem label="勘定科目名">{currentItem?.name}</DetailItem>
                            <DetailItem label="科目コード">{currentItem?.code}</DetailItem>
                            <DetailItem label="カテゴリコード">{currentItem?.category_code}</DetailItem>
                            <DetailItem label="表示順">{currentItem?.sort_order}</DetailItem>
                            <DetailItem label="ステータス"><Badge status={currentItem?.is_active ? '有効' : '無効'} /></DetailItem>
                            <DetailItem label="作成日">{currentItem?.created_at ? new Date(currentItem.created_at).toLocaleString() : '-'}</DetailItem>
                        </dl>
                    ),
                    footer: <Button variant="secondary" onClick={closeModal}>閉じる</Button>
                };
            case 'delete':
                return {
                    title: '勘定科目削除',
                    body: <p>本当に「{currentItem?.name}」を削除しますか？この操作は取り消せません。</p>,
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
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">勘定科目管理一覧</h2>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full sm:w-auto">
                        <Input
                            id="account-item-search"
                            name="account-item-search"
                            type="text"
                            placeholder="勘定科目名 or コードで検索..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full sm:w-64"
                        />
                        <Button onClick={() => openModal('create')} className="w-full sm:w-auto">新規作成</Button>
                    </div>
                </div>
                {isLoading ? renderLoadingSkeleton() :
                 error ? <div className="p-6 text-center text-red-500">{error}</div> :
                (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                            <tr>
                                <th scope="col" className="px-6 py-3">勘定科目名</th>
                                <th scope="col" className="px-6 py-3">科目コード</th>
                                <th scope="col" className="px-6 py-3">カテゴリ</th>
                                <th scope="col" className="px-6 py-3">ステータス</th>
                                <th scope="col" className="px-6 py-3">作成日</th>
                                <th scope="col" className="px-6 py-3 text-right">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredItems.length > 0 ? (
                                filteredItems.map((item: AccountItem) => (
                                    <tr key={item.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700">
                                        <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">{item.name}</td>
                                        <td className="px-6 py-4">{item.code}</td>
                                        <td className="px-6 py-4">{item.category_code || '-'}</td>
                                        <td className="px-6 py-4"><Badge status={item.is_active ? '有効' : '無効'} /></td>
                                        <td className="px-6 py-4">{new Date(item.created_at).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end items-center space-x-2">
                                                <button onClick={() => openModal('detail', item)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-500"><EyeIcon className="w-5 h-5" /></button>
                                                <button onClick={() => openModal('edit', item)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-green-500"><PencilIcon className="w-5 h-5" /></button>
                                                <button onClick={() => openModal('delete', item)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-red-500"><TrashIcon className="w-5 h-5" /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                        表示する勘定科目がありません。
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

export default AccountItemsView;