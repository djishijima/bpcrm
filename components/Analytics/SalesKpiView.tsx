// components/Analytics/SalesKpiView.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase.ts';
import Card from '../ui/Card.tsx';
import KpiCard from '../ui/KpiCard.tsx';
import BarChart, { type BarChartDataPoint } from '../ui/BarChart.tsx';
import Skeleton from '../ui/Skeleton.tsx';

const SalesKpiView: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [customerData, setCustomerData] = useState<any[]>([]);
  const [arData, setArData] = useState<any[]>([]);
  const [customers, setCustomers] = useState<{ id: string, company_name: string }[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError('');
      try {
        const [monthlyRes, customerRes, arRes, customersRes] = await Promise.all([
          supabase.from('v_sales_monthly').select('*').order('month', { ascending: false }).limit(12),
          supabase.from('v_sales_by_customer').select('*').order('sales_amount', { ascending: false }).limit(10),
          supabase.from('v_ar_open').select('*'),
          supabase.from('customers').select('id, company_name')
        ]);
        
        if (monthlyRes.error) throw new Error(`月次データ取得エラー: ${monthlyRes.error.message}`);
        if (customerRes.error) throw new Error(`顧客データ取得エラー: ${customerRes.error.message}`);
        if (arRes.error) throw new Error(`売掛データ取得エラー: ${arRes.error.message}`);
        if (customersRes.error) throw new Error(`顧客マスタ取得エラー: ${customersRes.error.message}`);
        
        setMonthlyData(monthlyRes.data || []);
        setCustomerData(customerRes.data || []);
        setArData(arRes.data || []);
        setCustomers(customersRes.data || []);
        
      } catch (err: any) {
        setError('データの読み込みに失敗しました。ビュー(v_sales_monthly, v_sales_by_customer, v_ar_open)が存在するか確認してください。 ' + err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const { kpis, monthlyChartData, customerTableData } = useMemo(() => {
    const sortedMonthly = [...monthlyData].sort((a,b) => new Date(a.month).getTime() - new Date(b.month).getTime());
    const thisMonthSales = sortedMonthly[sortedMonthly.length - 1]?.total_amount || 0;
    const lastMonthSales = sortedMonthly[sortedMonthly.length - 2]?.total_amount || 0;
    const vsLastMonth = lastMonthSales > 0 ? ((thisMonthSales - lastMonthSales) / lastMonthSales * 100).toFixed(1) : (thisMonthSales > 0 ? 100 : 0);

    const kpis = {
      thisMonthSales: thisMonthSales,
      vsLastMonth: Number(vsLastMonth),
      orderCount: sortedMonthly[sortedMonthly.length - 1]?.orders || 0,
      arBalance: arData.reduce((sum, d) => sum + d.ar_open_amount, 0)
    };
    
    const monthlyChartData: BarChartDataPoint[] = sortedMonthly.map(d => ({
      label: new Date(d.month).toLocaleDateString('ja-JP', { year: 'numeric', month: 'short' }),
      value: d.total_amount
    }));

    const customersMap = new Map(customers.map(c => [c.id, c.company_name]));
    const customerTableData = customerData.map(d => ({ ...d, customer_name: customersMap.get(d.customer_id) || '不明な顧客' }));

    return { kpis, monthlyChartData, customerTableData };
  }, [monthlyData, customerData, arData, customers]);

  return (
    <div className="space-y-6">
      {error && <Card><p className="p-6 text-center text-red-500">{error}</p></Card>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard title="当月受注額" value={`¥${kpis.thisMonthSales.toLocaleString()}`} description="最新月の受注合計金額。売上の先行指標です。" isLoading={isLoading} />
        <KpiCard title="前月比" value={`${kpis.vsLastMonth}%`} description="前月の受注額と比較した増減率。事業の成長モメンタムを示します。" isLoading={isLoading}>
          <div className={`text-sm font-semibold mt-1 ${kpis.vsLastMonth >= 0 ? 'text-green-500' : 'text-red-500'}`}>{kpis.vsLastMonth >= 0 ? '▲' : '▼'} {Math.abs(kpis.vsLastMonth)}%</div>
        </KpiCard>
        <KpiCard title="当月受注件数" value={`${kpis.orderCount.toLocaleString()} 件`} description="最新月の受注合計件数。顧客エンゲージメントの指標です。" isLoading={isLoading} />
        <KpiCard title="売掛金残高" value={`¥${kpis.arBalance.toLocaleString()}`} description="全顧客の未回収売掛金合計。キャッシュフローに影響します。" isLoading={isLoading} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3"><BarChart data={monthlyChartData} title="月次受注額推移 (直近12ヶ月)" /></Card>
        <Card className="lg:col-span-2">
          <div className="p-4 border-b"><h3 className="font-semibold">顧客別 受注ランキング (全期間)</h3></div>
          <div className="overflow-y-auto max-h-96">
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 sticky top-0"><tr>{['顧客名', '受注額', '件数'].map(h => <th key={h} className="px-6 py-3 text-left">{h}</th>)}</tr></thead>
              <tbody>
                {isLoading ? Array.from({length:5}).map((_,i)=><tr key={i}><td colSpan={3} className="px-6 py-3"><Skeleton className="h-4 w-full"/></td></tr>):
                 customerTableData.map(item => (
                  <tr key={item.customer_id} className="border-b dark:border-slate-700">
                    <td className="px-6 py-3 font-medium">{item.customer_name}</td>
                    <td className="px-6 py-3 text-right">¥{item.sales_amount.toLocaleString()}</td>
                    <td className="px-6 py-3 text-right">{item.orders}</td>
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

export default SalesKpiView;