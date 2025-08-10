// components/SalesOrdersView.tsx
import React, { useState, useEffect } from 'react';
import { useCrud } from '../hooks/useCrud.ts';
import { type SalesOrder, type Customer } from '../types.ts';
import { supabase } from '../lib/supabase.ts';
import { analyzeSalesOrderRisk } from '../services/geminiService.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { Input, Select, FormRow, FormLabel, FormControl, FormSection } from './ui/Form.tsx';
import Badge from './ui/Badge.tsx';

const EyeIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>);
const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" /></svg>);
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.124-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.077-2.09.921-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>);
const SparklesIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.5 21.75l-.398-1.188a3.375 3.375 0 00-2.924-2.924l-1.188-.398 1.188-.398a3.375 3.375 0 002.924-2.924l.398-1.188.398 1.188a3.375 3.375 0 002.924 2.924l1.188.398-1.188.398a3.375 3.375 0 00-2.924 2.924z" /></svg>);

const Skeleton: React.FC<{ className?: string }> = ({ className }) => (<div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-md ${className}`} />);

const DetailItem: React.FC<{ label: string; children: React.ReactNode; }> = ({ label, children }) => (
    <div className="py-1"><dt className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</dt><dd className="mt-1 text-sm text-slate-900 dark:text-slate-200">{children || '-'}</dd></div>
);

const ORDER_STATUSES = ['draft', 'confirmed', 'in_production', 'shipped', 'invoiced', 'completed'] as const;
const ORDER_STATUS_MAP: Record<typeof ORDER_STATUSES[number], string> = {
    draft: '下書き', confirmed: '確定済', in_production: '生産中', shipped: '出荷済', invoiced: '請求済', completed: '完了'
};

const SalesOrdersView: React.FC = () => {
    const { items, isLoading, isModalOpen, modalMode, currentItem, searchTerm, setSearchTerm, openModal, closeModal, createItem, updateItem, deleteItem, isMutating } = useCrud(
        'sales_orders', 'id',
        (item: SalesOrder, term) => item.title.toLowerCase().includes(term.toLowerCase()),
        { column: 'order_date', ascending: false }
    );
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [formState, setFormState] = useState<Partial<SalesOrder>>({});
    const [aiRisk, setAiRisk] = useState('');
    const [isAiLoading, setIsAiLoading] = useState(false);

    useEffect(() => {
        const fetchCustomers = async () => {
            const { data } = await (supabase.from('customers') as any).select('id, company_name');
            setCustomers(data || []);
        };
        fetchCustomers();
    }, []);

    const customersMap = React.useMemo(() => new Map(customers.map(c => [c.id, c.company_name])), [customers]);

    useEffect(() => {
        setAiRisk('');
        if (modalMode === 'detail' && currentItem) {
            setIsAiLoading(true);
            analyzeSalesOrderRisk(currentItem).then(setAiRisk).finally(() => setIsAiLoading(false));
        }
        if (modalMode === 'create') {
            setFormState({ order_date: new Date().toISOString().split('T')[0], status: 'draft', total_amount: 0 });
        } else {
            setFormState(currentItem || {});
        }
    }, [modalMode, currentItem]);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormState(p => ({ ...p, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = { ...formState, total_amount: Number(formState.total_amount) || 0 };
        if (modalMode === 'create') createItem(payload as any);
        else if (modalMode === 'edit') updateItem(payload as any);
    };

    return (
        <div className="space-y-4">
            <Card>
                <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <h2 className="text-xl font-semibold">受注管理</h2>
                    <div className="flex items-center gap-4"><Input placeholder="案件名で検索..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} /><Button onClick={() => openModal('create')}>新規受注作成</Button></div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                            <tr>{['受注日', '顧客名', '案件名', '納期', '合計金額', 'ステータス', '操作'].map(h => <th key={h} className="px-6 py-3">{h}</th>)}</tr>
                        </thead>
                        <tbody>
                            {isLoading ? Array.from({length: 5}).map((_, i) => <tr key={i}><td colSpan={7} className="px-6 py-4"><Skeleton className="h-4 w-full" /></td></tr>) :
                            items.map(order => (
                                <tr key={order.id} className="border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                    <td className="px-6 py-4">{order.order_date}</td>
                                    <td className="px-6 py-4">{customersMap.get(order.customer_id) || 'N/A'}</td>
                                    <td className="px-6 py-4 font-medium">{order.title}</td>
                                    <td className="px-6 py-4">{order.delivery_date}</td>
                                    <td className="px-6 py-4 text-right">¥{order.total_amount.toLocaleString()}</td>
                                    <td className="px-6 py-4"><Badge status={ORDER_STATUS_MAP[order.status]} /></td>
                                    <td className="px-6 py-4"><div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => openModal('detail', order)}><EyeIcon className="w-4 h-4"/></Button><Button size="sm" variant="secondary" onClick={() => openModal('edit', order)}><PencilIcon className="w-4 h-4"/></Button><Button size="sm" variant="secondary" onClick={() => openModal('delete', order)}><TrashIcon className="w-4 h-4"/></Button></div></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            <Modal isOpen={isModalOpen} onClose={closeModal} title={
                modalMode === 'create' ? '新規受注作成' :
                modalMode === 'edit' ? '受注編集' :
                modalMode === 'detail' ? '受注詳細' : '確認'
            }>
                {modalMode === 'create' || modalMode === 'edit' ? (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <FormRow><FormLabel htmlFor="title">案件名</FormLabel><FormControl><Input id="title" name="title" value={formState.title || ''} onChange={handleFormChange} required/></FormControl></FormRow>
                        <FormRow><FormLabel htmlFor="customer_id">顧客</FormLabel><FormControl><Select id="customer_id" name="customer_id" value={formState.customer_id || ''} onChange={handleFormChange} required><option value="" disabled>選択...</option>{customers.map(c=><option key={c.id} value={c.id}>{c.company_name}</option>)}</Select></FormControl></FormRow>
                        <FormRow><FormLabel htmlFor="order_date">受注日</FormLabel><FormControl><Input type="date" id="order_date" name="order_date" value={formState.order_date || ''} onChange={handleFormChange} required/></FormControl></FormRow>
                        <FormRow><FormLabel htmlFor="delivery_date">納期</FormLabel><FormControl><Input type="date" id="delivery_date" name="delivery_date" value={formState.delivery_date || ''} onChange={handleFormChange} required/></FormControl></FormRow>
                        <FormRow><FormLabel htmlFor="total_amount">合計金額</FormLabel><FormControl><Input type="number" id="total_amount" name="total_amount" value={formState.total_amount || ''} onChange={handleFormChange} required/></FormControl></FormRow>
                        <FormRow><FormLabel htmlFor="status">ステータス</FormLabel><FormControl><Select id="status" name="status" value={formState.status || ''} onChange={handleFormChange} required>{ORDER_STATUSES.map(s=><option key={s} value={s}>{ORDER_STATUS_MAP[s]}</option>)}</Select></FormControl></FormRow>
                        <div className="flex justify-end gap-2 pt-4"><Button variant="secondary" onClick={closeModal}>キャンセル</Button><Button type="submit" loading={isMutating}>保存</Button></div>
                    </form>
                ) : modalMode === 'detail' ? (
                    <div className="space-y-6">
                        <dl className="grid grid-cols-2 gap-x-4"><DetailItem label="顧客名">{customersMap.get(currentItem!.customer_id)}</DetailItem><DetailItem label="案件名">{currentItem!.title}</DetailItem><DetailItem label="受注日">{currentItem!.order_date}</DetailItem><DetailItem label="納期">{currentItem!.delivery_date}</DetailItem><DetailItem label="合計金額">¥{currentItem!.total_amount.toLocaleString()}</DetailItem><DetailItem label="ステータス"><Badge status={ORDER_STATUS_MAP[currentItem!.status]} /></DetailItem></dl>
                        <div className="p-4 bg-slate-100 dark:bg-slate-900/50 rounded-lg"><h4 className="flex items-center text-md font-semibold mb-2"><SparklesIcon className="w-5 h-5 mr-2 text-sky-500" />AIによる潜在リスク分析</h4>{isAiLoading ? <Skeleton className="h-12 w-full"/> : <p className="text-sm whitespace-pre-wrap">{aiRisk}</p>}</div>
                        <div className="flex justify-end"><Button variant="secondary" onClick={closeModal}>閉じる</Button></div>
                    </div>
                ) : (
                    <div><p>本当にこの受注を削除しますか？</p><div className="flex justify-end gap-2 pt-4"><Button variant="secondary" onClick={closeModal}>キャンセル</Button><Button variant="danger" onClick={() => deleteItem()} loading={isMutating}>削除</Button></div></div>
                )}
            </Modal>
        </div>
    );
};

export default SalesOrdersView;
