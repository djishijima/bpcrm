// components/Analytics/PurchaseKpiView.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase.ts';
import Card from '../ui/Card.tsx';
import KpiCard from '../ui/KpiCard.tsx';
import BarChart, { type BarChartDataPoint } from '../ui/BarChart.tsx';
import Skeleton from '../ui/Skeleton.tsx';

const PurchaseKpiView: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [monthlyData, setMonthlyData] = useState<any[]>([]);
  const [vendorData, setVendorData] = useState<any[]>([]);
  const [apData, setApData] = useState<any[]>([]);
  const [vendors, setVendors] = useState<{ id: string, recipient_name: string }[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError('');
      try {
        const [monthlyRes, vendorRes, apRes, vendorsRes] = await Promise.all([
          supabase.from('v_purchase_monthly').select('*').order('month', { ascending: false }).limit(12),
          supabase.from('v_purchase_by_vendor').select('*').order('purchase_amount', { ascending: false }).limit(10),
          supabase.from('v_ap_open').select('*'),
          supabase.from('payment_recipients').select('id, recipient_name')
        ]);
        
        if (monthlyRes.error) throw new Error(`月次データ取得エラー: ${monthlyRes.error.message}`);
        if (vendorRes.error) throw new Error(`ベンダーデータ取得エラー: ${vendorRes.error.message}`);
        if (apRes.error) throw new Error(`買掛データ取得エラー: ${apRes.error.message}`);
        if (vendorsRes.error) throw new Error(`支払先マスタ取得エラー: ${vendorsRes.error.message}`);
        
        setMonthlyData(monthlyRes.data || []);
        setVendorData(vendorRes.data || []);
        setApData(apRes.data || []);
        setVendors(vendorsRes.data || []);
        
      } catch (err: any) {
        setError('データの読み込みに失敗しました。ビュー(v_purchase_monthly, v_purchase_by_vendor, v_ap_open)が存在するか確認してください。 ' + err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const { kpis, monthlyChartData, vendorTableData } = useMemo(() => {
    const sortedMonthly = [...monthlyData].sort((a,b) => new Date(a.month).getTime() - new Date(b.month).getTime());
    const thisMonthPurchase = sortedMonthly[sortedMonthly.length - 1]?.total_amount || 0;
    const lastMonthPurchase = sortedMonthly[sortedMonthly.length - 2]?.total_amount || 0;
    const vsLastMonth = lastMonthPurchase > 0 ? ((thisMonthPurchase - lastMonthPurchase) / lastMonthPurchase * 100).toFixed(1) : (thisMonthPurchase > 0 ? 100 : 0);

    const vendorsMap = new Map(vendors.map(v => [v.id, v.recipient_name]));
    const vendorTableData = vendorData.map(d => ({ ...d, vendor_name: vendorsMap.get(d.vendor_id) || '不明な仕入先' }));

    const kpis = {
      thisMonthPurchase,
      vsLastMonth: Number(vsLastMonth),
      topVendor: vendorTableData[0]?.vendor_name || 'N/A',
      apBalance: apData.reduce((sum, d) => sum + d.ap_open_amount, 0)
    };
    
    const monthlyChartData: BarChartDataPoint[] = sortedMonthly.map(d => ({
      label: new Date(d.month).toLocaleDateString('ja-JP', { year: 'numeric', month: 'short' }),
      value: d.total_amount
    }));

    return { kpis, monthlyChartData, vendorTableData };
  }, [monthlyData, vendorData, apData, vendors]);

  return (
    <div className="space-y-6">
      {error && <Card><p className="p-6 text-center text-red-500">{error}</p></Card>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard title="当月購買額" value={`¥${kpis.thisMonthPurchase.toLocaleString()}`} description="最新月の仕入・発注合計金額。原価管理の基本指標です。" isLoading={isLoading} />
        <KpiCard title="前月比" value={`${kpis.vsLastMonth}%`} description="前月の購買額と比較した増減率。コスト変動を監視します。" isLoading={isLoading}>
           <div className={`text-sm font-semibold mt-1 ${kpis.vsLastMonth >= 0 ? 'text-green-500' : 'text-red-500'}`}>{kpis.vsLastMonth >= 0 ? '▲' : '▼'} {Math.abs(kpis.vsLastMonth)}%</div>
        </KpiCard>
        <KpiCard title="主要仕入先" value={kpis.topVendor} description="購買額が最も大きい仕入先。サプライヤー依存度の確認に。" isLoading={isLoading} />
        <KpiCard title="買掛金残高" value={`¥${kpis.apBalance.toLocaleString()}`} description="全仕入先の未払買掛金合計。支払計画の管理に重要です。" isLoading={isLoading} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3"><BarChart data={monthlyChartData} title="月次購買額推移 (直近12ヶ月)" /></Card>
        <Card className="lg:col-span-2">
          <div className="p-4 border-b"><h3 className="font-semibold">仕入先別 購買ランキング (全期間)</h3></div>
          <div className="overflow-y-auto max-h-96">
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 sticky top-0"><tr>{['仕入先名', '購買額'].map(h => <th key={h} className="px-6 py-3 text-left">{h}</th>)}</tr></thead>
              <tbody>
                {isLoading ? Array.from({length:5}).map((_,i)=><tr key={i}><td colSpan={2} className="px-6 py-3"><Skeleton className="h-4 w-full"/></td></tr>):
                 vendorTableData.map(item => (
                  <tr key={item.vendor_id} className="border-b dark:border-slate-700">
                    <td className="px-6 py-3 font-medium">{item.vendor_name}</td>
                    <td className="px-6 py-3 text-right">¥{item.purchase_amount.toLocaleString()}</td>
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

export default PurchaseKpiView;