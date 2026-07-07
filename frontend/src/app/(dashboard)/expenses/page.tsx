'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { expensesApi } from '@/lib/api';
import { formatCurrency, formatDate, getErrorMessage, toast } from '@/lib/utils';
import { Plus, TrendingDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Modal, PageHeader, SearchInput, Select, Input, Textarea, TableWrapper, Badge, Spinner, EmptyState, FormRow } from '@/components/ui';

const CATEGORIES = ['Raw Material','Salary & Wages','Transport','Electricity','Rent','Repair & Maintenance','Marketing','Printing','Packaging','Miscellaneous'];

export default function ExpensesPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [catF, setCatF] = useState('');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ category:'', subCategory:'', description:'', amount:'', expenseDate:new Date().toISOString().split('T')[0], paymentMode:'CASH', vendorName:'', reference:'', notes:'' });

  const { data, isLoading } = useQuery({ queryKey:['expenses',page,catF], queryFn:()=>expensesApi.list({page,limit:20,category:catF||undefined}) });
  const { data: cats } = useQuery({ queryKey:['expense-categories'], queryFn:expensesApi.categories });

  const expenses = (data as any)?.data || [];
  const pagination = (data as any)?.pagination;
  const catStats = (cats as any) || [];

  const createMut = useMutation({
    mutationFn: expensesApi.create,
    onSuccess: () => { qc.invalidateQueries({queryKey:['expenses']}); qc.invalidateQueries({queryKey:['expense-categories']}); setModal(false); toast('Expense recorded!','success'); reset(); },
    onError: (e) => toast(getErrorMessage(e),'error'),
  });

  const reset = () => setForm({ category:'', subCategory:'', description:'', amount:'', expenseDate:new Date().toISOString().split('T')[0], paymentMode:'CASH', vendorName:'', reference:'', notes:'' });

  const totalThisMonth = expenses.reduce((s: number, e: any) => s + Number(e.amount), 0);

  return (
    <div className="space-y-5">
      <PageHeader title="Expenses" subtitle="Track all business expenses" actions={<Button onClick={()=>setModal(true)}><Plus className="h-4 w-4"/>Record Expense</Button>}/>

      {/* Category stats */}
      {catStats.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {catStats.slice(0,4).map((c:any) => (
            <div key={c.category} className="metric-card cursor-pointer" onClick={()=>setCatF(catF===c.category?'':c.category)}>
              <p className="text-base font-bold font-display">{formatCurrency(c._sum.amount||0)}</p>
              <p className="text-xs text-muted-foreground mt-1 truncate">{c.category}</p>
              <p className="text-[10px] text-muted-foreground/60">{c._count} entries</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-3">
        <Select value={catF} onChange={e=>setCatF(e.target.value)} className="w-48">
          <option value="">All Categories</option>
          {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
        </Select>
        {catF && <Button variant="ghost" size="sm" onClick={()=>setCatF('')}>Clear filter</Button>}
      </div>

      <div className="glass rounded-xl border border-border/50 overflow-hidden">
        {isLoading ? <div className="flex items-center justify-center py-20"><Spinner size="lg"/></div> : expenses.length===0 ? (
          <EmptyState icon={<TrendingDown className="h-8 w-8"/>} title="No expenses recorded" action={<Button onClick={()=>setModal(true)}><Plus className="h-4 w-4"/>Record Expense</Button>}/>
        ) : (
          <TableWrapper>
            <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Vendor</th><th>Mode</th><th>Amount</th></tr></thead>
            <tbody>
              {expenses.map((e:any)=>(
                <tr key={e.id}>
                  <td className="text-xs text-muted-foreground">{formatDate(e.expenseDate)}</td>
                  <td><Badge variant="info">{e.category}</Badge></td>
                  <td><p className="font-medium text-sm truncate max-w-[200px]">{e.description}</p>{e.subCategory&&<p className="text-[10px] text-muted-foreground">{e.subCategory}</p>}</td>
                  <td className="text-xs text-muted-foreground">{e.vendorName||'—'}</td>
                  <td className="text-xs text-muted-foreground">{e.paymentMode}</td>
                  <td><span className="text-danger font-semibold">{formatCurrency(e.amount)}</span></td>
                </tr>
              ))}
            </tbody>
          </TableWrapper>
        )}
        {pagination?.totalPages>1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-border/50">
            <p className="text-xs text-muted-foreground">Page {pagination.page} of {pagination.totalPages}</p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={()=>setPage(p=>p-1)} disabled={!pagination.hasPrev}><ChevronLeft className="h-3.5 w-3.5"/></Button>
              <Button variant="secondary" size="sm" onClick={()=>setPage(p=>p+1)} disabled={!pagination.hasNext}><ChevronRight className="h-3.5 w-3.5"/></Button>
            </div>
          </div>
        )}
      </div>

      <Modal open={modal} onClose={()=>{setModal(false);reset();}} title="Record Expense" size="lg">
        <div className="space-y-4">
          <FormRow>
            <Select label="Category *" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
              <option value="">Select category...</option>
              {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
            </Select>
            <Input label="Sub Category" value={form.subCategory} onChange={e=>setForm({...form,subCategory:e.target.value})} placeholder="Optional"/>
          </FormRow>
          <Input label="Description *" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="What was this expense for?"/>
          <FormRow>
            <Input label="Amount (₹) *" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} type="number" step="0.01"/>
            <Input label="Date *" value={form.expenseDate} onChange={e=>setForm({...form,expenseDate:e.target.value})} type="date"/>
          </FormRow>
          <FormRow>
            <Select label="Payment Mode" value={form.paymentMode} onChange={e=>setForm({...form,paymentMode:e.target.value})}>
              {['CASH','BANK_TRANSFER','NEFT','RTGS','UPI','CHEQUE'].map(m=><option key={m} value={m}>{m}</option>)}
            </Select>
            <Input label="Vendor Name" value={form.vendorName} onChange={e=>setForm({...form,vendorName:e.target.value})} placeholder="Vendor / supplier name"/>
          </FormRow>
          <Input label="Reference" value={form.reference} onChange={e=>setForm({...form,reference:e.target.value})} placeholder="Bill no / receipt no"/>
          <Textarea label="Notes" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} rows={2}/>
        </div>
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-border">
          <Button variant="secondary" onClick={()=>{setModal(false);reset();}}>Cancel</Button>
          <Button onClick={()=>createMut.mutate({...form,amount:parseFloat(form.amount)})} loading={createMut.isPending}>Record Expense</Button>
        </div>
      </Modal>
    </div>
  );
}
