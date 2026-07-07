'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { invoicesApi, customersApi, productsApi } from '@/lib/api';
import { formatCurrency, formatDate, getErrorMessage, toast } from '@/lib/utils';
import { Plus, Eye, Trash2, Download, CheckCircle, XCircle, ChevronLeft, ChevronRight, IndianRupee } from 'lucide-react';
import { Button, Modal, StatusBadge, PageHeader, SearchInput, TableWrapper, Badge, Select, Spinner, EmptyState, StatCard, FormRow, Input, Textarea } from '@/components/ui';
import Link from 'next/link';

const INDIAN_STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu and Kashmir','Ladakh','Puducherry','Chandigarh'];

export default function InvoicesPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modal, setModal] = useState(false);
  const [payModal, setPayModal] = useState<any>(null);
  const [form, setForm] = useState<any>({ customerId: '', invoiceType: 'TAX_INVOICE', isInterState: false, items: [{ productId: '', quantity: 1, rate: '', taxRate: 18, discount: 0 }], discountAmount: 0, transportCharge: 0, paymentTerms: '30 days net', notes: '', dueDate: '' });
  const [payForm, setPayForm] = useState({ amount: '', paymentMode: 'BANK_TRANSFER', reference: '', notes: '' });

  const { data, isLoading } = useQuery({ queryKey: ['invoices', page, search, statusFilter], queryFn: () => invoicesApi.list({ page, limit: 20, search: search || undefined, status: statusFilter || undefined }) });
  const { data: customersData } = useQuery({ queryKey: ['customers-all'], queryFn: () => customersApi.list({ limit: 200 }) });
  const { data: productsData } = useQuery({ queryKey: ['products-all'], queryFn: () => productsApi.list({ limit: 200 }) });

  const d = data as any;
  const invoices = d?.data || [];
  const pagination = d?.pagination;
  const customers = (customersData as any)?.data || [];
  const products = (productsData as any)?.data || [];

  const createMut = useMutation({ mutationFn: invoicesApi.create, onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoices'] }); setModal(false); toast('Invoice created!', 'success'); resetForm(); }, onError: (e) => toast(getErrorMessage(e), 'error') });
  const payMut = useMutation({ mutationFn: ({ id, data }: any) => invoicesApi.addPayment(id, data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoices'] }); setPayModal(null); toast('Payment recorded!', 'success'); }, onError: (e) => toast(getErrorMessage(e), 'error') });
  const deleteMut = useMutation({ mutationFn: invoicesApi.delete, onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoices'] }); toast('Invoice deleted', 'success'); }, onError: (e) => toast(getErrorMessage(e), 'error') });

  const resetForm = () => setForm({ customerId: '', invoiceType: 'TAX_INVOICE', isInterState: false, items: [{ productId: '', quantity: 1, rate: '', taxRate: 18, discount: 0 }], discountAmount: 0, transportCharge: 0, paymentTerms: '30 days net', notes: '', dueDate: '' });

  const addItem = () => setForm((f: any) => ({ ...f, items: [...f.items, { productId: '', quantity: 1, rate: '', taxRate: 18, discount: 0 }] }));
  const removeItem = (i: number) => setForm((f: any) => ({ ...f, items: f.items.filter((_: any, idx: number) => idx !== i) }));
  const updateItem = (i: number, field: string, val: any) => setForm((f: any) => {
    const items = [...f.items];
    items[i] = { ...items[i], [field]: val };
    if (field === 'productId') {
      const prod = products.find((p: any) => p.id === val);
      if (prod) { items[i].rate = String(prod.sellingRate); items[i].taxRate = prod.taxRate; }
    }
    return { ...f, items };
  });

  const calcTotals = () => {
    let subtotal = 0, tax = 0;
    form.items.forEach((item: any) => {
      const amt = (parseFloat(item.quantity) || 0) * (parseFloat(item.rate) || 0);
      const disc = parseFloat(item.discount) || 0;
      const net = amt - disc;
      const t = (net * (parseFloat(item.taxRate) || 18)) / 100;
      subtotal += net; tax += t;
    });
    const total = subtotal + tax - (parseFloat(form.discountAmount) || 0) + (parseFloat(form.transportCharge) || 0);
    return { subtotal, tax, total };
  };

  const totals = calcTotals();

  const handleSubmit = () => {
    if (!form.customerId) { toast('Select a customer', 'error'); return; }
    if (form.items.some((i: any) => !i.productId || !i.rate)) { toast('Fill all item details', 'error'); return; }
    createMut.mutate({ ...form, items: form.items.map((i: any) => ({ ...i, quantity: parseInt(i.quantity), rate: parseFloat(i.rate), discount: parseFloat(i.discount) || 0 })) });
  };

  const totalsDisplay = [
    { label: 'Total Invoices', value: pagination?.total || 0, prefix: '' },
    { label: 'Month Revenue', value: invoices.reduce((s: number, i: any) => s + Number(i.totalAmount || 0), 0), prefix: '₹' },
    { label: 'Collected', value: invoices.reduce((s: number, i: any) => s + Number(i.paidAmount || 0), 0), prefix: '₹' },
    { label: 'Outstanding', value: invoices.reduce((s: number, i: any) => s + Number(i.balanceAmount || 0), 0), prefix: '₹' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Invoices" subtitle="Create and manage GST invoices" actions={<Button onClick={() => setModal(true)}><Plus className="h-4 w-4" /> New Invoice</Button>} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {totalsDisplay.map((t) => (
          <div key={t.label} className="metric-card">
            <p className="text-xl font-bold font-display">{t.prefix}{typeof t.value === 'number' && t.prefix ? t.value.toLocaleString('en-IN', { maximumFractionDigits: 0 }) : t.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{t.label}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <div className="flex-1 max-w-sm"><SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search invoice, customer..." /></div>
        <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-40">
          <option value="">All Status</option>
          <option value="DRAFT">Draft</option>
          <option value="SENT">Sent</option>
          <option value="PARTIALLY_PAID">Partial</option>
          <option value="PAID">Paid</option>
          <option value="OVERDUE">Overdue</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
      </div>

      <div className="glass rounded-xl border border-border/50 overflow-hidden">
        {isLoading ? <div className="flex items-center justify-center py-20"><Spinner size="lg" /></div> : invoices.length === 0 ? (
          <EmptyState icon={<IndianRupee className="h-8 w-8" />} title="No invoices found" description="Create your first invoice" action={<Button onClick={() => setModal(true)}><Plus className="h-4 w-4" />New Invoice</Button>} />
        ) : (
          <TableWrapper>
            <thead><tr><th>Invoice #</th><th>Customer</th><th>Date</th><th>Due Date</th><th>Amount</th><th>Paid</th><th>Balance</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {invoices.map((inv: any) => (
                <tr key={inv.id}>
                  <td><Link href={`/dashboard/invoices/${inv.id}`} className="text-primary hover:underline font-medium">{inv.invoiceNumber}</Link></td>
                  <td><div><p className="font-medium text-sm">{inv.customer?.name}</p></div></td>
                  <td><span className="text-xs">{formatDate(inv.invoiceDate)}</span></td>
                  <td><span className={`text-xs ${inv.dueDate && new Date(inv.dueDate) < new Date() && inv.status !== 'PAID' ? 'text-danger' : 'text-muted-foreground'}`}>{inv.dueDate ? formatDate(inv.dueDate) : '—'}</span></td>
                  <td><span className="font-semibold">{formatCurrency(inv.totalAmount)}</span></td>
                  <td><span className="text-success text-sm">{formatCurrency(inv.paidAmount)}</span></td>
                  <td><span className={Number(inv.balanceAmount) > 0 ? 'text-danger font-semibold' : 'text-muted-foreground text-xs'}>{formatCurrency(inv.balanceAmount)}</span></td>
                  <td><StatusBadge status={inv.status} /></td>
                  <td>
                    <div className="flex items-center gap-1">
                      <Link href={`/dashboard/invoices/${inv.id}`}><Button variant="ghost" size="icon-sm"><Eye className="h-3.5 w-3.5" /></Button></Link>
                      {inv.status !== 'PAID' && inv.status !== 'CANCELLED' && (
                        <Button variant="ghost" size="icon-sm" onClick={() => { setPayModal(inv); setPayForm({ amount: String(inv.balanceAmount), paymentMode: 'BANK_TRANSFER', reference: '', notes: '' }); }} className="hover:text-success">
                          <CheckCircle className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {inv.status === 'DRAFT' && <Button variant="ghost" size="icon-sm" onClick={() => deleteMut.mutate(inv.id)} className="hover:text-danger"><Trash2 className="h-3.5 w-3.5" /></Button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrapper>
        )}
        {pagination?.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-border/50">
            <p className="text-xs text-muted-foreground">Page {pagination.page} of {pagination.totalPages}</p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPage(p => p-1)} disabled={!pagination.hasPrev}><ChevronLeft className="h-3.5 w-3.5" /></Button>
              <Button variant="secondary" size="sm" onClick={() => setPage(p => p+1)} disabled={!pagination.hasNext}><ChevronRight className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
        )}
      </div>

      {/* Create Invoice Modal */}
      <Modal open={modal} onClose={() => { setModal(false); resetForm(); }} title="Create Invoice" size="2xl">
        <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <FormRow>
            <Select label="Customer *" value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })}>
              <option value="">Select customer...</option>
              {customers.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.companyName ? `(${c.companyName})` : ''}</option>)}
            </Select>
            <Select label="Invoice Type" value={form.invoiceType} onChange={e => setForm({ ...form, invoiceType: e.target.value })}>
              <option value="TAX_INVOICE">Tax Invoice</option>
              <option value="GST_INVOICE">GST Invoice</option>
              <option value="PROFORMA_INVOICE">Proforma Invoice</option>
              <option value="DELIVERY_CHALLAN">Delivery Challan</option>
            </Select>
          </FormRow>
          <FormRow>
            <Input label="Due Date" type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
            <div className="flex items-center gap-3 pt-6">
              <input type="checkbox" id="inter" checked={form.isInterState} onChange={e => setForm({ ...form, isInterState: e.target.checked })} className="w-4 h-4 rounded border-border bg-input accent-primary" />
              <label htmlFor="inter" className="text-sm text-foreground">Inter-State Sale (IGST)</label>
            </div>
          </FormRow>

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Line Items</label>
              <Button variant="ghost" size="sm" onClick={addItem}><Plus className="h-3.5 w-3.5" />Add Row</Button>
            </div>
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-muted/30">
                  <tr>
                    <th className="px-3 py-2 text-left text-muted-foreground">Product</th>
                    <th className="px-3 py-2 text-left text-muted-foreground w-20">Qty</th>
                    <th className="px-3 py-2 text-left text-muted-foreground w-28">Rate (₹)</th>
                    <th className="px-3 py-2 text-left text-muted-foreground w-20">Tax%</th>
                    <th className="px-3 py-2 text-left text-muted-foreground w-24">Discount</th>
                    <th className="px-3 py-2 text-right text-muted-foreground w-28">Total</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {form.items.map((item: any, i: number) => {
                    const amt = (parseFloat(item.quantity) || 0) * (parseFloat(item.rate) || 0);
                    const disc = parseFloat(item.discount) || 0;
                    const net = amt - disc;
                    const tax = (net * (parseFloat(item.taxRate) || 18)) / 100;
                    return (
                      <tr key={i}>
                        <td className="px-2 py-1.5">
                          <select value={item.productId} onChange={e => updateItem(i, 'productId', e.target.value)} className="w-full bg-transparent text-xs text-foreground focus:outline-none">
                            <option value="">Select product</option>
                            {products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                        </td>
                        <td className="px-2 py-1.5"><input type="number" value={item.quantity} onChange={e => updateItem(i, 'quantity', e.target.value)} className="w-full bg-transparent text-xs text-foreground focus:outline-none" min={1} /></td>
                        <td className="px-2 py-1.5"><input type="number" value={item.rate} onChange={e => updateItem(i, 'rate', e.target.value)} className="w-full bg-transparent text-xs text-foreground focus:outline-none" step="0.01" /></td>
                        <td className="px-2 py-1.5"><input type="number" value={item.taxRate} onChange={e => updateItem(i, 'taxRate', e.target.value)} className="w-full bg-transparent text-xs text-foreground focus:outline-none" /></td>
                        <td className="px-2 py-1.5"><input type="number" value={item.discount} onChange={e => updateItem(i, 'discount', e.target.value)} className="w-full bg-transparent text-xs text-foreground focus:outline-none" /></td>
                        <td className="px-2 py-1.5 text-right font-medium">{formatCurrency(net + tax)}</td>
                        <td className="px-2 py-1.5"><button onClick={() => removeItem(i)} className="text-muted-foreground hover:text-danger p-0.5"><XCircle className="h-3.5 w-3.5" /></button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <FormRow>
            <Input label="Discount (₹)" value={form.discountAmount} onChange={e => setForm({ ...form, discountAmount: e.target.value })} type="number" step="0.01" />
            <Input label="Transport Charges (₹)" value={form.transportCharge} onChange={e => setForm({ ...form, transportCharge: e.target.value })} type="number" step="0.01" />
          </FormRow>
          <Input label="Payment Terms" value={form.paymentTerms} onChange={e => setForm({ ...form, paymentTerms: e.target.value })} placeholder="30 days net" />
          <Textarea label="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Additional notes..." />

          {/* Totals */}
          <div className="bg-muted/30 rounded-lg p-4 space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-medium">{formatCurrency(totals.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Tax ({form.isInterState ? 'IGST' : 'CGST+SGST'})</span><span>{formatCurrency(totals.tax)}</span></div>
            {parseFloat(form.discountAmount) > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span className="text-danger">-{formatCurrency(parseFloat(form.discountAmount))}</span></div>}
            {parseFloat(form.transportCharge) > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Transport</span><span>{formatCurrency(parseFloat(form.transportCharge))}</span></div>}
            <div className="flex justify-between pt-2 border-t border-border font-bold text-base"><span>Total Amount</span><span className="text-primary">{formatCurrency(totals.total)}</span></div>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-border">
          <Button variant="secondary" onClick={() => { setModal(false); resetForm(); }}>Cancel</Button>
          <Button onClick={handleSubmit} loading={createMut.isPending}>Create Invoice</Button>
        </div>
      </Modal>

      {/* Payment Modal */}
      <Modal open={!!payModal} onClose={() => setPayModal(null)} title={`Record Payment — ${payModal?.invoiceNumber}`} size="md">
        <div className="space-y-4">
          <div className="bg-muted/30 rounded-lg p-3 text-sm flex justify-between">
            <span className="text-muted-foreground">Balance Due</span>
            <span className="font-bold text-danger">{formatCurrency(payModal?.balanceAmount)}</span>
          </div>
          <Input label="Payment Amount (₹) *" value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: e.target.value })} type="number" step="0.01" />
          <Select label="Payment Mode" value={payForm.paymentMode} onChange={e => setPayForm({ ...payForm, paymentMode: e.target.value })}>
            {['CASH', 'BANK_TRANSFER', 'NEFT', 'RTGS', 'IMPS', 'UPI', 'CHEQUE'].map(m => <option key={m} value={m}>{m}</option>)}
          </Select>
          <Input label="Reference / UTR" value={payForm.reference} onChange={e => setPayForm({ ...payForm, reference: e.target.value })} placeholder="Transaction ID, cheque number..." />
          <Textarea label="Notes" value={payForm.notes} onChange={e => setPayForm({ ...payForm, notes: e.target.value })} rows={2} />
        </div>
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-border">
          <Button variant="secondary" onClick={() => setPayModal(null)}>Cancel</Button>
          <Button onClick={() => payMut.mutate({ id: payModal.id, data: { ...payForm, amount: parseFloat(payForm.amount) } })} loading={payMut.isPending} variant="success">Record Payment</Button>
        </div>
      </Modal>
    </div>
  );
}
