// components/ApplicationDetails.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { Application, DailyReportFormData, ExpenseFormData, TransportFormData, LeaveFormData, NoCostFormData, ExpenseDetail } from '../types.ts';
import { supabase } from '../lib/supabase.ts';

interface ApplicationDetailsProps {
    application: any;
}

const DetailRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div className="grid grid-cols-3 gap-4 py-2 border-b border-slate-200 dark:border-slate-700 last:border-b-0">
        <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</dt>
        <dd className="col-span-2 text-sm text-slate-900 dark:text-slate-100">{children}</dd>
    </div>
);

export const ApplicationDetails: React.FC<ApplicationDetailsProps> = ({ application }) => {
    const { application_code_id, form_data } = application;
    
    // Safely check form_data existence
    if (!form_data) {
        return <DetailRow label="詳細データ">情報がありません。</DetailRow>;
    }
    
    const renderDetails = () => {
        switch (application_code_id) {
            case 'EXP':
                const expense = form_data as unknown as ExpenseFormData;
                const expenseTotal = expense.details?.reduce((sum, item) => sum + item.amount, 0) || 0;
                return (
                    <>
                        <DetailRow label="件名">{expense.title}</DetailRow>
                        <DetailRow label="経費明細">
                            {expense.details && expense.details.length > 0 ? (
                                <table className="w-full text-left text-sm mt-1">
                                    <thead className="bg-slate-100 dark:bg-slate-700">
                                        <tr>
                                            <th className="p-2">支払日</th>
                                            <th className="p-2">内容</th>
                                            <th className="p-2">振分先</th>
                                            <th className="p-2">顧客/プロジェクト</th>
                                            <th className="p-2">原本</th>
                                            <th className="p-2">金額</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                    {expense.details?.map((item, i) => {
                                        let attachmentUrl = null;
                                        if (item.attachment?.id) {
                                            const { data } = supabase.storage.from('doc').getPublicUrl(item.attachment.id);
                                            attachmentUrl = data.publicUrl;
                                        }
                                        return (
                                            <tr key={i} className="border-b border-slate-200 dark:border-slate-700">
                                                <td className="p-2">{item.application_date}</td>
                                                <td className="p-2">
                                                  <p className="font-medium">{item.vendor_name} {item.vendor_code ? `(${item.vendor_code})` : ''}</p>
                                                  <p className="text-xs text-slate-500 whitespace-pre-wrap">{item.description}</p>
                                                </td>
                                                <td className="p-2 text-xs">{(item.allocation || []).join(', ')}</td>
                                                <td className="p-2">
                                                    {item.customer_name && <p className="font-medium">{item.customer_name}</p>}
                                                    {item.project_name && <p className="text-xs text-slate-500">{item.project_name}</p>}
                                                    {(item.pq || item.vq || item.mq || item.m_rate) && (
                                                        <p className="text-xs text-slate-500 mt-1">
                                                            {item.pq && `PQ:${item.pq} `}
                                                            {item.vq && `VQ:${item.vq} `}
                                                            {item.mq && `MQ:${item.mq} `}
                                                            {item.m_rate && `M率:${item.m_rate}`}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="p-2">
                                                    {attachmentUrl ? (
                                                        <a href={attachmentUrl} target="_blank" rel="noopener noreferrer" className="text-sky-500 hover:underline text-xs">
                                                            表示
                                                        </a>
                                                    ) : '-'}
                                                </td>
                                                <td className="p-2 text-right">{item.amount.toLocaleString()} 円</td>
                                            </tr>
                                        );
                                    })}
                                    </tbody>
                                    <tfoot className="font-bold">
                                        <tr>
                                            <td colSpan={5} className="p-2 text-right">合計</td>
                                            <td className="p-2 text-right">{expenseTotal.toLocaleString()} 円</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            ) : <p className="text-sm text-slate-500">明細はありません。</p>}
                        </DetailRow>
                        {expense.remarks && <DetailRow label="備考">{expense.remarks}</DetailRow>}
                    </>
                );
            case 'TRP':
                 const transport = form_data as unknown as TransportFormData;
                 const total = transport.details?.reduce((sum, item) => sum + item.amount, 0) || 0;
                return (
                    <>
                        <DetailRow label="件名">{transport.title}</DetailRow>
                        <DetailRow label="交通費明細">
                             {transport.details && transport.details.length > 0 ? (
                                <table className="w-full text-left text-sm mt-1">
                                    <thead className="bg-slate-100 dark:bg-slate-700">
                                        <tr>
                                            <th className="p-2">利用日</th>
                                            <th className="p-2">出発地</th>
                                            <th className="p-2">目的地</th>
                                            <th className="p-2">金額</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                    {transport.details?.map((item, i) => (
                                        <tr key={i} className="border-b border-slate-200 dark:border-slate-700">
                                            <td className="p-2">{item.date}</td>
                                            <td className="p-2">{item.origin}</td>
                                            <td className="p-2">{item.destination}</td>
                                            <td className="p-2 text-right">{item.amount.toLocaleString()} 円</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                    <tfoot className="font-bold">
                                        <tr>
                                            <td colSpan={3} className="p-2 text-right">合計</td>
                                            <td className="p-2 text-right">{total.toLocaleString()} 円</td>
                                        </tr>
                                    </tfoot>
                                </table>
                             ) : <p className="text-sm text-slate-500">明細はありません。</p>}
                        </DetailRow>
                        {transport.remarks && <DetailRow label="備考">{transport.remarks}</DetailRow>}
                    </>
                );
            case 'LEV':
                const leave = form_data as unknown as LeaveFormData;
                return (
                    <>
                        <DetailRow label="件名">{leave.title}</DetailRow>
                        <DetailRow label="休暇種別">{leave.leave_category}</DetailRow>
                        <DetailRow label="期間">{leave.start_date} ~ {leave.end_date}</DetailRow>
                        <DetailRow label="日数">{leave.days} 日</DetailRow>
                        <DetailRow label="理由"><p className="whitespace-pre-wrap">{leave.reason}</p></DetailRow>
                        {leave.contact_info && <DetailRow label="代理連絡先">{leave.contact_info}</DetailRow>}
                    </>
                );
            case 'NOC':
                const noCost = form_data as unknown as NoCostFormData;
                return (
                    <>
                        <DetailRow label="件名">{noCost.title}</DetailRow>
                        <DetailRow label="詳細"><p className="whitespace-pre-wrap">{noCost.details}</p></DetailRow>
                        {noCost.remarks && <DetailRow label="備考">{noCost.remarks}</DetailRow>}
                    </>
                );
            case 'DRP':
                const report = form_data as unknown as DailyReportFormData;
                return (
                    <>
                         <DetailRow label="件名">{report.title}</DetailRow>
                         <DetailRow label="報告日">{report.report_date}</DetailRow>
                         {report.summary && <DetailRow label="概要">{report.summary}</DetailRow>}
                         <DetailRow label="活動内容">
                            {report.details && report.details.length > 0 ? (
                                <table className="w-full text-left text-sm mt-1">
                                    <thead className="bg-slate-100 dark:bg-slate-700">
                                        <tr>
                                            <th className="p-2">時間</th>
                                            <th className="p-2">顧客名</th>
                                            <th className="p-2">活動内容</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                    {report.details?.map((item, i) => (
                                        <tr key={i} className="border-b border-slate-200 dark:border-slate-700">
                                            <td className="p-2">{item.start_time} - {item.end_time}</td>
                                            <td className="p-2">{item.customer_name || '-'}</td>
                                            <td className="p-2 whitespace-pre-wrap">{item.activity_content}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                            ) : <p className="text-sm text-slate-500">活動内容はありません。</p>}
                         </DetailRow>
                    </>
                );
            default:
                return <pre className="bg-slate-100 dark:bg-slate-900/50 p-4 rounded-md text-sm whitespace-pre-wrap">{JSON.stringify(form_data, null, 2)}</pre>;
        }
    };

    return <dl>{renderDetails()}</dl>;
};