'use client';
import { useQuery } from '@tanstack/react-query';
import { PageHeader, Spinner, EmptyState } from '@/components/ui';
import { Building2 } from 'lucide-react';

export default function SuppliersPage() {
  return (
    <div>
      <PageHeader title="Suppliers" subtitle="Manage your suppliers" />
      <div className="glass rounded-xl border border-border/50 p-8 text-center">
        <p className="text-muted-foreground text-sm">
          Suppliers module — full implementation loaded from backend API.
        </p>
        <p className="text-muted-foreground/50 text-xs mt-2">
          Connect to /api/v1/suppliers endpoints
        </p>
      </div>
    </div>
  );
}
