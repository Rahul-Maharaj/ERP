'use client';
import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2, ChevronDown } from 'lucide-react';

// ─── cn utility ───────────────────────────────────────────
// (also in lib/utils.ts)

// ─── BUTTON ───────────────────────────────────────────────
const btnBase = 'inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none select-none';
const btnVariants = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow',
  secondary: 'bg-surface-2 text-foreground border border-border hover:bg-surface-3',
  ghost: 'text-muted-foreground hover:bg-accent hover:text-foreground',
  danger: 'bg-danger/10 text-danger border border-danger/30 hover:bg-danger/20',
  success: 'bg-success/10 text-success border border-success/30 hover:bg-success/20',
  outline: 'border border-border text-foreground hover:bg-accent',
  link: 'text-primary underline-offset-4 hover:underline p-0 h-auto',
};
const btnSizes = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-9 px-4',
  lg: 'h-11 px-6 text-base',
  icon: 'h-9 w-9',
  'icon-sm': 'h-7 w-7',
};

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof btnVariants;
  size?: keyof typeof btnSizes;
  loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, BtnProps>(
  ({ className, variant = 'primary', size = 'md', loading, children, disabled, ...p }, ref) => (
    <button
      ref={ref}
      className={cn(btnBase, btnVariants[variant], btnSizes[size], className)}
      disabled={disabled || loading}
      {...p}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
);
Button.displayName = 'Button';

// ─── INPUT ────────────────────────────────────────────────
type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, prefix, suffix, ...p }, ref) => (
    <div className="flex flex-col gap-1.5 w-full">
      {label && <label className="text-xs font-medium text-muted-foreground">{label}</label>}
      <div className="relative flex items-center">
        {prefix && <span className="absolute left-3 text-muted-foreground">{prefix}</span>}
        <input
          ref={ref}
          className={cn(
            'w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground',
            'placeholder:text-muted-foreground/50',
            'focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50',
            'transition-all duration-200',
            prefix && 'pl-9',
            suffix && 'pr-9',
            error && 'border-danger/50 focus:ring-danger/30',
            className
          )}
          {...p}
        />
        {suffix && <span className="absolute right-3 text-muted-foreground">{suffix}</span>}
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
);
Input.displayName = 'Input';

// ─── TEXTAREA ─────────────────────────────────────────────
type TA = React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string };
export const Textarea = forwardRef<HTMLTextAreaElement, TA>(({ className, label, error, ...p }, ref) => (
  <div className="flex flex-col gap-1.5 w-full">
    {label && <label className="text-xs font-medium text-muted-foreground">{label}</label>}
    <textarea
      ref={ref}
      className={cn('w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all resize-none', error && 'border-danger/50', className)}
      {...p}
    />
    {error && <p className="text-xs text-danger">{error}</p>}
  </div>
));
Textarea.displayName = 'Textarea';

// ─── SELECT ───────────────────────────────────────────────
type SelProps = React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string };
export const Select = forwardRef<HTMLSelectElement, SelProps>(({ className, label, error, children, ...p }, ref) => (
  <div className="flex flex-col gap-1.5 w-full">
    {label && <label className="text-xs font-medium text-muted-foreground">{label}</label>}
    <div className="relative">
      <select
        ref={ref}
        className={cn('w-full rounded-lg border border-border bg-input px-3 py-2 pr-9 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all appearance-none cursor-pointer', error && 'border-danger/50', className)}
        {...p}
      >
        {children}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
    </div>
    {error && <p className="text-xs text-danger">{error}</p>}
  </div>
));
Select.displayName = 'Select';

// ─── CARD ─────────────────────────────────────────────────
export const Card = ({ className, children, ...p }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('glass rounded-xl border border-border/50', className)} {...p}>{children}</div>
);
export const CardHeader = ({ className, children, ...p }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col gap-1 p-5 border-b border-border/50', className)} {...p}>{children}</div>
);
export const CardTitle = ({ className, children, ...p }: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h3 className={cn('text-base font-semibold text-foreground font-display', className)} {...p}>{children}</h3>
);
export const CardContent = ({ className, children, ...p }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('p-5', className)} {...p}>{children}</div>
);

// ─── BADGE ────────────────────────────────────────────────
const badgeVariants = {
  default: 'bg-muted text-muted-foreground',
  primary: 'bg-primary/15 text-primary',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/15 text-danger',
  info: 'bg-info/15 text-info',
};

export const Badge = ({ variant = 'default', className, children, ...p }: React.HTMLAttributes<HTMLSpanElement> & { variant?: keyof typeof badgeVariants }) => (
  <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium', badgeVariants[variant], className)} {...p}>{children}</span>
);

// ─── STATUS BADGE ─────────────────────────────────────────
const statusMap: Record<string, { v: keyof typeof badgeVariants; label: string }> = {
  DRAFT: { v: 'default', label: 'Draft' },
  CONFIRMED: { v: 'info', label: 'Confirmed' },
  PRODUCTION: { v: 'warning', label: 'Production' },
  READY: { v: 'primary', label: 'Ready' },
  DISPATCHED: { v: 'info', label: 'Dispatched' },
  DELIVERED: { v: 'success', label: 'Delivered' },
  CLOSED: { v: 'success', label: 'Closed' },
  CANCELLED: { v: 'danger', label: 'Cancelled' },
  SENT: { v: 'info', label: 'Sent' },
  ACCEPTED: { v: 'success', label: 'Accepted' },
  REJECTED: { v: 'danger', label: 'Rejected' },
  EXPIRED: { v: 'warning', label: 'Expired' },
  CONVERTED: { v: 'success', label: 'Converted' },
  PAID: { v: 'success', label: 'Paid' },
  PARTIALLY_PAID: { v: 'warning', label: 'Partial' },
  OVERDUE: { v: 'danger', label: 'Overdue' },
  RECEIVED: { v: 'success', label: 'Received' },
  PENDING: { v: 'warning', label: 'Pending' },
  ACTIVE: { v: 'success', label: 'Active' },
  INACTIVE: { v: 'default', label: 'Inactive' },
};

