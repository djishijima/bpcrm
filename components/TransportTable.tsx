import React from 'react';
import { TransportDetail } from '../types';
import Button from './ui/Button';
import { DocumentDuplicateIcon } from '../constants.tsx';

type Props = {
  details: TransportDetail[];
  onChange: (newDetails: TransportDetail[]) => void;
};

export const TransportTable: React.FC<Props> = ({ details, onChange }) => {
  // Cell change handler
  const handleCellChange = (rowIndex: number, field: keyof TransportDetail, value: string | number) => {
    const next = [...details];
    next[rowIndex] = { ...next[rowIndex], [field]: value };
    onChange(next);
  };

  // Add a new row
  const addRow = () => onChange([...details, { date: '', origin: '', destination: '', method: '電車', amount: 0 }]);

  // Remove a row
  const removeRow = (rowIndex: number) => {
    const next = details.filter((_, i) => i !== rowIndex);
    onChange(next);
  };
  
  // Duplicate a row
  const duplicateRow = (rowIndex: number) => {
      const rowToDuplicate = details[rowIndex];
      const newRow = { ...rowToDuplicate };
      const newDetails = [...details];
      newDetails.splice(rowIndex + 1, 0, newRow);
      onChange(newDetails);
  };

  // Handle paste from Excel/Sheets
  const handlePaste = (e: React.ClipboardEvent<HTMLTableElement>) => {
    const text = e.clipboardData.getData('text');
    const rows = text.trim().split(/\r?\n/).map(r => r.split('\t'));
    if (rows.length === 0) return;
    
    // Prevent default paste behavior
    e.preventDefault();

    const newRows: TransportDetail[] = rows.map(cols => ({
      date: cols[0] || '',
      origin: cols[1] || '',
      destination: cols[2] || '',
      method: cols[3] || '電車',
      amount: parseFloat(cols[4] || '0') || 0,
    }));

    // For now, we append the new rows. A more advanced implementation might replace selected rows.
    onChange([...details.filter(d => d.date || d.origin || d.destination), ...newRows]);
  };
  
  const tableHeaders = ['利用日', '出発地', '目的地', '交通手段', '金額(円)', '操作'];

  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <table onPaste={handlePaste} className="w-full min-w-[600px] border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-700/50">
            <tr>
              {tableHeaders.map(h => (
                <th key={h} className="border border-slate-300 dark:border-slate-600 p-2 text-sm font-medium text-slate-700 dark:text-slate-300 text-left">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {details.map((d, idx) => (
              <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                <td className="border border-slate-200 dark:border-slate-700 p-1">
                  <input 
                    type="date" 
                    value={d.date} 
                    onChange={e => handleCellChange(idx, 'date', e.target.value)} 
                    className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
                  />
                </td>
                <td className="border border-slate-200 dark:border-slate-700 p-1">
                  <input 
                    value={d.origin} 
                    onChange={e => handleCellChange(idx, 'origin', e.target.value)} 
                    className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
                    placeholder="例: 東京"
                  />
                </td>
                <td className="border border-slate-200 dark:border-slate-700 p-1">
                  <input 
                    value={d.destination} 
                    onChange={e => handleCellChange(idx, 'destination', e.target.value)} 
                    className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
                    placeholder="例: 新宿"
                  />
                </td>
                <td className="border border-slate-200 dark:border-slate-700 p-1">
                   <select
                    value={d.method}
                    onChange={(e) => handleCellChange(idx, "method", e.target.value)}
                    className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm border-none"
                  >
                    <option>電車</option>
                    <option>バス</option>
                    <option>タクシー</option>
                    <option>その他</option>
                  </select>
                </td>
                <td className="border border-slate-200 dark:border-slate-700 p-1">
                  <input 
                    type="number" 
                    value={d.amount} 
                    onChange={e => handleCellChange(idx, 'amount', e.target.valueAsNumber || 0)} 
                    className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
                    placeholder="例: 200"
                  />
                </td>
                <td className="border border-slate-200 dark:border-slate-700 p-1 text-center">
                    <div className="flex items-center justify-center">
                        <button type="button" onClick={() => duplicateRow(idx)} className="text-slate-400 hover:text-sky-500 transition-colors p-1 rounded-full" aria-label="行を複製">
                            <DocumentDuplicateIcon className="h-5 w-5" />
                        </button>
                        <button type="button" onClick={() => removeRow(idx)} className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-full" aria-label="行を削除">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M18 12H6" />
                            </svg>
                        </button>
                    </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex justify-between items-center">
        <Button variant="secondary" onClick={addRow} type="button">
          行を追加
        </Button>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          ※Excelから範囲選択でコピーし、表内で貼り付けると複数行を追加できます。
        </p>
      </div>
    </div>
  );
};