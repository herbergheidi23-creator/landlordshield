import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Users, Plus, Phone, Mail, MoreVertical, Pencil, Trash2, Home, FileText, Image as ImageIcon, KeyRound, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ExportButton from '@/components/shared/ExportButton';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ResponsiveSelect } from '@/components/ui/responsive-select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/shared/PageHeader';
import FileAttachments from '@/components/shared/FileAttachments';
import SignaturePad from '@/components/tenants/SignaturePad';
import PhotoIDCapture from '@/components/tenants/PhotoIDCapture';
import { useOptimisticUpdate, useOptimisticDelete } from '@/hooks/useOptimisticUpdate';
import PullToRefresh from '@/components/navigation/PullToRefresh';
import { format } from 'date-fns';

export default function Tenants() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [viewingDocs, setViewingDocs] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const queryClient = useQueryClient();

  const copyPortalLink = async (t) => {
    const link = `${window.location.origin}/tenant-portal?code=${t.portal_access_code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(t.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt('Copy this link and send it to your tenant:', link);
    }
  };

  const { data: tenants = [], isLoading } = useQuery({
    queryKey: ['Tenant'],
    queryFn: () => base44.entities.Tenant.list(),
    initialData: [],
  });

  const { data: properties = [] } = useQuery({
    queryKey: ['Property'],
    queryFn: () => base44.entities.Property.list(),
    initialData: [],
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Tenant.create({
      ...data,
      portal_access_code: Math.random().toString(36).substring(2, 8).toUpperCase(),
    }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['Tenant'] }); setShowForm(false); setEditing(null); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Tenant.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['Tenant'] }); setShowForm(false); setEditing(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Tenant.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['Tenant'] }),
  });

  const { optimisticUpdate: optimisticCreateTenant } = useOptimisticUpdate(
    createMutation.mutate,
    queryClient,
    ['Tenant']
  );

  const { optimisticDelete } = useOptimisticDelete(
    deleteMutation.mutate,
    queryClient,
    ['Tenant']
  );

  const openCreate = () => { setEditing(null); setForm({}); setShowForm(true); };
  const openEdit = (t) => { setEditing(t); setForm(t); setShowForm(true); };

  const handleSave = () => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: form });
    } else {
      optimisticCreateTenant({
        ...form,
        portal_access_code: Math.random().toString(36).substring(2, 8).toUpperCase(),
      });
    }
  };

  const propName = (id) => properties.find(p => p.id === id)?.name || 'Unknown';

  const statusColors = {
    active: 'bg-emerald-100 text-emerald-700',
    moved_out: 'bg-gray-100 text-gray-600',
    eviction_pending: 'bg-red-100 text-red-700',
  };

  if (isLoading) {
    return <div className="space-y-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <PullToRefresh onRefresh={() => queryClient.invalidateQueries({ queryKey: ['Tenant', 'Property'] })} className="h-[calc(100vh-12rem)]">
      <div>
        <PageHeader title="Tenants" description="Manage tenant records and lease details">
        <ExportButton
          filename="tenants"
          title="Tenant Records"
          data={tenants}
          columns={[
            { label: 'First Name', value: r => r.first_name },
            { label: 'Last Name', value: r => r.last_name },
            { label: 'Email', value: r => r.email },
            { label: 'Phone', value: r => r.phone },
            { label: 'Property', value: r => propName(r.property_id) },
            { label: 'Unit', value: r => r.unit_number },
            { label: 'Lease Start', value: r => r.lease_start },
            { label: 'Lease End', value: r => r.lease_end },
            { label: 'Rent ($/mo)', value: r => r.rent_amount },
            { label: 'Security Deposit ($)', value: r => r.security_deposit },
            { label: 'Status', value: r => r.status },
          ]}
        />
        <Button onClick={openCreate} className="gap-2"><Plus className="w-4 h-4" /> Add Tenant</Button>
      </PageHeader>

      {tenants.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold mb-1">No tenants yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Add tenants for your properties.</p>
            <Button onClick={openCreate} variant="outline" className="gap-2"><Plus className="w-4 h-4" /> Add Tenant</Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Portal Code</TableHead>
                  <TableHead>Lease Period</TableHead>
                  <TableHead>Rent</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenants.map(t => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{t.first_name} {t.last_name}</p>
                        <div className="flex items-center gap-3 mt-0.5">
                          {t.email && <span className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="w-3 h-3" />{t.email}</span>}
                          {t.phone && <span className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="w-3 h-3" />{t.phone}</span>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-sm">
                        <Home className="w-3.5 h-3.5 text-muted-foreground" />
                        {propName(t.property_id)}{t.unit_number ? ` #${t.unit_number}` : ''}
                      </div>
                    </TableCell>
                    <TableCell>
                      {t.portal_access_code ? (
                        <button
                          onClick={() => copyPortalLink(t)}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted hover:bg-muted/70 font-mono text-xs font-semibold tracking-wider transition-colors"
                          title="Click to copy tenant portal link"
                        >
                          <KeyRound className="w-3 h-3 text-muted-foreground" />
                          {t.portal_access_code}
                          {copiedId === t.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-muted-foreground" />}
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {t.lease_start && t.lease_end ? (
                        `${format(new Date(t.lease_start), 'MMM d, yyyy')} — ${format(new Date(t.lease_end), 'MMM d, yyyy')}`
                      ) : '—'}
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {t.rent_amount ? `$${t.rent_amount.toLocaleString()}/mo` : '—'}
                    </TableCell>
                    <TableCell>
                      <Badge className={statusColors[t.status] || 'bg-gray-100 text-gray-600'}>
                        {(t.status || 'active').replace(/_/g, ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="w-4 h-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => copyPortalLink(t)}>
                            {copiedId === t.id ? <Check className="w-3.5 h-3.5 mr-2 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 mr-2" />}
                            {copiedId === t.id ? 'Link Copied!' : 'Copy Portal Link'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(t)}><Pencil className="w-3.5 h-3.5 mr-2" /> Edit</DropdownMenuItem>
                          {(t.signature_url || t.photo_id_url) && (
                            <DropdownMenuItem onClick={() => setViewingDocs(t)}>
                              <FileText className="w-3.5 h-3.5 mr-2" /> View Documents
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem className="text-destructive" onClick={() => {
                            deleteMutation.mutate(t.id);
                            optimisticDelete(t.id);
                          }}><Trash2 className="w-3.5 h-3.5 mr-2" /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{editing ? 'Edit Tenant' : 'Add Tenant'}</DialogTitle></DialogHeader>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {editing?.portal_access_code && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
                <div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" /> Tenant Portal Code
                  </p>
                  <p className="font-mono text-lg font-bold tracking-wider mt-0.5">{editing.portal_access_code}</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => copyPortalLink(editing)} className="gap-1.5">
                  {copiedId === editing.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === editing.id ? 'Copied' : 'Copy Link'}
                </Button>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div><Label>First Name</Label><Input value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
              <div><Label>Last Name</Label><Input value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Email</Label><Input type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              <div><Label>Phone</Label><Input value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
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
              <div><Label>Unit #</Label><Input value={form.unit_number || ''} onChange={e => setForm({ ...form, unit_number: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Lease Start</Label><Input type="date" value={form.lease_start || ''} onChange={e => setForm({ ...form, lease_start: e.target.value })} /></div>
              <div><Label>Lease End</Label><Input type="date" value={form.lease_end || ''} onChange={e => setForm({ ...form, lease_end: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Monthly Rent ($)</Label><Input type="number" value={form.rent_amount || ''} onChange={e => setForm({ ...form, rent_amount: parseFloat(e.target.value) || 0 })} /></div>
              <div><Label>Security Deposit ($)</Label><Input type="number" value={form.security_deposit || ''} onChange={e => setForm({ ...form, security_deposit: parseFloat(e.target.value) || 0 })} /></div>
            </div>
            <div>
              <Label>Deposit Return Days</Label>
              <ResponsiveSelect 
                value={String(form.deposit_return_days || 30)} 
                onValueChange={v => setForm({ ...form, deposit_return_days: parseInt(v) })}
                placeholder="Select days"
                label="Deposit Return Days"
              >
                <SelectItem value="30">30 days (default)</SelectItem>
                <SelectItem value="60">60 days (if in lease)</SelectItem>
              </ResponsiveSelect>
            </div>
            <SignaturePad
              value={form.signature_url}
              onChange={(url) => setForm({ ...form, signature_url: url, signed_at: url ? new Date().toISOString() : null })}
            />
            <PhotoIDCapture
              value={form.photo_id_url}
              onChange={(url) => setForm({ ...form, photo_id_url: url })}
            />
            <FileAttachments
              label="Lease Agreements & Documents"
              value={form.attachments || []}
              onChange={v => setForm({ ...form, attachments: v })}
            />
            <Button onClick={handleSave} className="w-full" disabled={!form.first_name || !form.last_name || !form.property_id}>
              {editing ? 'Update Tenant' : 'Add Tenant'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Documents Dialog */}
      <Dialog open={!!viewingDocs} onOpenChange={() => setViewingDocs(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Tenant Documents - {viewingDocs?.first_name} {viewingDocs?.last_name}
            </DialogTitle>
          </DialogHeader>
          {viewingDocs && (
            <div className="space-y-6">
              {/* Signature */}
              {viewingDocs.signature_url && (
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Electronic Signature
                  </h4>
                  <div className="border rounded-lg p-4 bg-muted/30">
                    <img 
                      src={viewingDocs.signature_url} 
                      alt="Signature" 
                      className="h-24 border-b border-dashed"
                    />
                    {viewingDocs.signed_at && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Signed: {format(new Date(viewingDocs.signed_at), 'MMM d, yyyy h:mm a')}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Photo ID */}
              {viewingDocs.photo_id_url && (
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" /> Photo ID
                  </h4>
                  <div className="border rounded-lg overflow-hidden">
                    <img 
                      src={viewingDocs.photo_id_url} 
                      alt="Photo ID" 
                      className="w-full h-auto max-h-96 object-contain bg-white"
                    />
                  </div>
                </div>
              )}

              {/* Attachments */}
              {viewingDocs.attachments?.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Additional Documents ({viewingDocs.attachments.length})
                  </h4>
                  <div className="space-y-2">
                    {viewingDocs.attachments.map((att, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                        <span className="text-sm truncate">{att.name}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                        >
                          <a href={att.url} target="_blank" rel="noopener noreferrer">
                            View
                          </a>
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!viewingDocs.signature_url && !viewingDocs.photo_id_url && (!viewingDocs.attachments || viewingDocs.attachments.length === 0) && (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No documents on file
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
      </div>
    </PullToRefresh>
  );
}