





import React, { useState, useEffect, useMemo } from 'react';
import { type Task, type TaskStatus, TASK_STATUSES, type User, type Project } from '../types.ts';
import { useCrud } from '../hooks/useCrud.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { Input, Select } from './ui/Form.tsx';
import { supabase } from '../lib/supabase.ts';
import Badge from './ui/Badge.tsx';
import { MOCK_PROJECTS } from '../constants.tsx';

// Action Icons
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


const TasksView: React.FC = () => {
    const { items: filteredTasks, isLoading, error, isModalOpen, modalMode, currentItem, searchTerm, setSearchTerm, openModal, closeModal, createItem, updateItem, deleteItem, feedback } = useCrud(
        'tasks',
        'id',
        (item: Task, term: string) => 
            item.title.toLowerCase().includes(term.toLowerCase()),
        { column: 'due_date', ascending: true }
    );

    const [users, setUsers] = useState<User[]>([]);
    const [projects] = useState<Project[]>(MOCK_PROJECTS); // Using mock for now
    
    const [formState, setFormState] = useState({ 
        title: '', 
        assigned_to: '', 
        due_date: '', 
        status: '未着手' as TaskStatus,
        case_id: ''
    });

    const usersMap = useMemo(() => new Map(users.map(u => [u.id, u.name || u.email])), [users]);
    const projectsMap = useMemo(() => new Map(projects.map(p => [p.id, p.name])), [projects]);

    useEffect(() => {
        const fetchUsers = async () => {
            const { data } = await supabase.from('users').select('id, name, email');
            setUsers(data as User[] || []);
        };
        fetchUsers();
    }, []);

    useEffect(() => {
        if (modalMode === 'edit' && currentItem) {
            setFormState({ 
                title: currentItem.title,
                assigned_to: currentItem.assigned_to || '',
                due_date: currentItem.due_date || '',
                status: currentItem.status as TaskStatus,
                case_id: currentItem.case_id || ''
            });
        } else if (modalMode === 'create') {
            setFormState({ title: '', assigned_to: '', due_date: '', status: '未着手', case_id: '' });
        }
    }, [modalMode, currentItem]);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: name === 'status' ? value as TaskStatus : value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const taskData: any = { 
            ...formState,
            assigned_to: formState.assigned_to || null,
            due_date: formState.due_date || null,
            case_id: formState.case_id || null
        };
        delete taskData.id;
        delete taskData.created_at;
        delete taskData.updated_at;
        
        if (modalMode === 'create') {
            await createItem(taskData);
        } else if (modalMode === 'edit') {
            await updateItem(taskData);
        }
    };
    
    const renderLoadingSkeleton = () => (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                    <tr>
                        <th scope="col" className="px-6 py-3">タスク名</th>
                        <th scope="col" className="px-6 py-3">担当者</th>
                        <th scope="col" className="px-6 py-3">期限</th>
                        <th scope="col" className="px-6 py-3">ステータス</th>
                        <th scope="col" className="px-6 py-3 text-right">操作</th>
                    </tr>
                </thead>
                <tbody>
                    {Array.from({ length: 5 }).map((_, index) => (
                        <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                            <td className="px-6 py-4"><Skeleton className="h-4 w-48" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-5 w-20 rounded-full" /></td>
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
                    title: modalMode === 'create' ? '新規タスク作成' : 'タスク編集',
                    body: (
                        <form id="task-form" onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label htmlFor="title" className="block text-sm font-medium text-slate-700 dark:text-slate-300">タスク名*</label>
                                <Input id="title" name="title" value={formState.title} onChange={handleFormChange} required className="mt-1" />
                            </div>
                            <div>
                                <label htmlFor="case_id" className="block text-sm font-medium text-slate-700 dark:text-slate-300">関連案件</label>
                                <Select id="case_id" name="case_id" value={formState.case_id} onChange={handleFormChange} className="mt-1">
                                    <option value="">なし</option>
                                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </Select>
                            </div>
                            <div>
                                <label htmlFor="assigned_to" className="block text-sm font-medium text-slate-700 dark:text-slate-300">担当者</label>
                                <Select id="assigned_to" name="assigned_to" value={formState.assigned_to} onChange={handleFormChange} className="mt-1">
                                    <option value="">未割り当て</option>
                                    {users.map(u => <option key={u.id} value={u.id}>{u.name || u.email}</option>)}
                                </Select>
                            </div>
                             <div>
                                <label htmlFor="due_date" className="block text-sm font-medium text-slate-700 dark:text-slate-300">期限</label>
                                <Input id="due_date" name="due_date" type="date" value={formState.due_date} onChange={handleFormChange} className="mt-1" />
                            </div>
                             <div>
                                <label htmlFor="status" className="block text-sm font-medium text-slate-700 dark:text-slate-300">ステータス*</label>
                                <Select id="status" name="status" value={formState.status} onChange={handleFormChange} className="mt-1">
                                    {TASK_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                                </Select>
                            </div>
                        </form>
                    ),
                    footer: (
                        <div className="flex space-x-2">
                            <Button variant="secondary" onClick={closeModal}>キャンセル</Button>
                            <Button variant="primary" type="submit" form="task-form">{modalMode === 'create' ? '保存' : '更新'}</Button>
                        </div>
                    )
                };
            case 'detail':
                return {
                    title: 'タスク詳細',
                    body: (
                        <dl>
                           <DetailItem label="タスク名">{currentItem?.title}</DetailItem>
                           <DetailItem label="関連案件">{currentItem?.case_id ? projectsMap.get(currentItem.case_id) : 'なし'}</DetailItem>
                           <DetailItem label="担当者">{currentItem?.assigned_to ? usersMap.get(currentItem.assigned_to) : '未割り当て'}</DetailItem>
                           <DetailItem label="期限">{currentItem?.due_date ? new Date(currentItem.due_date).toLocaleDateString() : 'なし'}</DetailItem>
                           <DetailItem label="ステータス"><Badge status={currentItem?.status || ''} /></DetailItem>
                           <DetailItem label="作成日">{currentItem?.created_at ? new Date(currentItem.created_at).toLocaleString() : '-'}</DetailItem>
                           <DetailItem label="最終更新日">{currentItem?.updated_at ? new Date(currentItem.updated_at).toLocaleString() : '-'}</DetailItem>
                        </dl>
                    ),
                    footer: <Button variant="secondary" onClick={closeModal}>閉じる</Button>
                };
            case 'delete':
                return {
                    title: 'タスク削除',
                    body: <p>本当にタスク「{currentItem?.title}」を削除しますか？</p>,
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
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">タスク管理一覧</h2>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full sm:w-auto">
                        <Input
                            id="task-search"
                            name="task-search"
                            type="text"
                            placeholder="タスク名で検索..."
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
                                <th scope="col" className="px-6 py-3">タスク名</th>
                                <th scope="col" className="px-6 py-3">関連案件</th>
                                <th scope="col" className="px-6 py-3">担当者</th>
                                <th scope="col" className="px-6 py-3">期限</th>
                                <th scope="col" className="px-6 py-3">ステータス</th>
                                <th scope="col" className="px-6 py-3 text-right">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredTasks.length > 0 ? (
                                filteredTasks.map((task: Task) => (
                                    <tr key={task.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700">
                                        <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">{task.title}</td>
                                        <td className="px-6 py-4">{task.case_id ? projectsMap.get(task.case_id) : '-'}</td>
                                        <td className="px-6 py-4">{task.assigned_to ? usersMap.get(task.assigned_to) : '-'}</td>
                                        <td className="px-6 py-4">{task.due_date || '-'}</td>
                                        <td className="px-6 py-4"><Badge status={task.status} /></td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end items-center space-x-2">
                                                <button onClick={() => openModal('detail', task)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-500" aria-label="詳細"><EyeIcon className="w-5 h-5" /></button>
                                                <button onClick={() => openModal('edit', task)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-green-500" aria-label="編集"><PencilIcon className="w-5 h-5" /></button>
                                                <button onClick={() => openModal('delete', task)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-red-500" aria-label="削除"><TrashIcon className="w-5 h-5" /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                        表示するタスクがありません。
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

export default TasksView;