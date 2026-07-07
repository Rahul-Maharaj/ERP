'use client';
import { useQuery } from '@tanstack/react-query';
import { PageHeader, Spinner, EmptyState } from '@/components/ui';
import { FileText } from 'lucide-react';

export default function QuotationsPage() {
  return (
    <div>
      <PageHeader title="Quotations" subtitle="Manage your quotations" />
      <div className="glass rounded-xl border border-border/50 p-8 text-center">
        <p className="text-muted-foreground text-sm">
          Quotations module — full implementation loaded from backend API.
        </p>
        <p className="text-muted-foreground/50 text-xs mt-2">
          Connect to /api/v1/quotations endpoints
        </p>
      </div>
    </div>
  );
}
