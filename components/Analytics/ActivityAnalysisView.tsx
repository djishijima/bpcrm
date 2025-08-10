// components/Analytics/ActivityAnalysisView.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase.ts';
import { type User, type UserRole } from '../../types.ts';
import type { User as SupabaseUser } from '@supabase/auth-js';
import Card from '../ui/Card.tsx';
import KpiCard from '../ui/KpiCard.tsx';
import BarChart, { type BarChartDataPoint } from '../ui/BarChart.tsx';
import PieChart, { type PieChartDataPoint } from '../ui/PieChart.tsx';
import { Select, Input } from '../ui/Form.tsx';
import Skeleton from '../ui/Skeleton.tsx';

const CHART_COLORS = ['#38bdf8', '#34d399', '#f59e0b', '#a78bfa', '#f472b6', '#60a5fa', '#818cf8'];

interface ActivityAnalysisViewProps {
  currentUser: SupabaseUser;
  userRole: UserRole | null;
}

const getInitialDateRange = () => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - 29);
  return { start: startDate.toISOString().split('T')[0], end: endDate.toISOString().split('T')[0] };
};

type CustomerAggregation = { activity_cnt: number; activity_minutes: number; activity_value_yen: number; };

const ActivityAnalysisView: React.FC<ActivityAnalysisViewProps> = ({ currentUser, userRole }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [dateRange, setDateRange] = useState(getInitialDateRange());

  const [dailyData, setDailyData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [customerData, setCustomerData] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError('');
      try {
        const end = new Date(dateRange.end);
        end.setDate(end.getDate() + 1);
        
        const dailyQuery = supabase.from('v_activity_daily').select('*')
            .gte('report_date', dateRange.start)
            .lt('report_date', end.toISOString().split('T')[0]);

        const [dailyRes, categoryRes, customerRes] = await Promise.all([
          dailyQuery,
          supabase.from('v_activity_by_category').select('*'), // Unfiltered, as old schema has no date/user
          supabase.from('v_activity_by_customer').select('*'), // Unfiltered
        ]);

        if (dailyRes.error) throw new Error(`日次データ取得エラー: ${dailyRes.error.message}`);
        if (categoryRes.error) throw new Error(`カテゴリデータ取得エラー: ${categoryRes.error.message}`);
        if (customerRes.error) throw new Error(`顧客データ取得エラー: ${customerRes.error.message}`);

        setDailyData(dailyRes.data || []);
        setCategoryData(categoryRes.data || []);
        setCustomerData(customerRes.data || []);

      } catch (err: any) {
        setError('データの読み込みに失敗しました。ビュー(v_activity_daily, v_activity_by_category, v_activity_by_customer)が存在するか確認してください。 ' + err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [dateRange]);

  const { kpis, dailyChartData, categoryChartData, customerTableData } = useMemo(() => {
    const totalMinutes = dailyData.reduce((sum, d) => sum + (Number(d.activity_minutes) || 0), 0);
    const kpis = {
      totalActivities: dailyData.reduce((sum, d) => sum + (Number(d.activity_cnt) || 0), 0),
      totalHours: (totalMinutes / 60).toFixed(1),
      totalValue: dailyData.reduce((sum, d) => sum + (Number(d.activity_value_yen) || 0), 0)
    };
    
    const dailyAggregated = dailyData.reduce((acc: Record<string, number>, d: any) => {
        if (d.report_date) {
            const dateKey = d.report_date.split('T')[0];
            acc[dateKey] = (acc[dateKey] || 0) + (Number(d.activity_minutes) || 0);
        }
        return acc;
    }, {});
    
    const dailyChartData: BarChartDataPoint[] = Object.entries(dailyAggregated)
      .map(([date, minutes]) => ({ 
          label: new Date(date).toLocaleDateString('ja-JP', { timeZone: 'UTC', month: '2-digit', day: '2-digit' }), 
          value: Math.round((Number(minutes) || 0) / 60 * 10) / 10
      }))
      .sort((a,b) => a.label.localeCompare(b.label));

    const categoryAggregated = categoryData.reduce((acc: Record<string, number>, d: any) => {
        if (!d.activity_category) return acc;
        acc[d.activity_category] = (acc[d.activity_category] || 0) + (Number(d.activity_minutes) || 0);
        return acc;
    }, {});
    
    const categoryChartData: PieChartDataPoint[] = Object.entries(categoryAggregated)
        .map(([label, value], i) => ({ label, value: value as number, color: CHART_COLORS[i % CHART_COLORS.length] }))
        .sort((a,b) => b.value - a.value);
    
    // Assuming customer names need to be fetched separately if not in the view
    // For now, let's assume they might be missing. The new view joins them.
    const customerTableData = customerData.map(d => ({
        customer_name: d.customer_name || `ID: ${d.customer_id.substring(0, 8)}`,
        activity_cnt: d.activity_cnt,
        activity_minutes: d.activity_minutes,
        activity_value_yen: d.activity_value_yen
    })).sort((a, b) => (Number(b.activity_minutes) || 0) - (Number(a.activity_minutes) || 0));


    return { kpis, dailyChartData, categoryChartData, customerTableData };
  }, [dailyData, categoryData, customerData]);
  

  return (
    <div className="space-y-6">
      <Card>
        <div className="p-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">期間</label>
            <Input type="date" value={dateRange.start} onChange={e => setDateRange(p => ({...p, start: e.target.value}))} />
            <span className="text-slate-500">〜</span>
            <Input type="date" value={dateRange.end} onChange={e => setDateRange(p => ({...p, end: e.target.value}))}/>
          </div>
        </div>
      </Card>

      {error && <Card><p className="p-6 text-center text-red-500">{error}</p></Card>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <KpiCard title="総活動件数" value={kpis.totalActivities.toLocaleString()} description="選択期間内の営業やサポート活動の総回数です。" isLoading={isLoading} />
        <KpiCard title="総活動時間" value={`${kpis.totalHours} 時間`} description="選択期間内の活動に費やされた総時間。生産性の指標となります。" isLoading={isLoading} />
        <KpiCard title="推定商談金額" value={`¥${kpis.totalValue.toLocaleString()}`} description="活動に紐づく商談の価値合計。将来の売上予測に繋がります。" isLoading={isLoading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card><BarChart data={dailyChartData} title="日次活動時間 (時間)" /></Card>
        <Card><PieChart data={categoryChartData} title="カテゴリ別活動時間 (全期間)" /></Card>
      </div>

      <Card>
        <div className="p-4 border-b"><h3 className="font-semibold">顧客別 活動ランキング (全期間)</h3></div>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-sm">
            <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 sticky top-0"><tr>{['顧客名', '活動件数', '合計時間', '推定商談金額'].map(h => <th key={h} className="px-6 py-3 text-left">{h}</th>)}</tr></thead>
            <tbody>
              {isLoading ? Array.from({length: 5}).map((_, i) => <tr key={i}><td colSpan={4} className="px-6 py-4"><Skeleton className="h-4 w-full" /></td></tr>) : 
               customerTableData.map(item => (
                <tr key={item.customer_name} className="border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                  <td className="px-6 py-4 font-medium">{item.customer_name}</td>
                  <td className="px-6 py-4">{item.activity_cnt} 件</td>
                  <td className="px-6 py-4">{Math.round((Number(item.activity_minutes) || 0) / 60 * 10) / 10} 時間</td>
                  <td className="px-6 py-4">¥{item.activity_value_yen.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default ActivityAnalysisView;