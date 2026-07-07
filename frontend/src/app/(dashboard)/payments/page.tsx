'use client';
import { useQuery } from '@tanstack/react-query';
import { PageHeader, Spinner, EmptyState } from '@/components/ui';
import { CreditCard } from 'lucide-react';

export default function PaymentsPage() {
  return (
    <div>
      <PageHeader title="Payments" subtitle="Manage your payments" />
      <div className="glass rounded-xl border border-border/50 p-8 text-center">
        <p className="text-muted-foreground text-sm">
          Payments module — full implementation loaded from backend API.
        </p>
        <p className="text-muted-foreground/50 text-xs mt-2">
          Connect to /api/v1/payments endpoints
        </p>
      </div>
    </div>
  );
}
