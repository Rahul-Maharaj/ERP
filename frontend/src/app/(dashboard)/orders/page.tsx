'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi, customersApi, productsApi } from '@/lib/api';
import { formatCurrency, formatDate, getErrorMessage, toast } from '@/lib/utils';
import { Plus, Eye, Edit2, Trash2, ChevronLeft, ChevronRight, XCircle } from 'lucide-react';
import { Button, Modal, PageHeader, SearchInput, Select, Input, Textarea, TableWrapper, StatusBadge, Badge, Spinner, EmptyState, ConfirmDialog, FormRow } from '@/components/ui';
import Link from 'next/link';

const ORDER_STATUSES = ['DRAFT','CONFIRMED','PRODUCTION','READY','DISPATCHED','DELIVERED','CLOSED','CANCELLED'];

export default function OrdersPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState('');
  const [modal, setModal] = useState(false);
  const [statusModal, setStatusModal] = useState<any>(null);
  const [delId, setDelId] = useState<string|null>(null);
  const [form, setForm] = useState<any>({ customerId:'', deliveryDate:'', remarks:'', priority:'NORMAL', items:[{productId:'',quantity:1,rate:'',taxRate:18,discount:0}], discountAmount:0, transportCharge:0 });

  const { data, isLoading } = useQuery({ queryKey:['orders',page,search,statusF], queryFn:()=>ordersApi.list({page,limit:20,search:search||undefined,status:statusF||undefined}), placeholderData:(p)=>p });
  const { data: custs } = useQuery({ queryKey:['customers-all'], queryFn:()=>customersApi.list({limit:200}) });
  const { data: prods } = useQuery({ queryKey:['products-all'], queryFn:()=>productsApi.list({limit:500}) });

  const orders = (data as any)?.data || [];
  const pagination = (data as any)?.pagination;
  const customers = (custs as any)?.data || [];
  const products = (prods as any)?.data || [];

  const createMut = useMutation({ mutationFn: ordersApi.create, onSuccess:()=>{ qc.invalidateQueries({queryKey:['orders']}); setModal(false); toast('Order created!','success'); reset(); }, onError:(e)=>toast(getErrorMessage(e),'error') });
  const statusMut = useMutation({ mutationFn:({id,s}:any)=>ordersApi.updateStatus(id,s), onSuccess:()=>{ qc.invalidateQueries({queryKey:['orders']}); setStatusModal(null); toast('Status updated','success'); }, onError:(e)=>toast(getErrorMessage(e),'error') });
  const deleteMut = useMutation({ mutationFn:ordersApi.delete, onSuccess:()=>{ qc.invalidateQueries({queryKey:['orders']}); setDelId(null); toast('Order deleted','success'); }, onError:(e)=>toast(getErrorMessage(e),'error') });

  const reset = () => setForm({ customerId:'', deliveryDate:'', remarks:'', priority:'NORMAL', items:[{productId:'',quantity:1,rate:'',taxRate:18,discount:0}], discountAmount:0, transportCharge:0 });

  const addItem = () => setForm((f:any) => ({...f, items:[...f.items, {productId:'',quantity:1,rate:'',taxRate:18,discount:0}]}));
  const removeItem = (i: number) => setForm((f:any) => ({...f, items:f.items.filter((_:any,idx:number)=>idx!==i)}));
  const updateItem = (i: number, field: string, val: any) => setForm((f:any) => {
    const items = [...f.items]; items[i]={...items[i],[field]:val};
    if(field==='productId'){ const p=products.find((x:any)=>x.id===val); if(p){items[i].rate=String(p.sellingRate);items[i].taxRate=p.taxRate;} }
    return {...f, items};
  });

  const calc = () => {
    let sub=0,tax=0;
    form.items.forEach((i:any)=>{ const a=(+i.quantity||0)*(+i.rate||0); const d=+i.discount||0; const n=a-d; const t=(n*(+i.taxRate||18))/100; sub+=n; tax+=t; });
    return { sub, tax, total: sub+tax-(+form.discountAmount||0)+(+form.transportCharge||0) };
  };
  const totals = calc();

  const submit = () => {
    if(!form.customerId||form.items.some((i:any)=>!i.productId||!i.rate)){toast('Fill all required fields','error');return;}
    createMut.mutate({...form,items:form.items.map((i:any)=>({...i,quantity:parseInt(i.quantity),rate:parseFloat(i.rate),discount:+i.discount||0}))});
  };

  const statusColors: Record<string,string> = { DRAFT:'default', CONFIRMED:'info', PRODUCTION:'warning', READY:'primary', DISPATCHED:'info', DELIVERED:'success', CLOSED:'success', CANCELLED:'danger' };

  return (
    <div className="space-y-5">
      <PageHeader title="Orders" subtitle={`${pagination?.total||0} total orders`} actions={<Button onClick={()=>setModal(true)}><Plus className="h-4 w-4"/>New Order</Button>}/>
      <div className="flex gap-3">
        <div className="flex-1 max-w-sm"><SearchInput value={search} onChange={v=>{setSearch(v);setPage(1);}} placeholder="Search order number, customer..."/></div>
        <Select value={statusF} onChange={e=>setStatusF(e.target.value)} className="w-40">
          <option value="">All Status</option>
          {ORDER_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}
        </Select>
      </div>
      <div className="glass rounded-xl border border-border/50 overflow-hidden">
        {isLoading ? <div className="flex items-center justify-center py-20"><Spinner size="lg"/></div> : orders.length===0 ? (
          <EmptyState icon={<div className="h-8 w-8"/>} title="No orders found" action={<Button onClick={()=>setModal(true)}><Plus className="h-4 w-4"/>New Order</Button>}/>
        ) : (
          <TableWrapper>
            <thead><tr><th>Order #</th><th>Customer</th><th>Date</th><th>Delivery</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {orders.map((o:any)=>(
                <tr key={o.id}>
                  <td><Link href={`/dashboard/orders/${o.id}`} className="text-primary hover:underline font-medium">{o.orderNumber}</Link></td>
                  <td><div><p className="font-medium text-sm">{o.customer?.name}</p></div></td>
                  <td className="text-xs text-muted-foreground">{formatDate(o.orderDate)}</td>
                  <td className="text-xs text-muted-foreground">{o.deliveryDate?formatDate(o.deliveryDate):'—'}</td>
                  <td className="font-semibold">{formatCurrency(o.totalAmount)}</td>
                  <td><StatusBadge status={o.status}/></td>
                  <td>
                    <div className="flex items-center gap-1">
                      <Link href={`/dashboard/orders/${o.id}`}><Button variant="ghost" size="icon-sm"><Eye className="h-3.5 w-3.5"/></Button></Link>
                      <Button variant="ghost" size="icon-sm" onClick={()=>setStatusModal(o)}><Edit2 className="h-3.5 w-3.5"/></Button>
                      {['DRAFT','CONFIRMED'].includes(o.status) && <Button variant="ghost" size="icon-sm" onClick={()=>setDelId(o.id)} className="hover:text-danger"><Trash2 className="h-3.5 w-3.5"/></Button>}
                    </div>
                  </td>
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

      {/* Create modal */}
      <Modal open={modal} onClose={()=>{setModal(false);reset();}} title="Create Order" size="2xl">
        <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <FormRow>
            <Select label="Customer *" value={form.customerId} onChange={e=>setForm({...form,customerId:e.target.value})}>
              <option value="">Select customer...</option>
              {customers.map((c:any)=><option key={c.id} value={c.id}>{c.name}{c.companyName?` (${c.companyName})`:''}</option>)}
            </Select>
            <Input label="Delivery Date" type="date" value={form.deliveryDate} onChange={e=>setForm({...form,deliveryDate:e.target.value})}/>
          </FormRow>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Items</label>
              <Button variant="ghost" size="sm" onClick={addItem}><Plus className="h-3.5 w-3.5"/>Add Row</Button>
            </div>
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-muted/30"><tr>
                  <th className="px-3 py-2 text-left text-muted-foreground">Product</th>
                  <th className="px-3 py-2 text-left text-muted-foreground w-16">Qty</th>
                  <th className="px-3 py-2 text-left text-muted-foreground w-24">Rate</th>
                  <th className="px-3 py-2 text-left text-muted-foreground w-16">Tax%</th>
                  <th className="px-3 py-2 text-right text-muted-foreground w-24">Total</th>
                  <th className="w-8"/>
                </tr></thead>
                <tbody className="divide-y divide-border/50">
                  {form.items.map((item:any,i:number)=>{
                    const amt=(+item.quantity||0)*(+item.rate||0);
                    const tax=(amt*(+item.taxRate||18))/100;
                    return <tr key={i}>
                      <td className="px-2 py-1.5"><select value={item.productId} onChange={e=>updateItem(i,'productId',e.target.value)} className="w-full bg-transparent text-xs text-foreground focus:outline-none"><option value="">Select...</option>{products.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}</select></td>
                      <td className="px-2 py-1.5"><input type="number" value={item.quantity} onChange={e=>updateItem(i,'quantity',e.target.value)} className="w-full bg-transparent text-xs focus:outline-none" min={1}/></td>
                      <td className="px-2 py-1.5"><input type="number" value={item.rate} onChange={e=>updateItem(i,'rate',e.target.value)} className="w-full bg-transparent text-xs focus:outline-none" step="0.01"/></td>
                      <td className="px-2 py-1.5"><input type="number" value={item.taxRate} onChange={e=>updateItem(i,'taxRate',e.target.value)} className="w-full bg-transparent text-xs focus:outline-none"/></td>
                      <td className="px-2 py-1.5 text-right font-medium">{formatCurrency(amt+tax)}</td>
                      <td className="px-2 py-1.5"><button onClick={()=>removeItem(i)} className="text-muted-foreground hover:text-danger"><XCircle className="h-3.5 w-3.5"/></button></td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <FormRow>
            <Input label="Discount (₹)" value={form.discountAmount} onChange={e=>setForm({...form,discountAmount:e.target.value})} type="number"/>
            <Input label="Transport (₹)" value={form.transportCharge} onChange={e=>setForm({...form,transportCharge:e.target.value})} type="number"/>
          </FormRow>
          <Textarea label="Remarks" value={form.remarks} onChange={e=>setForm({...form,remarks:e.target.value})} rows={2}/>
          <div className="bg-muted/30 rounded-lg p-4 text-sm space-y-1">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(totals.sub)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>{formatCurrency(totals.tax)}</span></div>
            <div className="flex justify-between font-bold text-base pt-2 border-t border-border"><span>Total</span><span className="text-primary">{formatCurrency(totals.total)}</span></div>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-border">
          <Button variant="secondary" onClick={()=>{setModal(false);reset();}}>Cancel</Button>
          <Button onClick={submit} loading={createMut.isPending}>Create Order</Button>
        </div>
      </Modal>

      {/* Status modal */}
      <Modal open={!!statusModal} onClose={()=>setStatusModal(null)} title="Update Order Status" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Order: <span className="text-foreground font-medium">{statusModal?.orderNumber}</span></p>
          <Select label="New Status" value={statusModal?.status||''} onChange={e=>setStatusModal({...statusModal,status:e.target.value})}>
            {ORDER_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-border">
          <Button variant="secondary" onClick={()=>setStatusModal(null)}>Cancel</Button>
          <Button onClick={()=>statusMut.mutate({id:statusModal.id,s:statusModal.status})} loading={statusMut.isPending}>Update Status</Button>
        </div>
      </Modal>

      <ConfirmDialog open={!!delId} onClose={()=>setDelId(null)} onConfirm={()=>delId&&deleteMut.mutate(delId)} loading={deleteMut.isPending} title="Delete Order?" description="This will permanently remove the draft order."/>
    </div>
  );
}
