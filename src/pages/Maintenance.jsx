import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Wrench, Plus, AlertTriangle, Clock, CheckCircle2, FileText, Paperclip, Send, Trash2, Image } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ResponsiveSelect } from '@/components/ui/responsive-select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/shared/PageHeader';
import FileAttachments from '@/components/shared/FileAttachments';
import { useOptimisticUpdate, useOptimisticDelete } from '@/hooks/useOptimisticUpdate';
import PullToRefresh from '@/components/navigation/PullToRefresh';
import { format } from 'date-fns';

const CATEGORIES = {
  plumbing: '🚰 Plumbing',
  electrical: '⚡ Electrical',
  hvac: '🌡️ HVAC',
  general: '🔨 General Contractor',
  appliance: '🔧 Appliance Repair',
  pest_control: '🐛 Pest Control',
  landscaping: '🌿 Landscaping',
  locksmith: '🔐 Locksmith',
  other: '📋 Other',
};

export default function Maintenance() {
  const [showForm, setShowForm] = useState(false);
  const [showRespond, setShowRespond] = useState(null);
  const [showDispatch, setShowDispatch] = useState(null);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({ priority: 'medium' });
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
  const { data: vendors = [] } = useQuery({ queryKey: ['Vendor'], queryFn: () => base44.entities.Vendor.list(), initialData: [] });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.MaintenanceRequest.create({
      ...data,
      submitted_at: new Date().toISOString(),
      status: 'pending',
    }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['MaintenanceRequest'] }); setShowForm(false); setForm({}); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.MaintenanceRequest.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['MaintenanceRequest'] }); setShowRespond(null); setResponseForm({}); },
  });

  const { optimisticUpdate: optimisticCreate } = useOptimisticUpdate(
    createMutation.mutate,
    queryClient,
    ['MaintenanceRequest']
  );

  // Map old status values to new ones for backwards compatibility
  const mapStatus = (status) => {
    if (['submitted', 'acknowledged'].includes(status)) return 'pending';
    if (status === 'completed') return 'resolved';
    return status || 'pending';
  };

  const filtered = filter === 'all' ? requests : requests.filter(r => mapStatus(r.status) === filter);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm(prev => ({ ...prev, photo_urls: [...(prev.photo_urls || []), file_url] }));
  };
  const tenantName = (id) => { const t = tenants.find(t => t.id === id); return t ? `${t.first_name} ${t.last_name}` : 'Unknown'; };
  const propName = (id) => properties.find(p => p.id === id)?.name || 'Unknown';



  const priorityConfig = {
    low: { color: 'bg-blue-100 text-blue-700', label: 'Low' },
    medium: { color: 'bg-amber-100 text-amber-700', label: 'Medium' },
    high: { color: 'bg-red-100 text-red-700', label: 'High' },
  };

  const statusConfig = {
    pending: { color: 'bg-slate-100 text-slate-700', icon: Clock },
    in_progress: { color: 'bg-blue-100 text-blue-700', icon: Wrench },
    resolved: { color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
    // Old status values for backwards compatibility
    submitted: { color: 'bg-slate-100 text-slate-700', icon: Clock },
    acknowledged: { color: 'bg-slate-100 text-slate-700', icon: Clock },
    completed: { color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
  };

  const handleInProgress = (r) => {
    setShowRespond(r);
    setResponseForm({ status: 'in_progress', response_notes: '', acknowledged_at: new Date().toISOString() });
  };

  const handleResolve = (r) => {
    setShowRespond(r);
    setResponseForm({ status: 'resolved', resolved_at: new Date().toISOString(), completion_notes: '' });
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

  if (isLoading) {
    return <div className="space-y-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div className="h-full overflow-y-auto">
      <PullToRefresh onRefresh={() => queryClient.invalidateQueries({ queryKey: ['MaintenanceRequest'] })}>
        <div className="pb-8">
        <PageHeader title="Maintenance Requests" description="Log, prioritize, and track property maintenance issues">
        <Button onClick={() => setShowForm(true)} className="gap-2"><Plus className="w-4 h-4" /> New Request</Button>
      </PageHeader>

      {/* High priority requests */}
      {requests.filter(r => (r.priority === 'high' || r.category === 'life_health_safety') && !['resolved', 'completed'].includes(r.status)).length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-red-600 uppercase tracking-wider mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> High Priority Requests
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {requests.filter(r => (r.priority === 'high' || r.category === 'life_health_safety') && !['resolved', 'completed'].includes(r.status)).map(r => (
              <Card key={r.id} className="border-red-300 bg-red-50/30">
                <CardContent className="p-3">
                  <p className="text-sm font-semibold">{r.title}</p>
                  <p className="text-xs text-muted-foreground">{tenantName(r.tenant_id)}</p>
                  <Button size="sm" className="w-full mt-2" onClick={() => handleInProgress(r)}>Start Work</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Tabs value={filter} onValueChange={setFilter} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">All ({requests.length})</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="in_progress">In Progress</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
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
          const statusCfg = statusConfig[r.status] || statusConfig.pending;
          const priorityCfg = priorityConfig[r.priority] || priorityConfig.medium;
          const displayStatus = mapStatus(r.status);

          return (
            <Card key={r.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold text-sm">{r.title}</h3>
                      <Badge className={priorityCfg.color}>{priorityCfg.label}</Badge>
                      <Badge className={statusCfg.color}>{displayStatus.replace(/_/g, ' ')}</Badge>
                      {r.photo_urls?.length > 0 && (
                        <Badge variant="outline" className="gap-1 text-xs">
                          <Paperclip className="w-3 h-3" /> {r.photo_urls.length} photos
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mb-1">{r.description}</p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>Tenant: {tenantName(r.tenant_id)}</span>
                      <span>Property: {propName(r.property_id)}</span>
                      {r.submitted_at && <span>Submitted: {format(new Date(r.submitted_at), 'MMM d, yyyy')}</span>}
                    </div>
                    {r.response_notes && (
                      <div className="mt-2 p-2 bg-muted rounded text-xs">
                        <span className="font-medium">Response: </span>{r.response_notes}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {displayStatus === 'pending' && (
                      <>
                        <Button size="sm" onClick={() => handleInProgress(r)}>Start</Button>
                        <Button size="sm" variant="outline" onClick={() => handleDispatch(r)}>Assign</Button>
                      </>
                    )}
                    {displayStatus === 'in_progress' && (
                      <Button size="sm" onClick={() => handleResolve(r)}>Resolve</Button>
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
              <Label>Priority</Label>
              <ResponsiveSelect 
                value={form.priority || 'medium'} 
                onValueChange={v => setForm({ ...form, priority: v })}
                placeholder="Select priority"
                label="Priority"
              >
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </ResponsiveSelect>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Property</Label>
                <ResponsiveSelect 
                  value={form.property_id || ''} 
                  onValueChange={v => setForm({ ...form, property_id: v })}
                  placeholder="Select property"
                  label="Property"
                >
                  {properties.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </ResponsiveSelect>
              </div>
              <div>
                <Label>Tenant</Label>
                <ResponsiveSelect 
                  value={form.tenant_id || ''} 
                  onValueChange={v => setForm({ ...form, tenant_id: v })}
                  placeholder="Select tenant"
                  label="Tenant"
                >
                  {tenants.filter(t => !form.property_id || t.property_id === form.property_id).map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.first_name} {t.last_name}</SelectItem>
                  ))}
                </ResponsiveSelect>
              </div>
            </div>
            <div><Label>Title</Label><Input value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Brief description" /></div>
            <div><Label>Description</Label><Textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Detailed description of the issue" /></div>
            <div>
              <Label>Photo Evidence</Label>
              <div className="flex gap-2 mt-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                  id="photo-upload"
                />
                <label htmlFor="photo-upload">
                  <Button type="button" variant="outline" size="sm" asChild>
                    <span><Image className="w-4 h-4" /> Upload Photo</span>
                  </Button>
                </label>
              </div>
              {form.photo_urls?.length > 0 && (
                <div className="flex gap-2 mt-2 flex-wrap">
                  {form.photo_urls.map((url, idx) => (
                    <div key={idx} className="relative group">
                      <img src={url} alt="Evidence" className="h-20 w-20 object-cover rounded" />
                      <button
                        onClick={() => setForm(prev => ({ ...prev, photo_urls: prev.photo_urls.filter((_, i) => i !== idx) }))}
                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <Button 
              onClick={() => optimisticCreate({
                ...form,
                submitted_at: new Date().toISOString(),
                status: 'pending',
              })} 
              className="w-full" 
              disabled={!form.priority || !form.property_id || !form.tenant_id || !form.title}
            >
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
              {responseForm.status === 'resolved' ? 'Mark as Resolved' : 'Update Status'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {responseForm.status !== 'resolved' ? (
              <div>
                <Label>Response Notes</Label>
                <Textarea
                  value={responseForm.response_notes || ''}
                  onChange={e => setResponseForm({ ...responseForm, response_notes: e.target.value })}
                  placeholder="Describe your action plan..."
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
                  label="Invoices & Photos"
                  value={responseForm.invoice_urls || []}
                  onChange={v => setResponseForm({ ...responseForm, invoice_urls: v })}
                />
              </>
            )}
            <Button onClick={handleResponseSave} className="w-full">
              {responseForm.status === 'resolved' ? 'Mark Resolved' : 'Update'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dispatch Dialog */}
      <Dialog open={!!showDispatch} onOpenChange={() => setShowDispatch(null)}>
        <DialogContent className="max-w-2xl">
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
              <Label>Select from Vendors (Optional)</Label>
              <Select
                value={dispatchForm.vendor_id || ''}
                onValueChange={(v) => {
                  const vendor = vendors.find(vend => vend.id === v);
                  setDispatchForm({ 
                    ...dispatchForm, 
                    vendor_id: v,
                    contractor_name: vendor?.name || '',
                    contractor_license: vendor?.license || ''
                  });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a vendor or enter manually" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map(vendor => (
                    <SelectItem key={vendor.id} value={vendor.id}>
                      {vendor.name} ({CATEGORIES[vendor.category]})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Contractor Name *</Label>
              <Input
                value={dispatchForm.contractor_name || ''}
                onChange={e => setDispatchForm({ ...dispatchForm, contractor_name: e.target.value })}
                placeholder="e.g. ABC Plumbing"
              />
            </div>

            <div>
              <Label>License #</Label>
              <Input
                value={dispatchForm.contractor_license || ''}
                onChange={e => setDispatchForm({ ...dispatchForm, contractor_license: e.target.value })}
                placeholder="Optional"
              />
            </div>

            <Button className="w-full" onClick={handleDispatchSave} disabled={!dispatchForm.contractor_name}>
              Assign Contractor
            </Button>
          </div>
        </DialogContent>
      </Dialog>
        </div>
      </PullToRefresh>
    </div>
  );
}