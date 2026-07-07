'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi, productsApi } from '@/lib/api';
import { formatCurrency, formatDate, getErrorMessage, toast } from '@/lib/utils';
import { Package, TrendingUp, TrendingDown, AlertTriangle, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Modal, PageHeader, Select, Input, Textarea, TableWrapper, Badge, Spinner, EmptyState, FormRow, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';

export default function InventoryPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'movements'|'valuation'|'lowstock'>('movements');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ productId:'', type:'STOCK_IN', quantity:'', rate:'', description:'' });

  const { data: movData, isLoading } = useQuery({ queryKey:['stock-movements',page], queryFn:() => inventoryApi.movements({page,limit:25}), enabled:tab==='movements' });
  const { data: valData } = useQuery({ queryKey:['inventory-valuation'], queryFn:inventoryApi.valuation, enabled:tab==='valuation' });
  const { data: prodData } = useQuery({ queryKey:['products-all'], queryFn:() => productsApi.list({limit:500}) });
  const { data: lowData } = useQuery({ queryKey:['low-stock'], queryFn:productsApi.lowStock, enabled:tab==='lowstock' });

  const adjustMut = useMutation({
    mutationFn: inventoryApi.adjust,
    onSuccess: () => { qc.invalidateQueries({queryKey:['stock-movements']}); qc.invalidateQueries({queryKey:['inventory-valuation']}); setModal(false); toast('Stock adjusted!','success'); },
    onError: (e) => toast(getErrorMessage(e),'error'),
  });

  const movs = (movData as any)?.data || [];
  const pagination = (movData as any)?.pagination;
  const val = valData as any;
  const products = (prodData as any)?.data || [];
  const lowStock = (lowData as any) || [];

  const handleAdjust = () => {
    if (!form.productId || !form.quantity) { toast('Fill required fields','error'); return; }
    adjustMut.mutate({ ...form, quantity: parseInt(form.quantity), rate: form.rate ? parseFloat(form.rate) : undefined });
  };

  const tabs = [
    { id:'movements', label:'Stock Movements' },
    { id:'valuation', label:'Inventory Valuation' },
    { id:'lowstock', label:`Low Stock ${lowStock.length ? `(${lowStock.length})` : ''}` },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Inventory" subtitle="Stock tracking and management"
        actions={<Button onClick={()=>setModal(true)}><Plus className="h-4 w-4"/>Adjust Stock</Button>}
      />

      {val && tab==='valuation' && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="metric-card"><p className="text-xl font-bold">{formatCurrency(val.totalPurchaseValue)}</p><p className="text-xs text-muted-foreground mt-1">Total Purchase Value</p></div>
          <div className="metric-card"><p className="text-xl font-bold text-success">{formatCurrency(val.totalSellingValue)}</p><p className="text-xs text-muted-foreground mt-1">Total Selling Value</p></div>
          <div className="metric-card"><p className="text-xl font-bold text-primary">{formatCurrency(val.totalSellingValue - val.totalPurchaseValue)}</p><p className="text-xs text-muted-foreground mt-1">Potential Margin</p></div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-border gap-0">
        {tabs.map(t => (
          <button key={t.id} onClick={()=>{setTab(t.id as any);setPage(1);}}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab===t.id?'border-primary text-primary':'border-transparent text-muted-foreground hover:text-foreground'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Movements tab */}
      {tab==='movements' && (
        <div className="glass rounded-xl border border-border/50 overflow-hidden">
          {isLoading ? <div className="flex items-center justify-center py-20"><Spinner size="lg"/></div> : movs.length===0 ? (
            <EmptyState icon={<Package className="h-8 w-8"/>} title="No stock movements" description="Start by adjusting stock or making a purchase"/>
          ) : (
            <TableWrapper>
              <thead><tr><th>Date</th><th>Product</th><th>Type</th><th>Qty</th><th>Rate</th><th>Balance Before</th><th>Balance After</th><th>Reference</th></tr></thead>
              <tbody>
                {movs.map((m: any) => (
                  <tr key={m.id}>
                    <td className="text-xs text-muted-foreground">{formatDate(m.createdAt)}</td>
                    <td><p className="font-medium text-sm">{m.product?.name}</p></td>
                    <td><Badge variant={m.type.includes('IN')||m.type==='OPENING_STOCK'?'success':'danger'}>{m.type.replace('_',' ')}</Badge></td>
                    <td><span className={`font-semibold ${m.type.includes('IN')||m.type==='OPENING_STOCK'?'text-success':'text-danger'}`}>{m.type.includes('OUT')?'-':'+' }{m.quantity} {m.product?.unit}</span></td>
                    <td>{m.rate ? formatCurrency(m.rate) : '—'}</td>
                    <td className="text-muted-foreground">{m.balanceBefore}</td>
                    <td className="font-medium">{m.balanceAfter}</td>
                    <td className="text-xs text-muted-foreground">{m.reference || m.description || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </TableWrapper>
          )}
          {pagination?.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-border/50">
              <p className="text-xs text-muted-foreground">Page {pagination.page} of {pagination.totalPages}</p>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={()=>setPage(p=>p-1)} disabled={!pagination.hasPrev}><ChevronLeft className="h-3.5 w-3.5"/></Button>
                <Button variant="secondary" size="sm" onClick={()=>setPage(p=>p+1)} disabled={!pagination.hasNext}><ChevronRight className="h-3.5 w-3.5"/></Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Valuation tab */}
      {tab==='valuation' && (
        <div className="glass rounded-xl border border-border/50 overflow-hidden">
          <TableWrapper>
            <thead><tr><th>Product</th><th>Code</th><th>Stock</th><th>Unit</th><th>Purchase Rate</th><th>Purchase Value</th><th>Selling Rate</th><th>Selling Value</th></tr></thead>
            <tbody>
              {(val?.products||[]).map((p: any) => (
                <tr key={p.id}>
                  <td className="font-medium">{p.name}</td>
                  <td className="text-xs font-mono text-muted-foreground">{p.productCode}</td>
                  <td><span className={p.currentStock<=10?'text-danger font-semibold':'font-medium'}>{p.currentStock}</span></td>
                  <td className="text-xs text-muted-foreground">{p.unit}</td>
                  <td>{p.purchaseRate ? formatCurrency(p.purchaseRate) : '—'}</td>
                  <td className="font-medium">{formatCurrency(p.purchaseValue)}</td>
                  <td>{formatCurrency(p.sellingRate)}</td>
                  <td className="font-semibold text-success">{formatCurrency(p.sellingValue)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrapper>
        </div>
      )}

      {/* Low stock tab */}
      {tab==='lowstock' && (
        <div className="glass rounded-xl border border-border/50 overflow-hidden">
          {lowStock.length===0 ? (
            <EmptyState icon={<AlertTriangle className="h-8 w-8"/>} title="All stock levels OK" description="No products below minimum stock level"/>
          ) : (
            <TableWrapper>
              <thead><tr><th>Product</th><th>Code</th><th>Current Stock</th><th>Min Stock</th><th>Shortage</th><th>Unit</th></tr></thead>
              <tbody>
                {lowStock.map((p: any) => (
                  <tr key={p.id}>
                    <td className="font-medium">{p.name}</td>
                    <td className="text-xs font-mono text-muted-foreground">{p.productCode}</td>
                    <td><span className="text-danger font-bold">{p.currentStock}</span></td>
                    <td>{p.minStock}</td>
                    <td><span className="text-danger font-medium">{p.minStock - p.currentStock} units needed</span></td>
                    <td className="text-xs text-muted-foreground">{p.unit}</td>
                  </tr>
                ))}
              </tbody>
            </TableWrapper>
          )}
        </div>
      )}

      {/* Adjust modal */}
      <Modal open={modal} onClose={()=>setModal(false)} title="Stock Adjustment" size="md">
        <div className="space-y-4">
          <Select label="Product *" value={form.productId} onChange={e=>setForm({...form,productId:e.target.value})}>
            <option value="">Select product...</option>
            {products.map((p: any) => <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock})</option>)}
          </Select>
          <FormRow>
            <Select label="Movement Type *" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>
              <option value="STOCK_IN">Stock In</option>
              <option value="STOCK_OUT">Stock Out</option>
              <option value="ADJUSTMENT_IN">Adjustment In</option>
              <option value="ADJUSTMENT_OUT">Adjustment Out</option>
              <option value="OPENING_STOCK">Opening Stock</option>
              <option value="RETURN_IN">Return In</option>
              <option value="RETURN_OUT">Return Out</option>
            </Select>
            <Input label="Quantity *" value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})} type="number" min={1} placeholder="Units"/>
          </FormRow>
          <Input label="Rate (₹) — optional" value={form.rate} onChange={e=>setForm({...form,rate:e.target.value})} type="number" step="0.01" placeholder="Per unit cost"/>
          <Textarea label="Description" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} rows={2} placeholder="Reason for adjustment..."/>
        </div>
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-border">
          <Button variant="secondary" onClick={()=>setModal(false)}>Cancel</Button>
          <Button onClick={handleAdjust} loading={adjustMut.isPending}>Adjust Stock</Button>
        </div>
      </Modal>
    </div>
  );
}
