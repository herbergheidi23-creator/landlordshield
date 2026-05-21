import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Wrench, Plus, AlertTriangle, Clock, CheckCircle2, FileText, Paperclip, Send, Users, Mail, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ExportButton from '@/components/shared/ExportButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/shared/PageHeader';
import FileAttachments from '@/components/shared/FileAttachments';
import CountdownCard from '@/components/dashboard/CountdownCard';
import { format } from 'date-fns';

export default function Maintenance() {
  const [showForm, setShowForm] = useState(false);
  const [showRespond, setShowRespond] = useState(null);
  const [showDispatch, setShowDispatch] = useState(null);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({});
  const [responseForm, setResponseForm] = useState({});
  const [dispatchForm, setDispatchForm] = useState({});
  const queryClient = useQueryClient();

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['MaintenanceRequest'],
    queryFn: () => base44.entities.MaintenanceRequest.list('-created_date'),
    initialData: [],
  });

  const { data: tenants = [] } = useQuery({ queryKey: ['Tenant'], queryFn: () => base44.entities.Tenant.list(), initialData: [] });
  const { data: properties = [] } = useQuery({ queryKey: ['Property'], queryFn: () => base44.entities.Property.list(), initialData: [] });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.MaintenanceRequest.create({
      ...data,
      submitted_at: new Date().toISOString(),
      deadline_hours: data.category === 'life_health_safety' ? 24 : 72,
    }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['MaintenanceRequest'] }); setShowForm(false); setForm({}); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.MaintenanceRequest.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['MaintenanceRequest'] }); setShowRespond(null); setResponseForm({}); },
  });

  const filtered = filter === 'all' ? requests : requests.filter(r => r.status === filter);
  const tenantName = (id) => { const t = tenants.find(t => t.id === id); return t ? `${t.first_name} ${t.last_name}` : 'Unknown'; };
  const propName = (id) => properties.find(p => p.id === id)?.name || 'Unknown';

  const getDeadline = (r) => {
    if (!r.submitted_at) return null;
    return new Date(new Date(r.submitted_at).getTime() + (r.deadline_hours || 72) * 3600000).toISOString();
  };

  const statusConfig = {
    submitted: { color: 'bg-amber-100 text-amber-700', icon: Clock },
    acknowledged: { color: 'bg-blue-100 text-blue-700', icon: CheckCircle2 },
    in_progress: { color: 'bg-purple-100 text-purple-700', icon: Wrench },
    completed: { color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
    disputed: { color: 'bg-red-100 text-red-700', icon: AlertTriangle },
  };

  const handleAcknowledge = (r) => {
    setShowRespond(r);
    setResponseForm({ status: 'acknowledged', response_notes: '', acknowledged_at: new Date().toISOString() });
  };

  const handleComplete = (r) => {
    setShowRespond(r);
    setResponseForm({ status: 'completed', completed_at: new Date().toISOString(), completion_notes: '' });
  };

  const handleResponseSave = () => {
    updateMutation.mutate({ id: showRespond.id, data: responseForm });
  };

  const handleUploadInvoice = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setResponseForm(prev => ({ ...prev, invoice_urls: [...(prev.invoice_urls || []), file_url] }));
  };

  const handleDispatch = (r) => {
    setShowDispatch(r);
    setDispatchForm({ contractor_name: r.contractor_name || '', contractor_license: r.contractor_license || '' });
  };

  const handleDispatchSave = async () => {
    if (!dispatchForm.contractor_name) return;
    updateMutation.mutate({ 
      id: showDispatch.id, 
      data: { 
        ...dispatchForm,
        status: 'in_progress',
        acknowledged_at: showDispatch.acknowledged_at || new Date().toISOString(),
      } 
    });
    setShowDispatch(null);
  };

  const handleEmailContractor = async () => {
    if (!showDispatch || !dispatchForm.contractor_name) return;
    const tenant = tenants.find(t => t.id === showDispatch.tenant_id);
    const property = properties.find(p => p.id === showDispatch.property_id);
    const body = `
      <p>A new maintenance request has been assigned to you:</p>
      <h3>Request Details:</h3>
      <ul>
        <li><strong>Property:</strong> ${property?.name} - ${property?.address}</li>
        <li><strong>Tenant:</strong> ${tenant ? `${tenant.first_name} ${tenant.last_name}` : 'N/A'}</li>
        <li><strong>Issue:</strong> ${showDispatch.title}</li>
        <li><strong>Description:</strong> ${showDispatch.description}</li>
        <li><strong>Category:</strong> ${showDispatch.category === 'life_health_safety' ? '🚨 EMERGENCY' : 'Standard'}</li>
        <li><strong>Deadline:</strong> ${showDispatch.deadline_hours || 72} hours from submission</li>
      </ul>
      <p>Please respond promptly to coordinate access with the tenant.</p>
      <p>Thank you,</p>
      <p>Property Management</p>
    `;
    // This would need contractor email - for now show success message
    alert(`Dispatch email would be sent to ${dispatchForm.contractor_name}\n\nNote: Contractor email integration can be added.`);
  };

  if (isLoading) {
    return <div className="space-y-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div>
      <PageHeader title="Maintenance Tracker" description="SB24-094 compliant habitability and repair tracking">
        <ExportButton
          filename="maintenance-requests"
          title="Maintenance Requests"
          data={filtered}
          columns={[
            { label: 'Title', value: r => r.title },
            { label: 'Category', value: r => r.category === 'life_health_safety' ? 'Emergency' : 'Standard' },
            { label: 'Status', value: r => r.status },
            { label: 'Tenant', value: r => tenantName(r.tenant_id) },
            { label: 'Property', value: r => propName(r.property_id) },
            { label: 'Submitted', value: r => r.submitted_at ? new Date(r.submitted_at).toLocaleString() : '' },
            { label: 'Deadline (hrs)', value: r => r.deadline_hours },
            { label: 'Response Notes', value: r => r.response_notes },
            { label: 'Contractor', value: r => r.contractor_name },
            { label: 'Completed', value: r => r.completed_at ? new Date(r.completed_at).toLocaleString() : '' },
          ]}
        />
        <Button onClick={() => setShowForm(true)} className="gap-2"><Plus className="w-4 h-4" /> New Request</Button>
      </PageHeader>

      {/* Active emergency countdowns */}
      {requests.filter(r => r.category === 'life_health_safety' && r.status !== 'completed').length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-red-600 uppercase tracking-wider mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Emergency Response Deadlines
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {requests.filter(r => r.category === 'life_health_safety' && r.status !== 'completed').map(r => (
              <CountdownCard
                key={r.id}
                title={r.title}
                deadlineISO={getDeadline(r)}
                icon={AlertTriangle}
                type="24hr Emergency"
                subtitle={tenantName(r.tenant_id)}
                onClick={() => handleAcknowledge(r)}
              />
            ))}
          </div>
        </div>
      )}

      <Tabs value={filter} onValueChange={setFilter} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">All ({requests.length})</TabsTrigger>
          <TabsTrigger value="submitted">Submitted</TabsTrigger>
          <TabsTrigger value="acknowledged">Acknowledged</TabsTrigger>
          <TabsTrigger value="in_progress">In Progress</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Wrench className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No maintenance requests found.</p>
            </CardContent>
          </Card>
        ) : filtered.map(r => {
          const config = statusConfig[r.status] || statusConfig.submitted;
          const deadline = getDeadline(r);
          const isOverdue = deadline && new Date(deadline) < new Date() && r.status !== 'completed';

          return (
            <Card key={r.id} className={isOverdue ? 'border-red-300 bg-red-50/30' : ''}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold text-sm">{r.title}</h3>
                      <Badge className={r.category === 'life_health_safety' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}>
                        {r.category === 'life_health_safety' ? '🚨 Emergency' : 'Standard'}
                      </Badge>
                      <Badge className={config.color}>{(r.status || 'submitted').replace(/_/g, ' ')}</Badge>
                      {isOverdue && <Badge className="bg-red-600 text-white">OVERDUE</Badge>}
                      {r.attachments?.length > 0 && (
                        <Badge variant="outline" className="gap-1 text-xs">
                          <Paperclip className="w-3 h-3" /> {r.attachments.length}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mb-1">{r.description}</p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>Tenant: {tenantName(r.tenant_id)}</span>
                      <span>Property: {propName(r.property_id)}</span>
                      {r.submitted_at && <span>Submitted: {format(new Date(r.submitted_at), 'MMM d, yyyy h:mm a')}</span>}
                    </div>
                    {r.response_notes && (
                      <div className="mt-2 p-2 bg-muted rounded text-xs">
                        <span className="font-medium">Response: </span>{r.response_notes}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {r.status === 'submitted' && (
                      <>
                        <Button size="sm" onClick={() => handleAcknowledge(r)}>Acknowledge</Button>
                        <Button size="sm" variant="outline" onClick={() => handleDispatch(r)}>Dispatch</Button>
                      </>
                    )}
                    {r.status === 'acknowledged' && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => handleDispatch(r)}>Dispatch</Button>
                        <Button size="sm" onClick={() => handleComplete(r)}>Complete</Button>
                      </>
                    )}
                    {r.status === 'in_progress' && (
                      <Button size="sm" variant="outline" onClick={() => handleComplete(r)}>Complete</Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* New Request Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Maintenance Request</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Category</Label>
              <Select value={form.category || ''} onValueChange={v => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="life_health_safety">🚨 Life/Health/Safety Emergency (24hr response)</SelectItem>
                  <SelectItem value="standard">Standard Repair (72hr response)</SelectItem>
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
            <div><Label>Title</Label><Input value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Brief description" /></div>
            <div><Label>Description</Label><Textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Detailed description of the issue" /></div>
            <FileAttachments
              label="Supporting Documents / Photos"
              value={form.attachments || []}
              onChange={v => setForm({ ...form, attachments: v })}
            />
            <Button onClick={() => createMutation.mutate(form)} className="w-full" disabled={!form.category || !form.property_id || !form.tenant_id || !form.title}>
              Submit Request
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Response Dialog */}
      <Dialog open={!!showRespond} onOpenChange={() => setShowRespond(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {responseForm.status === 'completed' ? 'Complete Repair' : 'Acknowledge & Respond'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {responseForm.status !== 'completed' ? (
              <div>
                <Label>Action Plan / Response Notes</Label>
                <Textarea
                  value={responseForm.response_notes || ''}
                  onChange={e => setResponseForm({ ...responseForm, response_notes: e.target.value })}
                  placeholder="Describe your action plan and timeline..."
                />
              </div>
            ) : (
              <>
                <div>
                  <Label>Completion Notes</Label>
                  <Textarea
                    value={responseForm.completion_notes || ''}
                    onChange={e => setResponseForm({ ...responseForm, completion_notes: e.target.value })}
                    placeholder="Describe what was done..."
                  />
                </div>
                <div>
                  <Label>Contractor Name</Label>
                  <Input value={responseForm.contractor_name || ''} onChange={e => setResponseForm({ ...responseForm, contractor_name: e.target.value })} />
                </div>
                <div>
                  <Label>Contractor License #</Label>
                  <Input value={responseForm.contractor_license || ''} onChange={e => setResponseForm({ ...responseForm, contractor_license: e.target.value })} />
                </div>
                <FileAttachments
                  label="Invoices & Completion Documents"
                  value={responseForm.attachments || []}
                  onChange={v => setResponseForm({ ...responseForm, attachments: v })}
                />
              </>
            )}
            <Button onClick={handleResponseSave} className="w-full">
              {responseForm.status === 'completed' ? 'Mark as Completed' : 'Submit Response'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dispatch Dialog */}
      <Dialog open={!!showDispatch} onOpenChange={() => setShowDispatch(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dispatch to Contractor</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-xs font-medium mb-1">Request: {showDispatch?.title}</p>
              <p className="text-xs text-muted-foreground">{showDispatch?.description}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Property: {propName(showDispatch?.property_id)} · Tenant: {tenantName(showDispatch?.tenant_id)}
              </p>
            </div>

            <div>
              <Label>Contractor / Vendor Name *</Label>
              <Input
                value={dispatchForm.contractor_name || ''}
                onChange={e => setDispatchForm({ ...dispatchForm, contractor_name: e.target.value })}
                placeholder="e.g. ABC Plumbing & Heating"
              />
            </div>

            <div>
              <Label>Contractor License #</Label>
              <Input
                value={dispatchForm.contractor_license || ''}
                onChange={e => setDispatchForm({ ...dispatchForm, contractor_license: e.target.value })}
                placeholder="e.g. CO-12345"
              />
            </div>

            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-xs font-medium text-blue-800 mb-1">Dispatch Details:</p>
              <ul className="text-xs text-blue-700 space-y-1">
                <li>• Contractor will be assigned to this request</li>
                <li>• Status will change to "In Progress"</li>
                <li>• Tenant will be notified of contractor assignment</li>
                <li>• Response deadline: {showDispatch?.deadline_hours || 72} hours</li>
              </ul>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={handleEmailContractor}>
                <Mail className="w-4 h-4" /> Email Contractor
              </Button>
              <Button className="flex-1" onClick={handleDispatchSave} disabled={!dispatchForm.contractor_name}>
                <Send className="w-4 h-4" /> Dispatch
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}