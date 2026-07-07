'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi, accountingApi } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, PageHeader, Skeleton } from '@/components/ui';
import { TrendingUp, IndianRupee, ShoppingCart, AlertTriangle } from 'lucide-react';

function CT({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return <div className="bg-surface border border-border rounded-lg p-3 text-xs shadow-xl"><p className="font-semibold mb-1">{label}</p>{payload.map((p: any) => <div key={p.name} style={{ color: p.color }} className="flex justify-between gap-4"><span>{p.name}</span><span className="font-medium">₹{p.value?.toLocaleString('en-IN')}</span></div>)}</div>;
}

export default function AnalyticsPage() {
  const [year, setYear] = useState(new Date().getFullYear());
  const { data: dash } = useQuery({ queryKey: ['analytics-dashboard'], queryFn: analyticsApi.dashboard });
  const { data: monthly } = useQuery({ queryKey: ['monthly-revenue', year], queryFn: () => analyticsApi.monthlyRevenue(year) });
  const { data: pl } = useQuery({ queryKey: ['profit-loss'], queryFn: () => accountingApi.profitLoss() });
  const d = dash as any, m = (monthly as any) || [], plData = pl as any;
  const kpis = [
    { title: 'Today Sales', value: d?.todaySales||0, icon: IndianRupee },
    { title: 'Month Sales', value: d?.monthSales||0, icon: TrendingUp },
    { title: 'Pending Orders', value: d?.pendingOrders||0, icon: ShoppingCart, noFmt: true },
    { title: 'Overdue Invoices', value: d?.overdueInvoices||0, icon: AlertTriangle, noFmt: true },
  ];
  const plBars = plData ? [
    { name: 'Revenue', v: Number(plData.revenue), fill: '#10b981' },
    { name: 'COGS', v: Number(plData.cogs), fill: '#f59e0b' },
    { name: 'Expenses', v: Number(plData.totalExpenses), fill: '#ef4444' },
    { name: 'Net Profit', v: Number(plData.netProfit), fill: Number(plData.netProfit)>=0 ? '#6366f1' : '#ef4444' },
  ] : [];
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader title="Analytics" subtitle="Business intelligence dashboard" />
        <select value={year} onChange={e => setYear(parseInt(e.target.value))} className="bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none">
          {[2023,2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map((k) => { const Icon = k.icon; return (
          <div key={k.title} className="metric-card">
            <Icon className="h-5 w-5 text-primary mb-3" />
            <p className="text-xl font-bold font-display">{(k as any).noFmt ? k.value : formatCurrency(k.value)}</p>
            <p className="text-xs text-muted-foreground mt-1">{k.title}</p>
          </div>
        ); })}
      </div>
      <Card>
        <CardHeader><CardTitle>Monthly Revenue vs Profit — {year}</CardTitle></CardHeader>
        <CardContent>
          {m.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={m} margin={{ top:10, right:10, left:0, bottom:0 }}>
                <defs>
                  <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(243,75%,63%)" stopOpacity={0.3}/><stop offset="95%" stopColor="hsl(243,75%,63%)" stopOpacity={0}/></linearGradient>
                  <linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/><stop offset="95%" stopColor="#10b981" stopOpacity={0}/></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false}/>
                <XAxis dataKey="month" tick={{ fontSize:11, fill:'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false}/>
                <YAxis tick={{ fontSize:11, fill:'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`}/>
                <Tooltip content={<CT/>}/>
                <Legend wrapperStyle={{ fontSize:'11px' }}/>
                <Area type="monotone" dataKey="sales" stroke="hsl(243,75%,63%)" strokeWidth={2} fill="url(#gs)" name="Sales"/>
                <Area type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} fill="url(#gp)" name="Profit"/>
                <Area type="monotone" dataKey="expenses" stroke="#f59e0b" strokeWidth={1.5} fill="none" strokeDasharray="4 4" name="Expenses"/>
              </AreaChart>
            </ResponsiveContainer>
          ) : <Skeleton className="h-72 w-full"/>}
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader><CardTitle>P&L Summary</CardTitle></CardHeader>
          <CardContent>
            {plData ? (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={plBars} margin={{ top:0, right:0, left:0, bottom:0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false}/>
                    <XAxis dataKey="name" tick={{ fontSize:10, fill:'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false}/>
                    <YAxis tick={{ fontSize:10, fill:'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`}/>
                    <Tooltip content={<CT/>}/>
                    <Bar dataKey="v" radius={[4,4,0,0]}>{plBars.map((e,i) => <Cell key={i} fill={e.fill}/>)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-4 text-sm">
                  {[{label:'Revenue',v:plData.revenue,c:'text-success'},{label:'Cost of Goods',v:plData.cogs,c:'text-warning'},{label:'Gross Profit',v:plData.grossProfit,c:'text-info'},{label:'Expenses',v:plData.totalExpenses,c:'text-danger'},{label:'Net Profit',v:plData.netProfit,c:Number(plData.netProfit)>=0?'text-success':'text-danger'}].map(r => (
                    <div key={r.label} className="flex justify-between py-1.5 border-b border-border/30">
                      <span className="text-muted-foreground">{r.label}</span>
                      <span className={`font-semibold ${r.c}`}>{formatCurrency(r.v)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : <Skeleton className="h-64 w-full"/>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Monthly Breakdown</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/50 max-h-80 overflow-y-auto">
              {m.map((row: any) => {
                const maxSales = Math.max(...m.map((x: any) => x.sales), 1);
                return (
                  <div key={row.month} className="flex items-center gap-4 px-5 py-2.5">
                    <span className="text-xs text-muted-foreground w-8">{row.month}</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-xs mb-1"><span className="text-muted-foreground">Sales</span><span>{formatCurrency(row.sales)}</span></div>
                      <div className="w-full bg-muted rounded-full h-1.5"><div className="bg-primary h-1.5 rounded-full" style={{ width:`${(row.sales/maxSales)*100}%` }}/></div>
                    </div>
                    <span className={`text-xs font-semibold w-20 text-right ${row.profit>=0?'text-success':'text-danger'}`}>{row.profit>=0?'+':''}{formatCurrency(row.profit)}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
