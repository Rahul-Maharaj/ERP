'use client';
import { useQuery } from '@tanstack/react-query';
import { PageHeader, Spinner, EmptyState } from '@/components/ui';
import { ClipboardList } from 'lucide-react';

export default function PurchasesPage() {
  return (
    <div>
      <PageHeader title="Purchases" subtitle="Manage your purchases" />
      <div className="glass rounded-xl border border-border/50 p-8 text-center">
        <p className="text-muted-foreground text-sm">
          Purchases module — full implementation loaded from backend API.
        </p>
        <p className="text-muted-foreground/50 text-xs mt-2">
          Connect to /api/v1/purchases endpoints
        </p>
      </div>
    </div>
  );
}
