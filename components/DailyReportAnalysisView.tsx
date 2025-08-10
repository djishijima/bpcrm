// components/DailyReportAnalysisView.tsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '../lib/supabase.ts';
import { categorizeActivities } from '../../services/geminiService.ts';
import { type User, type UserRole } from '../types.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import Card from './ui/Card.tsx';
import { Select, Input } from './ui/Form.tsx';

// --- Data Types ---
type DailyReport = { id: string; report_date: string; working_hours: number | null; user_id: string | null; };
type DailyActivity = { id: string; daily_report_id: string; start_time: string | null; end_time: string | null; customer_name: string | null; content: string | null; user_id: string; };
type ActivityWithCategory = { content: string; duration: number; category: string; customer_name: string | null; user_id: string; date: string; };

// --- Helper Functions & Components ---
const calculateDuration = (start: string | null, end: string | null): number => {
    if (!start || !end) return 0;
    try {
        const [startH, startM] = start.split(':').map(Number);
        const [endH, endM] = end.split(':').map(Number);
        if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) return 0;
        const startTime = new Date(0, 0, 0, startH, startM);
        const endTime = new Date(0, 0, 0, endH, endM);
        if (endTime < startTime) endTime.setDate(endTime.getDate() + 1);
        return (endTime.getTime() - startTime.getTime()) / (1000 * 60);
    } catch { return 0; }
};
const formatDuration = (minutes: number): string => {
    if (isNaN(minutes) || minutes < 0) return '0分';
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return h > 0 ? `${h}時間 ${m}分` : `${m}分`;
};
const getInitialDateRange = () => { const endDate = new Date(); const startDate = new Date(); startDate.setDate(endDate.getDate() - 29); return { start: startDate.toISOString().split('T')[0], end: endDate.toISOString().split('T')[0] }; };

