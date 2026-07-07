'use client';
import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { settingsApi } from '@/lib/api';
import { toast, getErrorMessage } from '@/lib/utils';
import { PageHeader, Button, Input, Textarea, Card, CardHeader, CardTitle, CardContent, FormRow } from '@/components/ui';
import { Save } from 'lucide-react';

export default function SettingsPage() {
  const { data, isLoading } = useQuery({ queryKey:['settings'], queryFn:settingsApi.get });
  const d = data as any;
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    if (d) {
      const flat: any = {};
      Object.values(d).forEach((cat: any) => Object.assign(flat, cat));
      setForm(flat);
    }
  }, [d]);

  const saveMut = useMutation({ mutationFn:settingsApi.update, onSuccess:()=>toast('Settings saved!','success'), onError:(e)=>toast(getErrorMessage(e),'error') });

  const set = (k: string, v: string) => setForm((f:any) => ({...f, [k]:v}));

  if (isLoading) return <div className="flex items-center justify-center py-20"><div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"/></div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Settings" subtitle="Configure your ERP system"
        actions={<Button onClick={()=>saveMut.mutate(form)} loading={saveMut.isPending}><Save className="h-4 w-4"/>Save Settings</Button>}
      />

      <Card>
        <CardHeader><CardTitle>Company Information</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <FormRow><Input label="Company Name" value={form.company_name||''} onChange={e=>set('company_name',e.target.value)} placeholder="Your Company Pvt. Ltd."/><Input label="GST Number" value={form.company_gst||''} onChange={e=>set('company_gst',e.target.value.toUpperCase())} placeholder="15-digit GST"/></FormRow>
          <FormRow><Input label="PAN Number" value={form.company_pan||''} onChange={e=>set('company_pan',e.target.value.toUpperCase())} placeholder="10-char PAN"/><Input label="Phone" value={form.company_phone||''} onChange={e=>set('company_phone',e.target.value)} placeholder="+91-XXXXX-XXXXX"/></FormRow>
          <Input label="Email" value={form.company_email||''} onChange={e=>set('company_email',e.target.value)} placeholder="info@company.com" type="email"/>
          <Textarea label="Address" value={form.company_address||''} onChange={e=>set('company_address',e.target.value)} rows={2} placeholder="Full company address"/>
          <FormRow><Input label="City" value={form.company_city||''} onChange={e=>set('company_city',e.target.value)}/><Input label="State" value={form.company_state||''} onChange={e=>set('company_state',e.target.value)}/><Input label="Pincode" value={form.company_pincode||''} onChange={e=>set('company_pincode',e.target.value)}/></FormRow>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Banking Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <FormRow><Input label="Bank Name" value={form.company_bank_name||''} onChange={e=>set('company_bank_name',e.target.value)}/><Input label="Account Number" value={form.company_bank_account||''} onChange={e=>set('company_bank_account',e.target.value)}/></FormRow>
          <FormRow><Input label="IFSC Code" value={form.company_bank_ifsc||''} onChange={e=>set('company_bank_ifsc',e.target.value.toUpperCase())}/><Input label="Branch" value={form.company_bank_branch||''} onChange={e=>set('company_bank_branch',e.target.value)}/></FormRow>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Billing & Tax</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <FormRow><Input label="Invoice Prefix" value={form.invoice_prefix||'INV'} onChange={e=>set('invoice_prefix',e.target.value)}/><Input label="Quotation Prefix" value={form.quotation_prefix||'QUO'} onChange={e=>set('quotation_prefix',e.target.value)}/><Input label="Order Prefix" value={form.order_prefix||'ORD'} onChange={e=>set('order_prefix',e.target.value)}/></FormRow>
          <FormRow><Input label="Default Tax Rate (%)" value={form.default_tax_rate||'18'} onChange={e=>set('default_tax_rate',e.target.value)} type="number"/><Input label="Default Payment Terms" value={form.default_payment_terms||''} onChange={e=>set('default_payment_terms',e.target.value)} placeholder="30 days net"/></FormRow>
          <Textarea label="Invoice Footer Text" value={form.invoice_footer||''} onChange={e=>set('invoice_footer',e.target.value)} rows={2}/>
          <Textarea label="Terms & Conditions" value={form.invoice_terms||''} onChange={e=>set('invoice_terms',e.target.value)} rows={4}/>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={()=>saveMut.mutate(form)} loading={saveMut.isPending} size="lg"><Save className="h-4 w-4"/>Save All Settings</Button>
      </div>
    </div>
  );
}