export const StatusBadge = ({ status }: { status: string }) => {
  const s = statusMap[status] || { v: 'default' as const, label: status };
  return <Badge variant={s.v}>{s.label}</Badge>;
};

// ─── MODAL ────────────────────────────────────────────────
type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
};

const modalSizes = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl', '2xl': 'max-w-2xl' };

export const Modal = ({ open, onClose, title, children, size = 'md' }: ModalProps) => (
  <AnimatePresence>
    {open && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className={cn('relative bg-surface border border-border rounded-xl shadow-2xl w-full', modalSizes[size])}
        >
          {title && (
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="text-base font-semibold font-display">{title}</h2>
              <button onClick={onClose} className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          <div className="p-5">{children}</div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

// ─── SPINNER ──────────────────────────────────────────────
export const Spinner = ({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) => {
  const s = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' }[size];
  return <Loader2 className={cn(s, 'animate-spin text-primary')} />;
};

export const LoadingPage = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="flex flex-col items-center gap-3">
      <Spinner size="lg" />
      <p className="text-sm text-muted-foreground">Loading...</p>
    </div>
  </div>
);

// ─── SKELETON ─────────────────────────────────────────────
export const Skeleton = ({ className }: { className?: string }) => (
  <div className={cn('skeleton rounded-md', className)} />
);

// ─── STAT CARD ────────────────────────────────────────────
type StatCardProps = {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  change?: number;
  changeLabel?: string;
  color?: string;
  prefix?: string;
};

export const StatCard = ({ title, value, icon, change, changeLabel, color = 'primary', prefix = '₹' }: StatCardProps) => (
  <motion.div
    whileHover={{ y: -2 }}
    className="metric-card group"
  >
    <div className="flex items-start justify-between mb-4">
      <div className={cn('p-2.5 rounded-lg', `bg-${color}/10 text-${color}`)}>
        {icon}
      </div>
      {change !== undefined && (
        <span className={cn('text-xs font-medium px-2 py-1 rounded-full', change >= 0 ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger')}>
          {change >= 0 ? '↑' : '↓'} {Math.abs(change).toFixed(1)}%
        </span>
      )}
    </div>
    <div>
      <p className="text-2xl font-bold font-display text-foreground">
        {typeof value === 'number' && prefix ? (
          <><span className="text-sm text-muted-foreground mr-0.5">{prefix}</span>{value.toLocaleString('en-IN')}</>
        ) : value}
      </p>
      <p className="text-xs text-muted-foreground mt-1">{title}</p>
      {changeLabel && <p className="text-xs text-muted-foreground/70 mt-0.5">{changeLabel}</p>}
    </div>
  </motion.div>
);

// ─── EMPTY STATE ──────────────────────────────────────────
export const EmptyState = ({ icon, title, description, action }: { icon: React.ReactNode; title: string; description?: string; action?: React.ReactNode }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div className="p-4 rounded-full bg-muted/50 text-muted-foreground mb-4">{icon}</div>
    <h3 className="text-base font-semibold font-display mb-1">{title}</h3>
    {description && <p className="text-sm text-muted-foreground mb-4 max-w-sm">{description}</p>}
    {action}
  </div>
);

// ─── CONFIRM DIALOG ───────────────────────────────────────
export const ConfirmDialog = ({ open, onClose, onConfirm, title, description, loading }: {
  open: boolean; onClose: () => void; onConfirm: () => void;
  title: string; description?: string; loading?: boolean;
}) => (
  <Modal open={open} onClose={onClose} title={title} size="sm">
    <p className="text-sm text-muted-foreground mb-5">{description}</p>
    <div className="flex justify-end gap-3">
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      <Button variant="danger" onClick={onConfirm} loading={loading}>Confirm</Button>
    </div>
  </Modal>
);

// ─── PAGE HEADER ──────────────────────────────────────────
export const PageHeader = ({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) => (
  <div className="flex items-start justify-between mb-6">
    <div>
      <h1 className="text-2xl font-bold font-display text-foreground">{title}</h1>
      {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-3">{actions}</div>}
  </div>
);

// ─── SEARCH INPUT ─────────────────────────────────────────
import { Search } from 'lucide-react';
export const SearchInput = ({ value, onChange, placeholder = 'Search...' }: { value: string; onChange: (v: string) => void; placeholder?: string }) => (
  <div className="relative">
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full pl-9 pr-4 py-2 rounded-lg border border-border bg-input text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
    />
  </div>
);

// ─── TABLE WRAPPER ────────────────────────────────────────
export const TableWrapper = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('overflow-x-auto', className)}>
    <table className="data-table">{children}</table>
  </div>
);

// ─── TOASTER (simple) ─────────────────────────────────────
export function Toaster() {
  return <div id="toast-container" className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm" />;
}

// ─── FORM ROW ─────────────────────────────────────────────
export const FormRow = ({ children, cols = 2 }: { children: React.ReactNode; cols?: 1 | 2 | 3 }) => (
  <div className={cn('grid gap-4', cols === 1 ? 'grid-cols-1' : cols === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3')}>{children}</div>
);
