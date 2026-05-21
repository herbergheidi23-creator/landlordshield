import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Users, Plus, Mail, Phone, MapPin, Star, Trash2, FileText, DollarSign, Calendar, Upload, ExternalLink, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  const [showDetails, setShowDetails] = useState(null);
  const [form, setForm] = useState({});
  const [filter, setFilter] = useState('all');
  const queryClient = useQueryClient();

  const { data: vendors = [] } = useQuery({
    queryKey: ['Vendor'],
    queryFn: () => base44.entities.Vendor.list(),
    initialData: [],
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['VendorPayment'],
    queryFn: () => base44.entities.VendorPayment.list('-issued_date'),
    initialData: [],
  });

  const { data: maintenanceRequests = [] } = useQuery({
    queryKey: ['MaintenanceRequest'],
    queryFn: () => base44.entities.MaintenanceRequest.list(),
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

  const getVendorPayments = (vendorId) => payments.filter(p => p.vendor_id === vendorId);
  const getVendorAssignedRequests = (vendorId) => {
    return maintenanceRequests.filter(r => r.contractor_name && r.contractor_name.toLowerCase().includes(vendors.find(v => v.id === vendorId)?.name?.toLowerCase()));
  };

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader title="Vendor Directory" description="Manage contractors and service providers">
        <Button onClick={() => setShowForm(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Add Vendor
        </Button>
      </PageHeader>

      <Tabs value={filter} onValueChange={setFilter} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">All ({vendors.length})</TabsTrigger>
          <TabsTrigger value="preferred">Preferred ({vendors.filter(v => v.is_preferred).length})</TabsTrigger>
          <TabsTrigger value="active">Active ({vendors.filter(v => getVendorAssignedRequests(v.id).length > 0).length})</TabsTrigger>
        </TabsList>
      </Tabs>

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
          {vendors.filter(v => {
            if (filter === 'preferred') return v.is_preferred;
            if (filter === 'active') return getVendorAssignedRequests(v.id).length > 0;
            return true;
          }).map(vendor => {
            const assignedRequests = getVendorAssignedRequests(vendor.id);
            const totalPayments = getVendorPayments(vendor.id);
            const totalPaid = totalPayments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);

            return (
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

                  <div className="flex gap-2 mb-3">
                    <Badge variant="outline" className="text-xs">
                      <ClipboardList className="w-3 h-3 mr-1" /> {assignedRequests.length} jobs
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      <DollarSign className="w-3 h-3 mr-1" /> ${totalPaid} paid
                    </Badge>
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => setShowDetails(vendor)}
                      className="flex-1"
                    >
                      View Details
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
            );
          })}
        </div>
      )}

      {/* Add Vendor Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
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

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>License #</Label>
                <Input
                  value={form.license || ''}
                  onChange={e => setForm({ ...form, license: e.target.value })}
                  placeholder="e.g. CO-12345"
                />
              </div>
              <div>
                <Label>Insurance Expiry</Label>
                <Input
                  type="date"
                  value={form.insurance_expiry || ''}
                  onChange={e => setForm({ ...form, insurance_expiry: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Hourly Rate ($)</Label>
                <Input
                  type="number"
                  value={form.hourly_rate || ''}
                  onChange={e => setForm({ ...form, hourly_rate: parseFloat(e.target.value) })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label>Payment Terms</Label>
                <Input
                  value={form.payment_terms || ''}
                  onChange={e => setForm({ ...form, payment_terms: e.target.value })}
                  placeholder="e.g. Net 30, Due on Receipt"
                />
              </div>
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

            <div>
              <Label>License Document</Label>
              <div className="flex gap-2 mt-2">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={async (e) => {
                    const file = e.target.files[0];
                    if (file) {
                      const { file_url } = await base44.integrations.Core.UploadFile({ file });
                      setForm({ ...form, license_document_url: file_url });
                    }
                  }}
                  className="hidden"
                  id="license-upload"
                />
                <label htmlFor="license-upload">
                  <Button type="button" variant="outline" size="sm" asChild>
                    <span><Upload className="w-3 h-3" /> Upload License</span>
                  </Button>
                </label>
                {form.license_document_url && (
                  <a href={form.license_document_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-primary">
                    <FileText className="w-3 h-3" /> View <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            <div>
              <Label>Insurance Certificate</Label>
              <div className="flex gap-2 mt-2">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={async (e) => {
                    const file = e.target.files[0];
                    if (file) {
                      const { file_url } = await base44.integrations.Core.UploadFile({ file });
                      setForm({ ...form, insurance_document_url: file_url });
                    }
                  }}
                  className="hidden"
                  id="insurance-upload"
                />
                <label htmlFor="insurance-upload">
                  <Button type="button" variant="outline" size="sm" asChild>
                    <span><Upload className="w-3 h-3" /> Upload Insurance</span>
                  </Button>
                </label>
                {form.insurance_document_url && (
                  <a href={form.insurance_document_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-primary">
                    <FileText className="w-3 h-3" /> View <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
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

      {/* Vendor Details Dialog */}
      {showDetails && (
        <VendorDetailsDialog 
          vendor={showDetails} 
          open={!!showDetails} 
          onOpenChange={() => setShowDetails(null)}
          payments={getVendorPayments(showDetails.id)}
          assignedRequests={getVendorAssignedRequests(showDetails.id)}
        />
      )}
    </div>
  );
}

