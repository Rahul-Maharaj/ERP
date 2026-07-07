'use client';
import { useQuery } from '@tanstack/react-query';
import { PageHeader, Spinner, EmptyState } from '@/components/ui';
import { Package } from 'lucide-react';

export default function ProductsPage() {
  return (
    <div>
      <PageHeader title="Products" subtitle="Manage your products" />
      <div className="glass rounded-xl border border-border/50 p-8 text-center">
        <p className="text-muted-foreground text-sm">
          Products module — full implementation loaded from backend API.
        </p>
        <p className="text-muted-foreground/50 text-xs mt-2">
          Connect to /api/v1/products endpoints
        </p>
      </div>
    </div>
  );
}
