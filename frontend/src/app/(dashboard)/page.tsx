'use client';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi, accountingApi } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import {
  TrendingUp, TrendingDown, Users, ShoppingCart,
  FileText, AlertTriangle, Package, IndianRupee,
  Clock, CheckCircle2, XCircle, ArrowRight,
} from 'lucide-react';
import { StatCard, Card, CardHeader, CardTitle, CardContent, StatusBadge, Badge, Skeleton } from '@/components/ui';
import Link from 'next/link';

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-border rounded-lg p-3 shadow-xl text-xs">
      <p className="font-medium text-foreground mb-2">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="flex justify-between gap-4">
          <span className="capitalize">{p.name}</span>
          <span className="font-medium">{formatCurrency(p.value)}</span>
        </p>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { data: analytics, isLoading } = useQuery({ queryKey: ['dashboard-analytics'], queryFn: analyticsApi.dashboard, refetchInterval: 60000 });
  const { data: monthlyRev } = useQuery({ queryKey: ['monthly-revenue'], queryFn: () => analyticsApi.monthlyRevenue() });
  const { data: outstanding } = useQuery({ queryKey: ['outstanding'], queryFn: accountingApi.outstanding });

  const d = analytics as any;
  const rev = monthlyRev as any;

  const stagger = {
    container: { animate: { transition: { staggerChildren: 0.06 } } },
    item: { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 } },
  };

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="text-2xl font-bold font-display text-foreground">Business Overview</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* KPI Grid */}
      <motion.div
        variants={stagger.container}
        initial="initial"
        animate="animate"
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="metric-card"><Skeleton className="h-20 w-full" /></div>
          ))
        ) : (
          <>
            <motion.div variants={stagger.item}>
              <StatCard title="Today's Sales" value={d?.todaySales || 0} icon={<IndianRupee className="h-5 w-5" />} prefix="₹" />
            </motion.div>
            <motion.div variants={stagger.item}>
              <StatCard title="This Month" value={d?.monthSales || 0} icon={<TrendingUp className="h-5 w-5" />} change={d?.salesGrowth} prefix="₹" color="success" />
            </motion.div>
            <motion.div variants={stagger.item}>
              <StatCard title="Yearly Revenue" value={d?.yearSales || 0} icon={<BarChart2Icon className="h-5 w-5" />} prefix="₹" color="info" />
            </motion.div>
            <motion.div variants={stagger.item}>
              <StatCard title="Month Expenses" value={d?.monthExpenses || 0} icon={<TrendingDown className="h-5 w-5" />} prefix="₹" color="warning" />
            </motion.div>
            <motion.div variants={stagger.item}>
              <StatCard title="Total Customers" value={d?.totalCustomers || 0} icon={<Users className="h-5 w-5" />} prefix="" color="primary" />
            </motion.div>
            <motion.div variants={stagger.item}>
              <StatCard title="Total Orders" value={d?.totalOrders || 0} icon={<ShoppingCart className="h-5 w-5" />} prefix="" color="info" />
            </motion.div>
            <motion.div variants={stagger.item}>
              <StatCard title="Pending Orders" value={d?.pendingOrders || 0} icon={<Clock className="h-5 w-5" />} prefix="" color="warning" />
            </motion.div>
            <motion.div variants={stagger.item}>
              <StatCard title="Overdue Invoices" value={d?.overdueInvoices || 0} icon={<AlertTriangle className="h-5 w-5" />} prefix="" color="danger" />
            </motion.div>
          </>
        )}
      </motion.div>

      {/* Revenue Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Revenue vs Expenses</CardTitle>
              <div className="flex gap-3 text-xs">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-primary" />Revenue</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-danger/70" />Expenses</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-success/70" />Profit</span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {rev ? (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={rev} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="sales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(243,75%,63%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(243,75%,63%)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="profit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="sales" stroke="hsl(243,75%,63%)" strokeWidth={2} fill="url(#sales)" name="Sales" />
                  <Area type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} fill="url(#profit)" name="Profit" />
                  <Area type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={1.5} fill="none" name="Expenses" strokeDasharray="4 4" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-60 flex items-center justify-center">
                <Skeleton className="h-full w-full" />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top customers */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Top Customers</CardTitle>
              <Link href="/dashboard/customers" className="text-xs text-primary hover:underline flex items-center gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-5 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
            ) : (
              <div className="divide-y divide-border/50">
                {(d?.topCustomers || []).map((c: any, i: number) => (
                  <div key={c.id} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/50 transition-colors">
                    <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
                      {c.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{c.name}</p>
                      <p className="text-[10px] text-muted-foreground">{c.companyName || '—'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-foreground">{formatCurrency(c.totalPurchases)}</p>
                      {Number(c.outstandingBal) > 0 && (
                        <p className="text-[10px] text-danger">Due: {formatCurrency(c.outstandingBal)}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders + Outstanding */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Orders</CardTitle>
              <Link href="/dashboard/orders" className="text-xs text-primary hover:underline flex items-center gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/50">
              {isLoading ? (
                <div className="p-5 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
              ) : (
                (d?.recentOrders || []).map((o: any) => (
                  <div key={o.id} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/50 transition-colors">
                    <div>
                      <p className="text-xs font-medium text-foreground">{o.orderNumber}</p>
                      <p className="text-[10px] text-muted-foreground">{o.customer?.name}</p>
                    </div>
                    <div className="flex-1" />
                    <StatusBadge status={o.status} />
                    <p className="text-xs font-semibold text-foreground">{formatCurrency(o.totalAmount)}</p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Outstanding */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Outstanding Collections</CardTitle>
              <Link href="/dashboard/accounting" className="text-xs text-primary hover:underline flex items-center gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/50">
              {(outstanding as any)?.receivable?.slice(0, 6)?.map((inv: any) => (
                <div key={inv.id} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground">{inv.invoiceNumber}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{inv.customer?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-danger">{formatCurrency(inv.balanceAmount)}</p>
                    {inv.dueDate && <p className="text-[10px] text-muted-foreground">Due: {formatDate(inv.dueDate)}</p>}
                  </div>
                </div>
              ))}
              {!(outstanding as any)?.receivable?.length && !isLoading && (
                <div className="px-5 py-8 text-center">
                  <CheckCircle2 className="h-8 w-8 text-success mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">No outstanding collections!</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function BarChart2Icon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
      <rect x="3" y="12" width="4" height="8" rx="1" /><rect x="10" y="7" width="4" height="13" rx="1" /><rect x="17" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}
