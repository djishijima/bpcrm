import React, { useState, useCallback, useEffect } from 'react';
import { supabase } from '../lib/supabase.ts';
import { useCrud } from '../hooks/useCrud.ts';
import { type NotificationSetting } from '../types.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { Input, Textarea } from './ui/Form.tsx';
import ToggleSwitch from './ui/ToggleSwitch.tsx';

const NotificationSettingsView: React.FC = () => {
  const { items: settings, isLoading, error, fetchItems } = useCrud(
    'notification_templates',
    'id',
    (item: NotificationSetting) => true, // No search functionality needed for this view
    { column: 'trigger_event', ascending: true }
  );
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [currentSetting, setCurrentSetting] = useState<NotificationSetting | null>(null);
  const [formState, setFormState] = useState({ subject_template: '', body_template: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        setCurrentUserEmail(user?.email || null);
    };
    fetchUser();
  }, []);

  const handleEditClick = (setting: NotificationSetting) => {
    setCurrentSetting(setting);
    setFormState({ subject_template: setting.subject_template || '', body_template: setting.body_template || '' });
    setIsEditModalOpen(true);
  };

  const handleTestClick = (setting: NotificationSetting) => {
    setCurrentSetting(setting);
    setIsTestModalOpen(true);
  };
  
  const handleToggle = useCallback(async (setting: NotificationSetting) => {
    const { error } = await (supabase
      .from('notification_templates') as any)
      .update({ is_enabled: !setting.is_enabled })
      .eq('id', setting.id);

    if (error) {
      alert('更新に失敗しました: ' + error.message);
    }
  }, []);
  
  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormState(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSetting) return;

    setIsSubmitting(true);
    setMessage(null);
    
    const { error } = await (supabase
        .from('notification_templates') as any)
        .update({
            subject_template: formState.subject_template,
            body_template: formState.body_template,
        })
        .eq('id', currentSetting.id);
    
    setIsSubmitting(false);
    
    if (error) {
        setMessage({type: 'error', text: '更新に失敗しました。'});
    } else {
        setMessage({type: 'success', text: '正常に更新されました。'});
        if (fetchItems) {
            fetchItems();
        }
        setTimeout(() => {
          setIsEditModalOpen(false);
          setMessage(null);
        }, 1500);
    }
  };

  const replacePlaceholders = (template: string) => {
    return template
        .replace(/{{applicant_name}}/g, '[サンプル申請者名]')
        .replace(/{{application_title}}/g, '[サンプル申請件名]')
        .replace(/{{application_url}}/g, window.location.href)
        .replace(/{{approver_name}}/g, '[サンプル承認者名]');
  };

  const handleSendTest = () => {
    if (!currentSetting || !currentUserEmail) {
        alert("テストメールの送信準備ができていません。");
        return;
    }
    const subject = replacePlaceholders(currentSetting.subject_template);
    const body = replacePlaceholders(currentSetting.body_template);
    const mailtoLink = `mailto:${currentUserEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoLink;
    setIsTestModalOpen(false);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setCurrentSetting(null);
    setMessage(null);
  };

  const closeTestModal = () => {
    setIsTestModalOpen(false);
    setCurrentSetting(null);
  };

  return (
    <>
      <Card>
        <div className="p-5 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">通知設定</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            各アクションが発生した際のメール通知の有効化と、メール文面の編集を行います。
          </p>
        </div>
        
        {isLoading && <div className="p-6 text-center text-slate-500 dark:text-slate-400">読み込み中...</div>}
        {error && <div className="p-6 text-center text-red-500">{error}</div>}

        <ul className="divide-y divide-slate-200 dark:divide-slate-700">
          {!isLoading && settings.map((setting: NotificationSetting) => (
            <li key={setting.id} className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">{setting.description}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">トリガー: <code className="text-xs bg-slate-100 dark:bg-slate-700 p-1 rounded-md">{setting.trigger_event}</code></p>
              </div>
              <div className="flex items-center gap-4 w-full sm:w-auto flex-shrink-0">
                <ToggleSwitch
                  enabled={setting.is_enabled}
                  onChange={() => handleToggle(setting as any)}
                />
                <Button variant="secondary" size="sm" onClick={() => handleTestClick(setting as any)} className="w-full sm:w-auto">
                  テスト送信
                </Button>
                <Button variant="secondary" size="sm" onClick={() => handleEditClick(setting as any)} className="w-full sm:w-auto">
                  文面を編集
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Modal isOpen={isEditModalOpen} onClose={closeEditModal} title={`「${currentSetting?.description}」の文面編集`} footer={(
        <div className="flex items-center justify-between w-full">
            {message && <p className={`text-sm ${message.type === 'success' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{message.text}</p>}
            <div className="flex gap-2 ml-auto">
                <Button variant="secondary" onClick={closeEditModal} disabled={isSubmitting}>キャンセル</Button>
                <Button type="submit" form="notification-form" disabled={isSubmitting}>
                  {isSubmitting ? '保存中...' : '保存する'}
                </Button>
            </div>
        </div>
      )}>
        {currentSetting && (
          <form id="notification-form" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="subject_template" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">件名テンプレート</label>
              <Input
                id="subject_template"
                name="subject_template"
                value={formState.subject_template}
                onChange={handleFormChange}
              />
            </div>
            <div>
              <label htmlFor="body_template" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">本文テンプレート</label>
              <Textarea
                id="body_template"
                name="body_template"
                rows={10}
                value={formState.body_template}
                onChange={handleFormChange}
              />
            </div>
            <div className="p-3 bg-slate-100 dark:bg-slate-900/50 rounded-md">
                <h4 className="text-sm font-semibold mb-2 text-slate-800 dark:text-slate-200">利用可能な変数</h4>
                <p className="text-xs text-slate-600 dark:text-slate-400">以下の変数を本文に含めると、実際の値に置き換えられます。</p>
                <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc list-inside">
                    <li><code className="bg-slate-200 dark:bg-slate-700 p-1 rounded-md">{'{{applicant_name}}'}</code>: 申請者の名前</li>
                    <li><code className="bg-slate-200 dark:bg-slate-700 p-1 rounded-md">{'{{application_title}}'}</code>: 申請の件名</li>
                    <li><code className="bg-slate-200 dark:bg-slate-700 p-1 rounded-md">{'{{application_url}}'}</code>: 申請詳細へのリンク</li>
                    <li><code className="bg-slate-200 dark:bg-slate-700 p-1 rounded-md">{'{{approver_name}}'}</code>: 承認/却下した人の名前</li>
                </ul>
            </div>
          </form>
        )}
      </Modal>

      <Modal isOpen={isTestModalOpen} onClose={closeTestModal} title="テストメールの送信" footer={(
        <div className="flex gap-2">
            <Button variant="secondary" onClick={closeTestModal}>キャンセル</Button>
            <Button onClick={handleSendTest}>メーラーで開く</Button>
        </div>
      )}>
        {currentSetting && (
            <div className="space-y-4 text-sm">
                <p>以下の内容で、あなた宛（{currentUserEmail || '...'}）のテストメールを作成します。</p>
                <div className="p-3 bg-slate-100 dark:bg-slate-900/50 rounded-md">
                    <p className="font-semibold">件名:</p>
                    <p className="mt-1">{replacePlaceholders(currentSetting.subject_template)}</p>
                </div>
                 <div className="p-3 bg-slate-100 dark:bg-slate-900/50 rounded-md max-h-64 overflow-y-auto">
                    <p className="font-semibold">本文:</p>
                    <p className="mt-1 whitespace-pre-wrap">{replacePlaceholders(currentSetting.body_template)}</p>
                </div>
            </div>
        )}
      </Modal>
    </>
  );
};

export default NotificationSettingsView;