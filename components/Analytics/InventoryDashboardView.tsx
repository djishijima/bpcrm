// components/Analytics/InventoryDashboardView.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase.ts';
import Card from '../ui/Card.tsx';
import KpiCard from '../ui/KpiCard.tsx';
import BarChart, { type BarChartDataPoint } from '../ui/BarChart.tsx';
import Skeleton from '../ui/Skeleton.tsx';
import { Input } from '../ui/Form.tsx';

const InventoryDashboardView: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [onhandData, setOnhandData] = useState<any[]>([]);
  // Assuming these views from prompt 1 exist
  const [movementsData, setMovementsData] = useState<any[]>([]); 
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError('');
      try {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
        const startDate = thirtyDaysAgo.toISOString().split('T')[0];
        
        const [onhandRes, movementsRes] = await Promise.all([
          supabase.from('v_inventory_onhand').select('*'),
          supabase.from('v_inventory_movements_daily').select('*').gte('report_date', startDate).order('report_date', { ascending: true })
        ]);
        
        if (onhandRes.error) throw new Error(`在庫データ取得エラー: ${onhandRes.error.message}`);
        if (movementsRes.error) throw new Error(`在庫移動データ取得エラー: ${movementsRes.error.message}`);

        setOnhandData(onhandRes.data || []);
        setMovementsData(movementsRes.data || []);
        
      } catch (err: any) {
        setError('データの読み込みに失敗しました。ビュー(v_inventory_onhand, v_inventory_movements_daily)が存在するか確認してください。 ' + err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const { kpis, movementChartData, filteredOnhandData } = useMemo(() => {
    const kpis = {
      totalValue: onhandData.reduce((sum, d) => sum + (d.stock_value || 0), 0),
      skuCount: new Set(onhandData.map(d => d.item_id)).size,
      locationCount: new Set(onhandData.map(d => d.location_id)).size,
    };
    
    // Aggregate movements by day
    const dailyMovements = movementsData.reduce((acc: Record<string, number>, mov: any) => {
        const dateKey = mov.report_date;
        if(dateKey) {
          acc[dateKey] = (acc[dateKey] || 0) + (mov.net_qty || 0);
        }
        return acc;
    }, {});

    const movementChartData: BarChartDataPoint[] = Object.entries(dailyMovements).map(([date, qty]) => ({
      label: new Date(date).toLocaleDateString('ja-JP', { timeZone: 'UTC', month: '2-digit', day: '2-digit' }),
      value: qty as number
    }));

    const filteredOnhandData = onhandData.filter(item => 
      (item.item_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.sku || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.location_name || '').toLowerCase().includes(searchTerm.toLowerCase())
    ).sort((a,b) => (a.item_name > b.item_name) ? 1 : -1);

    return { kpis, movementChartData, filteredOnhandData };
  }, [onhandData, movementsData, searchTerm]);

  return (
    <div className="space-y-6">
      {error && <Card><p className="p-6 text-center text-red-500">{error}</p></Card>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <KpiCard title="総在庫金額" value={`¥${kpis.totalValue.toLocaleString()}`} description="全ロケーションの在庫評価額合計。資本効率の指標となります。" isLoading={isLoading} />
        <KpiCard title="在庫SKU数" value={kpis.skuCount.toLocaleString()} description="在庫として管理されている品目（SKU）の総数です。" isLoading={isLoading} />
        <KpiCard title="ロケーション数" value={kpis.locationCount.toLocaleString()} description="在庫が保管されている物理的な場所の数です。" isLoading={isLoading} />
      </div>
      <Card>
        <div className="p-4 border-b"><h3 className="font-semibold">日次在庫純移動 (直近30日)</h3></div>
        <BarChart data={movementChartData} />
      </Card>
      <Card>
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="font-semibold">在庫一覧</h3>
          <Input placeholder="品目名, SKU, ロケ名で検索..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-64"/>
        </div>
        <div className="overflow-y-auto max-h-96">
          <table className="w-full text-sm">
            <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 sticky top-0">
              <tr>{['SKU', '品目名', 'ロケーション', '現在庫数', '平均原価', '評価額'].map(h => <th key={h} className="px-6 py-3 text-left">{h}</th>)}</tr>
            </thead>
            <tbody>
              {isLoading ? Array.from({length:5}).map((_,i)=><tr key={i}><td colSpan={6} className="px-6 py-4"><Skeleton className="h-4 w-full"/></td></tr>) :
               filteredOnhandData.map(item => (
                <tr key={`${item.item_id}-${item.location_id}`} className="border-b dark:border-slate-700">
                  <td className="px-6 py-3 font-mono text-xs">{item.sku}</td>
                  <td className="px-6 py-3 font-medium">{item.item_name}</td>
                  <td className="px-6 py-3">{item.location_name || '未設定'}</td>
                  <td className="px-6 py-3 text-right">{item.onhand_qty?.toLocaleString() || 0}</td>
                  <td className="px-6 py-3 text-right">¥{Number(item.avg_cost).toLocaleString()}</td>
                  <td className="px-6 py-3 text-right">¥{item.stock_value.toLocaleString()}</td>
                </tr>
               ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default InventoryDashboardView;