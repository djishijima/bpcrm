
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { DailyReportDetail, Customer } from '../types.ts';
import Button from './ui/Button.tsx';
import { Input, Textarea } from './ui/Form.tsx';

type Props = {
  details: DailyReportDetail[];
  onChange: (newDetails: DailyReportDetail[]) => void;
  customers: Pick<Customer, 'id' | 'company_name'>[];
};

const CustomerSelector: React.FC<{
  customerId: string | null;
  customerName: string;
  onChange: (id: string | null, name: string) => void;
  allCustomers: Pick<Customer, 'id' | 'company_name'>[];
}> = ({ customerId, customerName, onChange, allCustomers }) => {
  const [search, setSearch] = useState(customerName);
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  
  useEffect(() => {
    const selected = allCustomers.find(c => c.id === customerId);
    setSearch(customerName || selected?.company_name || '');
  }, [customerName, customerId, allCustomers]);
  
  const updateDropdownPosition = () => {
    if (inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      setDropdownStyle({
        position: 'fixed',
        top: `${rect.bottom}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        zIndex: 100, // Ensure it's above other elements
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updateDropdownPosition();
      window.addEventListener('resize', updateDropdownPosition);
      window.addEventListener('scroll', updateDropdownPosition, true);
      return () => {
        window.removeEventListener('resize', updateDropdownPosition);
        window.removeEventListener('scroll', updateDropdownPosition, true);
      };
    }
  }, [isOpen]);

  const filteredCustomers = useMemo(() =>
    search ? allCustomers.filter(c => c.company_name && c.company_name.toLowerCase().includes(search.toLowerCase())).slice(0, 10) : [],
  [search, allCustomers]);
  
  const showAddNewOption = useMemo(() => {
    if (!search) return false;
    return !allCustomers.some(c => c.company_name && c.company_name.toLowerCase() === search.toLowerCase().trim());
  }, [search, allCustomers]);

  const handleSelect = (customer: { id: string, company_name: string | null }) => {
    const name = customer.company_name || '名称未設定';
    onChange(customer.id, name);
    setSearch(name);
    setIsOpen(false);
  };
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    onChange(null, e.target.value); // Allow free text input
    setIsOpen(true);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (inputRef.current && !inputRef.current.contains(event.target as Node) &&
          listRef.current && !listRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative">
      <Input
        ref={inputRef}
        type="text"
        value={search}
        onChange={handleInputChange}
        onFocus={() => setIsOpen(true)}
        className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
        placeholder="顧客を検索/入力..."
        autoComplete="off"
      />
      {isOpen && createPortal(
        <ul ref={listRef} style={dropdownStyle} className="w-full mt-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md shadow-lg max-h-48 overflow-auto">
          {showAddNewOption && (
            <li 
              onClick={() => setIsOpen(false)} 
              className="px-3 py-2 cursor-pointer bg-sky-50 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-800"
            >
              「{search}」を新規顧客として追加
            </li>
          )}
          {filteredCustomers.length > 0 ? (
             filteredCustomers.map(c => (
              <li key={c.id} onClick={() => handleSelect(c)} className="px-3 py-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700">
                {c.company_name}
              </li>
            ))
          ) : !showAddNewOption ? (
            <li className="px-3 py-2 text-sm text-slate-500">一致する顧客がありません。</li>
          ) : null}
        </ul>,
        document.body
      )}
    </div>
  );
};

export const DailyReportTable: React.FC<Props> = ({ details, onChange, customers }) => {
  const handleCellChange = (rowIndex: number, field: keyof DailyReportDetail, value: any) => {
    const newDetails = [...details];
    newDetails[rowIndex] = { ...newDetails[rowIndex], [field]: value };
    onChange(newDetails);
  };

  const addRow = () => {
    const lastRow = details[details.length - 1];
    const newStartTime = lastRow?.end_time || "09:00";
    onChange([
      ...details,
      { id: crypto.randomUUID(), start_time: newStartTime, end_time: '', customer_id: null, customer_name: '', activity_content: '' }
    ]);
  };

  const removeRow = (rowId: string) => {
    onChange(details.filter(d => d.id !== rowId));
  };

  const tableHeaders = ['開始', '終了', '関連顧客', '活動内容', ''];

  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-700/50">
            <tr>
              {tableHeaders.map((h, i) => (
                <th
                  key={h}
                  className="border border-slate-300 dark:border-slate-600 p-2 text-sm font-medium text-slate-700 dark:text-slate-300 text-left"
                  style={{ width: i < 2 ? '8%' : i === 2 ? '25%' : i === 3 ? '54%' : '5%' }}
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
                  <CustomerSelector
                    customerId={d.customer_id}
                    customerName={d.customer_name || ''}
                    onChange={(id, name) => {
                      const newDetails = [...details];
                      newDetails[idx] = { ...newDetails[idx], customer_id: id, customer_name: name };
                      onChange(newDetails);
                    }}
                    allCustomers={customers}
                  />
                </td>
                <td className="border border-slate-200 dark:border-slate-700 p-1">
                  <Textarea value={d.activity_content} onChange={e => handleCellChange(idx, 'activity_content', e.target.value)} className="w-full bg-transparent p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm" rows={1} placeholder="訪問、電話、資料作成など..." />
                </td>
                <td className="border border-slate-200 dark:border-slate-700 p-1 text-center">
                  <button type="button" onClick={() => removeRow(d.id)} className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-full">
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
          活動を追加
        </Button>
      </div>
    </div>
  );
};
