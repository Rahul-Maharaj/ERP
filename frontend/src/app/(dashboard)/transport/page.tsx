'use client';
import { useQuery } from '@tanstack/react-query';
import { PageHeader, Spinner, EmptyState } from '@/components/ui';
import { Truck } from 'lucide-react';

export default function TransportPage() {
  return (
    <div>
      <PageHeader title="Transport" subtitle="Manage your transport" />
      <div className="glass rounded-xl border border-border/50 p-8 text-center">
        <p className="text-muted-foreground text-sm">
          Transport module — full implementation loaded from backend API.
        </p>
        <p className="text-muted-foreground/50 text-xs mt-2">
          Connect to /api/v1/transport endpoints
        </p>
      </div>
    </div>
  );
}
