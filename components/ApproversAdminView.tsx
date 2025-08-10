// components/ApproversAdminView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { supabase, type Database } from '../lib/supabase';
import { type User, USER_ROLE_MAP, UserRole } from '../types';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';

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

const ApproversAdminView: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [isDetailModalOpen, setDetailModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    
    // New state for confirmation modal
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [userToUpdate, setUserToUpdate] = useState<{ user: User; newRole: 'approver' | 'user' } | null>(null);

    const fetchUsers = useCallback(async () => {
        setIsLoading(true);
        const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
        if (error) {
            setError('ユーザーの取得に失敗しました: ' + error.message);
        } else {
            setUsers(data as User[] || []);
            setError(null);
        }
        setIsLoading(false);
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const handleRoleChange = async (userId: string, newRole: 'approver' | 'user') => {
        setUpdatingId(userId);
        const payload: Database['public']['Tables']['users']['Update'] = { role: newRole };
        const { error } = await (supabase.from('users') as any).update(payload).eq('id', userId);
        if (error) {
            alert(`役割の変更に失敗しました: ${error.message}`);
        } else {
            await fetchUsers(); // Re-fetch all users to ensure data is consistent
        }
        setUpdatingId(null);
    };

    const openDetailModal = (user: User) => {
        setSelectedUser(user);
        setDetailModalOpen(true);
    };
    
    const closeDetailModal = () => {
        setSelectedUser(null);
        setDetailModalOpen(false);
    };

    // New functions for confirmation modal
    const openConfirmModal = (user: User, newRole: 'approver' | 'user') => {
        if (user.role === 'admin') return; // Admins cannot be changed here.
        setUserToUpdate({ user, newRole });
        setIsConfirmModalOpen(true);
    };

    const closeConfirmModal = () => {
        setIsConfirmModalOpen(false);
        setUserToUpdate(null);
    };

    const handleConfirmRoleChange = async () => {
        if (userToUpdate) {
            await handleRoleChange(userToUpdate.user.id, userToUpdate.newRole);
        }
        closeConfirmModal();
    };

    const filteredUsers = users.filter(user =>
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    const renderLoadingSkeleton = () => (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                    <tr>
                        <th scope="col" className="px-6 py-3">氏名</th>
                        <th scope="col" className="px-6 py-3">メールアドレス</th>
                        <th scope="col" className="px-6 py-3">現在の役割</th>
                        <th scope="col" className="px-6 py-3 text-right">操作</th>
                    </tr>
                </thead>
                <tbody>
                    {Array.from({ length: 5 }).map((_, index) => (
                        <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                            <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-48" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-16" /></td>
                            <td className="px-6 py-4 text-right">
                                <div className="flex justify-end items-center space-x-2">
                                    <Skeleton className="h-7 w-20" />
                                    <Skeleton className="h-7 w-28" />
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );

    return (
      <>
        <Card>
            <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div className="flex-1">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">承認者設定</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">ユーザーの役割を「承認者」または「ユーザー」に設定します。</p>
                </div>
                <input
                    type="text"
                    placeholder="メール、氏名で検索..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full sm:w-64 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-200 rounded-md shadow-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                />
            </div>
            {isLoading ? renderLoadingSkeleton() :
             error ? <div className="p-6 text-center text-red-500">{error}</div> :
            (
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                    <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                        <tr>
                            <th scope="col" className="px-6 py-3">氏名</th>
                            <th scope="col" className="px-6 py-3">メールアドレス</th>
                            <th scope="col" className="px-6 py-3">現在の役割</th>
                            <th scope="col" className="px-6 py-3 text-right">操作</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.length > 0 ? (
                            filteredUsers.map(user => (
                                <tr key={user.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                                    <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100 cursor-pointer hover:text-sky-500" onClick={() => openDetailModal(user)}>{user.name || '-'}</td>
                                    <td className="px-6 py-4">{user.email}</td>
                                    <td className="px-6 py-4">{USER_ROLE_MAP[user.role] || user.role}</td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end items-center space-x-2">
                                            {user.role === 'admin' ? (
                                                <span className="text-xs text-slate-500 italic">変更不可</span>
                                            ) : (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        variant={user.role === 'approver' ? 'primary' : 'secondary'}
                                                        onClick={() => openConfirmModal(user, 'approver')}
                                                        disabled={updatingId === user.id}
                                                    >
                                                        承認者
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant={user.role === 'user' ? 'primary' : 'secondary'}
                                                        onClick={() => openConfirmModal(user, 'user')}
                                                        disabled={updatingId === user.id}
                                                    >
                                                        ユーザー
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={4} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                    表示するユーザーがいません。
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            )}
        </Card>
        <Modal 
            isOpen={isDetailModalOpen} 
            onClose={closeDetailModal} 
            title="ユーザー詳細"
            footer={<Button variant="secondary" onClick={closeDetailModal}>閉じる</Button>}
        >
            {selectedUser && (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                    <DetailItem label="氏名">{selectedUser.name}</DetailItem>
                    <DetailItem label="メールアドレス">{selectedUser.email}</DetailItem>
                    <DetailItem label="現在の役割">{USER_ROLE_MAP[selectedUser.role] || selectedUser.role}</DetailItem>
                    <DetailItem label="登録日">{new Date(selectedUser.created_at).toLocaleString()}</DetailItem>
                </dl>
            )}
      </Modal>

      <Modal
            isOpen={isConfirmModalOpen}
            onClose={closeConfirmModal}
            title="役割変更の確認"
            footer={(
                <div className="flex gap-2">
                    <Button variant="secondary" onClick={closeConfirmModal}>キャンセル</Button>
                    <Button variant="primary" onClick={handleConfirmRoleChange}>変更する</Button>
                </div>
            )}
        >
            {userToUpdate && (
                <p>
                    本当に <strong>{userToUpdate.user.name || userToUpdate.user.email}</strong> の役割を 
                    <strong>「{USER_ROLE_MAP[userToUpdate.newRole]}」</strong> に変更しますか？
                </p>
            )}
        </Modal>
    </>
    );
};

export default ApproversAdminView;