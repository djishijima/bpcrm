// components/DashboardView.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase.ts';
import { type Application, APPLICATION_STATUS_MAP, type SalesOrder, type PurchaseOrder, type PrintJob } from '../types.ts';
import { type User as SupabaseUser } from '@supabase/auth-js';
import Card from './ui/Card.tsx';
import Badge from './ui/Badge.tsx';
import KpiCard from './ui/KpiCard.tsx';
import Skeleton from './ui/Skeleton.tsx';
import { generateKpiSummary } from '../services/geminiService.ts';

// --- Types ---
type PendingApplication = Pick<Application, 'id' | 'form_data'> & {
  applicant: { name: string | null } | null;
};

interface DashboardViewProps {
  currentUser: SupabaseUser;
}

// --- Helper Components ---
const getApplicationTitle = (formData: any): string => {
    if (formData && typeof formData === 'object' && 'title' in formData && typeof (formData as {title: unknown}).title === 'string') {
        return (formData as {title: string}).title;
    }
    return '無題の申請';
};

const DashboardView: React.FC<DashboardViewProps> = ({ currentUser }) => {
    const [erpKpis, setErpKpis] = useState({ sales: 0, purchases: 0, wip: 0 });
    const [pendingApplications, setPendingApplications] = useState<PendingApplication[]>([]);
    const [aiSummary, setAiSummary] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            setIsAiLoading(true);
            setError(null);
            try {
                // Fetch all data in parallel, using views for sales and purchases for robustness
                const [salesRes, purchaseRes, wipRes, pendingAppsRes] = await Promise.all([
                    supabase.from('v_sales_monthly').select('total_amount').order('month', { ascending: false }).limit(1),
                    supabase.from('v_purchase_monthly').select('total_amount').order('month', { ascending: false }).limit(1),
                    (supabase.from('print_jobs') as any).select('id', { count: 'exact' }).in('status', ['in_production', 'pending']),
                    (supabase.from('applications') as any).select('id, form_data, applicant:users!applicant_id(name)').eq('status', 'pending_approval').order('submitted_at', { ascending: false }).limit(5)
                ]);

                if (salesRes.error) throw new Error(`販売KPIデータ取得エラー: ${salesRes.error.message}`);
                if (purchaseRes.error) throw new Error(`購買KPIデータ取得エラー: ${purchaseRes.error.message}`);
                if (wipRes.error) throw new Error(`仕掛中ジョブデータ取得エラー: ${wipRes.error.message}`);
                if (pendingAppsRes.error) throw new Error(`承認待ちデータ取得エラー: ${pendingAppsRes.error.message}`);
                
                const kpis = {
                    sales: salesRes.data?.[0]?.total_amount || 0,
                    purchases: purchaseRes.data?.[0]?.total_amount || 0,
                    wip: wipRes.count || 0,
                };
                setErpKpis(kpis);
                setPendingApplications((pendingAppsRes.data as PendingApplication[]) ?? []);
                
                // Generate AI summary after fetching data
                generateKpiSummary("当月KPI", kpis).then(setAiSummary).finally(() => setIsAiLoading(false));

            } catch (err: any) {
                setError('KPIデータの取得に失敗しました。関連するビュー(v_sales_monthly, v_purchase_monthly)が存在するか確認してください。 ' + err.message);
                setIsAiLoading(false);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, []);
    
    if (error) {
        return <Card className="p-6"><p className="text-center text-red-500">{error}</p></Card>;
    }

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <KpiCard title="当月受注額" value={`¥${erpKpis.sales.toLocaleString()}`} description="当月の売上目標達成に向けた主要指標です。" isLoading={isLoading} />
                <KpiCard title="当月発注額" value={`¥${erpKpis.purchases.toLocaleString()}`} description="当月の仕入・外注コストの実績です。予算との比較にご活用ください。" isLoading={isLoading} />
                <KpiCard title="仕掛中ジョブ" value={`${erpKpis.wip}件`} description="現在進行中の生産ジョブ数です。生産能力の把握に役立ちます。" isLoading={isLoading} />
            </div>

            <Card>
                <div className="p-5 border-b border-slate-200 dark:border-slate-700"><h3 className="text-lg font-semibold">AIによる業務フォーカス</h3></div>
                <div className="p-6">
                    {isAiLoading ? (
                         <div className="space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-4/6" /></div>
                    ) : (
                        <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">{aiSummary}</div>
                    )}
                </div>
            </Card>

            <Card className="overflow-hidden">
                <div className="p-5 border-b border-slate-200 dark:border-slate-700"><h3 className="text-lg font-semibold">あなたの承認待ち</h3></div>
                <div className="p-2">
                     {isLoading ? (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-700">{Array.from({ length: 3 }).map((_, i) => (<li key={i} className="p-3 flex justify-between items-center"><div><Skeleton className="h-5 w-48 mb-2" /><Skeleton className="h-4 w-28" /></div><Skeleton className="h-5 w-20 rounded-full" /></li>))}</ul>
                     ) : pendingApplications.length > 0 ? (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-700">{pendingApplications.map((app: PendingApplication) => (<li key={app.id} className="p-3 flex justify-between items-center"><div><p className="font-medium">{getApplicationTitle(app.form_data)}</p><p className="text-sm text-slate-500 dark:text-slate-400">申請者: {app.applicant?.name || '不明'}</p></div><Badge status={APPLICATION_STATUS_MAP.pending_approval} /></li>))}</ul>
                    ) : (<p className="text-center p-6 text-slate-500">承認待ちの稟議はありません。</p>)}
                </div>
            </Card>
        </div>
    );
};

export default DashboardView;