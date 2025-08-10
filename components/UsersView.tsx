// components/UsersView.tsx
import React, { useState, useEffect } from 'react';
import type { User as SupabaseUser } from '@supabase/auth-js';
import { supabase } from '../lib/supabase.ts';
import { type User, type UserRole, USER_ROLES, USER_ROLE_MAP } from '../types.ts';
import { useCrud } from '../hooks/useCrud.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { Input, Select } from './ui/Form.tsx';
import { UserPlusIcon, KeyIcon } from '../constants.tsx';

// Action Icons
const EyeIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>);
const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" /></svg>);

// Sort Icons
const SortIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15L12 18.75 15.75 15m-7.5-6L12 5.25 15.75 9" />
    </svg>
);
const SortUpIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
    </svg>
);
const SortDownIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
);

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

interface UsersViewProps {
  userRole: UserRole | null;
  currentUser: SupabaseUser;
}

const UsersView: React.FC<UsersViewProps> = ({ userRole, currentUser }) => {
    const isAdmin = userRole === 'admin';
    const { items: filteredUsers, isLoading, error, isModalOpen, modalMode, currentItem, searchTerm, setSearchTerm, openModal, closeModal, updateItem, requestSort, sortConfig, feedback } = useCrud(
        'users', 
        'id', 
        (item: User, term) => {
            const lowerCaseTerm = term.toLowerCase();
            return item.email.toLowerCase().includes(lowerCaseTerm) ||
                (item.name || '').toLowerCase().includes(lowerCaseTerm) ||
                (item.department || '').toLowerCase().includes(lowerCaseTerm) ||
                (item.employee_id?.toString() || '').includes(lowerCaseTerm);
        },
        { column: 'name', ascending: true }
    );

    const [formState, setFormState] = useState({ 
        email: '', 
        role: 'user' as UserRole, 
        name: '', 
        employee_id: '',
        employee_code: '',
        department: '',
    });
    
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [isResetModalOpen, setIsResetModalOpen] = useState(false);
    const [userToReset, setUserToReset] = useState<User | null>(null);
    const [feedbackMessage, setFeedbackMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);


    useEffect(() => {
        if (modalMode === 'edit' && currentItem) {
            setFormState({ 
                email: currentItem.email, 
                role: currentItem.role,
                name: currentItem.name || '',
                employee_id: currentItem.employee_id?.toString() || '',
                employee_code: currentItem.employee_code || '',
                department: currentItem.department || ''
            });
        }
    }, [modalMode, currentItem]);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: name === 'role' ? value as UserRole : value }));
    };
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const userData = {
            // email is not updated
            role: formState.role,
            name: formState.name || null,
            employee_id: formState.employee_id ? parseInt(formState.employee_id) : null,
            employee_code: formState.employee_code || null,
            department: formState.department || null,
        };

        if (modalMode === 'edit') {
            await updateItem(userData);
        }
    };
    
    const openResetModal = (user: User) => {
        setUserToReset(user);
        setIsResetModalOpen(true);
        setFeedbackMessage('');
    };
    
    const handlePasswordReset = async () => {
        if (!userToReset) return;
        setIsSubmitting(true);
        setFeedbackMessage('');
        const { error } = await supabase.auth.resetPasswordForEmail(userToReset.email, {
            redirectTo: window.location.origin,
        });
        setIsSubmitting(false);
        if (error) {
            setFeedbackMessage(`エラー: ${error.message}`);
        } else {
            setFeedbackMessage(`${userToReset.name || userToReset.email} にパスワードリセットメールを送信しました。`);
            setTimeout(() => {
                setIsResetModalOpen(false);
                setUserToReset(null);
            }, 3000);
        }
    };

    const getModalContent = () => {
        switch (modalMode) {
            case 'edit':
                return {
                    title: 'ユーザー編集',
                    body: (
                        <form id="user-form" onSubmit={handleSubmit} className="space-y-4">
                            <div>
                               <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300">メールアドレス</label>
                               <Input id="email" name="email" type="email" value={formState.email} disabled className="mt-1 bg-slate-100 dark:bg-slate-700 cursor-not-allowed" />
                           </div>
                            <div>
                               <label htmlFor="name" className="block text-sm font-medium text-slate-700 dark:text-slate-300">氏名</label>
                               <Input id="name" name="name" value={formState.name} onChange={handleFormChange} className="mt-1" />
                           </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               <div>
                                   <label htmlFor="employee_id" className="block text-sm font-medium text-slate-700 dark:text-slate-300">社員番号</label>
                                   <Input id="employee_id" name="employee_id" type="number" value={formState.employee_id} onChange={handleFormChange} className="mt-1" />
                               </div>
                               <div>
                                   <label htmlFor="employee_code" className="block text-sm font-medium text-slate-700 dark:text-slate-300">社員コード</label>
                                   <Input id="employee_code" name="employee_code" value={formState.employee_code} onChange={handleFormChange} className="mt-1" />
                               </div>
                            </div>
                            <div>
                               <label htmlFor="department" className="block text-sm font-medium text-slate-700 dark:text-slate-300">部署</label>
                               <Input id="department" name="department" value={formState.department} onChange={handleFormChange} className="mt-1" />
                           </div>
                            <div>
                                <label htmlFor="role" className="block text-sm font-medium text-slate-700 dark:text-slate-300">役割</label>
                                <Select name="role" id="role" value={formState.role} onChange={handleFormChange} className="mt-1">
                                    {USER_ROLES.map(r => <option key={r} value={r}>{USER_ROLE_MAP[r]}</option>)}
                                </Select>
                            </div>
                        </form>
                    ),
                    footer: (
                        <div className="flex space-x-2">
                            <Button variant="secondary" onClick={closeModal}>キャンセル</Button>
                            <Button variant="primary" type="submit" form="user-form">更新</Button>
                        </div>
                    )
                };
            case 'detail':
                return {
                    title: 'ユーザー詳細',
                    body: (
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                            <DetailItem label="氏名">{currentItem?.name}</DetailItem>
                            <DetailItem label="メールアドレス">{currentItem?.email}</DetailItem>
                            <DetailItem label="役割">{currentItem?.role ? USER_ROLE_MAP[currentItem.role] : '-'}</DetailItem>
                            <DetailItem label="社員番号">{currentItem?.employee_id}</DetailItem>
                            <DetailItem label="部署">{currentItem?.department}</DetailItem>
                            <DetailItem label="登録日">{currentItem?.created_at ? new Date(currentItem.created_at).toLocaleString() : '-'}</DetailItem>
                        </dl>
                    ),
                    footer: <Button variant="secondary" onClick={closeModal}>閉じる</Button>
                };
            default: return { title: '', body: null, footer: null };
        }
    };
    
    const { title, body, footer } = getModalContent();

    const SortableHeader = ({ children, columnKey }: { children: React.ReactNode, columnKey: keyof User }) => {
        const isSorted = sortConfig.column === columnKey;
        const Icon = isSorted ? (sortConfig.ascending ? SortUpIcon : SortDownIcon) : SortIcon;
        const iconClass = isSorted ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500';

        return (
            <th scope="col" className="px-6 py-3 cursor-pointer select-none hover:bg-slate-100 dark:hover:bg-slate-700" onClick={() => requestSort(columnKey as string)}>
                <div className="flex items-center gap-2">
                    {children}
                    <Icon className={`w-4 h-4 ${iconClass}`} />
                </div>
            </th>
        );
    };

    const renderLoadingSkeleton = () => (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                    <tr>
                        <th scope="col" className="px-6 py-3">氏名</th>
                        <th scope="col" className="px-6 py-3">メールアドレス</th>
                        <th scope="col" className="px-6 py-3">部署</th>
                        <th scope="col" className="px-6 py-3">役割</th>
                        <th scope="col" className="px-6 py-3">作成日</th>
                        <th scope="col" className="px-6 py-3 text-right">操作</th>
                    </tr>
                </thead>
                <tbody>
                    {Array.from({ length: 5 }).map((_, index) => (
                        <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                            <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-48" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-12" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-20" /></td>
                            <td className="px-6 py-4">
                                <div className="flex justify-end items-center space-x-2">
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

    return (
        <div className="space-y-4">
            {feedback && (
                <div className={`p-4 rounded-md text-sm ${feedback.type === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200'}`}>
                    {feedback.text}
                </div>
            )}
            <Card>
                <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <div>
                        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">ユーザー管理一覧</h2>
                         <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">ユーザー情報の編集、パスワードリセット、新規招待が行えます。</p>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full sm:w-auto">
                        <Input
                            id="user-search"
                            name="user-search"
                            type="text"
                            placeholder="氏名, メール, 部署で検索..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full sm:w-64"
                        />
                        {isAdmin && (
                            <Button onClick={() => setIsInviteModalOpen(true)} icon={<UserPlusIcon className="w-5 h-5" />} className="w-full sm:w-auto">
                                新規ユーザー招待
                            </Button>
                        )}
                    </div>
                </div>
                {isLoading ? renderLoadingSkeleton() :
                 error ? <div className="p-6 text-center text-red-500">{error}</div> :
                (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                            <tr>
                                <SortableHeader columnKey="name">氏名</SortableHeader>
                                <SortableHeader columnKey="email">メールアドレス</SortableHeader>
                                <SortableHeader columnKey="department">部署</SortableHeader>
                                <SortableHeader columnKey="role">役割</SortableHeader>
                                <SortableHeader columnKey="created_at">作成日</SortableHeader>
                                <th scope="col" className="px-6 py-3 text-right">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.length > 0 ? (
                                filteredUsers.map((user: User) => (
                                    <tr key={user.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700">
                                        <td className="px-6 py-4">{user.name || '-'}</td>
                                        <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">{user.email}</td>
                                        <td className="px-6 py-4">{user.department || '-'}</td>
                                        <td className="px-6 py-4">{USER_ROLE_MAP[user.role] || user.role}</td>
                                        <td className="px-6 py-4">{new Date(user.created_at).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end items-center space-x-2">
                                                <button onClick={() => openModal('detail', user)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-500" aria-label="詳細"><EyeIcon className="w-5 h-5" /></button>
                                                {isAdmin && (
                                                    <>
                                                        <button onClick={() => openModal('edit', user)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-green-500" aria-label="編集"><PencilIcon className="w-5 h-5" /></button>
                                                        {currentUser.id !== user.id && user.role !== 'admin' && (
                                                            <button onClick={() => openResetModal(user as User)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-yellow-500" aria-label="パスワードリセット">
                                                                <KeyIcon className="w-5 h-5" />
                                                            </button>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                        表示するユーザーがいません。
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
            
            <Modal
                isOpen={isInviteModalOpen}
                onClose={() => setIsInviteModalOpen(false)}
                title="新規ユーザーの招待方法"
                footer={<Button variant="secondary" onClick={() => setIsInviteModalOpen(false)}>閉じる</Button>}
            >
                <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
                    <p>セキュリティ上の理由により、この画面から直接ユーザーを招待することはできません。</p>
                    <p>お手数ですが、以下の手順でSupabaseの管理画面からユーザーを招待してください。</p>
                    <ol className="list-decimal list-inside space-y-2 p-4 bg-slate-100 dark:bg-slate-700/50 rounded-lg">
                        <li>Supabaseプロジェクトのダッシュボードにアクセスします。</li>
                        <li>左側のメニューから「Authentication」を選択します。</li>
                        <li>「Users」タブの上部にある「Invite user」ボタンをクリックします。</li>
                        <li>招待したいユーザーのメールアドレスを入力し、招待メールを送信します。</li>
                    </ol>
                    <p>招待されたユーザーがメールのリンクからパスワードを設定すると、このアプリケーションにログインできるようになります。ログイン後、この管理画面で役割やその他の情報を編集してください。</p>
                </div>
            </Modal>

            <Modal
                isOpen={isResetModalOpen}
                onClose={() => setIsResetModalOpen(false)}
                title="パスワードリセットの確認"
                footer={!feedbackMessage ? (
                    <div className="flex space-x-2">
                        <Button variant="secondary" onClick={() => setIsResetModalOpen(false)} disabled={isSubmitting}>キャンセル</Button>
                        <Button variant="danger" onClick={handlePasswordReset} disabled={isSubmitting}>
                            {isSubmitting ? '送信中...' : 'リセットメールを送信'}
                        </Button>
                    </div>
                ) : <Button variant="secondary" onClick={() => setIsResetModalOpen(false)}>閉じる</Button>}
            >
                {feedbackMessage ? (
                    <p className="text-center">{feedbackMessage}</p>
                ) : (
                    <p>
                        本当に <strong>{userToReset?.name || userToReset?.email}</strong> にパスワードリセットメールを送信しますか？
                        <br />
                        操作を実行すると、対象ユーザーはメール内のリンクから新しいパスワードを再設定する必要があります。
                    </p>
                )}
            </Modal>
        </div>
    );
};

export default UsersView;