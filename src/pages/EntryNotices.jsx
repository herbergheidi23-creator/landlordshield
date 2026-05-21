import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { DoorOpen, Plus, Clock, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/shared/PageHeader';
import { format, differenceInHours } from 'date-fns';

const ENTRY_REASONS = {
  general_maintenance: { label: 'General Maintenance', minHours: 24 },
  inspection: { label: 'Inspection', minHours: 24 },
  bedbug_inspection: { label: 'Bedbug Inspection', minHours: 48 },
  emergency: { label: 'Emergency', minHours: 0 },
  showing: { label: 'Showing to Prospective Tenants', minHours: 24 },
  other: { label: 'Other', minHours: 24 },
};

export default function EntryNotices() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({});
  const queryClient = useQueryClient();

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['EntryNotice'], queryFn: () => base44.entities.EntryNotice.list('-created_date'), initialData: [],
  });
  const { data: tenants = [] } = useQuery({ queryKey: ['Tenant'], queryFn: () => base44.entities.Tenant.list(), initialData: [] });
  const { data: properties = [] } = useQuery({ queryKey: ['Property'], queryFn: () => base44.entities.Property.list(), initialData: [] });

  const createMutation = useMutation({
    mutationFn: (data) => {
      const reasonConfig = ENTRY_REASONS[data.reason] || ENTRY_REASONS.other;
      const noticeSentAt = new Date().toISOString();
      const entryDateTime = new Date(`${data.entry_date}T${data.entry_time || '12:00'}`);
      const hoursNotice = differenceInHours(entryDateTime, new Date());
      const isCompliant = hoursNotice >= reasonConfig.minHours;

      return base44.entities.EntryNotice.create({
        ...data,
        notice_sent_at: noticeSentAt,
        minimum_hours_required: reasonConfig.minHours,
        is_compliant: isCompliant,
      });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['EntryNotice'] }); setShowForm(false); setForm({}); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.EntryNotice.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['EntryNotice'] }),
  });

  const tenantName = (id) => { const t = tenants.find(t => t.id === id); return t ? `${t.first_name} ${t.last_name}` : 'Unknown'; };
  const propName = (id) => properties.find(p => p.id === id)?.name || 'Unknown';

  if (isLoading) {
    return <div className="space-y-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div>
      <PageHeader title="Entry Notices" description="Log and prove compliant 24/48/72-hour advance entry notices">
        <Button onClick={() => setShowForm(true)} className="gap-2"><Plus className="w-4 h-4" /> Send Entry Notice</Button>
      </PageHeader>

      {entries.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <DoorOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold mb-1">No entry notices logged</h3>
            <p className="text-sm text-muted-foreground">Send an entry notice before accessing a tenant's unit.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {entries.map(e => (
            <Card key={e.id} className={e.is_compliant === false ? 'border-red-200' : ''}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold text-sm">{ENTRY_REASONS[e.reason]?.label || e.reason}</h3>
                      {e.is_compliant === true && <Badge className="bg-emerald-100 text-emerald-700 gap-1"><CheckCircle2 className="w-3 h-3" /> Compliant</Badge>}
                      {e.is_compliant === false && <Badge className="bg-red-100 text-red-700 gap-1"><XCircle className="w-3 h-3" /> Non-Compliant</Badge>}
                      <Badge className={
                        e.status === 'scheduled' ? 'bg-blue-100 text-blue-700' :
                        e.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                        'bg-gray-100 text-gray-600'
                      }>{e.status}</Badge>
                    </div>
                    <div className="flex gap-4 text-xs text-muted-foreground flex-wrap">
                      <span>Tenant: {tenantName(e.tenant_id)}</span>
                      <span>Property: {propName(e.property_id)}</span>
                      <span>Entry: {e.entry_date && format(new Date(e.entry_date), 'MMM d, yyyy')} {e.entry_time && `at ${e.entry_time}`}</span>
                      <span>Notice sent: {e.notice_sent_at && format(new Date(e.notice_sent_at), 'MMM d, h:mm a')}</span>
                      <span>Min required: {e.minimum_hours_required}hrs advance</span>
                    </div>
                    {e.notes && <p className="text-xs text-muted-foreground mt-1">{e.notes}</p>}
                  </div>
                  {e.status === 'scheduled' && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => updateMutation.mutate({ id: e.id, data: { status: 'completed' } })}>
                        Mark Done
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => updateMutation.mutate({ id: e.id, data: { status: 'cancelled' } })}>
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>Send Entry Notice</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Reason for Entry</Label>
              <Select value={form.reason || ''} onValueChange={v => setForm({ ...form, reason: v })}>
                <SelectTrigger><SelectValue placeholder="Select reason" /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ENTRY_REASONS).map(([key, val]) => (
                    <SelectItem key={key} value={key}>{val.label} ({val.minHours}hr notice required)</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Property</Label>
                <Select value={form.property_id || ''} onValueChange={v => setForm({ ...form, property_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{properties.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tenant</Label>
                <Select value={form.tenant_id || ''} onValueChange={v => setForm({ ...form, tenant_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {tenants.filter(t => !form.property_id || t.property_id === form.property_id).map(t => (
                      <SelectItem key={t.id} value={t.id}>{t.first_name} {t.last_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Entry Date</Label><Input type="date" value={form.entry_date || ''} onChange={e => setForm({ ...form, entry_date: e.target.value })} /></div>
              <div><Label>Entry Time</Label><Input type="time" value={form.entry_time || ''} onChange={e => setForm({ ...form, entry_time: e.target.value })} /></div>
            </div>
            <div><Label>Notes</Label><Textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes about the entry..." /></div>

            {form.reason && form.entry_date && form.entry_time && (() => {
              const reasonConfig = ENTRY_REASONS[form.reason] || ENTRY_REASONS.other;
              const entryDateTime = new Date(`${form.entry_date}T${form.entry_time}`);
              const hoursNotice = differenceInHours(entryDateTime, new Date());
              const isCompliant = hoursNotice >= reasonConfig.minHours;
              return (
                <div className={`p-3 rounded-lg text-sm ${isCompliant ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                  {isCompliant ? (
                    <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> {hoursNotice} hours notice — meets {reasonConfig.minHours}hr requirement</span>
                  ) : (
                    <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Only {Math.max(0, hoursNotice)} hours notice — {reasonConfig.minHours}hr required. This entry would NOT be compliant.</span>
                  )}
                </div>
              );
            })()}

            <Button onClick={() => createMutation.mutate(form)} className="w-full" disabled={!form.reason || !form.property_id || !form.tenant_id || !form.entry_date}>
              Send Notice & Log Timestamp
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}