'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { PageHeader, Card, CardHeader, CardTitle, CardContent, Button, TableWrapper, Badge, Spinner } from '@/components/ui';
import { Download, FileText, IndianRupee, AlertTriangle } from 'lucide-react';

const TABS = [
  { id:'sales', label:'Sales Report' },
  { id:'gst', label:'GST Report' },
  { id:'outstanding', label:'Outstanding' },
];

export default function ReportsPage() {
  const [tab, setTab] = useState('sales');
  const [start, setStart] = useState(new Date(new Date().getFullYear(), 3, 1).toISOString().split('T')[0]);
  const [end, setEnd] = useState(new Date().toISOString().split('T')[0]);

  const { data: salesData, isLoading: salesLoading, refetch: refetchSales } = useQuery({ queryKey:['report-sales',start,end], queryFn:()=>reportsApi.sales({startDate:start,endDate:end}), enabled:tab==='sales' });
  const { data: gstData, isLoading: gstLoading, refetch: refetchGst } = useQuery({ queryKey:['report-gst',start,end], queryFn:()=>reportsApi.gst({startDate:start,endDate:end}), enabled:tab==='gst' });
  const { data: outData, isLoading: outLoading } = useQuery({ queryKey:['report-outstanding'], queryFn:reportsApi.outstanding, enabled:tab==='outstanding' });

  const sales = salesData as any;
  const gst = gstData as any;
  const out = (outData as any) || [];

  const exportCSV = (rows: any[], filename: string) => {
    if(!rows.length) return;
    const keys = Object.keys(rows[0]);
    const csv = [keys.join(','), ...rows.map(r => keys.map(k => `"${r[k]??''}"`).join(','))].join('\n');
    const blob = new Blob([csv], {type:'text/csv'});
    const a = document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=filename+'.csv'; a.click();
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Reports" subtitle="Business reports and analysis"/>

      {/* Tabs */}
      <div className="flex border-b border-border">
        {TABS.map(t => (
          <button key={t.id} onClick={()=>setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab===t.id?'border-primary text-primary':'border-transparent text-muted-foreground hover:text-foreground'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Date filter */}
      {tab !== 'outstanding' && (
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">From</label>
            <input type="date" value={start} onChange={e=>setStart(e.target.value)} className="bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"/>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">To</label>
            <input type="date" value={end} onChange={e=>setEnd(e.target.value)} className="bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"/>
          </div>
          {tab==='sales' && sales?.invoices && <Button variant="secondary" size="sm" onClick={()=>exportCSV(sales.invoices,'sales-report')}><Download className="h-3.5 w-3.5"/>Export CSV</Button>}
        </div>
      )}

      {/* Sales Report */}
      {tab==='sales' && (
        <>
          {sales?.summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[{label:'Total Sales',v:sales.summary.totalSales},{label:'Total Tax',v:sales.summary.totalTax},{label:'Collected',v:sales.summary.totalPaid},{label:'Outstanding',v:sales.summary.totalBalance}].map(s=>(
                <div key={s.label} className="metric-card">
                  <p className="text-xl font-bold font-display">{formatCurrency(s.v)}</p>
                  <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
                </div>
              ))}
            </div>
          )}
          <div className="glass rounded-xl border border-border/50 overflow-hidden">
            {salesLoading ? <div className="flex items-center justify-center py-16"><Spinner/></div> : (
              <TableWrapper>
                <thead><tr><th>Invoice #</th><th>Customer</th><th>Date</th><th>Amount</th><th>Tax</th><th>Paid</th><th>Balance</th></tr></thead>
                <tbody>
                  {(sales?.invoices||[]).map((inv:any)=>(
                    <tr key={inv.invoiceDate+inv.invoiceNumber}>
                      <td className="font-mono text-xs">{inv.invoiceNumber||'—'}</td>
                      <td>{inv.customer?.name||'—'}</td>
                      <td className="text-xs text-muted-foreground">{formatDate(inv.invoiceDate)}</td>
                      <td className="font-semibold">{formatCurrency(inv.totalAmount)}</td>
                      <td className="text-xs">{formatCurrency(Number(inv.cgstAmount)+Number(inv.sgstAmount)+Number(inv.igstAmount))}</td>
                      <td className="text-success text-sm">{formatCurrency(inv.paidAmount)}</td>
                      <td className={Number(inv.balanceAmount)>0?'text-danger font-semibold':'text-muted-foreground text-xs'}>{formatCurrency(inv.balanceAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </TableWrapper>
            )}
          </div>
        </>
      )}

      {/* GST Report */}
      {tab==='gst' && (
        <div className="space-y-5">
          {gst && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  {label:'Output CGST',v:gst.outputTax?.cgst},{label:'Output SGST',v:gst.outputTax?.sgst},
                  {label:'Output IGST',v:gst.outputTax?.igst},{label:'Net Tax Liability',v:gst.netTaxLiability},
                ].map(s=>(
                  <div key={s.label} className="metric-card">
                    <p className="text-xl font-bold font-display">{formatCurrency(s.v||0)}</p>
                    <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <Card>
                  <CardHeader><CardTitle>Output Tax (Sales)</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-3 text-sm">
                      {[{label:'CGST (9%)',v:gst.outputTax?.cgst},{label:'SGST (9%)',v:gst.outputTax?.sgst},{label:'IGST (18%)',v:gst.outputTax?.igst}].map(r=>(
                        <div key={r.label} className="flex justify-between py-2 border-b border-border/30"><span className="text-muted-foreground">{r.label}</span><span className="font-semibold">{formatCurrency(r.v||0)}</span></div>
                      ))}
                      <div className="flex justify-between pt-1 font-bold"><span>Total Output</span><span className="text-success">{formatCurrency((gst.outputTax?.cgst||0)+(gst.outputTax?.sgst||0)+(gst.outputTax?.igst||0))}</span></div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>Input Tax Credit</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between py-2 border-b border-border/30"><span className="text-muted-foreground">Input Tax (Purchases)</span><span className="font-semibold">{formatCurrency(gst.inputTax?.amount||0)}</span></div>
                      <div className="flex justify-between pt-1 font-bold"><span>Net Tax Payable</span><span className={Number(gst.netTaxLiability)>=0?'text-danger':'text-success'}>{formatCurrency(gst.netTaxLiability||0)}</span></div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
          {gstLoading && <div className="flex items-center justify-center py-16"><Spinner/></div>}
        </div>
      )}

      {/* Outstanding Report */}
      {tab==='outstanding' && (
        <div className="glass rounded-xl border border-border/50 overflow-hidden">
          {outLoading ? <div className="flex items-center justify-center py-16"><Spinner/></div> : out.length===0 ? (
            <div className="py-16 text-center"><p className="text-muted-foreground text-sm">No outstanding balances</p></div>
          ) : (
            <TableWrapper>
              <thead><tr><th>Customer</th><th>Outstanding Balance</th><th>Pending Invoices</th><th>Oldest Due</th></tr></thead>
              <tbody>
                {out.map((c:any)=>(
                  <tr key={c.id}>
                    <td><div><p className="font-medium">{c.name}</p>{c.companyName&&<p className="text-xs text-muted-foreground">{c.companyName}</p>}</div></td>
                    <td><span className="text-danger font-bold text-base">{formatCurrency(c.outstandingBal)}</span></td>
                    <td><Badge variant="danger">{c.invoices?.length} invoice{c.invoices?.length!==1?'s':''}</Badge></td>
                    <td className="text-xs text-muted-foreground">{c.invoices?.[0]?.dueDate?formatDate(c.invoices[0].dueDate):'—'}</td>
                  </tr>
                ))}
              </tbody>
            </TableWrapper>
          )}
        </div>
      )}
    </div>
  );
}
