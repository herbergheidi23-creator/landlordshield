import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Scale, Plus, AlertTriangle, CheckCircle2, XCircle, DollarSign, RefreshCw, Clock, Filter, Mail, FileText, Send, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PageHeader from '@/components/shared/PageHeader';
import { format, differenceInDays } from 'date-fns';
import { useOptimisticUpdate } from '@/hooks/useOptimisticUpdate';

export default function RentStrikes() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({});
  const queryClient = useQueryClient();

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['RentPayment'], queryFn: () => base44.entities.RentPayment.list('-due_date'), initialData: [],
  });
  const { data: tenants = [] } = useQuery({ queryKey: ['Tenant'], queryFn: () => base44.entities.Tenant.list(), initialData: [] });
  const { data: properties = [] } = useQuery({ queryKey: ['Property'], queryFn: () => base44.entities.Property.list(), initialData: [] });

  const createMutation = useMutation({
    mutationFn: (data) => {
      const daysLate = data.paid_date ? differenceInDays(new Date(data.paid_date), new Date(data.due_date)) : 0;
      const isStrike = daysLate > 10;
      return base44.entities.RentPayment.create({
        ...data,
        days_late: Math.max(0, daysLate),
        is_strike: isStrike,
        status: data.paid_date ? (isStrike ? 'late' : 'paid') : 'pending',
      });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['RentPayment'] }); setShowForm(false); setForm({}); },
  });

  const { optimisticUpdate: optimisticCreatePayment } = useOptimisticUpdate(
    createMutation.mutate,
    queryClient,
    ['RentPayment']
  );

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.RentPayment.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['RentPayment'] }),
  });

  const tenantName = (id) => { const t = tenants.find(t => t.id === id); return t ? `${t.first_name} ${t.last_name}` : 'Unknown'; };
  const propName = (id) => properties.find(p => p.id === id)?.name || 'Unknown';

  // Calculate strikes per tenant (within current lease)
  const getStrikesForTenant = (tenantId) => {
    const tenant = tenants.find(t => t.id === tenantId);
    if (!tenant) return 0;
    const leasePayments = payments.filter(p =>
      p.tenant_id === tenantId &&
      p.is_strike &&
      (!tenant.lease_start || new Date(p.due_date) >= new Date(tenant.lease_start)) &&
      (!tenant.lease_end || new Date(p.due_date) <= new Date(tenant.lease_end))
    );
    return leasePayments.length;
  };

  // Tenants with 3+ strikes
  const tenantsAt3Strikes = tenants.filter(t => t.status === 'active' && getStrikesForTenant(t.id) >= 3);

  const [processingAuto, setProcessingAuto] = useState(false);
  const [generatingInvoices, setGeneratingInvoices] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(null);
  const [filterTenant, setFilterTenant] = useState('all');

  const markAsPaid = (payment) => {
    const paidDate = new Date().toISOString().split('T')[0];
    const daysLate = differenceInDays(new Date(paidDate), new Date(payment.due_date));
    updateMutation.mutate({
      id: payment.id,
      data: {
        paid_date: paidDate,
        amount_paid: payment.amount_due,
        days_late: Math.max(0, daysLate),
        is_strike: daysLate > 10,
        status: daysLate > 10 ? 'late' : 'paid',
      },
    });
  };

  const reconcilePayment = (payment, confirmed) => {
    updateMutation.mutate({
      id: payment.id,
      data: { status: confirmed ? 'paid' : 'unpaid', reconciled: true },
    });
  };

  const runAutoProcess = async () => {
    setProcessingAuto(true);
    await base44.functions.invoke('processRentPayments', {});
    await queryClient.invalidateQueries({ queryKey: ['RentPayment'] });
    setProcessingAuto(false);
  };

  const generateInvoices = async () => {
    setGeneratingInvoices(true);
    await base44.functions.invoke('generateRentInvoices', {});
    await queryClient.invalidateQueries({ queryKey: ['RentPayment'] });
    setGeneratingInvoices(false);
  };

  const sendReminder = async (payment) => {
    setSendingReminder(payment.id);
    await base44.functions.invoke('sendPaymentReminder', { payment_id: payment.id });
    setSendingReminder(null);
  };

  // Ledger summary stats
  const activePending = payments.filter(p => p.status === 'pending');
  const activeLate = payments.filter(p => p.status === 'late');
  const paidThisMonth = payments.filter(p => {
    if (p.status !== 'paid') return false;
    const d = new Date(p.paid_date || p.due_date);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const totalCollectedThisMonth = paidThisMonth.reduce((sum, p) => sum + (p.amount_paid || 0), 0);

  // Tenant-submitted payments awaiting reconciliation (paid by tenant, not yet confirmed by landlord)
  const awaitingReconciliation = payments.filter(p => p.status === 'paid' && !p.reconciled && p.amount_paid > 0);
  // Tenant-reported late payments (is_strike=true, not yet reconciled)
  const tenantReportedLate = payments.filter(p => p.is_strike && !p.reconciled && p.amount_paid > 0);

  const filteredPayments = filterTenant === 'all' ? payments : payments.filter(p => p.tenant_id === filterTenant);

  if (isLoading) {
    return <div className="space-y-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div>
      <PageHeader title="Rent Ledger & Strike Tracker" description="Digital rent ledger, reconciliation, and late-payment strike tracking">
        <Button variant="outline" onClick={runAutoProcess} disabled={processingAuto} className="gap-2">
          <RefreshCw className={`w-4 h-4 ${processingAuto ? 'animate-spin' : ''}`} />
          {processingAuto ? 'Processing...' : 'Auto-Process'}
        </Button>
        <Button variant="outline" onClick={generateInvoices} disabled={generatingInvoices} className="gap-2">
          <FileText className={`w-4 h-4 ${generatingInvoices ? 'animate-pulse' : ''}`} />
          {generatingInvoices ? 'Generating...' : 'Generate Monthly Invoices'}
        </Button>
        <Button onClick={() => setShowForm(true)} className="gap-2"><Plus className="w-4 h-4" /> Log Payment</Button>
      </PageHeader>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Collected This Month</p>
            <p className="text-xl font-bold text-emerald-600">${totalCollectedThisMonth.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">{paidThisMonth.length} payments</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Pending Payments</p>
            <p className="text-xl font-bold text-amber-600">{activePending.length}</p>
            <p className="text-xs text-muted-foreground">${activePending.reduce((s, p) => s + (p.amount_due || 0), 0).toLocaleString()} due</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Late / Strikes</p>
            <p className="text-xl font-bold text-red-600">{activeLate.length}</p>
            <p className="text-xs text-muted-foreground">10+ days overdue</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Awaiting Reconciliation</p>
            <p className="text-xl font-bold text-blue-600">{awaitingReconciliation.length}</p>
            <p className="text-xs text-muted-foreground">Tenant-reported</p>
          </CardContent>
        </Card>
      </div>

      {/* Tenant-Reported Late Payment Alert */}
      {tenantReportedLate.length > 0 && (
        <Card className="mb-4 border-red-300 bg-red-50/30">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-red-800">
                    {tenantReportedLate.length} Tenant-Reported Late Payment{tenantReportedLate.length !== 1 ? 's' : ''} — Needs Review
                  </p>
                  <p className="text-xs text-red-700 mt-0.5">
                    These exceed the state-specific grace period and have been flagged as strikes. Landlord email notifications have been sent.
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {tenantReportedLate.map(p => (
                      <Badge key={p.id} className="bg-red-100 text-red-700 text-xs gap-1">
                        <XCircle className="w-2.5 h-2.5" />
                        {tenantName(p.tenant_id)} — {p.days_late}d late
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3-Strike Alerts */}
      {tenantsAt3Strikes.length > 0 && (
        <Card className="mb-6 border-amber-300 bg-amber-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-amber-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> 3-Strike Non-Renewal Eligible
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground mb-3">
              These tenants have been 10+ days late three times in the current lease term. You may be eligible to issue a 90-Day Notice of Non-Renewal per your state's landlord-tenant laws.
            </p>
            <div className="flex flex-wrap gap-2">
              {tenantsAt3Strikes.map(t => (
                <Badge key={t.id} className="bg-amber-100 text-amber-800 gap-1">
                  <XCircle className="w-3 h-3" />
                  {t.first_name} {t.last_name} — {getStrikesForTenant(t.id)} strikes
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="ledger">
        <div className="flex items-center justify-between mb-3">
          <TabsList>
            <TabsTrigger value="ledger" className="gap-2"><DollarSign className="w-3.5 h-3.5" /> Full Ledger</TabsTrigger>
            <TabsTrigger value="reconcile" className="gap-2 relative">
              <CheckCircle2 className="w-3.5 h-3.5" /> Reconcile
              {awaitingReconciliation.length > 0 && (
                <span className="ml-1 inline-flex items-center justify-center w-4 h-4 text-[10px] font-bold bg-blue-600 text-white rounded-full">{awaitingReconciliation.length}</span>
              )}
              {tenantReportedLate.length > 0 && (
                <span className="ml-1 inline-flex items-center justify-center w-4 h-4 text-[10px] font-bold bg-red-600 text-white rounded-full">{tenantReportedLate.length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="pending" className="gap-2"><Clock className="w-3.5 h-3.5" /> Pending / Late</TabsTrigger>
          </TabsList>
          <Select value={filterTenant} onValueChange={setFilterTenant}>
            <SelectTrigger className="w-44 h-8 text-xs">
              <Filter className="w-3 h-3 mr-1" />
              <SelectValue placeholder="All tenants" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tenants</SelectItem>
              {tenants.map(t => <SelectItem key={t.id} value={t.id}>{t.first_name} {t.last_name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Full Ledger */}
        <TabsContent value="ledger">
          <Card>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Property</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Amount Due</TableHead>
                    <TableHead>Paid</TableHead>
                    <TableHead>Paid Date</TableHead>
                    <TableHead>Days Late</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPayments.length === 0 ? (
                    <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No rent payments logged yet.</TableCell></TableRow>
                  ) : filteredPayments.map(p => (
                    <TableRow key={p.id} className={p.is_strike ? 'bg-red-50/30' : ''}>
                      <TableCell className="text-sm font-medium">{tenantName(p.tenant_id)}</TableCell>
                      <TableCell className="text-sm">{propName(p.property_id)}</TableCell>
                      <TableCell className="text-sm">{format(new Date(p.due_date), 'MMM d, yyyy')}</TableCell>
                      <TableCell className="text-sm font-medium">${p.amount_due?.toLocaleString()}</TableCell>
                      <TableCell className="text-sm">{p.amount_paid ? `$${p.amount_paid.toLocaleString()}` : '—'}</TableCell>
                      <TableCell className="text-sm">{p.paid_date ? format(new Date(p.paid_date), 'MMM d, yyyy') : '—'}</TableCell>
                      <TableCell className="text-sm">
                        {p.days_late > 0 ? <span className={p.days_late > 10 ? 'text-red-600 font-semibold' : 'text-amber-600'}>{p.days_late}d</span> : '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <Badge className={
                            p.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                            p.status === 'late' ? 'bg-red-100 text-red-700' :
                            p.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                            'bg-gray-100 text-gray-600'
                          }>{p.status}</Badge>
                          {p.is_strike && <Badge className="bg-red-100 text-red-600 gap-0.5 text-[10px]"><XCircle className="w-2.5 h-2.5" /> Strike</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>
                       <div className="flex gap-2">
                         {p.status === 'pending' && (
                           <Button size="sm" variant="outline" onClick={() => markAsPaid(p)}>Mark Paid</Button>
                         )}
                         {(p.status === 'pending' || p.status === 'late') && (
                           <Button
                             size="sm"
                             variant="outline"
                             className="gap-1 text-blue-600 border-blue-200 hover:bg-blue-50"
                             onClick={() => sendReminder(p)}
                             disabled={sendingReminder === p.id}
                           >
                             <Send className="w-3 h-3" />
                             {sendingReminder === p.id ? '...' : 'Remind'}
                           </Button>
                         )}
                       </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        {/* Reconciliation Queue */}
        <TabsContent value="reconcile">
          {/* Late reports needing immediate attention */}
          {tenantReportedLate.length > 0 && (
            <Card className="mb-4 border-red-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2 text-red-700">
                  <AlertTriangle className="w-4 h-4" /> Late Payments — Strike Eligible
                </CardTitle>
                <p className="text-sm text-muted-foreground">These exceeded the state grace period. Each counts as a strike unless you confirm otherwise.</p>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {tenantReportedLate.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-4 rounded-lg border border-red-200 bg-red-50/30">
                      <div>
                        <p className="font-semibold text-sm">{tenantName(p.tenant_id)}</p>
                        <p className="text-xs text-muted-foreground">{propName(p.property_id)}</p>
                        <p className="text-sm mt-0.5">
                          ${p.amount_paid?.toLocaleString()} paid on{' '}
                          {p.paid_date && format(new Date(p.paid_date), 'MMM d, yyyy')}
                          {' '}(due {p.due_date && format(new Date(p.due_date), 'MMM d, yyyy')})
                        </p>
                        <p className="text-xs text-red-600 font-medium mt-0.5">{p.days_late} days late — Strike flagged</p>
                        {p.notes && <p className="text-xs text-muted-foreground italic mt-0.5">{p.notes}</p>}
                        {p.proof_url && (
                          <a href={p.proof_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1">
                            <Paperclip className="w-3 h-3" /> View Proof
                          </a>
                        )}
                      </div>
                      <div className="flex gap-2 items-start">
                        <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => reconcilePayment(p, false)}>
                          <XCircle className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => reconcilePayment(p, true)}>
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Confirm
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Tenant-Reported Payments</CardTitle>
              <p className="text-sm text-muted-foreground">These payments were logged by tenants via the portal. Confirm or flag each one.</p>
            </CardHeader>
            <CardContent>
              {awaitingReconciliation.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground text-sm flex flex-col items-center gap-2">
                  <CheckCircle2 className="w-8 h-8 opacity-20" />
                  All tenant payments have been reconciled.
                </div>
              ) : (
                <div className="space-y-3">
                  {awaitingReconciliation.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-4 rounded-lg border bg-blue-50/30">
                      <div>
                        <p className="font-semibold text-sm">{tenantName(p.tenant_id)}</p>
                        <p className="text-xs text-muted-foreground">{propName(p.property_id)}</p>
                        <p className="text-sm mt-0.5">
                          ${p.amount_paid?.toLocaleString()} paid on{' '}
                          {p.paid_date && format(new Date(p.paid_date), 'MMM d, yyyy')}
                          {' '}(due {p.due_date && format(new Date(p.due_date), 'MMM d, yyyy')})
                        </p>
                        {p.notes && <p className="text-xs text-muted-foreground italic mt-0.5">{p.notes}</p>}
                        {p.days_late > 0 && <p className="text-xs text-amber-600 mt-0.5">{p.days_late} days late</p>}
                        {p.proof_url && (
                          <a href={p.proof_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1">
                            <Paperclip className="w-3 h-3" /> View Proof of Payment
                          </a>
                        )}
                      </div>
                      <div className="flex gap-2 items-start">
                        <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => reconcilePayment(p, false)}>
                          <XCircle className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => reconcilePayment(p, true)}>
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Confirm
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pending / Late */}
        <TabsContent value="pending">
          <Card>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Property</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Amount Due</TableHead>
                    <TableHead>Days Overdue</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPayments.filter(p => p.status === 'pending' || p.status === 'late').length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No pending or late payments.</TableCell></TableRow>
                  ) : filteredPayments.filter(p => p.status === 'pending' || p.status === 'late').map(p => {
                    const overdueDays = p.due_date ? Math.max(0, differenceInDays(new Date(), new Date(p.due_date))) : 0;
                    return (
                      <TableRow key={p.id} className={p.status === 'late' ? 'bg-red-50/30' : ''}>
                        <TableCell className="text-sm font-medium">{tenantName(p.tenant_id)}</TableCell>
                        <TableCell className="text-sm">{propName(p.property_id)}</TableCell>
                        <TableCell className="text-sm">{format(new Date(p.due_date), 'MMM d, yyyy')}</TableCell>
                        <TableCell className="text-sm font-medium">${p.amount_due?.toLocaleString()}</TableCell>
                        <TableCell className="text-sm">
                          {overdueDays > 0 ? <span className={overdueDays > 10 ? 'text-red-600 font-bold' : 'text-amber-600'}>{overdueDays}d</span> : 'Not yet due'}
                        </TableCell>
                        <TableCell>
                          <Badge className={p.status === 'late' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}>{p.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => markAsPaid(p)}>Mark Paid</Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1 text-blue-600 border-blue-200 hover:bg-blue-50"
                              onClick={() => sendReminder(p)}
                              disabled={sendingReminder === p.id}
                            >
                              <Send className="w-3 h-3" />
                              {sendingReminder === p.id ? 'Sending...' : 'Remind'}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Log Payment Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>Log Rent Payment</DialogTitle></DialogHeader>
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
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Amount Due ($)</Label><Input type="number" value={form.amount_due || ''} onChange={e => setForm({ ...form, amount_due: parseFloat(e.target.value) || 0 })} /></div>
              <div><Label>Due Date</Label><Input type="date" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })} /></div>
            </div>
            <div><Label>Paid Date (leave blank if unpaid)</Label><Input type="date" value={form.paid_date || ''} onChange={e => setForm({ ...form, paid_date: e.target.value })} /></div>
            <Button onClick={() => optimisticCreatePayment({
              ...form,
              days_late: form.paid_date ? Math.max(0, differenceInDays(new Date(form.paid_date), new Date(form.due_date))) : 0,
              is_strike: form.paid_date ? differenceInDays(new Date(form.paid_date), new Date(form.due_date)) > 10 : false,
              status: form.paid_date ? (differenceInDays(new Date(form.paid_date), new Date(form.due_date)) > 10 ? 'late' : 'paid') : 'pending',
            })} className="w-full" disabled={!form.property_id || !form.tenant_id || !form.amount_due || !form.due_date}>
              Log Payment
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}