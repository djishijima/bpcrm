import React, { useState } from 'react';
import { supabase } from '../lib/supabase.ts';
import Button from './ui/Button.tsx';
import { Input } from './ui/Form.tsx';

interface UpdatePasswordViewProps {
  onComplete: () => void;
}

const UpdatePasswordView: React.FC<UpdatePasswordViewProps> = ({ onComplete }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (password.length < 6) {
      setMessage({ type: 'error', text: 'パスワードは6文字以上で入力してください。' });
      return;
    }
    if (password !== confirmPassword) {
      setMessage({ type: 'error', text: 'パスワードが一致しません。' });
      return;
    }
    
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) {
      setMessage({ type: 'error', text: 'パスワードの更新に失敗しました: ' + error.message });
    } else {
      setMessage({ type: 'success', text: 'パスワードが正常に更新されました。' });
      setIsSuccess(true);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-900">
        <div className="w-full max-w-md p-8 space-y-8 bg-white dark:bg-slate-800 rounded-xl shadow-lg">
            <div>
                <h2 className="text-center text-3xl font-extrabold text-slate-900 dark:text-white">
                    パスワードの再設定
                </h2>
            </div>

            {isSuccess ? (
                <div className="text-center">
                    <p className="text-green-600 dark:text-green-400">{message?.text}</p>
                    <Button onClick={onComplete} className="mt-4 w-full">
                        ログイン画面に戻る
                    </Button>
                </div>
            ) : (
                <form className="mt-8 space-y-6" onSubmit={handlePasswordUpdate}>
                    <p className="text-center text-sm text-slate-600 dark:text-slate-400">
                        新しいパスワードを入力してください。
                    </p>
                    <div className="rounded-md shadow-sm -space-y-px">
                        <div>
                            <label htmlFor="new-password" className="sr-only">新しいパスワード</label>
                            <input
                                id="new-password"
                                name="password"
                                type="password"
                                required
                                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-slate-300 dark:border-slate-600 placeholder-slate-500 text-slate-900 dark:text-white dark:bg-slate-700 rounded-t-md focus:outline-none focus:ring-sky-500 focus:border-sky-500 focus:z-10 sm:text-sm"
                                placeholder="新しいパスワード (6文字以上)"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                        <div>
                            <label htmlFor="confirm-password" className="sr-only">パスワード（確認）</label>
                            <input
                                id="confirm-password"
                                name="confirmPassword"
                                type="password"
                                required
                                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-slate-300 dark:border-slate-600 placeholder-slate-500 text-slate-900 dark:text-white dark:bg-slate-700 rounded-b-md focus:outline-none focus:ring-sky-500 focus:border-sky-500 focus:z-10 sm:text-sm"
                                placeholder="パスワードを再入力"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    {message && (
                        <p className={`text-sm text-center ${message.type === 'error' ? 'text-red-500' : 'text-green-500'}`}>
                            {message.text}
                        </p>
                    )}

                    <div>
                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading ? '更新中...' : 'パスワードを更新'}
                        </Button>
                    </div>
                </form>
            )}
        </div>
    </div>
  );
};

export default UpdatePasswordView;