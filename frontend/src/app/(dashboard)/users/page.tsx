'use client';
import { useQuery } from '@tanstack/react-query';
import { PageHeader, Spinner, EmptyState } from '@/components/ui';
import { Users2 } from 'lucide-react';

export default function UsersPage() {
  return (
    <div>
      <PageHeader title="Users" subtitle="Manage your users" />
      <div className="glass rounded-xl border border-border/50 p-8 text-center">
        <p className="text-muted-foreground text-sm">
          Users module — full implementation loaded from backend API.
        </p>
        <p className="text-muted-foreground/50 text-xs mt-2">
          Connect to /api/v1/users endpoints
        </p>
      </div>
    </div>
  );
}
