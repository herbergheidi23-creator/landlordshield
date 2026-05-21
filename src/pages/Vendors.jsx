import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Users, Plus, Mail, Phone, MapPin, Star, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PageHeader from '@/components/shared/PageHeader';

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

export default function Vendors() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({});
  const queryClient = useQueryClient();

  const { data: vendors = [] } = useQuery({
    queryKey: ['Vendor'],
    queryFn: () => base44.entities.Vendor.list(),
    initialData: [],
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Vendor.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Vendor'] });
      setShowForm(false);
      setForm({});
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Vendor.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['Vendor'] }),
  });

  const handleEmail = (vendor) => {
    window.location.href = `mailto:${vendor.email}`;
  };

  const handleCall = (vendor) => {
    window.location.href = `tel:${vendor.phone}`;
  };

  return (
    <div>
      <PageHeader title="Vendor Directory" description="Manage contractors and service providers">
        <Button onClick={() => setShowForm(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Add Vendor
        </Button>
      </PageHeader>

      {vendors.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No vendors added yet.</p>
            <p className="text-xs text-muted-foreground mt-1">Add your first contractor to quickly dispatch maintenance requests.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vendors.map(vendor => (
            <Card key={vendor.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-sm">{vendor.name}</h3>
                    <p className="text-xs text-muted-foreground">{CATEGORIES[vendor.category] || vendor.category}</p>
                  </div>
                  {vendor.is_preferred && (
                    <Badge className="bg-amber-100 text-amber-700">
                      <Star className="w-3 h-3 mr-1" /> Preferred
                    </Badge>
                  )}
                </div>

                <div className="space-y-2 text-sm mb-4">
                  {vendor.phone && (
                    <button
                      onClick={() => handleCall(vendor)}
                      className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors w-full text-left"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span className="truncate">{vendor.phone}</span>
                    </button>
                  )}
                  {vendor.email && (
                    <button
                      onClick={() => handleEmail(vendor)}
                      className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors w-full text-left"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span className="truncate">{vendor.email}</span>
                    </button>
                  )}
                  {vendor.service_area && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5" />
                      <span className="truncate">{vendor.service_area}</span>
                    </div>
                  )}
                </div>

                {vendor.notes && (
                  <div className="mb-4 p-2 bg-muted rounded text-xs">
                    <p className="text-muted-foreground line-clamp-2">{vendor.notes}</p>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleEmail(vendor)}>
                    <Mail className="w-3 h-3" /> Email
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => deleteMutation.mutate(vendor.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Vendor Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Vendor</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Vendor / Company Name *</Label>
              <Input
                value={form.name || ''}
                onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. ABC Plumbing & Heating"
              />
            </div>

            <div>
              <Label>Category *</Label>
              <Select value={form.category || ''} onValueChange={v => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORIES).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Phone *</Label>
                <Input
                  value={form.phone || ''}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  placeholder="(555) 123-4567"
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email || ''}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="contact@company.com"
                />
              </div>
            </div>

            <div>
              <Label>Service Area</Label>
              <Input
                value={form.service_area || ''}
                onChange={e => setForm({ ...form, service_area: e.target.value })}
                placeholder="e.g. Denver Metro, Boulder County"
              />
            </div>

            <div>
              <Label>License #</Label>
              <Input
                value={form.license || ''}
                onChange={e => setForm({ ...form, license: e.target.value })}
                placeholder="e.g. CO-12345"
              />
            </div>

            <div>
              <Label>Notes</Label>
              <Textarea
                value={form.notes || ''}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                placeholder="Specialties, availability, preferred contact method..."
                rows={3}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="preferred"
                checked={form.is_preferred || false}
                onChange={e => setForm({ ...form, is_preferred: e.target.checked })}
                className="rounded border-gray-300"
              />
              <Label htmlFor="preferred" className="text-sm cursor-pointer">Mark as preferred vendor</Label>
            </div>

            <Button
              onClick={() => createMutation.mutate(form)}
              className="w-full"
              disabled={!form.name || !form.category || !form.phone}
            >
              Add Vendor
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}