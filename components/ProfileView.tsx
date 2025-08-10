// components/ProfileView.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { supabase, type Database } from '../lib/supabase.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import { USER_ROLE_MAP, type UserRole, USER_ROLES } from '../types.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import { FormRow, FormLabel, FormControl, Input, Select } from './ui/Form.tsx';

interface ProfileViewProps {
  user: SupabaseUser;
  userRole: UserRole | null;
}

// Define a type for our form state to ensure type safety.
type ProfileFormState = {
  name: string;
  mobile: string;
  department: string;
  employee_code: string;
  role: UserRole;
  employee_id: string;
  last_login_at: string;
};

const ProfileView: React.FC<ProfileViewProps> = ({ user, userRole }) => {
  // Initialize formState to null. The form will not render until this is populated.
  const [formState, setFormState] = useState<ProfileFormState | null>(null);
  
  const [departments, setDepartments] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Password state remains the same
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Permissions are still determined by the prop from App.tsx, which is the correct approach.
  const isAdmin = userRole === 'admin';

  // This is now the single source of truth for populating the form.
  const fetchProfileData = useCallback(async () => {
      setIsLoading(true);
      setProfileMessage(null);
      
      const profilePromise = (supabase
        .from('users') as any)
        .select('name, mobile, department, employee_code, role, employee_id, last_login_at')
        .eq('id', user.id)
        .single();
      
      const deptsPromise = (supabase
        .from('users') as any)
        .select('department')
        .neq('department', null);

      const [profileResult, deptsResult] = await Promise.all([profilePromise, deptsPromise]);

      if (profileResult.error || !profileResult.data) {
        console.error('Error fetching profile:', profileResult.error?.message || 'Profile not found');
        setProfileMessage({ type: 'error', text: 'プロファイル情報が見つかりません。再度ログインし直してください。' });
        setFormState(null); // Ensure form is not rendered on error
      } else {
        const data = profileResult.data;
        // Directly set the state from the DB. No more merging or fallbacks.
        setFormState({
          name: data.name || '',
          mobile: data.mobile || '',
          department: data.department || '',
          employee_code: data.employee_code || '',
          role: data.role as UserRole, // The role is now directly from the DB.
          employee_id: data.employee_id?.toString() || '',
          last_login_at: data.last_login_at || '',
        });
      }

      if (deptsResult.error) {
          console.error('Error fetching departments:', deptsResult.error);
      } else if (deptsResult.data) {
          const uniqueDepts = [...new Set(deptsResult.data.map((d: any) => d.department))].sort();
          setDepartments(uniqueDepts as string[]);
      }

      setIsLoading(false);
  }, [user.id]);

  useEffect(() => {
    fetchProfileData();
  }, [fetchProfileData]);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!formState) return;
    const { name, value } = e.target;
    setFormState(prev => ({ ...prev!, [name]: value }));
  };
  
  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState) {
        setProfileMessage({ type: 'error', text: 'フォームデータが見つかりません。' });
        return;
    }
    setProfileMessage(null);
    setIsSubmitting(true);

    let updateData: Database['public']['Tables']['users']['Update'] = {
      name: formState.name || null,
      mobile: formState.mobile || null,
      department: formState.department || null,
      employee_code: formState.employee_code || null,
      employee_id: formState.employee_id ? parseInt(formState.employee_id, 10) : null,
    };
    
    // Only an admin can change their role, based on the reliable prop.
    if (isAdmin) {
      updateData.role = formState.role;
    }

    const { error } = await (supabase
      .from('users') as any)
      .update(updateData)
      .eq('id', user.id);

    setIsSubmitting(false);
    if (error) {
      setProfileMessage({ type: 'error', text: 'プロファイルの更新に失敗しました: ' + error.message });
    } else {
      setProfileMessage({ type: 'success', text: 'プロファイルが正常に更新されました。' });
      // The realtime subscription in App.tsx will handle refetching the role if it changed.
      // We can also refetch here to ensure the form is up-to-date instantly.
      await fetchProfileData();
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);

    if (password !== confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'パスワードが一致しません。' });
      return;
    }
    if (password.length < 6) {
      setPasswordMessage({ type: 'error', text: 'パスワードは6文字以上で入力してください。' });
      return;
    }

    setPasswordLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setPasswordLoading(false);

    if (error) {
      setPasswordMessage({ type: 'error', text: 'パスワードの更新に失敗しました: ' + error.message });
    } else {
      setPasswordMessage({ type: 'success', text: 'パスワードが正常に更新されました。' });
      setPassword('');
      setConfirmPassword('');
    }
  };

  const InfoRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
    <FormRow>
      <FormLabel htmlFor="">{label}</FormLabel>
      <FormControl>
        <div className="pt-2 text-sm text-slate-700 dark:text-slate-300">{value || '-'}</div>
      </FormControl>
    </FormRow>
  );

  return (
    <div className="space-y-6">
      <Card>
        <div className="p-5 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">プロフィール編集</h2>
        </div>
        <div className="p-6">
          {isLoading ? (
              <p>読み込み中...</p>
          ) : !formState ? (
            <p className="text-center text-red-500">{profileMessage?.text || 'プロファイルデータの読み込みに失敗しました。'}</p>
          ) : (
            <form onSubmit={handleProfileUpdate} className="max-w-2xl space-y-6">
              <InfoRow label="メールアドレス" value={user.email} />
              
              <FormRow>
                <FormLabel htmlFor="name">氏名</FormLabel>
                <FormControl>
                  <Input id="name" name="name" value={formState.name} onChange={handleFormChange} />
                </FormControl>
              </FormRow>
              <FormRow>
                <FormLabel htmlFor="mobile">携帯電話</FormLabel>
                <FormControl>
                  <Input id="mobile" name="mobile" value={formState.mobile} onChange={handleFormChange} placeholder="090-1234-5678"/>
                </FormControl>
              </FormRow>
              
              <FormRow>
                <FormLabel htmlFor="employee_id">社員番号</FormLabel>
                <FormControl>
                  <Input id="employee_id" name="employee_id" type="number" value={formState.employee_id} onChange={handleFormChange} />
                </FormControl>
              </FormRow>
               <FormRow>
                <FormLabel htmlFor="employee_code">社員コード</FormLabel>
                <FormControl>
                  <Input id="employee_code" name="employee_code" value={formState.employee_code} onChange={handleFormChange} />
                </FormControl>
              </FormRow>
              <FormRow>
                <FormLabel htmlFor="department">部署</FormLabel>
                <FormControl>
                  <Select id="department" name="department" value={formState.department} onChange={handleFormChange}>
                    <option value="">部署を選択してください</option>
                    {departments.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </Select>
                </FormControl>
              </FormRow>
              
              {isAdmin ? (
                  <FormRow>
                    <FormLabel htmlFor="role">役割</FormLabel>
                    <FormControl>
                        <Select id="role" name="role" value={formState.role || ''} onChange={handleFormChange}>
                            <option value="" disabled>役割を選択...</option>
                            {USER_ROLES.map(r => <option key={r} value={r}>{USER_ROLE_MAP[r]}</option>)}
                        </Select>
                    </FormControl>
                  </FormRow>
              ) : (
                <InfoRow label="役割" value={formState.role ? USER_ROLE_MAP[formState.role] : '未設定'} />
              )}
              
              <InfoRow label="最終ログイン" value={formState.last_login_at ? new Date(formState.last_login_at).toLocaleString('ja-JP') : '記録なし'} />
              
              {profileMessage && (
                <div className="sm:grid sm:grid-cols-3 sm:gap-4">
                  <div className="sm:col-start-2 sm:col-span-2">
                    <p className={`text-sm ${profileMessage.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>{profileMessage.text}</p>
                  </div>
                </div>
              )}

              <div className="pt-5">
                <div className="flex justify-end">
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? '更新中...' : 'プロフィールを更新'}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </div>
      </Card>

      <Card>
        <div className="p-5 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">パスワード変更</h2>
        </div>
        <div className="p-6">
          <form onSubmit={handlePasswordUpdate} className="max-w-2xl space-y-6">
            <FormRow>
              <FormLabel htmlFor="new-password">新しいパスワード</FormLabel>
              <FormControl>
                <Input id="new-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="6文字以上" />
              </FormControl>
            </FormRow>
            
            <FormRow>
              <FormLabel htmlFor="confirm-password">新しいパスワード（確認）</FormLabel>
              <FormControl>
                <Input id="confirm-password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required placeholder="パスワードを再入力" />
              </FormControl>
            </FormRow>

            {passwordMessage && (
              <div className="sm:grid sm:grid-cols-3 sm:gap-4">
                <div className="sm:col-start-2 sm:col-span-2">
                  <p className={`text-sm ${passwordMessage.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>{passwordMessage.text}</p>
                </div>
              </div>
            )}

            <div className="pt-5">
              <div className="flex justify-end">
                <Button type="submit" disabled={passwordLoading}>
                  {passwordLoading ? '更新中...' : 'パスワードを更新'}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
};

export default ProfileView;