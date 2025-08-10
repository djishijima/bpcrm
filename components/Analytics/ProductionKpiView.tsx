// components/Analytics/ProductionKpiView.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase.ts';
import Card from '../ui/Card.tsx';
import KpiCard from '../ui/KpiCard.tsx';
import BarChart, { type BarChartDataPoint } from '../ui/BarChart.tsx';
import Skeleton from '../ui/Skeleton.tsx';
import { Input } from '../ui/Form.tsx';

const getInitialDateRange = () => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - 13); // Last 14 days
  return { start: startDate.toISOString().split('T')[0], end: endDate.toISOString().split('T')[0] };
};

type DailyData = {
  work_date: string;
  good_qty: number | null;
  scrap_qty: number | null;
  downtime_min: number | null;
};

const ProductionKpiView: React.FC = () => {
  const [dateRange, setDateRange] = useState(getInitialDateRange());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [dailyData, setDailyData] = useState<DailyData[]>([]);
  const [jobData, setJobData] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError('');
      try {
        const end = new Date(dateRange.end); end.setDate(end.getDate() + 1);
        
        const [dailyRes, jobRes] = await Promise.all([
          supabase.from('v_production_daily').select('*').gte('work_date', dateRange.start).lt('work_date', end.toISOString().split('T')[0]).order('work_date', { ascending: true }),
          supabase.from('v_job_progress').select('*').order('job_no', { ascending: false }).limit(20),
        ]);
        
        if (dailyRes.error) throw new Error(`日次データ取得エラー: ${dailyRes.error.message}`);
        if (jobRes.error) throw new Error(`ジョブデータ取得エラー: ${jobRes.error.message}`);
        
        setDailyData(dailyRes.data || []);
        setJobData(jobRes.data || []);
        
      } catch (err: any) {
        setError('データの読み込みに失敗しました。ビュー(v_production_daily, v_job_progress)が存在するか確認してください。 ' + err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [dateRange]);

  const { kpis, dailyChartData } = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayData = dailyData.filter(d => d.work_date === todayStr);
    
    const totalGoodQty = dailyData.reduce((sum, d) => sum + (d.good_qty || 0), 0);
    const uniqueDays = new Set(dailyData.map(d => d.work_date)).size;

    const kpis = {
      goodQty: todayData.reduce((sum, d) => sum + (d.good_qty || 0), 0),
      scrapQty: todayData.reduce((sum, d) => sum + (d.scrap_qty || 0), 0),
      downtimeMin: todayData.reduce((sum, d) => sum + (d.downtime_min || 0), 0),
      throughput: totalGoodQty / (uniqueDays || 1),
    };
    
    const aggregatedDaily = dailyData.reduce((acc: Record<string, { good_qty: number, scrap_qty: number }>, d: DailyData) => {
        const dateKey = d.work_date?.split('T')[0];
        if (!dateKey) return acc;
        if (!acc[dateKey]) {
            acc[dateKey] = { good_qty: 0, scrap_qty: 0 };
        }
        acc[dateKey].good_qty += (d.good_qty || 0);
        acc[dateKey].scrap_qty += (d.scrap_qty || 0);
        return acc;
    }, {});
    
    const dailyChartData: BarChartDataPoint[] = Object.entries(aggregatedDaily).map(([date, data]) => ({
      label: new Date(date).toLocaleDateString('ja-JP', { timeZone: 'UTC', month: '2-digit', day: '2-digit' }),
      value: data.good_qty,
      value2: data.scrap_qty
    }));

    return { kpis, dailyChartData };
  }, [dailyData]);

  return (
    <div className="space-y-6">
      <Card>
        <div className="p-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2"><label className="text-sm font-medium">期間</label><Input type="date" value={dateRange.start} onChange={e => setDateRange(p => ({...p, start: e.target.value}))} /><span className="text-slate-500">〜</span><Input type="date" value={dateRange.end} onChange={e => setDateRange(p => ({...p, end: e.target.value}))}/></div>
        </div>
      </Card>
      {error && <Card><p className="p-6 text-center text-red-500">{error}</p></Card>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard title="本日良品数" value={kpis.goodQty.toLocaleString()} description="本日生産された良品の合計数。日々の生産目標の達成度を示します。" isLoading={isLoading} />
        <KpiCard title="本日スクラップ数" value={kpis.scrapQty.toLocaleString()} description="本日発生した不良品の合計数。品質問題の早期発見に繋がります。" isLoading={isLoading} />
        <KpiCard title="本日停止時間" value={`${kpis.downtimeMin} 分`} description="本日発生した機械の停止時間。生産効率のロスを示します。" isLoading={isLoading} />
        <KpiCard title="平均スループット/日" value={`${kpis.throughput.toFixed(1)}`} description="期間中の1日あたり平均良品数。生産ラインの能力指標です。" isLoading={isLoading} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3"><BarChart data={dailyChartData} title="日次生産実績 (良品/不良)" /></Card>
        <Card className="lg:col-span-2">
          <div className="p-4 border-b"><h3 className="font-semibold">ジョブ別進捗</h3></div>
          <div className="overflow-y-auto max-h-96">
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 sticky top-0"><tr>{['ジョブ番号', '良品合計', '不良合計'].map(h => <th key={h} className="px-4 py-3 text-left">{h}</th>)}</tr></thead>
              <tbody>
                {isLoading ? Array.from({length:5}).map((_,i)=><tr key={i}><td colSpan={3} className="px-4 py-3"><Skeleton className="h-4 w-full"/></td></tr>):
                 jobData.map(item => (
                  <tr key={item.job_no || item.job_id} className="border-b dark:border-slate-700">
                    <td className="px-4 py-3 font-medium">{item.job_no || item.job_id}</td>
                    <td className="px-4 py-3">{item.total_good?.toLocaleString() || 0}</td>
                    <td className="px-4 py-3">{item.total_scrap?.toLocaleString() || 0}</td>
                  </tr>
                 ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ProductionKpiView;