function VendorDetailsDialog({ vendor, open, onOpenChange, payments = [], assignedRequests = [] }) {
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentForm, setPaymentForm] = useState({});
  const queryClient = useQueryClient();

  const handleCall = (v) => {
    window.location.href = `tel:${v.phone}`;
  };

  const handleEmail = (v) => {
    window.location.href = `mailto:${v.email}`;
  };

  const createPaymentMutation = useMutation({
    mutationFn: (data) => base44.entities.VendorPayment.create({
      ...data,
      vendor_id: vendor.id,
      status: 'pending',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['VendorPayment'] });
      setShowPaymentForm(false);
      setPaymentForm({});
    },
  });

  const updatePaymentMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.VendorPayment.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['VendorPayment'] }),
  });

  const totalPaid = payments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
  const totalPending = payments.filter(p => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="font-semibold">{vendor.name}</div>
              <div className="text-xs text-muted-foreground font-normal">{CATEGORIES[vendor.category] || vendor.category}</div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Contact Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Contact</h4>
              <div className="space-y-2 text-sm">
                {vendor.phone && (
                  <button onClick={() => handleCall(vendor)} className="flex items-center gap-2 text-muted-foreground hover:text-primary">
                    <Phone className="w-3.5 h-3.5" /> {vendor.phone}
                  </button>
                )}
                {vendor.email && (
                  <button onClick={() => handleEmail(vendor)} className="flex items-center gap-2 text-muted-foreground hover:text-primary">
                    <Mail className="w-3.5 h-3.5" /> {vendor.email}
                  </button>
                )}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Credentials</h4>
              <div className="space-y-2 text-sm">
                {vendor.license && <div className="flex items-center gap-2"><FileText className="w-3.5 h-3.5" /> License: {vendor.license}</div>}
                {vendor.insurance_expiry && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5" />
                    Insurance expires: {new Date(vendor.insurance_expiry).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Documents */}
          {(vendor.license_document_url || vendor.insurance_document_url) && (
            <div>
              <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Documents</h4>
              <div className="flex gap-3">
                {vendor.license_document_url && (
                  <a href={vendor.license_document_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                    <FileText className="w-4 h-4" /> License Document
                  </a>
                )}
                {vendor.insurance_document_url && (
                  <a href={vendor.insurance_document_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                    <FileText className="w-4 h-4" /> Insurance Certificate
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Payment Summary */}
          <div className="grid grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
            <div>
              <div className="text-xs text-muted-foreground">Total Paid</div>
              <div className="text-lg font-bold text-green-600">${totalPaid.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Pending</div>
              <div className="text-lg font-bold text-amber-600">${totalPending.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Jobs</div>
              <div className="text-lg font-bold">{assignedRequests.length}</div>
            </div>
          </div>

          {/* Payment History */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold">Payment History</h4>
              <Button size="sm" variant="outline" onClick={() => setShowPaymentForm(true)}>
                <Plus className="w-3 h-3" /> Add Payment
              </Button>
            </div>
            {payments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No payments recorded</p>
            ) : (
              <div className="space-y-2">
                {payments.map(payment => (
                  <Card key={payment.id}>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-medium">{payment.description}</div>
                          <div className="text-xs text-muted-foreground">
                            Invoice: {payment.invoice_number || 'N/A'} · {new Date(payment.issued_date).toLocaleDateString()}
                          </div>
                          {payment.notes && <div className="text-xs text-muted-foreground mt-1">{payment.notes}</div>}
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-semibold">${payment.amount.toFixed(2)}</div>
                          <Badge className={payment.status === 'paid' ? 'bg-green-100 text-green-700' : payment.status === 'approved' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'}>
                            {payment.status}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Requests */}
          {assignedRequests.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-3">Assigned Maintenance Requests</h4>
              <div className="space-y-2">
                {assignedRequests.map(request => (
                  <Card key={request.id}>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-medium">{request.title}</div>
                          <div className="text-xs text-muted-foreground">{request.description}</div>
                        </div>
                        <Badge className={request.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}>
                          {request.status}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Add Payment Dialog */}
        <Dialog open={showPaymentForm} onOpenChange={setShowPaymentForm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record Payment for {vendor.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Amount *</Label>
                <Input
                  type="number"
                  value={paymentForm.amount || ''}
                  onChange={e => setPaymentForm({ ...paymentForm, amount: parseFloat(e.target.value) })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label>Description *</Label>
                <Textarea
                  value={paymentForm.description || ''}
                  onChange={e => setPaymentForm({ ...paymentForm, description: e.target.value })}
                  placeholder="Services rendered..."
                />
              </div>
              <div>
                <Label>Invoice Number</Label>
                <Input
                  value={paymentForm.invoice_number || ''}
                  onChange={e => setPaymentForm({ ...paymentForm, invoice_number: e.target.value })}
                  placeholder="INV-001"
                />
              </div>
              <div>
                <Label>Invoice Date</Label>
                <Input
                  type="date"
                  value={paymentForm.issued_date || ''}
                  onChange={e => setPaymentForm({ ...paymentForm, issued_date: e.target.value })}
                />
              </div>
              <div>
                <Label>Upload Invoice</Label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={async (e) => {
                    const file = e.target.files[0];
                    if (file) {
                      const { file_url } = await base44.integrations.Core.UploadFile({ file });
                      setPaymentForm({ ...paymentForm, invoice_url: file_url });
                    }
                  }}
                  className="mt-2"
                />
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea
                  value={paymentForm.notes || ''}
                  onChange={e => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  rows={2}
                />
              </div>
              <Button
                onClick={() => createPaymentMutation.mutate(paymentForm)}
                className="w-full"
                disabled={!paymentForm.amount || !paymentForm.description}
              >
                Record Payment
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
}