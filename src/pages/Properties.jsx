import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Building2, Plus, MapPin, Home, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/shared/PageHeader';
import FileAttachments from '@/components/shared/FileAttachments';
import PropertyMediaGallery from '@/components/properties/PropertyMediaGallery';

const PROPERTY_TYPES = {
  single_family: 'Single Family',
  multi_family: 'Multi-Family',
  condo: 'Condo',
  townhouse: 'Townhouse',
  apartment: 'Apartment',
};

export default function Properties() {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const queryClient = useQueryClient();

  const { data: properties = [], isLoading } = useQuery({
    queryKey: ['Property'],
    queryFn: () => base44.entities.Property.list(),
    initialData: [],
  });

  const { data: tenants = [] } = useQuery({
    queryKey: ['Tenant'],
    queryFn: () => base44.entities.Tenant.list(),
    initialData: [],
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Property.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['Property'] }); setShowForm(false); setEditing(null); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Property.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['Property'] }); setShowForm(false); setEditing(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Property.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['Property'] }),
  });

  const [form, setForm] = useState({});

  const openCreate = () => { setEditing(null); setForm({}); setShowForm(true); };
  const openEdit = (p) => { setEditing(p); setForm(p); setShowForm(true); };

  const handleSave = () => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const tenantCount = (propId) => tenants.filter(t => t.property_id === propId && t.status === 'active').length;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-48" />)}
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Properties" description="Manage your rental properties">
        <Button onClick={openCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Add Property
        </Button>
      </PageHeader>

      {properties.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Building2 className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold mb-1">No properties yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Add your first rental property to get started.</p>
            <Button onClick={openCreate} variant="outline" className="gap-2">
              <Plus className="w-4 h-4" /> Add Property
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {properties.map(p => (
            <Card key={p.id} className="hover:shadow-md transition-shadow overflow-hidden">
              {p.media?.[0] && (
                <div className="h-36 w-full overflow-hidden bg-muted">
                  {p.media[0].type === 'video' ? (
                    <video src={p.media[0].url} className="w-full h-full object-cover" muted />
                  ) : (
                    <img src={p.media[0].url} alt={p.name} className="w-full h-full object-cover" />
                  )}
                </div>
              )}
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {!p.media?.[0] && (
                      <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center">
                        <Home className="w-5 h-5 text-primary" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold text-sm">{p.name}</h3>

                      <Badge variant="secondary" className="text-[10px] mt-1">
                        {PROPERTY_TYPES[p.property_type] || p.property_type}
                      </Badge>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEdit(p)}>
                        <Pencil className="w-3.5 h-3.5 mr-2" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onClick={() => deleteMutation.mutate(p.id)}>
                        <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
                  <MapPin className="w-3 h-3" />
                  <span className="truncate">{p.address}, {p.city} {p.zip}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{tenantCount(p.id)} active tenant{tenantCount(p.id) !== 1 ? 's' : ''}</span>
                  {p.is_owner_five_or_fewer && (
                    <Badge variant="outline" className="text-[10px]">≤5 homes</Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Property' : 'Add Property'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Property Name</Label>
              <Input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Main St Duplex" />
            </div>
            <div>
              <Label>Address</Label>
              <Input value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="123 Main St" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>City</Label>
                <Input value={form.city || ''} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="Denver" />
              </div>
              <div>
                <Label>ZIP</Label>
                <Input value={form.zip || ''} onChange={e => setForm({ ...form, zip: e.target.value })} placeholder="80202" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Property Type</Label>
                <Select value={form.property_type || ''} onValueChange={v => setForm({ ...form, property_type: v })}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(PROPERTY_TYPES).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Units</Label>
                <Input type="number" value={form.unit_count || ''} onChange={e => setForm({ ...form, unit_count: parseInt(e.target.value) || 0 })} />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={form.is_owner_five_or_fewer || false}
                onCheckedChange={v => setForm({ ...form, is_owner_five_or_fewer: v })}
              />
              <Label className="text-sm">I own 5 or fewer single-family homes (enables 5-Day Demand notices)</Label>
            </div>
            <PropertyMediaGallery
              value={form.media || []}
              onChange={v => setForm({ ...form, media: v })}
            />
            <FileAttachments
              label="Inspection Reports & Documents"
              value={form.attachments || []}
              onChange={v => setForm({ ...form, attachments: v })}
            />
            <Button onClick={handleSave} className="w-full" disabled={!form.name || !form.address}>
              {editing ? 'Update Property' : 'Add Property'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}