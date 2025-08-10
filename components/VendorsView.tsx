import React, { useState, useEffect } from 'react';
import { type PaymentRecipient } from '../types.ts';
import { useCrud } from '../hooks/useCrud.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import Modal from './ui/Modal.tsx';
import { Input, Textarea, Select, FormSection, FormRow, FormLabel, FormControl } from './ui/Form.tsx';

// Action Icons
const EyeIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>);
const PencilIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" /></svg>);
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.124-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.077-2.09.921-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>);

// Skeleton Loader
const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-md ${className}`} />
);

type FormState = Omit<PaymentRecipient, 'id' | 'created_at' | 'updated_at' | 'payment_amount' | 'transfer_fee' | 'transfer_amount' | 'payment_date' | 'cash_payment' | 'bill_payment' | 'endorsed_bill_payment' | 'beginning_balance' | 'recorded_amount' | 'payment_made' | 'ending_balance' | 'current_month_recorded' | 'current_month_paid' | 'current_month_balance'>;

const DetailSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div>
        <h4 className="text-md font-semibold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 pb-2 mb-2">{title}</h4>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">{children}</dl>
    </div>
);

const DetailItem: React.FC<{ label: string; children: React.ReactNode; fullWidth?: boolean }> = ({ label, children, fullWidth = false }) => (
    <div className={`py-1 ${fullWidth ? 'sm:col-span-2' : ''}`}>
        <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</dt>
        <dd className="mt-1 text-sm text-slate-900 dark:text-slate-200 whitespace-pre-wrap">{children || '-'}</dd>
    </div>
);

const VendorsView: React.FC = () => {
    const { items: filteredVendors, isLoading, error, isModalOpen, modalMode, currentItem, searchTerm, setSearchTerm, openModal, closeModal, createItem, updateItem, deleteItem, isMutating } = useCrud(
        'payment_recipients',
        'id',
        (item: PaymentRecipient, term) => 
            item.recipient_name.toLowerCase().includes(term.toLowerCase()) ||
            (item.recipient_code || '').toLowerCase().includes(term.toLowerCase()) ||
            (item.company_name || '').toLowerCase().includes(term.toLowerCase()) ||
            (item.contact_person || '').toLowerCase().includes(term.toLowerCase())
    );

    const initialFormState: FormState = {
        recipient_name: '', recipient_code: '', company_name: '', postal_code: '', address1: '', address2: '',
        branch_or_department: '', contact_person: '', phone_number: '', fax_number: '', bank_name: '',
        bank_code: '', branch_name: '', branch_code: '', account_type: '普通', account_number: '', account_holder: '',
        remarks: '', transfer_type: '', line_group: '', bank_subject_code: '', bank_subsidiary_code: '',
        payment_category: '', payment_month: '', allocation: '', liability_category: ''
    };

    const [formState, setFormState] = useState<FormState>(initialFormState);

    useEffect(() => {
        if (modalMode === 'edit' && currentItem) {
            const current: any = {};
            for (const key in initialFormState) {
                current[key] = (currentItem as any)[key] ?? '';
            }
            setFormState(current);
        } else if (modalMode === 'create') {
            setFormState(initialFormState);
        }
    }, [modalMode, currentItem]);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const vendorData: { [key: string]: any } = {};
         for (const key in formState) {
            const value = formState[key as keyof FormState];
            vendorData[key] = value === '' ? null : value;
        }

        if (modalMode === 'create') {
            await createItem(vendorData as any);
        } else if (modalMode === 'edit') {
            await updateItem(vendorData as any);
        }
    };
    
    const renderLoadingSkeleton = () => (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                    <tr>
                        <th scope="col" className="px-6 py-3">支払先名</th>
                        <th scope="col" className="px-6 py-3">会社名</th>
                        <th scope="col" className="px-6 py-3">担当者名</th>
                        <th scope="col" className="px-6 py-3">電話番号</th>
                        <th scope="col" className="px-6 py-3 text-right">操作</th>
                    </tr>
                </thead>
                <tbody>
                    {Array.from({ length: 5 }).map((_, index) => (
                        <tr key={index} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                            <td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-32" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                            <td className="px-6 py-4"><Skeleton className="h-4 w-24" /></td>
                            <td className="px-6 py-4 text-right">
                                <div className="flex justify-end items-center space-x-2">
                                    <Skeleton className="h-5 w-5 rounded-full" />
                                    <Skeleton className="h-5 w-5 rounded-full" />
                                    <Skeleton className="h-5 w-5 rounded-full" />
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
    
    const getModalContent = () => {
        switch (modalMode) {
            case 'create':
            case 'edit':
                return {
                    title: modalMode === 'create' ? '新規支払先作成' : '支払先編集',
                    body: (
                        <form id="vendor-form" onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                            <FormSection title="基本情報">
                                <FormRow>
                                    <FormLabel htmlFor="recipient_name" required>支払先</FormLabel>
                                    <FormControl>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <Input placeholder="支払先名" id="recipient_name" name="recipient_name" value={formState.recipient_name || ''} onChange={handleFormChange} required />
                                            <Input placeholder="支払先コード" id="recipient_code" name="recipient_code" value={formState.recipient_code || ''} onChange={handleFormChange}/>
                                        </div>
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="company_name">会社名</FormLabel>
                                    <FormControl>
                                        <Input id="company_name" name="company_name" value={formState.company_name || ''} onChange={handleFormChange} />
                                    </FormControl>
                                </FormRow>
                            </FormSection>

                             <FormSection title="連絡先情報">
                                <FormRow>
                                    <FormLabel htmlFor="contact_person">担当者</FormLabel>
                                    <FormControl>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <Input placeholder="担当者名" id="contact_person" name="contact_person" value={formState.contact_person || ''} onChange={handleFormChange} />
                                            <Input placeholder="部署名" id="branch_or_department" name="branch_or_department" value={formState.branch_or_department || ''} onChange={handleFormChange} />
                                        </div>
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="phone_number">連絡先</FormLabel>
                                    <FormControl>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                           <Input placeholder="電話番号" id="phone_number" name="phone_number" value={formState.phone_number || ''} onChange={handleFormChange} />
                                           <Input placeholder="FAX番号" id="fax_number" name="fax_number" value={formState.fax_number || ''} onChange={handleFormChange} />
                                        </div>
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="postal_code">住所</FormLabel>
                                    <FormControl>
                                         <Input className="max-w-xs mb-2" placeholder="郵便番号" id="postal_code" name="postal_code" value={formState.postal_code || ''} onChange={handleFormChange} />
                                         <Input className="mb-2" placeholder="住所1" id="address1" name="address1" value={formState.address1 || ''} onChange={handleFormChange} />
                                         <Input placeholder="住所2" id="address2" name="address2" value={formState.address2 || ''} onChange={handleFormChange} />
                                    </FormControl>
                                </FormRow>
                            </FormSection>
                            
                            <FormSection title="口座情報">
                                <FormRow>
                                    <FormLabel htmlFor="bank_name">銀行</FormLabel>
                                    <FormControl>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <Input placeholder="銀行名" id="bank_name" name="bank_name" value={formState.bank_name || ''} onChange={handleFormChange} />
                                            <Input placeholder="銀行コード" id="bank_code" name="bank_code" value={formState.bank_code || ''} onChange={handleFormChange} />
                                        </div>
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="branch_name">支店</FormLabel>
                                    <FormControl>
                                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <Input placeholder="支店名" id="branch_name" name="branch_name" value={formState.branch_name || ''} onChange={handleFormChange} />
                                            <Input placeholder="支店コード" id="branch_code" name="branch_code" value={formState.branch_code || ''} onChange={handleFormChange} />
                                        </div>
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="account_type">口座種別</FormLabel>
                                    <FormControl>
                                        <Select id="account_type" name="account_type" value={formState.account_type || '普通'} onChange={handleFormChange}>
                                            <option>普通</option>
                                            <option>当座</option>
                                            <option>その他</option>
                                        </Select>
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="account_number">口座番号</FormLabel>
                                    <FormControl>
                                        <Input id="account_number" name="account_number" value={formState.account_number || ''} onChange={handleFormChange} />
                                    </FormControl>
                                </FormRow>
                                <FormRow>
                                    <FormLabel htmlFor="account_holder">口座名義</FormLabel>
                                    <FormControl>
                                        <Input id="account_holder" name="account_holder" value={formState.account_holder || ''} onChange={handleFormChange} />
                                    </FormControl>
                                </FormRow>
                            </FormSection>

                            <FormSection title="その他">
                                <FormRow>
                                    <FormLabel htmlFor="remarks">備考</FormLabel>
                                    <FormControl>
                                        <Textarea id="remarks" name="remarks" value={formState.remarks || ''} onChange={handleFormChange} rows={3}/>
                                    </FormControl>
                                </FormRow>
                            </FormSection>
                        </form>
                    ),
                    footer: (
                        <div className="flex space-x-2">
                            <Button variant="secondary" onClick={closeModal} disabled={isMutating}>キャンセル</Button>
                            <Button variant="primary" type="submit" form="vendor-form" loading={isMutating}>{modalMode === 'create' ? '保存' : '更新'}</Button>
                        </div>
                    )
                };
            case 'detail':
                return {
                    title: '支払先詳細',
                    body: (
                        <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
                           <DetailSection title="基本情報">
                               <DetailItem label="支払先名">{currentItem?.recipient_name}</DetailItem>
                               <DetailItem label="支払先コード">{currentItem?.recipient_code}</DetailItem>
                               <DetailItem label="会社名">{currentItem?.company_name}</DetailItem>
                           </DetailSection>
                           <DetailSection title="連絡先情報">
                               <DetailItem label="担当者名">{currentItem?.contact_person}</DetailItem>
                               <DetailItem label="部署名">{currentItem?.branch_or_department}</DetailItem>
                               <DetailItem label="電話番号">{currentItem?.phone_number}</DetailItem>
                               <DetailItem label="FAX番号">{currentItem?.fax_number}</DetailItem>
                               <DetailItem label="郵便番号">{currentItem?.postal_code}</DetailItem>
                               <DetailItem label="住所" fullWidth>{`${currentItem?.address1 || ''} ${currentItem?.address2 || ''}`.trim()}</DetailItem>
                           </DetailSection>
                           <DetailSection title="口座情報">
                               <DetailItem label="銀行名">{currentItem?.bank_name}</DetailItem>
                               <DetailItem label="銀行コード">{currentItem?.bank_code}</DetailItem>
                               <DetailItem label="支店名">{currentItem?.branch_name}</DetailItem>
                               <DetailItem label="支店コード">{currentItem?.branch_code}</DetailItem>
                               <DetailItem label="口座種別">{currentItem?.account_type}</DetailItem>
                               <DetailItem label="口座番号">{currentItem?.account_number}</DetailItem>
                               <DetailItem label="口座名義">{currentItem?.account_holder}</DetailItem>
                           </DetailSection>
                           <DetailSection title="その他">
                               <DetailItem label="備考" fullWidth>{currentItem?.remarks}</DetailItem>
                           </DetailSection>
                        </div>
                    ),
                    footer: <Button variant="secondary" onClick={closeModal}>閉じる</Button>
                };
            case 'delete':
                return {
                    title: '支払先削除',
                    body: <p>本当に「{currentItem?.recipient_name}」を削除しますか？この操作は取り消せません。</p>,
                    footer: (
                        <div className="flex space-x-2">
                            <Button variant="secondary" onClick={closeModal} disabled={isMutating}>キャンセル</Button>
                            <Button variant="danger" onClick={() => deleteItem()} loading={isMutating}>削除</Button>
                        </div>
                    )
                };
            default: return { title: '', body: null, footer: null };
        }
    };
    
    const { title, body, footer } = getModalContent();

    return (
        <div className="space-y-4">
            <Card>
                <div className="p-5 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">支払先管理一覧</h2>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full sm:w-auto">
                        <Input
                            id="vendor-search"
                            name="vendor-search"
                            type="text"
                            placeholder="支払先名, 会社名, コード等で検索..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full sm:w-64"
                        />
                        <Button onClick={() => openModal('create')} className="w-full sm:w-auto">新規作成</Button>
                    </div>
                </div>
                {isLoading ? renderLoadingSkeleton() :
                 error ? <div className="p-6 text-center text-red-500">{error}</div> :
                (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700/50 dark:text-slate-300">
                            <tr>
                                <th scope="col" className="px-6 py-3">支払先名</th>
                                <th scope="col" className="px-6 py-3">会社名</th>
                                <th scope="col" className="px-6 py-3">担当者名</th>
                                <th scope="col" className="px-6 py-3">電話番号</th>
                                <th scope="col" className="px-6 py-3 text-right">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredVendors.length > 0 ? (
                                filteredVendors.map((vendor: PaymentRecipient) => (
                                    <tr key={vendor.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700">
                                        <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">{vendor.recipient_name}</td>
                                        <td className="px-6 py-4">{vendor.company_name || '-'}</td>
                                        <td className="px-6 py-4">{vendor.contact_person || '-'}</td>
                                        <td className="px-6 py-4">{vendor.phone_number || '-'}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end items-center space-x-2">
                                                <button onClick={() => openModal('detail', vendor)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-500"><EyeIcon className="w-5 h-5" /></button>
                                                <button onClick={() => openModal('edit', vendor)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-green-500"><PencilIcon className="w-5 h-5" /></button>
                                                <button onClick={() => openModal('delete', vendor)} className="p-1 text-slate-500 dark:text-slate-400 hover:text-red-500"><TrashIcon className="w-5 h-5" /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={5} className="text-center py-10 text-slate-500 dark:text-slate-400">
                                        表示する支払先がありません。
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                )}
            </Card>
            <Modal isOpen={isModalOpen} onClose={closeModal} title={title} footer={footer}>
                {body}
            </Modal>
        </div>
    );
};

export default VendorsView;