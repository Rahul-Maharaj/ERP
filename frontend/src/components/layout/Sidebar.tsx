'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useAuthStore, useUIStore } from '@/store/auth';
import {
  LayoutDashboard, Users, Truck, Package, ShoppingCart,
  FileText, Receipt, BookOpen, Archive, TruckIcon,
  BarChart2, FolderOpen, Shield, Settings, LogOut,
  ChevronRight, Building2, CreditCard, TrendingUp,
  ClipboardList, Warehouse,
} from 'lucide-react';

const nav = [
  {
    group: 'Overview',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    group: 'Parties',
    items: [
      { href: '/dashboard/customers', label: 'Customers', icon: Users },
      { href: '/dashboard/suppliers', label: 'Suppliers', icon: Building2 },
    ],
  },
  {
    group: 'Sales',
    items: [
      { href: '/dashboard/quotations', label: 'Quotations', icon: FileText },
      { href: '/dashboard/orders', label: 'Orders', icon: ShoppingCart },
      { href: '/dashboard/invoices', label: 'Invoices', icon: Receipt },
    ],
  },
  {
    group: 'Purchase',
    items: [
      { href: '/dashboard/purchases', label: 'Purchases', icon: ClipboardList },
    ],
  },
  {
    group: 'Finance',
    items: [
      { href: '/dashboard/accounting', label: 'Accounting', icon: BookOpen },
      { href: '/dashboard/payments', label: 'Payments', icon: CreditCard },
      { href: '/dashboard/expenses', label: 'Expenses', icon: TrendingUp },
    ],
  },
  {
    group: 'Operations',
    items: [
      { href: '/dashboard/products', label: 'Products', icon: Package },
      { href: '/dashboard/inventory', label: 'Inventory', icon: Warehouse },
      { href: '/dashboard/transport', label: 'Transport', icon: TruckIcon },
    ],
  },
  {
    group: 'Reports',
    items: [
      { href: '/dashboard/reports', label: 'Reports', icon: BarChart2 },
      { href: '/dashboard/analytics', label: 'Analytics', icon: TrendingUp },
      { href: '/dashboard/documents', label: 'Documents', icon: FolderOpen },
    ],
  },
  {
    group: 'System',
    items: [
      { href: '/dashboard/audit', label: 'Audit Logs', icon: Shield, roles: ['OWNER'] },
      { href: '/dashboard/users', label: 'Users', icon: Users, roles: ['OWNER'] },
      { href: '/dashboard/settings', label: 'Settings', icon: Settings, roles: ['OWNER', 'ACCOUNTANT'] },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, clearAuth } = useAuthStore();
  const { sidebarOpen } = useUIStore();

  const handleLogout = async () => {
    const refresh = localStorage.getItem('refreshToken');
    try {
      if (refresh) {
        await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'}/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('accessToken')}` },
          body: JSON.stringify({ refreshToken: refresh }),
        });
      }
    } catch {}
    clearAuth();
    window.location.href = '/login';
  };

  return (
    <AnimatePresence>
      {sidebarOpen && (
        <motion.aside
          initial={{ x: -280 }}
          animate={{ x: 0 }}
          exit={{ x: -280 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="fixed left-0 top-0 h-full w-64 bg-surface border-r border-border z-40 flex flex-col overflow-hidden"
        >
          {/* Logo */}
          <div className="flex items-center gap-3 px-5 py-4 border-b border-border">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <div className="w-4 h-4 rounded-sm bg-primary" />
            </div>
            <div>
              <p className="text-sm font-bold font-display text-foreground leading-none">ERP System</p>
              <p className="text-xs text-muted-foreground leading-none mt-0.5">PP/HDPE Bags</p>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
            {nav.map((group) => {
              const visibleItems = group.items.filter(
                (item: any) => !item.roles || (user && item.roles.includes(user.role))
              );
              if (!visibleItems.length) return null;
              return (
                <div key={group.group} className="mb-3">
                  <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                    {group.group}
                  </p>
                  {visibleItems.map((item: any) => {
                    const Icon = item.icon;
                    const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
                    return (
                      <Link key={item.href} href={item.href}>
                        <span className={cn('nav-item', active && 'active')}>
                          <Icon className="h-4 w-4 flex-shrink-0" />
                          <span className="flex-1 truncate">{item.label}</span>
                          {active && <ChevronRight className="h-3 w-3 opacity-60" />}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>

          {/* User */}
          <div className="border-t border-border p-3">
            <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent cursor-pointer group">
              <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-foreground truncate">{user?.name}</p>
                <p className="text-[10px] text-muted-foreground capitalize">{user?.role?.toLowerCase().replace('_', ' ')}</p>
              </div>
              <button
                onClick={handleLogout}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-danger/10 hover:text-danger text-muted-foreground"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
