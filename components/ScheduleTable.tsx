import React from 'react';
import { type ScheduleDetail } from '../types.ts';
import Button from './ui/Button.tsx';
import { Input } from './ui/Form.tsx';

type Props = {
  details: ScheduleDetail[];
  onChange: (newDetails: ScheduleDetail[]) => void;
};

export const ScheduleTable: React.FC<Props> = ({ details, onChange }) => {
  const handleCellChange = (rowIndex: number, field: keyof Omit<ScheduleDetail, 'id'>, value: string) => {
    const newDetails = [...details];
    newDetails[rowIndex] = { ...newDetails[rowIndex], [field]: value };
    onChange(newDetails);
  };

  const addRow = () => {
    const lastRow = details[details.length - 1];
    const newStartTime = lastRow?.end_time || "09:00";
    onChange([
      ...details,
      { id: crypto.randomUUID(), start_time: newStartTime, end_time: '', title: '' }
    ]);
  };

  const removeRow = (rowId: string) => {
    onChange(details.filter(d => d.id !== rowId));
  };

  const tableHeaders = ['開始時刻', '終了時刻', '予定内容', ''];

  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-700/50">
            <tr>
              {tableHeaders.map((h, i) => (
                <th
                  key={h}
                  className="border border-slate-300 dark:border-slate-600 p-2 text-sm font-medium text-slate-700 dark:text-slate-300 text-left"
                  style={{ width: i < 2 ? '15%' : i === 2 ? '65%' : '5%' }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {details.map((d, idx) => (
              <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                <td className="border border-slate-200 dark:border-slate-700 p-1">
                  <Input type="time" value={d.start_time} onChange={e => handleCellChange(idx, 'start_time', e.target.value)} className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm" />
                </td>
                <td className="border border-slate-200 dark:border-slate-700 p-1">
                  <Input type="time" value={d.end_time} onChange={e => handleCellChange(idx, 'end_time', e.target.value)} className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm" />
                </td>
                <td className="border border-slate-200 dark:border-slate-700 p-1">
                  <Input type="text" value={d.title} onChange={e => handleCellChange(idx, 'title', e.target.value)} className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm" placeholder="例: A社と打ち合わせ" />
                </td>
                <td className="border border-slate-200 dark:border-slate-700 p-1 text-center">
                  <button type="button" onClick={() => removeRow(d.id)} className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-full" aria-label="行を削除">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M18 12H6" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex justify-start items-center">
        <Button variant="secondary" onClick={addRow} type="button">
          予定を追加
        </Button>
      </div>
    </div>
  );
};
