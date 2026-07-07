'use client';
import { useQuery } from '@tanstack/react-query';
import { PageHeader, Spinner, EmptyState } from '@/components/ui';
import { FolderOpen } from 'lucide-react';

export default function DocumentsPage() {
  return (
    <div>
      <PageHeader title="Documents" subtitle="Manage your documents" />
      <div className="glass rounded-xl border border-border/50 p-8 text-center">
        <p className="text-muted-foreground text-sm">
          Documents module — full implementation loaded from backend API.
        </p>
        <p className="text-muted-foreground/50 text-xs mt-2">
          Connect to /api/v1/documents endpoints
        </p>
      </div>
    </div>
  );
}
