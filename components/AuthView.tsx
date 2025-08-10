import React, { useState } from 'react';
import { supabase } from '../lib/supabase.ts';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { Input } from './ui/Form.tsx';

const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 48 48" {...props}>
        <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12s5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
        <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
        <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.222,0-9.655-3.397-11.303-8H6.306C9.656,39.663,16.318,44,24,44z" />
        <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571l6.19,5.238C39.999,34.697,44,29.836,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
    </svg>
);

const ResetPasswordModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handlePasswordReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        setError('');
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin, // Redirect to the app's root
        });
        if (resetError) {
            setError('エラー: ' + resetError.message);
        } else {
            setMessage('パスワードリセット用のメールを送信しました。メールボックスを確認してください。');
        }
        setLoading(false);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="パスワードをリセット"
            footer={
                <div className="flex gap-2">
                    <Button variant="secondary" onClick={onClose}>閉じる</Button>
                    <Button type="submit" form="reset-form" disabled={loading}>
                        {loading ? '送信中...' : 'リセットメールを送信'}
                    </Button>
                </div>
            }
        >
            <form id="reset-form" onSubmit={handlePasswordReset} className="space-y-4">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                    アカウントに登録されているメールアドレスを入力してください。パスワードを再設定するためのリンクをお送りします。
                </p>
                <div>
                    <label htmlFor="reset-email" className="sr-only">メールアドレス</label>
                    <Input
                        id="reset-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        placeholder="メールアドレス"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>
                {message && <p className="text-sm text-green-600 dark:text-green-400">{message}</p>}
                {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            </form>
        </Modal>
    );
};

const AuthView: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [isResetModalOpen, setIsResetModalOpen] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage('');
        setLoading(true);
        
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });

        if (error) {
            setMessage('ログインに失敗しました。メールアドレスとパスワードを確認してください。');
            setLoading(false);
            return;
        }

        // If 'remember me' is unchecked, we sign out to clear the persisted session (localStorage),
        // then immediately set the session for the current instance only.
        // This makes the session last only until the browser tab is closed.
        if (data.session && !rememberMe) {
            const { session } = data;
            await supabase.auth.signOut();
            const { error: setSessionError } = await supabase.auth.setSession({
                access_token: session.access_token,
                refresh_token: session.refresh_token,
            });
            if (setSessionError) {
                setMessage('セッションの設定に失敗しました。');
                setLoading(false);
            }
        }
        // Don't setLoading(false) on success, as onAuthStateChange will trigger a re-render of App.tsx
    };

    const handleGoogleLogin = async () => {
        setMessage('');
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
        });
        if (error) setMessage(error.message);
    };
    
    return (
        <>
            <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-900">
                <div className="w-full max-w-md p-8 space-y-8 bg-white dark:bg-slate-800 rounded-xl shadow-lg">
                    <div>
                        <h2 className="text-center text-3xl font-extrabold text-slate-900 dark:text-white">
                            文唱堂印刷 DX支援
                        </h2>
                        <p className="mt-2 text-center text-sm text-slate-600 dark:text-slate-400">
                            アカウントにログイン
                        </p>
                    </div>
                    <form className="mt-8 space-y-6" onSubmit={handleLogin}>
                        <div className="rounded-md shadow-sm">
                            <div>
                                <label htmlFor="email-address" className="sr-only">メールアドレス</label>
                                <input
                                    id="email-address"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    className="appearance-none rounded-none relative block w-full px-3 py-2 border border-slate-300 dark:border-slate-600 placeholder-slate-500 text-slate-900 dark:text-white dark:bg-slate-700 rounded-t-md focus:outline-none focus:ring-sky-500 focus:border-sky-500 focus:z-10 sm:text-sm"
                                    placeholder="メールアドレス"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>
                            <div className="-mt-px">
                                <label htmlFor="password" className="sr-only">パスワード</label>
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    className="appearance-none rounded-none relative block w-full px-3 py-2 border border-slate-300 dark:border-slate-600 placeholder-slate-500 text-slate-900 dark:text-white dark:bg-slate-700 rounded-b-md focus:outline-none focus:ring-sky-500 focus:border-sky-500 focus:z-10 sm:text-sm"
                                    placeholder="パスワード"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between">
                             <div className="flex items-center">
                                <input
                                    id="remember-me"
                                    name="remember-me"
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="h-4 w-4 text-sky-600 focus:ring-sky-500 border-slate-300 dark:border-slate-600 rounded"
                                />
                                <label htmlFor="remember-me" className="ml-2 block text-sm text-slate-900 dark:text-slate-300">
                                    ブラウザに記憶する
                                </label>
                            </div>
                            <div className="text-sm">
                                <button
                                    type="button"
                                    onClick={() => setIsResetModalOpen(true)}
                                    className="font-medium text-sky-600 hover:text-sky-500 dark:text-sky-400 dark:hover:text-sky-300"
                                >
                                    パスワードをお忘れですか？
                                </button>
                            </div>
                        </div>

                        {message && <p className="text-sm text-center text-red-500">{message}</p>}

                        <div className="space-y-3">
                            <Button type="submit" className="w-full" disabled={loading}>
                                {loading ? '読み込み中...' : 'ログイン'}
                            </Button>
                        </div>
                    </form>

                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-slate-300 dark:border-slate-600" />
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="px-2 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400">または</span>
                        </div>
                    </div>

                    <div>
                         <Button variant="secondary" onClick={handleGoogleLogin} className="w-full">
                            <GoogleIcon className="w-5 h-5 mr-2" />
                            Googleでログイン
                        </Button>
                    </div>
                </div>
            </div>
            <ResetPasswordModal isOpen={isResetModalOpen} onClose={() => setIsResetModalOpen(false)} />
        </>
    );
};

export default AuthView;