import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Shield, Plus, FileText, Send, Clock, Mail, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ResponsiveSelect } from '@/components/ui/responsive-select';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/shared/PageHeader';
import NoticePDF from '@/components/legal/NoticePDF';
import { format, addDays } from 'date-fns';
import { toast } from 'sonner';
import { useOptimisticUpdate } from '@/hooks/useOptimisticUpdate';

const NOTICE_TYPES = {
  '10_day_demand': { label: '10-Day Demand for Compliance or Possession', days: 10, description: 'For standard lease violations or unpaid rent' },
  '5_day_demand': { label: '5-Day Demand (≤5 SFH owners)', days: 5, description: 'For landlords who own 5 or fewer single-family homes' },
  '3_day_quit': { label: '3-Day Notice to Quit', days: 3, description: 'For substantial violations (violent crimes, etc.)' },
  '90_day_no_fault': { label: '90-Day No-Fault Notice', days: 90, description: 'For sale, renovation, or owner move-in' },
  '90_day_nonrenewal_strikes': { label: '90-Day Non-Renewal (3 Strikes)', days: 90, description: 'Tenant was 10+ days late 3 times in lease term' },
};

const SERVE_METHODS = ['in_person', 'posted_on_door', 'certified_mail', 'email'];

export default function Notices() {
  const [showForm, setShowForm] = useState(false);
  const [showPreview, setShowPreview] = useState(null);
  const [form, setForm] = useState({});
  const [generating, setGenerating] = useState(false);
  const [generatedText, setGeneratedText] = useState('');
  const [emailingId, setEmailingId] = useState(null);
  const queryClient = useQueryClient();

  const { data: notices = [], isLoading } = useQuery({
    queryKey: ['Notice'], queryFn: () => base44.entities.Notice.list('-created_date'), initialData: [],
  });
  const { data: tenants = [] } = useQuery({ queryKey: ['Tenant'], queryFn: () => base44.entities.Tenant.list(), initialData: [] });
  const { data: properties = [] } = useQuery({ queryKey: ['Property'], queryFn: () => base44.entities.Property.list(), initialData: [] });
  const { data: emailLogs = [] } = useQuery({ queryKey: ['NotificationLog', 'notice'], queryFn: () => base44.entities.NotificationLog.filter({ notice_type: 'notice' }), initialData: [] });

  const createMutation = useMutation({
    mutationFn: (data) => {
      const noticeConfig = NOTICE_TYPES[data.notice_type];
      return base44.entities.Notice.create({
        ...data,
        generated_at: new Date().toISOString(),
        deadline_date: addDays(new Date(), noticeConfig?.days || 10).toISOString().split('T')[0],
        status: 'generated',
      });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['Notice'] }); setShowForm(false); setForm({}); setGeneratedText(''); },
  });

  const { optimisticUpdate: optimisticCreateNotice } = useOptimisticUpdate(
    createMutation.mutate,
    queryClient,
    ['Notice']
  );

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Notice.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['Notice'] }),
  });

  const { optimisticUpdate: optimisticServeNotice } = useOptimisticUpdate(
    updateMutation.mutate,
    queryClient,
    ['Notice']
  );

  const tenantName = (id) => { const t = tenants.find(t => t.id === id); return t ? `${t.first_name} ${t.last_name}` : 'Unknown'; };
  const propName = (id) => properties.find(p => p.id === id)?.name || 'Unknown';
  const tenant = (id) => tenants.find(t => t.id === id);
  const noticeLog = (noticeId) => emailLogs.filter(l => l.notice_id === noticeId);

  const handleEmailNotice = async (n) => {
    setEmailingId(n.id);
    const t = tenant(n.tenant_id);
    const p = properties.find(pr => pr.id === n.property_id);
    const config = NOTICE_TYPES[n.notice_type];
    const subject = `Important Notice: ${config?.label || n.notice_type} — ${p?.address || 'Your Unit'}`;
    const body = `Dear ${t?.first_name || 'Tenant'},\n\nPlease be advised that you have been issued a formal ${config?.label || n.notice_type}.\n\nProperty: ${p?.address || 'N/A'}, ${p?.city || ''} ${p?.zip || ''}\n${t?.unit_number ? `Unit: ${t.unit_number}\n` : ''}Deadline: ${n.deadline_date ? format(new Date(n.deadline_date), 'MMMM d, yyyy') : 'N/A'}\nReason: ${n.reason || 'N/A'}\n\nThis notice requires your attention. Please contact your landlord promptly.\n\nThis is an automated notification sent on behalf of your landlord.`;

    const res = await base44.functions.invoke('sendNoticeEmail', {
      notice_type: 'notice',
      notice_id: n.id,
      tenant_id: n.tenant_id,
      subject,
      body,
    });

    setEmailingId(null);
    queryClient.invalidateQueries({ queryKey: ['NotificationLog', 'legal'] });

    if (res.data?.success) {
      toast.success(`Notice emailed to ${res.data.sent_to}`);
    } else if (res.data?.reason === 'no_email') {
      toast.error('Tenant has no email address on file.');
    } else {
      toast.error('Failed to send email. Please try again.');
    }
  };

  const generateNotice = async () => {
    setGenerating(true);
    const noticeConfig = NOTICE_TYPES[form.notice_type];
    const t = tenant(form.tenant_id);
    const p = properties.find(pr => pr.id === form.property_id);

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Generate a formal ${noticeConfig.label} notice for a landlord-tenant matter.

Landlord is serving this notice to:
Tenant: ${t ? `${t.first_name} ${t.last_name}` : 'N/A'}
Property: ${p ? `${p.address}, ${p.city}, ${p.state || ''} ${p.zip}` : 'N/A'}
${t?.unit_number ? `Unit: ${t.unit_number}` : ''}

Notice Type: ${noticeConfig.label}
Compliance Period: ${noticeConfig.days} days
Reason: ${form.reason || 'N/A'}
${form.notice_type === '90_day_no_fault' ? `No-Fault Reason: ${form.no_fault_reason || 'N/A'}` : ''}

Date: ${format(new Date(), 'MMMM d, yyyy')}
Deadline: ${format(addDays(new Date(), noticeConfig.days), 'MMMM d, yyyy')}

Requirements:
- Follow standard landlord-tenant notice law format
- Include proper statutory references where applicable
- Include tenant's right to cure (if applicable)
- Include deadline date
- Professional legal format
- Include service method instructions at the bottom`,
    });

    setGeneratedText(result);
    setGenerating(false);
  };

  const statusColors = {
    draft: 'bg-gray-100 text-gray-600',
    generated: 'bg-blue-100 text-blue-700',
    served: 'bg-emerald-100 text-emerald-700',
    expired: 'bg-amber-100 text-amber-700',
    complied: 'bg-emerald-100 text-emerald-700',
  };

  if (isLoading) {
    return <div className="space-y-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div>
      <PageHeader title="Notices" description="Generate and track tenant notices">
        <Button onClick={() => setShowForm(true)} className="gap-2"><Plus className="w-4 h-4" /> Generate Notice</Button>
      </PageHeader>

      {notices.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Shield className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold mb-1">No notices generated</h3>
            <p className="text-sm text-muted-foreground">Generate notices when needed for compliance.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notices.map(n => {
            const config = NOTICE_TYPES[n.notice_type];
            return (
              <Card key={n.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-semibold text-sm">{config?.label || n.notice_type}</h3>
                        <Badge className={statusColors[n.status] || 'bg-gray-100'}>{n.status}</Badge>
                      </div>
                      <div className="flex gap-4 text-xs text-muted-foreground">
                        <span>Tenant: {tenantName(n.tenant_id)}</span>
                        <span>Property: {propName(n.property_id)}</span>
                        {n.generated_at && <span>Generated: {format(new Date(n.generated_at), 'MMM d, yyyy')}</span>}
                        {n.deadline_date && <span>Deadline: {format(new Date(n.deadline_date), 'MMM d, yyyy')}</span>}
                        {n.served_at && <span>Served: {format(new Date(n.served_at), 'MMM d, yyyy')} ({n.served_method?.replace(/_/g, ' ')})</span>}
                      </div>
                      {n.reason && <p className="text-xs text-muted-foreground mt-1">{n.reason}</p>}
                      {noticeLog(n.id).length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {noticeLog(n.id).map(log => (
                            <span key={log.id} className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full ${log.status === 'sent' ? 'bg-emerald-50 text-emerald-700' : log.status === 'no_email' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>
                              {log.status === 'sent' ? <CheckCircle2 className="w-2.5 h-2.5" /> : <AlertCircle className="w-2.5 h-2.5" />}
                              {log.status === 'sent' ? `Emailed ${log.tenant_email}` : log.status === 'no_email' ? 'No email on file' : 'Email failed'} · {log.sent_at && format(new Date(log.sent_at), 'MMM d, h:mm a')}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 flex-wrap items-start">
                      <NoticePDF
                        notice={n}
                        tenant={tenant(n.tenant_id)}
                        property={properties.find(p => p.id === n.property_id)}
                      />
                      <Button size="sm" variant="outline" className="gap-1" onClick={() => handleEmailNotice(n)} disabled={emailingId === n.id}>
                        {emailingId === n.id ? <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                        Email Tenant
                      </Button>
                      {n.status === 'generated' && (
                        <Button size="sm" variant="outline" className="gap-1" onClick={() => setShowPreview(n)}>
                          <Send className="w-3.5 h-3.5" /> Mark Served
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Generate Notice Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Generate Notice</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Notice Type</Label>
              <ResponsiveSelect value={form.notice_type || ''} onValueChange={v => setForm({ ...form, notice_type: v })} placeholder="Select notice type" label="Notice Type">
                {Object.entries(NOTICE_TYPES).map(([key, val]) => (
                  <SelectItem key={key} value={key}>
                    <div>
                      <p className="font-medium">{val.label}</p>
                      <p className="text-xs text-muted-foreground">{val.description}</p>
                    </div>
                  </SelectItem>
                ))}
              </ResponsiveSelect>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Property</Label>
                <ResponsiveSelect value={form.property_id || ''} onValueChange={v => setForm({ ...form, property_id: v })} placeholder="Select" label="Property">
                  {properties.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </ResponsiveSelect>
              </div>
              <div>
                <Label>Tenant</Label>
                <ResponsiveSelect value={form.tenant_id || ''} onValueChange={v => setForm({ ...form, tenant_id: v })} placeholder="Select" label="Tenant">
                  {tenants.filter(t => !form.property_id || t.property_id === form.property_id).map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.first_name} {t.last_name}</SelectItem>
                  ))}
                </ResponsiveSelect>
              </div>
            </div>
            <div><Label>Reason</Label><Textarea value={form.reason || ''} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Specific reason for this notice" /></div>
            {form.notice_type === '90_day_no_fault' && (
              <div>
                <Label>No-Fault Reason</Label>
                <ResponsiveSelect value={form.no_fault_reason || ''} onValueChange={v => setForm({ ...form, no_fault_reason: v })} placeholder="Select reason" label="No-Fault Reason">
                  <SelectItem value="selling">Selling the property</SelectItem>
                  <SelectItem value="major_renovation">Major renovation</SelectItem>
                  <SelectItem value="owner_move_in">Owner or family moving in</SelectItem>
                  <SelectItem value="other">Other qualified reason</SelectItem>
                </ResponsiveSelect>
              </div>
            )}

            {!generatedText && (
              <Button onClick={generateNotice} className="w-full" disabled={!form.notice_type || !form.property_id || !form.tenant_id || generating}>
                {generating ? (
                  <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Generating...</span>
                ) : 'Generate Notice'}
              </Button>
            )}

            {generatedText && (
              <div className="space-y-4">
                <div className="bg-muted p-4 rounded-lg text-sm whitespace-pre-wrap max-h-64 overflow-y-auto font-mono text-xs">{generatedText}</div>
                <Button onClick={() => optimisticCreateNotice({
                  ...form,
                  generated_at: new Date().toISOString(),
                  deadline_date: addDays(new Date(), NOTICE_TYPES[form.notice_type]?.days || 10).toISOString().split('T')[0],
                  status: 'generated',
                })} className="w-full">
                  Save Notice
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Mark Served Dialog */}
      <Dialog open={!!showPreview} onOpenChange={() => setShowPreview(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Mark Notice as Served</DialogTitle></DialogHeader>
          {showPreview && (
            <div className="space-y-4">
              <p className="text-sm">How was this notice served to <strong>{tenantName(showPreview.tenant_id)}</strong>?</p>
              <div>
                <Label>Service Method</Label>
                <ResponsiveSelect onValueChange={v => {
                  optimisticServeNotice({
                    id: showPreview.id,
                    data: { status: 'served', served_at: new Date().toISOString(), served_method: v },
                  });
                  setShowPreview(null);
                }} placeholder="Select method" label="Service Method">
                  {SERVE_METHODS.map(m => <SelectItem key={m} value={m}>{m.replace(/_/g, ' ')}</SelectItem>)}
                </ResponsiveSelect>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}