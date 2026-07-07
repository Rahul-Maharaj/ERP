'use client';
import { useQuery } from '@tanstack/react-query';
import { accountingApi } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, PageHeader, StatusBadge, Skeleton, Badge } from '@/components/ui';
import { TrendingUp, TrendingDown, IndianRupee, Clock } from 'lucide-react';
import Link from 'next/link';

export default function AccountingPage() {
  const { data: dash, isLoading } = useQuery({ queryKey: ['accounting-dashboard'], queryFn: accountingApi.dashboard });
  const { data: pl } = useQuery({ queryKey: ['profit-loss'], queryFn: () => accountingApi.profitLoss() });
  const { data: outstanding } = useQuery({ queryKey: ['outstanding'], queryFn: accountingApi.outstanding });
  const d = dash as any, plData = pl as any, out = outstanding as any;

  const metrics = [
    { label: 'Accounts Receivable', value: d?.totalReceivable||0, icon: TrendingUp, color: 'text-success', desc: 'Total outstanding from customers' },
    { label: 'Accounts Payable', value: d?.totalPayable||0, icon: TrendingDown, color: 'text-danger', desc: 'Total due to suppliers' },
    { label: 'Month Revenue', value: d?.monthSales||0, icon: IndianRupee, color: 'text-primary', desc: 'Current month invoiced' },
    { label: 'Month Expenses', value: d?.monthExpenses||0, icon: Clock, color: 'text-warning', desc: 'Current month expenses' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Accounting" subtitle="Financial overview and ledger management" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {metrics.map((m) => { const Icon = m.icon; return (
          <div key={m.label} className="metric-card">
            <Icon className={`h-5 w-5 ${m.color} mb-3`} />
            {isLoading ? <Skeleton className="h-8 w-32 mb-1"/> : <p className="text-xl font-bold font-display">{formatCurrency(m.value)}</p>}
            <p className="text-xs text-muted-foreground mt-1">{m.label}</p>
            <p className="text-[10px] text-muted-foreground/60">{m.desc}</p>
          </div>
        ); })}
      </div>

      {/* P&L snapshot */}
      {plData && (
        <Card>
          <CardHeader><CardTitle>Profit & Loss (Financial Year)</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { label:'Revenue', v:plData.revenue, c:'text-success' },
                { label:'COGS', v:plData.cogs, c:'text-warning' },
                { label:'Gross Profit', v:plData.grossProfit, c:'text-info' },
                { label:'Expenses', v:plData.totalExpenses, c:'text-danger' },
                { label:'Net Profit', v:plData.netProfit, c:Number(plData.netProfit)>=0?'text-success':'text-danger' },
              ].map(r => (
                <div key={r.label} className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className={`text-lg font-bold font-display ${r.c}`}>{formatCurrency(r.v)}</p>
                  <p className="text-xs text-muted-foreground mt-1">{r.label}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Receivables */}
        <Card>
          <CardHeader><CardTitle>Outstanding Receivables</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/50 max-h-80 overflow-y-auto">
              {(out?.receivable||[]).slice(0,10).map((inv: any) => (
                <div key={inv.id} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/40">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium">{inv.invoiceNumber}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{inv.customer?.name}</p>
                  </div>
                  <StatusBadge status={inv.status} />
                  <div className="text-right">
                    <p className="text-sm font-semibold text-danger">{formatCurrency(inv.balanceAmount)}</p>
                    {inv.dueDate && <p className="text-[10px] text-muted-foreground">Due {formatDate(inv.dueDate)}</p>}
                  </div>
                </div>
              ))}
              {!(out?.receivable?.length) && <div className="py-10 text-center text-xs text-muted-foreground">No outstanding receivables</div>}
            </div>
          </CardContent>
        </Card>

        {/* Payables */}
        <Card>
          <CardHeader><CardTitle>Outstanding Payables</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/50 max-h-80 overflow-y-auto">
              {(out?.payable||[]).slice(0,10).map((pur: any) => (
                <div key={pur.id} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/40">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium">{pur.purchaseNumber}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{pur.supplier?.name}</p>
                  </div>
                  <StatusBadge status={pur.status} />
                  <div className="text-right">
                    <p className="text-sm font-semibold text-danger">{formatCurrency(pur.balanceAmount)}</p>
                    {pur.dueDate && <p className="text-[10px] text-muted-foreground">Due {formatDate(pur.dueDate)}</p>}
                  </div>
                </div>
              ))}
              {!(out?.payable?.length) && <div className="py-10 text-center text-xs text-muted-foreground">No outstanding payables</div>}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent payments */}
      <Card>
        <CardHeader><CardTitle>Recent Payments</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Payment #</th><th>Party</th><th>Type</th><th>Mode</th><th>Date</th><th>Amount</th></tr></thead>
              <tbody>
                {(d?.recentPayments||[]).map((p: any) => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs">{p.paymentNumber}</td>
                    <td><p className="text-sm">{p.customer?.name || p.supplier?.name || '—'}</p></td>
                    <td><Badge variant={p.paymentType==='RECEIVED'?'success':'danger'}>{p.paymentType.replace('_',' ')}</Badge></td>
                    <td><span className="text-xs text-muted-foreground">{p.paymentMode}</span></td>
                    <td><span className="text-xs">{formatDate(p.paymentDate)}</span></td>
                    <td><span className={`font-semibold ${p.paymentType==='RECEIVED'?'text-success':'text-danger'}`}>{formatCurrency(p.amount)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