const CustomerVisitTable: React.FC<{ data: { name: string; count: number; duration: number }[] }> = ({ data }) => {
    const maxDuration = Math.max(...data.map(d => d.duration), 0);
    return (<div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-slate-500 dark:text-slate-400"><th className="p-2">顧客名</th><th className="p-2">訪問回数</th><th className="p-2">合計時間</th></tr></thead><tbody>{data.length > 0 ? data.map(item => (<tr key={item.name} className="border-t border-slate-100 dark:border-slate-700"><td className="p-2 font-medium">{item.name}</td><td className="p-2">{item.count} 回</td><td className="p-2"><div className="flex items-center gap-2"><span>{formatDuration(item.duration)}</span><div className="w-20 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden"><div className="h-full bg-sky-500" style={{ width: `${(item.duration / maxDuration) * 100}%` }}></div></div></div></td></tr>)) : (<tr><td colSpan={3} className="text-center p-6 text-slate-500">訪問記録はありません。</td></tr>)}</tbody></table></div>);
};
const DailyTrendChart: React.FC<{ data: { date: string, duration: number }[] }> = ({ data }) => {
    const maxDuration = Math.max(...data.map(d => d.duration), 60); // min 1 hour
    return (<div className="h-64 flex items-end gap-2 pr-4">{data.map(item => (<div key={item.date} className="flex-1 group relative"><div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-max bg-slate-800 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">{new Date(item.date).toLocaleDateString('ja-JP', { month: '2-digit', day: '2-digit' })}<br />{formatDuration(item.duration)}</div><div className="w-full bg-sky-500 rounded-t-md hover:bg-sky-400 transition-colors" style={{ height: `${(item.duration / maxDuration) * 100}%` }}></div></div>))}<div className="absolute bottom-0 left-0 right-0 h-full flex flex-col justify-between text-xs text-slate-500 -z-0">{[...Array(5)].map((_, i, arr) => (<div key={i} className="flex items-center gap-2"><span className="w-10 text-right">{formatDuration(maxDuration * (1 - i / (arr.length-1)))}</span><div className="flex-1 border-b border-dashed border-slate-200 dark:border-slate-700"></div></div>))}</div></div>);
};

// --- Main Component ---
interface DailyReportAnalysisViewProps {
  currentUser: SupabaseUser;
  userRole: UserRole | null;
}

const DailyReportAnalysisView: React.FC<DailyReportAnalysisViewProps> = ({ currentUser, userRole }) => {
    const [users, setUsers] = useState<User[]>([]);
    const [allReports, setAllReports] = useState<DailyReport[]>([]);
    const [allCategorizedActivities, setAllCategorizedActivities] = useState<ActivityWithCategory[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [error, setError] = useState('');
    const [selectedUserId, setSelectedUserId] = useState(userRole === 'admin' ? 'all' : currentUser.id);
    const [dateRange, setDateRange] = useState(getInitialDateRange());
    
    useEffect(() => { if (userRole === 'admin') return; setSelectedUserId(currentUser.id); }, [currentUser.id, userRole]);
    useEffect(() => { const fetchUsers = async () => { if(userRole !== 'admin') return; const { data } = await (supabase.from('users') as any).select('id, name, email'); setUsers(data as User[] || []); }; fetchUsers(); }, [userRole]);

    const fetchData = useCallback(async () => {
        setIsLoading(true); setError('');
        const end = new Date(dateRange.end); end.setDate(end.getDate() + 1);
        const endDateISO = end.toISOString();

        try {
            const { data, error: reportError } = await (supabase.from('daily_reports') as any).select('id, report_date, working_hours, user_id').gte('report_date', dateRange.start).lt('report_date', endDateISO);
            if (reportError) throw reportError;
            const reportData = data as DailyReport[];
            
            if (!reportData || reportData.length === 0) { setAllReports([]); setAllCategorizedActivities([]); setIsLoading(false); return; }
            setAllReports(reportData);

            const reportIds = reportData.map(r => r.id);
            let allActivities: DailyActivity[] = [];
            for (let i = 0; i < reportIds.length; i += 500) {
                const { data: activityData, error: activityError } = await (supabase.from('daily_report_activities') as any).select('id, daily_report_id, start_time, end_time, customer_name, content, user_id').in('daily_report_id', reportIds.slice(i, i + 500));
                if (activityError) throw activityError;
                if (activityData) allActivities.push(...(activityData as DailyActivity[]));
            }

            const reportIdToMeta = new Map(reportData.map(r => [r.id, { date: r.report_date.split('T')[0], user_id: r.user_id }]));
            const activitiesWithDuration = allActivities.map(act => ({ ...act, duration: calculateDuration(act.start_time, act.end_time) })).filter(act => act.content && act.duration > 0);

            setIsAnalyzing(true);
            const uniqueContents = [...new Set(activitiesWithDuration.map(act => act.content!))];
            const categorized = uniqueContents.length > 0 ? await categorizeActivities(uniqueContents) : [];
            const categoryMap = new Map(categorized.map(c => [c.activity, c.category]));
            
            setAllCategorizedActivities(activitiesWithDuration.map(act => {
                const meta = reportIdToMeta.get(act.daily_report_id);
                return {
                    content: act.content!,
                    duration: act.duration,
                    category: categoryMap.get(act.content!) || 'その他',
                    customer_name: act.customer_name,
                    user_id: act.user_id,
                    date: meta?.date || '',
                };
            }));

        } catch (err: any) { setError('データの読み込みに失敗しました: ' + err.message); } 
        finally { setIsLoading(false); setIsAnalyzing(false); }
    }, [dateRange]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const activities = useMemo(() => {
        return selectedUserId === 'all'
            ? allCategorizedActivities
            : allCategorizedActivities.filter((act) => act.user_id === selectedUserId);
    }, [selectedUserId, allCategorizedActivities]);

    const { customerBreakdown, dailyTrends } = useMemo(() => {
        const custBreakdown = activities.filter((act) => act.customer_name).reduce((acc: Record<string, { count: number, duration: number }>, act: ActivityWithCategory) => { if (!act.customer_name) return acc; if (!acc[act.customer_name]) acc[act.customer_name] = { count: 0, duration: 0 }; acc[act.customer_name].count++; acc[act.customer_name].duration += act.duration; return acc; }, {});
        const trendMap = activities.reduce((acc, act: ActivityWithCategory) => { if(act.date) acc.set(act.date, (acc.get(act.date) || 0) + act.duration); return acc; }, new Map<string, number>());
        return {
            customerBreakdown: Object.entries(custBreakdown).map(([name, data]) => ({ name, ...data })).sort((a,b) => b.duration - a.duration),
            dailyTrends: Array.from(trendMap.entries()).map(([date, duration]) => ({ date, duration })).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        };
    }, [activities]);

    return (
        <div className="space-y-6">
            <Card>
                <div className="p-4">
                    <div className="flex flex-wrap items-center gap-4">
                        {userRole === 'admin' && (
                            <div className="flex items-center gap-2">
                                <label htmlFor="user-select-analysis" className="text-sm font-medium text-slate-700 dark:text-slate-300 shrink-0">ユーザー</label>
                                <Select id="user-select-analysis" value={selectedUserId} onChange={e => setSelectedUserId(e.target.value)}>
                                    <option value="all">全ユーザー</option>
                                    {users.map(u => <option key={u.id} value={u.id}>{u.name || u.email}</option>)}
                                </Select>
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                            <label htmlFor="start-date-analysis" className="text-sm font-medium text-slate-700 dark:text-slate-300 shrink-0">期間</label>
                            <Input id="start-date-analysis" type="date" value={dateRange.start} onChange={e => setDateRange(p => ({...p, start: e.target.value}))} />
                            <span className="text-slate-500">〜</span>
                            <Input type="date" value={dateRange.end} onChange={e => setDateRange(p => ({...p, end: e.target.value}))} aria-label="終了日" />
                        </div>
                    </div>
                </div>
            </Card>
            
            {(isLoading || isAnalyzing) && <Card><div className="p-6 text-center"><div className="inline-block animate-spin h-8 w-8 border-4 border-sky-500 rounded-full border-t-transparent mb-4" /><p>{isLoading ? 'データを読み込み中...' : 'AIによる分析中...'}</p></div></Card>}
            {error && <Card><p className="p-6 text-center text-red-500">{error}</p></Card>}
            
            {!isLoading && !isAnalyzing && !error && (
                <>
                    <Card><div className="p-4 border-b"><h3 className="font-semibold">顧客訪問ランキング</h3></div><div className="p-4"><CustomerVisitTable data={customerBreakdown} /></div></Card>

                    <Card>
                        <div className="p-4 border-b"><h3 className="font-semibold">日次活動トレンド</h3></div>
                        <div className="p-6 relative"><DailyTrendChart data={dailyTrends} /></div>
                    </Card>
                </>
            )}
        </div>
    );
};

export default DailyReportAnalysisView;