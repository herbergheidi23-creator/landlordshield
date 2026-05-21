import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Upload, FileText, DollarSign, Calendar, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import PageHeader from '@/components/shared/PageHeader';

export default function VendorPortal() {
  const [showUpload, setShowUpload] = useState(false);
  const [uploadForm, setUploadForm] = useState({});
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

  const { data: properties = [] } = useQuery({
    queryKey: ['Property'],
    queryFn: () => base44.entities.Property.list(),
    initialData: [],
  });

  const createPaymentMutation = useMutation({
    mutationFn: (data) => base44.entities.VendorPayment.create({
      ...data,
      status: 'pending',
      issued_date: new Date().toISOString().split('T')[0],
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['VendorPayment'] });
      setShowUpload(false);
      setUploadForm({});
    },
  });

  const getVendorRequests = (vendorName) => {
    return maintenanceRequests.filter(r => 
      r.contractor_name && 
      r.contractor_name.toLowerCase().includes(vendorName.toLowerCase()) &&
      !['resolved', 'completed'].includes(r.status)
    );
  };

  const getStatusBadge = (status) => {
    const config = {
      pending: { color: 'bg-slate-100 text-slate-700', icon: Clock },
      approved: { color: 'bg-blue-100 text-blue-700', icon: CheckCircle2 },
      paid: { color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
    };
    const cfg = config[status] || config.pending;
    const Icon = cfg.icon;
    return (
      <Badge className={cfg.color}>
        <Icon className="w-3 h-3 mr-1" /> {status}
      </Badge>
    );
  };

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader 
        title="Vendor Portal" 
        description="Upload invoices and track payments"
      >
        <Button onClick={() => setShowUpload(true)} className="gap-2">
          <Upload className="w-4 h-4" /> Upload Invoice
        </Button>
      </PageHeader>

      {vendors.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No vendors found. Please contact the property manager.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {vendors.map(vendor => {
            const vendorPayments = payments.filter(p => p.vendor_id === vendor.id);
            const activeRequests = getVendorRequests(vendor.name);
            const totalPending = vendorPayments.filter(p => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0);
            const totalPaid = vendorPayments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);

            return (
              <Card key={vendor.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <FileText className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <div>{vendor.name}</div>
                        <div className="text-xs text-muted-foreground font-normal">{vendor.email} · {vendor.phone}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-muted-foreground">Total Paid</div>
                      <div className="text-lg font-bold text-green-600">${totalPaid.toFixed(2)}</div>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="p-3 bg-muted rounded-lg">
                      <div className="text-xs text-muted-foreground mb-1">Pending Payments</div>
                      <div className="text-lg font-semibold text-amber-600">${totalPending.toFixed(2)}</div>
                    </div>
                    <div className="p-3 bg-muted rounded-lg">
                      <div className="text-xs text-muted-foreground mb-1">Invoices Submitted</div>
                      <div className="text-lg font-semibold">{vendorPayments.length}</div>
                    </div>
                    <div className="p-3 bg-muted rounded-lg">
                      <div className="text-xs text-muted-foreground mb-1">Active Jobs</div>
                      <div className="text-lg font-semibold">{activeRequests.length}</div>
                    </div>
                  </div>

                  {vendorPayments.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold mb-3">Recent Invoices</h4>
                      <div className="space-y-2">
                        {vendorPayments.slice(0, 5).map(payment => (
                          <Card key={payment.id}>
                            <CardContent className="p-3">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <div className="text-sm font-medium">{payment.description}</div>
                                  <div className="text-xs text-muted-foreground flex items-center gap-3 mt-1">
                                    <span className="flex items-center gap-1">
                                      <Calendar className="w-3 h-3" />
                                      {new Date(payment.issued_date).toLocaleDateString()}
                                    </span>
                                    {payment.invoice_number && (
                                      <span>INV: {payment.invoice_number}</span>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-sm font-semibold">${payment.amount.toFixed(2)}</div>
                                  <div className="mt-1">{getStatusBadge(payment.status)}</div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeRequests.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-semibold mb-3">Active Maintenance Requests</h4>
                      <div className="space-y-2">
                        {activeRequests.map(request => {
                          const property = properties.find(p => p.id === request.property_id);
                          return (
                            <Card key={request.id}>
                              <CardContent className="p-3">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <div className="text-sm font-medium">{request.title}</div>
                                    <div className="text-xs text-muted-foreground">
                                      {property?.name || 'Unknown Property'}
                                    </div>
                                  </div>
                                  <Badge variant="outline">{request.status}</Badge>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Upload Invoice Dialog */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload Invoice</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Select Vendor *</Label>
              <Select
                value={uploadForm.vendor_id || ''}
                onValueChange={(v) => setUploadForm({ ...uploadForm, vendor_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select your vendor profile" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map(vendor => (
                    <SelectItem key={vendor.id} value={vendor.id}>
                      {vendor.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Amount *</Label>
              <Input
                type="number"
                value={uploadForm.amount || ''}
                onChange={e => setUploadForm({ ...uploadForm, amount: parseFloat(e.target.value) })}
                placeholder="0.00"
              />
            </div>

            <div>
              <Label>Description of Services *</Label>
              <Textarea
                value={uploadForm.description || ''}
                onChange={e => setUploadForm({ ...uploadForm, description: e.target.value })}
                placeholder="Describe the work performed..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Invoice Number</Label>
                <Input
                  value={uploadForm.invoice_number || ''}
                  onChange={e => setUploadForm({ ...uploadForm, invoice_number: e.target.value })}
                  placeholder="INV-001"
                />
              </div>
              <div>
                <Label>Invoice Date</Label>
                <Input
                  type="date"
                  value={uploadForm.issued_date || new Date().toISOString().split('T')[0]}
                  onChange={e => setUploadForm({ ...uploadForm, issued_date: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label>Upload Invoice PDF/Image *</Label>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={async (e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const { file_url } = await base44.integrations.Core.UploadFile({ file });
                    setUploadForm({ ...uploadForm, invoice_url: file_url });
                  }
                }}
                className="mt-2"
              />
              {uploadForm.invoice_url && (
                <div className="flex items-center gap-2 mt-2 text-sm text-green-600">
                  <CheckCircle2 className="w-4 h-4" /> Invoice uploaded successfully
                </div>
              )}
            </div>

            <div>
              <Label>Notes (Optional)</Label>
              <Textarea
                value={uploadForm.notes || ''}
                onChange={e => setUploadForm({ ...uploadForm, notes: e.target.value })}
                placeholder="Additional information..."
                rows={2}
              />
            </div>

            <Button
              onClick={() => createPaymentMutation.mutate(uploadForm)}
              className="w-full"
              disabled={!uploadForm.vendor_id || !uploadForm.amount || !uploadForm.description || !uploadForm.invoice_url}
            >
              Submit Invoice
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}