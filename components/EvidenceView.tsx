import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../lib/supabase.ts';
import { type Application, type ExpenseFormData } from '../types.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import { Input } from './ui/Form.tsx';

// --- Types ---
interface EvidenceItem {
  id: string; // combination of app id and detail index
  applicationId: string;
  applicationTitle: string;
  applicantName: string;
  uploadDate: string;
  fileName: string;
  filePath: string;
}

// --- Helper Functions ---
const formatDate = (dateString: string) => new Date(dateString).toLocaleString('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

// --- Skeleton Loader ---
const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-md ${className}`} />
);

// --- Main View ---
const EvidenceView: React.FC<{ onViewApplication: (appId: string) => void }> = ({ onViewApplication }) => {
  const [evidenceList, setEvidenceList] = useState<EvidenceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchEvidence = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const { data: codeData, error: codeError } = await supabase
        .from('application_codes')
        .select('id')
        .eq('code', 'EXP')
        .single();
      if (codeError || !codeData) throw new Error('経費申請のコードが見つかりません。');
      
      const { data: applications, error: appError } = await (supabase
        .from('applications') as any)
        .select('id, form_data, created_at, applicant:users!applicant_id(name, email)')
        .eq('application_code_id', codeData.id)
        .order('created_at', { ascending: false });
      
      if (appError) throw appError;

      const flattenedEvidence: EvidenceItem[] = [];
      (applications as any[]).forEach((app: any) => {
        const formData = app.form_data as ExpenseFormData;
        if (formData && Array.isArray(formData.details)) {
          formData.details.forEach((detail, index) => {
            if (detail.attachment?.id && detail.attachment.file_name) {
              flattenedEvidence.push({
                id: `${app.id}-${index}`,
                applicationId: app.id,
                applicationTitle: formData.title || '無題の経費申請',
                applicantName: app.applicant?.name || app.applicant?.email || '不明',
                uploadDate: detail.application_date || app.created_at,
                fileName: detail.attachment.file_name,
                filePath: detail.attachment.id,
              });
            }
          });
        }
      });
      
      setEvidenceList(flattenedEvidence);
    } catch (err: any) {
      setError('エビデンスデータの読み込みに失敗しました: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvidence();
  }, [fetchEvidence]);

  const filteredEvidence = useMemo(() =>
    evidenceList.filter(item => {
      const term = searchTerm.toLowerCase();
      return item.fileName.toLowerCase().includes(term) ||
             item.applicationTitle.toLowerCase().includes(term) ||
             item.applicantName.toLowerCase().includes(term);
    }), [evidenceList, searchTerm]
  );
  
  const handlePreview = (filePath: string) => {
      const { data } = supabase.storage.from('doc').getPublicUrl(filePath);
      if (data.publicUrl) {
          window.open(data.publicUrl, '_blank');
      } else {
          alert('プレビュー用のURLを取得できませんでした。');
      }
  };

  const renderLoadingSkeleton = () => (
    <tbody>
      {Array.from({ length: 5 }).map((_, index) => (
        <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
          <td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td>
          <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
          <td className="px-6 py-4"><Skeleton className="h-4 w-48" /></td>
          <td className="px-6 py-4"><Skeleton className="h-4 w-40" /></td>
          <td className="px-6 py-4"><div className="flex justify-end items-center space-x-2"><Skeleton className="h-7 w-16" /><Skeleton className="h-7 w-16" /></div></td>
        </tr>
      ))}
    </tbody>
  );

  return (
    <Card>
      <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">エビデンス管理</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">経費申請に添付された証憑ファイルを横断的に検索・確認できます。</p>
        </div>
        <Input
          type="text"
          placeholder="ファイル名, 申請者, 件名で検索..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full sm:w-72"
        />
      </div>
      
      {error && <div className="p-6 text-center text-red-500">{error}</div>}

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
          <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
            <tr>
              <th scope="col" className="px-6 py-3">支払/アップロード日</th>
              <th scope="col" className="px-6 py-3">申請者</th>
              <th scope="col" className="px-6 py-3">関連申請</th>
              <th scope="col" className="px-6 py-3">ファイル名</th>
              <th scope="col" className="px-6 py-3 text-right">操作</th>
            </tr>
          </thead>
          {isLoading ? renderLoadingSkeleton() : (
            <tbody>
              {filteredEvidence.map(item => (
                <tr key={item.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                  <td className="px-6 py-4 whitespace-nowrap">{formatDate(item.uploadDate)}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{item.applicantName}</td>
                  <td className="px-6 py-4 max-w-xs truncate" title={item.applicationTitle}>{item.applicationTitle}</td>
                  <td className="px-6 py-4 max-w-xs truncate font-medium text-slate-800 dark:text-slate-200" title={item.fileName}>{item.fileName}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end items-center space-x-2">
                      <Button variant="secondary" size="sm" onClick={() => handlePreview(item.filePath)}>プレビュー</Button>
                      <Button variant="secondary" size="sm" onClick={() => onViewApplication(item.applicationId)}>申請詳細へ</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          )}
        </table>
        {!isLoading && filteredEvidence.length === 0 && (
          <div className="text-center p-8 text-slate-500">
            表示するエビデンスが見つかりません。
          </div>
        )}
      </div>
    </Card>
  );
};

export default EvidenceView;
