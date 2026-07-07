'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customersApi } from '@/lib/api';
import { formatCurrency, formatDate, getErrorMessage, toast } from '@/lib/utils';
import { motion } from 'framer-motion';
import { Plus, Edit2, Trash2, Eye, Phone, Mail, MapPin, Building2, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Button, Input, Select, Modal, Badge, PageHeader, SearchInput,
  TableWrapper, ConfirmDialog, EmptyState, Spinner, FormRow, Textarea,
} from '@/components/ui';
import Link from 'next/link';

const emptyForm = { name: '', companyName: '', phone: '', altPhone: '', email: '', address: '', city: '', state: '', pincode: '', gstNumber: '', panNumber: '', creditLimit: '', paymentTerms: '', notes: '' };

export default function CustomersPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [delId, setDelId] = useState<string | null>(null);
  const [form, setForm] = useState<any>(emptyForm);
  const [editId, setEditId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['customers', page, search],
    queryFn: () => customersApi.list({ page, limit: 20, search: search || undefined }),
    placeholderData: (prev) => prev,
  });

  const d = data as any;
  const customers = d?.data || [];
  const pagination = d?.pagination;

  const createMut = useMutation({
    mutationFn: customersApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['customers'] }); setModal(null); toast('Customer created!', 'success'); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: any) => customersApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['customers'] }); setModal(null); toast('Customer updated!', 'success'); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const deleteMut = useMutation({
    mutationFn: customersApi.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['customers'] }); setDelId(null); toast('Customer deleted', 'success'); },
    onError: (e) => toast(getErrorMessage(e), 'error'),
  });

  const openEdit = (c: any) => {
    setForm({ ...emptyForm, ...c, creditLimit: String(c.creditLimit) });
    setEditId(c.id);
    setModal('edit');
  };

  const handleSubmit = () => {
    const payload = { ...form, creditLimit: parseFloat(form.creditLimit) || 0 };
    if (modal === 'create') createMut.mutate(payload);
    else updateMut.mutate({ id: editId, data: payload });
  };

  const isSubmitting = createMut.isPending || updateMut.isPending;

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle={`${pagination?.total || 0} total customers`}
        actions={
          <Button onClick={() => { setForm(emptyForm); setModal('create'); }}>
            <Plus className="h-4 w-4" /> Add Customer
          </Button>
        }
      />

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <div className="flex-1 max-w-sm">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search name, phone, GST..." />
        </div>
      </div>

      {/* Table */}
      <div className="glass rounded-xl border border-border/50 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-20"><Spinner size="lg" /></div>
        ) : customers.length === 0 ? (
          <EmptyState icon={<Building2 className="h-8 w-8" />} title="No customers found" description="Add your first customer to get started" action={<Button onClick={() => setModal('create')}><Plus className="h-4 w-4" />Add Customer</Button>} />
        ) : (
          <TableWrapper>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact</th>
                <th>Location</th>
                <th>GST Number</th>
                <th>Outstanding</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c: any) => (
                <tr key={c.id}>
                  <td>
                    <div>
                      <p className="font-medium text-foreground">{c.name}</p>
                      {c.companyName && <p className="text-xs text-muted-foreground">{c.companyName}</p>}
                    </div>
                  </td>
                  <td>
                    <div className="space-y-0.5">
                      <p className="flex items-center gap-1.5 text-xs"><Phone className="h-3 w-3" />{c.phone}</p>
                      {c.email && <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Mail className="h-3 w-3" />{c.email}</p>}
                    </div>
                  </td>
                  <td>
                    {(c.city || c.state) && (
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" />{[c.city, c.state].filter(Boolean).join(', ')}
                      </p>
                    )}
                  </td>
                  <td><span className="text-xs font-mono">{c.gstNumber || '—'}</span></td>
                  <td>
                    <span className={Number(c.outstandingBal) > 0 ? 'text-danger font-semibold text-sm' : 'text-muted-foreground text-xs'}>
                      {formatCurrency(c.outstandingBal)}
                    </span>
                  </td>
                  <td>
                    <Badge variant={c.isActive ? 'success' : 'default'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>
                  </td>
                  <td>
                    <div className="flex items-center gap-1">
                      <Link href={`/dashboard/customers/${c.id}`}>
                        <Button variant="ghost" size="icon-sm"><Eye className="h-3.5 w-3.5" /></Button>
                      </Link>
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(c)}><Edit2 className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => setDelId(c.id)} className="hover:text-danger"><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrapper>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-border/50">
            <p className="text-xs text-muted-foreground">Page {pagination.page} of {pagination.totalPages} ({pagination.total} records)</p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPage(p => p - 1)} disabled={!pagination.hasPrev}><ChevronLeft className="h-3.5 w-3.5" /></Button>
              <Button variant="secondary" size="sm" onClick={() => setPage(p => p + 1)} disabled={!pagination.hasNext}><ChevronRight className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal === 'create' ? 'Add Customer' : 'Edit Customer'} size="xl">
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          <FormRow>
            <Input label="Customer Name *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Full name" required />
            <Input label="Company Name" value={form.companyName} onChange={e => setForm({ ...form, companyName: e.target.value })} placeholder="Business name" />
          </FormRow>
          <FormRow>
            <Input label="Phone *" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="10-digit number" />
            <Input label="Alt Phone" value={form.altPhone} onChange={e => setForm({ ...form, altPhone: e.target.value })} placeholder="Alternate number" />
          </FormRow>
          <FormRow>
            <Input label="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="email@company.com" type="email" />
            <Input label="GST Number" value={form.gstNumber} onChange={e => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })} placeholder="15-char GST number" />
          </FormRow>
          <FormRow>
            <Input label="PAN Number" value={form.panNumber} onChange={e => setForm({ ...form, panNumber: e.target.value.toUpperCase() })} placeholder="PAN" />
            <Input label="Credit Limit (₹)" value={form.creditLimit} onChange={e => setForm({ ...form, creditLimit: e.target.value })} placeholder="0" type="number" />
          </FormRow>
          <Input label="Address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Street address" />
          <FormRow cols={3}>
            <Input label="City" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="City" />
            <Input label="State" value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} placeholder="State" />
            <Input label="Pincode" value={form.pincode} onChange={e => setForm({ ...form, pincode: e.target.value })} placeholder="6-digit pin" />
          </FormRow>
          <FormRow>
            <Input label="Payment Terms" value={form.paymentTerms} onChange={e => setForm({ ...form, paymentTerms: e.target.value })} placeholder="e.g. 30 days net" />
          </FormRow>
          <Textarea label="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Internal notes..." rows={2} />
        </div>
        <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-border">
          <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
          <Button onClick={handleSubmit} loading={isSubmitting}>
            {modal === 'create' ? 'Create Customer' : 'Save Changes'}
          </Button>
        </div>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!delId}
        onClose={() => setDelId(null)}
        onConfirm={() => delId && deleteMut.mutate(delId)}
        loading={deleteMut.isPending}
        title="Delete Customer?"
        description="This will soft-delete the customer. All related data will be preserved."
      />
    </div>
  );
}
