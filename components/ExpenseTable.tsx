

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { type ExpenseDetail, type AccountItem, type Customer, type AllocationMaster } from '../types.ts';
import Button from './ui/Button.tsx';
import { Input, Select, Textarea } from './ui/Form.tsx';
import MultiSelectDropdown from './ui/MultiSelectDropdown.tsx';

// --- CustomerSelector Component ---
const CustomerSelector: React.FC<{
  customerId: string | null;
  customerName: string;
  onChange: (id: string | null, name: string) => void;
  allCustomers: { id: string; company_name: string | null }[];
  hasError?: boolean;
}> = ({ customerId, customerName, onChange, allCustomers, hasError }) => {
  const [searchTerm, setSearchTerm] = useState(customerName);
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  useEffect(() => {
    const selected = allCustomers.find(c => c.id === customerId);
    setSearchTerm(customerName || selected?.company_name || '');
  }, [customerName, customerId, allCustomers]);
  
  const updateDropdownPosition = () => {
    if (inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      setDropdownStyle({
        position: 'fixed',
        top: `${rect.bottom}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        zIndex: 100,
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
      }
    }
  }, [isOpen]);

  const filteredCustomers = useMemo(() => {
    if (!searchTerm) return allCustomers.slice(0, 100);
    const lowerCaseSearch = searchTerm.toLowerCase();
    return allCustomers.filter(c => c.company_name && c.company_name.toLowerCase().includes(lowerCaseSearch)).slice(0, 10);
  }, [searchTerm, allCustomers]);
  
  const handleSelect = (customer: { id: string; company_name: string | null }) => {
    const name = customer.company_name || '名称未設定';
    setSearchTerm(name);
    onChange(customer.id, name);
    setIsOpen(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    onChange(null, e.target.value);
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

  const showAddNewOption = useMemo(() => {
    if (!searchTerm) return false;
    return !allCustomers.some(c => c.company_name && c.company_name.toLowerCase() === searchTerm.toLowerCase().trim());
  }, [searchTerm, allCustomers]);


  return (
    <div className="relative">
      <Input
        ref={inputRef}
        type="text"
        value={searchTerm}
        onChange={handleInputChange}
        onFocus={() => setIsOpen(true)}
        hasError={hasError}
        className="w-full bg-transparent p-1 rounded-md text-sm"
        placeholder="検索または新規入力..."
        autoComplete="off"
      />
      {isOpen && createPortal(
        <ul ref={listRef} style={dropdownStyle} className="w-full mt-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md shadow-lg max-h-48 overflow-auto">
          {showAddNewOption && (
              <li 
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 cursor-pointer bg-sky-50 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-800"
              >
                  「{searchTerm}」を新規顧客として追加
              </li>
          )}
          {filteredCustomers.length > 0 ? (
            filteredCustomers.map(c => (
              <li key={c.id} onClick={() => handleSelect(c)} className="px-3 py-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 text-sm">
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


// --- VendorSelector Component ---
const VendorSelector: React.FC<{
  vendorId: string;
  vendorName: string;
  onChange: (id: string | null, name: string) => void;
  allVendors: { id: string; name: string, code: string | null }[];
  hasError?: boolean;
}> = ({ vendorId, vendorName, onChange, allVendors, hasError }) => {
  const [searchTerm, setSearchTerm] = useState(vendorName);
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  useEffect(() => {
    const selected = allVendors.find(v => v.id === vendorId);
    setSearchTerm(vendorName || selected?.name || '');
  }, [vendorName, vendorId, allVendors]);
  
  const updateDropdownPosition = () => {
    if (inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      setDropdownStyle({
        position: 'fixed',
        top: `${rect.bottom}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        zIndex: 100,
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updateDropdownPosition();
      window.addEventListener('resize', updateDropdownPosition);
      window.addEventListener('scroll', updateDropdownPosition, true); // Listen on scroll as well
      return () => {
        window.removeEventListener('resize', updateDropdownPosition);
        window.removeEventListener('scroll', updateDropdownPosition, true);
      }
    }
  }, [isOpen]);

  const filteredVendors = useMemo(() => {
    if (!searchTerm) return allVendors.slice(0, 100);
    const lowerCaseSearch = searchTerm.toLowerCase();
    return allVendors
      .filter(v => 
        v.name.toLowerCase().includes(lowerCaseSearch) ||
        (v.code || '').toLowerCase().includes(lowerCaseSearch)
      )
      .slice(0, 10);
  }, [searchTerm, allVendors]);
  
  const getDisplayLabel = (vendor: {name: string, code: string | null}) => {
    return vendor.code ? `${vendor.name} (${vendor.code})` : vendor.name;
  };

  const handleSelect = (vendor: { id: string; name: string, code: string | null }) => {
    setSearchTerm(getDisplayLabel(vendor));
    onChange(vendor.id, vendor.name);
    setIsOpen(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    onChange(null, e.target.value);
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

  const showAddNewOption = useMemo(() => {
    if (!searchTerm) return false;
    return !allVendors.some(v => v.name.toLowerCase() === searchTerm.toLowerCase().trim());
  }, [searchTerm, allVendors]);


  return (
    <div className="relative">
      <Input
        ref={inputRef}
        type="text"
        value={searchTerm}
        onChange={handleInputChange}
        onFocus={() => setIsOpen(true)}
        hasError={hasError}
        className="w-full bg-transparent p-1 rounded-md text-sm"
        placeholder="検索または新規入力..."
        autoComplete="off"
      />
      {isOpen && createPortal(
        <ul ref={listRef} style={dropdownStyle} className="w-full mt-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md shadow-lg max-h-48 overflow-auto">
          {showAddNewOption && (
              <li 
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-2 cursor-pointer bg-sky-50 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-800"
              >
                  「{searchTerm}」を新規支払先として追加
              </li>
          )}
          {filteredVendors.length > 0 ? (
            filteredVendors.map(v => (
              <li key={v.id} onClick={() => handleSelect(v)} className="px-3 py-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 text-sm">
                {getDisplayLabel(v)}
              </li>
            ))
          ) : !showAddNewOption ? (
            <li className="px-3 py-2 text-sm text-slate-500">一致する支払先がありません。</li>
          ) : null}
        </ul>,
        document.body
      )}
    </div>
  );
};


// --- ExpenseTable Component ---
type Props = {
  details: ExpenseDetail[];
  onChange: (newDetails: ExpenseDetail[]) => void;
  accountItems: AccountItem[];
  allVendors: { id: string; name: string, code: string | null }[];
  allCustomers: { id: string; company_name: string | null }[];
  validationErrors: Record<string, Record<string, boolean>>;
  allocations: AllocationMaster[];
  userDepartment: string;
  onPreview: (url: string) => void;
};

export const ExpenseTable: React.FC<Props> = ({ details, onChange, accountItems, allVendors, allCustomers, validationErrors, allocations, userDepartment, onPreview }) => {

  const handleCellChange = (rowIndex: number, field: keyof Omit<ExpenseDetail, 'id' | 'filePreviewUrl'>, value: any) => {
    const next = [...details];
    let newDetail = { ...next[rowIndex], [field]: value };
    
    const TAX_RATE = 0.10;

    if (field === 'amount_pre_tax') {
        const preTax = Number(value) || 0;
        newDetail.amount_pre_tax = preTax;
        const tax = Math.round(preTax * TAX_RATE);
        newDetail.tax_amount = tax;
        newDetail.amount = preTax + tax;
    } else if (field === 'tax_amount') {
        const tax = Number(value) || 0;
        newDetail.tax_amount = tax;
        newDetail.amount = (newDetail.amount_pre_tax || 0) + tax;
    }

    if (field === 'pq' || field === 'vq') {
        const pq = parseFloat(newDetail.pq || '');
        const vq = parseFloat(newDetail.vq || '');

        if (newDetail.pq && newDetail.vq && !isNaN(pq) && !isNaN(vq)) {
            const mq = pq - vq;
            const m_rate = pq !== 0 ? (mq / pq) * 100 : 0;
            
            newDetail.mq = String(mq);
            newDetail.m_rate = m_rate.toFixed(2);
        } else {
            newDetail.mq = '';
            newDetail.m_rate = '';
        }
    }

    next[rowIndex] = newDetail;
    onChange(next);
  };
  
  const handleVendorChange = (rowIndex: number, vendorId: string | null, vendorName: string) => {
    const next = [...details];
    const selectedVendor = allVendors.find(v => v.id === vendorId);
    next[rowIndex] = { 
        ...next[rowIndex], 
        vendor_id: vendorId || '', 
        vendor_name: vendorName,
        vendor_code: selectedVendor?.code || undefined,
    };
    onChange(next);
  };

  const handleCustomerChange = (rowIndex: number, customerId: string | null, customerName: string) => {
    const next = [...details];
    next[rowIndex] = { 
        ...next[rowIndex], 
        customer_id: customerId, 
        customer_name: customerName,
    };
    onChange(next);
  };

  const addRow = () => onChange([...details, { id: crypto.randomUUID(), application_date: new Date().toISOString().split('T')[0], account_item_id: '', vendor_id: '', description: '', amount_pre_tax: 0, tax_amount: 0, amount: 0, allocation: userDepartment ? [userDepartment] : [], customer_id: null, customer_name: '', project_name: '', pq: '', vq: '', mq: '', m_rate: '' }]);
  const removeRow = (rowId: string) => onChange(details.filter(d => d.id !== rowId));

  const handlePaste = (e: React.ClipboardEvent<HTMLTableElement>) => {
    const text = e.clipboardData.getData('text');
    const rows = text.trim().split(/\r?\n/).map(r => r.split('\t'));
    if (rows.length === 0) return;
    
    e.preventDefault();

    const newRows: ExpenseDetail[] = rows.map(cols => {
        const preTax = parseFloat(cols[4] || '0') || 0;
        const tax = parseFloat(cols[5] || '0') || 0;
        return {
          id: crypto.randomUUID(),
          application_date: cols[0] || new Date().toISOString().split('T')[0],
          account_item_id: '',
          vendor_id: '',
          vendor_name: cols[1] || '',
          description: cols[2] || '',
          allocation: (cols[3] || '').split(',').map(s => s.trim()).filter(Boolean),
          amount_pre_tax: preTax,
          tax_amount: tax,
          amount: preTax + tax,
          customer_id: null,
          customer_name: '',
          project_name: '',
          pq: '', vq: '', mq: '', m_rate: ''
        };
    });
    
    onChange([...details.filter(d => d.vendor_name || d.description || d.amount), ...newRows]);
  };
  
  const tableHeaders = ['支払日', '勘定科目', '支払先', '内容', '関連顧客', 'プロジェクト', 'PQ', 'VQ', 'M', 'M率', '振分先', '税抜金額', '消費税', '合計金額', '原本', ''];

  return (
    <>
      <div className="w-full">
        <div className="overflow-x-auto">
            <table onPaste={handlePaste} className="w-full min-w-[1600px] border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-700/50">
                <tr>
                  {tableHeaders.map((h) => (
                    <th key={h} className="border border-slate-300 dark:border-slate-600 p-2 text-sm font-medium text-slate-700 dark:text-slate-300 text-left">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {details.map((d, idx) => (
                  <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[150px]"><Input type="date" value={d.application_date} onChange={e => handleCellChange(idx, 'application_date', e.target.value)} className="w-full bg-transparent p-1 rounded-md text-sm"/></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[150px]"><Select value={d.account_item_id} onChange={e => handleCellChange(idx, 'account_item_id', e.target.value)} className="w-full bg-transparent p-1 rounded-md text-sm border-none" hasError={!!validationErrors[d.id]?.account_item_id}><option value="" disabled>選択...</option>{accountItems.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</Select></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[200px]"><VendorSelector vendorId={d.vendor_id} vendorName={d.vendor_name || ''} onChange={(id, name) => handleVendorChange(idx, id, name)} allVendors={allVendors} hasError={!!validationErrors[d.id]?.vendor} /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[250px]"><Textarea value={d.description} onChange={e => handleCellChange(idx, 'description', e.target.value)} className="w-full bg-transparent p-1 rounded-md text-sm" rows={1} hasError={!!validationErrors[d.id]?.description} /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[200px]"><CustomerSelector customerId={d.customer_id} customerName={d.customer_name || ''} onChange={(id, name) => handleCustomerChange(idx, id, name)} allCustomers={allCustomers} /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[150px]"><Input type="text" value={d.project_name || ''} onChange={e => handleCellChange(idx, 'project_name', e.target.value)} className="w-full bg-transparent p-1 rounded-md text-sm" /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[80px]"><Input type="number" value={d.pq || ''} onChange={e => handleCellChange(idx, 'pq', e.target.value)} className="w-full bg-transparent p-1 rounded-md text-sm text-right" /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[80px]"><Input type="number" value={d.vq || ''} onChange={e => handleCellChange(idx, 'vq', e.target.value)} className="w-full bg-transparent p-1 rounded-md text-sm text-right" /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[80px]"><Input type="text" value={d.mq || ''} readOnly className="w-full bg-slate-100 dark:bg-slate-700/50 cursor-not-allowed p-1 rounded-md text-sm text-right" /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[80px]"><Input type="text" value={d.m_rate || ''} readOnly className="w-full bg-slate-100 dark:bg-slate-700/50 cursor-not-allowed p-1 rounded-md text-sm text-right" /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-0 min-w-[150px]"><MultiSelectDropdown options={allocations.map(a => a.name)} selected={d.allocation} onChange={selected => handleCellChange(idx, 'allocation', selected)} /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[120px]"><Input type="number" value={d.amount_pre_tax || ''} onChange={e => handleCellChange(idx, 'amount_pre_tax', e.target.valueAsNumber || 0)} className="w-full bg-transparent p-1 rounded-md text-sm text-right" hasError={!!validationErrors[d.id]?.amount} /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[100px]"><Input type="number" value={d.tax_amount || ''} onChange={e => handleCellChange(idx, 'tax_amount', e.target.valueAsNumber || 0)} className="w-full bg-transparent p-1 rounded-md text-sm text-right" hasError={!!validationErrors[d.id]?.amount} /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 min-w-[120px]"><Input type="number" value={d.amount || ''} readOnly className="w-full bg-slate-100 dark:bg-slate-700/50 cursor-not-allowed p-1 rounded-md text-sm text-right" hasError={!!validationErrors[d.id]?.amount} /></td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 text-center">
                        {d.filePreviewUrl ? (<button type="button" onClick={() => onPreview(d.filePreviewUrl!)} className="text-sky-500 hover:underline text-xs">表示</button>) : ('-')}
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 text-center">
                        <button type="button" onClick={() => removeRow(d.id)} className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-full"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M18 12H6" /></svg></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
        </div>
        <div className="mt-3 flex justify-between items-center">
            <Button variant="secondary" onClick={addRow} type="button">行を追加</Button>
            <p className="text-xs text-slate-500 dark:text-slate-400">
          ※Excelから範囲選択でコピーし、表内で貼り付けると複数行を追加できます。
        </p>
      </div>
      </div>
    </>
  );
};