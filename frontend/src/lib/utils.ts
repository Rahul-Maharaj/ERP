import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Currency ─────────────────────────────────────────────
export function formatCurrency(amount: number | string, symbol = '₹'): string {
  const n = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(n)) return `${symbol}0`;
  return `${symbol}${n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function formatNumber(n: number | string): string {
  const num = typeof n === 'string' ? parseFloat(n) : n;
  if (isNaN(num)) return '0';
  return num.toLocaleString('en-IN');
}

// ─── Date ─────────────────────────────────────────────────
export function formatDate(d: string | Date, fmt = 'dd MMM yyyy'): string {
  if (!d) return '-';
  try { return format(new Date(d), fmt); } catch { return '-'; }
}

export function formatDateTime(d: string | Date): string {
  if (!d) return '-';
  try { return format(new Date(d), 'dd MMM yyyy, HH:mm'); } catch { return '-'; }
}

export function timeAgo(d: string | Date): string {
  if (!d) return '-';
  try { return formatDistanceToNow(new Date(d), { addSuffix: true }); } catch { return '-'; }
}

// ─── Pagination ───────────────────────────────────────────
export function getPageRange(page: number, limit: number, total: number): string {
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  return `${start}–${end} of ${total}`;
}

// ─── Error extract ────────────────────────────────────────
export function getErrorMessage(err: any): string {
  return err?.response?.data?.message || err?.message || 'Something went wrong';
}

// ─── Toast (DOM-based, no dep) ────────────────────────────
type ToastType = 'success' | 'error' | 'info' | 'warning';

export function toast(message: string, type: ToastType = 'info', duration = 4000) {
  if (typeof document === 'undefined') return;
  const container = document.getElementById('toast-container');
  if (!container) return;

  const colors = {
    success: 'border-success/30 bg-success/10 text-success',
    error: 'border-danger/30 bg-danger/10 text-danger',
    warning: 'border-warning/30 bg-warning/10 text-warning',
    info: 'border-primary/30 bg-primary/10 text-primary',
  };

  const el = document.createElement('div');
  el.className = `flex items-center gap-3 px-4 py-3 rounded-lg border text-sm font-medium shadow-lg backdrop-blur-sm ${colors[type]} animate-slide-up`;
  el.textContent = message;
  container.appendChild(el);

  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(100%)';
    el.style.transition = 'all 0.3s ease';
    setTimeout(() => el.remove(), 300);
  }, duration);
}
