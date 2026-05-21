import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { FileText, Plus, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/shared/PageHeader';
import { format, differenceInMonths } from 'date-fns';

const VIOLATION_TYPES = [
  'Unauthorized pet',
  'Noise complaint',
  'Unauthorized occupant',
  'Property damage',
  'Lease term violation',
  'Illegal activity',
  'Parking violation',
  'Cleanliness/hygiene',
  'Subletting without permission',
  'Other',
];

export default function Violations() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({});
  const queryClient = useQueryClient();

  const { data: violations = [], isLoading } = useQuery({
    queryKey: ['LeaseViolation'], queryFn: () => base44.entities.LeaseViolation.list('-date_observed'), initialData: [],
  });
  const { data: tenants = [] } = useQuery({ queryKey: ['Tenant'], queryFn: () => base44.entities.Tenant.list(), initialData: [] });
  const { data: properties = [] } = useQuery({ queryKey: ['Property'], queryFn: () => base44.entities.Property.list(), initialData: [] });

  const createMutation = useMutation({
    mutationFn: (data) => {
      // Check for repeat violation within 6 months
      const priorViolations = violations.filter(v =>
        v.tenant_id === data.tenant_id &&
        v.violation_type === data.violation_type &&
        differenceInMonths(new Date(data.date_observed), new Date(v.date_observed)) <= 6
      );
      return base44.entities.LeaseViolation.create({
        ...data,
        is_repeat: priorViolations.length > 0,
        prior_violation_id: priorViolations.length > 0 ? priorViolations[0].id : undefined,
      });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['LeaseViolation'] }); setShowForm(false); setForm({}); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.LeaseViolation.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['LeaseViolation'] }),
  });

  const handleUploadEvidence = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm(prev => ({ ...prev, evidence_urls: [...(prev.evidence_urls || []), file_url] }));
  };

  const tenantName = (id) => { const t = tenants.find(t => t.id === id); return t ? `${t.first_name} ${t.last_name}` : 'Unknown'; };
  const propName = (id) => properties.find(p => p.id === id)?.name || 'Unknown';

  if (isLoading) {
    return <div className="space-y-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-64" /></div>;
  }

  // Check for repeat violations
  const repeatViolations = violations.filter(v => v.is_repeat && !v.resolved);

  return (
    <div>
      <PageHeader title="Lease Violations" description="HB24-1098 — Track violations and repeat offenses within 6-month windows">
        <Button onClick={() => setShowForm(true)} className="gap-2"><Plus className="w-4 h-4" /> Log Violation</Button>
      </PageHeader>

      {/* Repeat Violation Alerts */}
      {repeatViolations.length > 0 && (
        <Card className="mb-6 border-red-300 bg-red-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Repeat Violations — Unconditional Notice Eligible
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-3">
              These violations are repeats of the same type within 6 months. Per HB24-1098, you may issue an unconditional Notice to Quit (no opportunity to cure).
            </p>
            {repeatViolations.map(v => (
              <div key={v.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <div>
                  <span className="text-sm font-medium">{tenantName(v.tenant_id)}</span>
                  <span className="text-xs text-muted-foreground ml-2">{v.violation_type}</span>
                </div>
                <Badge className="bg-red-100 text-red-700">Repeat</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {violations.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No violations logged.</p>
            </CardContent>
          </Card>
        ) : violations.map(v => (
          <Card key={v.id} className={v.is_repeat ? 'border-red-200' : ''}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h3 className="font-semibold text-sm">{v.violation_type}</h3>
                    {v.is_repeat && <Badge className="bg-red-100 text-red-700 gap-1"><AlertTriangle className="w-3 h-3" /> Repeat (within 6 mo)</Badge>}
                    <Badge className={v.resolved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>
                      {v.resolved ? 'Resolved' : 'Unresolved'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-1">{v.description}</p>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>Tenant: {tenantName(v.tenant_id)}</span>
                    <span>Property: {propName(v.property_id)}</span>
                    <span>Observed: {format(new Date(v.date_observed), 'MMM d, yyyy')}</span>
                  </div>
                </div>
                {!v.resolved && (
                  <Button size="sm" variant="outline" onClick={() => updateMutation.mutate({ id: v.id, data: { resolved: true, resolved_date: new Date().toISOString().split('T')[0] } })}>
                    Resolve
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>Log Lease Violation</DialogTitle></DialogHeader>
          <div className="space-y-4">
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
            <div>
              <Label>Violation Type</Label>
              <Select value={form.violation_type || ''} onValueChange={v => setForm({ ...form, violation_type: v })}>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  {VIOLATION_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Date Observed</Label><Input type="date" value={form.date_observed || ''} onChange={e => setForm({ ...form, date_observed: e.target.value })} /></div>
            <div><Label>Description</Label><Textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Detailed description of the violation" /></div>
            <div><Label>Evidence (photo/document)</Label><Input type="file" accept="image/*,.pdf" onChange={handleUploadEvidence} /></div>
            {form.evidence_urls?.length > 0 && <p className="text-xs text-muted-foreground">{form.evidence_urls.length} file(s) attached</p>}
            <Button onClick={() => createMutation.mutate(form)} className="w-full" disabled={!form.property_id || !form.tenant_id || !form.violation_type || !form.date_observed}>
              Log Violation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}