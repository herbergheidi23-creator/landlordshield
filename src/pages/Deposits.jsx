import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { DollarSign, Plus, Clock, FileText, Download, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import PageHeader from '@/components/shared/PageHeader';
import CountdownCard from '@/components/dashboard/CountdownCard';
import { format, addDays, differenceInDays } from 'date-fns';

export default function Deposits() {
  const [showCreate, setShowCreate] = useState(false);
  const [showDeduction, setShowDeduction] = useState(null);
  const [showStatement, setShowStatement] = useState(null);
  const [form, setForm] = useState({});
  const [deductionForm, setDeductionForm] = useState({});
  const queryClient = useQueryClient();

  const { data: deposits = [], isLoading } = useQuery({
    queryKey: ['SecurityDeposit'], queryFn: () => base44.entities.SecurityDeposit.list('-created_date'), initialData: [],
  });
  const { data: deductions = [] } = useQuery({
    queryKey: ['DepositDeduction'], queryFn: () => base44.entities.DepositDeduction.list(), initialData: [],
  });
  const { data: tenants = [] } = useQuery({ queryKey: ['Tenant'], queryFn: () => base44.entities.Tenant.list(), initialData: [] });
  const { data: properties = [] } = useQuery({ queryKey: ['Property'], queryFn: () => base44.entities.Property.list(), initialData: [] });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.SecurityDeposit.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['SecurityDeposit'] }); setShowCreate(false); setForm({}); },
  });

  const deductionMutation = useMutation({
    mutationFn: (data) => base44.entities.DepositDeduction.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['DepositDeduction'] }); setDeductionForm({}); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.SecurityDeposit.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['SecurityDeposit'] }),
  });

  const tenantName = (id) => { const t = tenants.find(t => t.id === id); return t ? `${t.first_name} ${t.last_name}` : 'Unknown'; };
  const propName = (id) => properties.find(p => p.id === id)?.name || 'Unknown';

  const getDeadline = (d) => {
    if (!d.move_out_date) return null;
    return addDays(new Date(d.move_out_date), d.return_deadline_days || 30).toISOString();
  };

  const pendingDeposits = deposits.filter(d => d.status === 'pending');

  const handleGenerateStatement = async (deposit) => {
    const depDeductions = deductions.filter(d => d.security_deposit_id === deposit.id);
    const totalDeductions = depDeductions.reduce((sum, d) => sum + (d.amount || 0), 0);
    const amountReturned = deposit.deposit_amount - totalDeductions;

    const statement = await base44.integrations.Core.InvokeLLM({
      prompt: `Generate a formal Colorado-compliant Itemized Security Deposit Deduction Statement. 
      
      Tenant: ${tenantName(deposit.tenant_id)}
      Property: ${propName(deposit.property_id)}
      Move-out Date: ${deposit.move_out_date}
      Original Deposit: $${deposit.deposit_amount}
      
      Deductions:
      ${depDeductions.map(d => `- ${d.description}: $${d.amount}`).join('\n')}
      
      Total Deductions: $${totalDeductions}
      Amount to be Returned: $${Math.max(0, amountReturned)}
      
      Include a statement that this complies with Colorado HB25-1249 and CRS 38-12-103. Include that the landlord has photographic evidence comparing move-in and move-out condition for each deduction.`,
    });

    setShowStatement({ deposit, statement, totalDeductions, amountReturned: Math.max(0, amountReturned), deductions: depDeductions });
  };

  const handleUploadFile = async (e, field) => {
    const file = e.target.files[0];
    if (!file) return;
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setDeductionForm(prev => ({ ...prev, [field]: file_url }));
  };

  if (isLoading) {
    return <div className="space-y-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div>
      <PageHeader title="Security Deposits" description="HB25-1249 compliant deposit tracking with itemized deductions">
        <Button onClick={() => setShowCreate(true)} className="gap-2"><Plus className="w-4 h-4" /> New Deposit</Button>
      </PageHeader>

      {/* Pending Deadlines */}
      {pendingDeposits.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold uppercase tracking-wider mb-3 flex items-center gap-2 text-amber-600">
            <Clock className="w-4 h-4" /> Return Deadlines
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingDeposits.filter(d => d.move_out_date).map(d => (
              <CountdownCard
                key={d.id}
                title={`${tenantName(d.tenant_id)} — $${d.deposit_amount}`}
                deadlineISO={getDeadline(d)}
                icon={DollarSign}
                type={`${d.return_deadline_days || 30}-Day Deadline`}
                subtitle={propName(d.property_id)}
              />
            ))}
          </div>
        </div>
      )}

      {deposits.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <DollarSign className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold mb-1">No security deposits tracked</h3>
            <p className="text-sm text-muted-foreground mb-4">Start tracking security deposits for compliance.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {deposits.map(d => {
            const depDeductions = deductions.filter(dd => dd.security_deposit_id === d.id);
            const totalDed = depDeductions.reduce((sum, dd) => sum + (dd.amount || 0), 0);
            const deadline = getDeadline(d);
            const isOverdue = deadline && new Date(deadline) < new Date() && d.status === 'pending';
            const daysLeft = deadline ? differenceInDays(new Date(deadline), new Date()) : null;

            return (
              <Card key={d.id} className={isOverdue ? 'border-red-300' : ''}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold">{tenantName(d.tenant_id)}</h3>
                        <Badge variant="secondary">{propName(d.property_id)}</Badge>
                        <Badge className={
                          d.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                          d.status === 'returned_full' ? 'bg-emerald-100 text-emerald-700' :
                          d.status === 'sent' ? 'bg-blue-100 text-blue-700' :
                          'bg-gray-100 text-gray-600'
                        }>{d.status?.replace(/_/g, ' ')}</Badge>
                        {isOverdue && <Badge className="bg-red-600 text-white">OVERDUE</Badge>}
                      </div>
                      <div className="flex gap-4 text-xs text-muted-foreground">
                        <span>Deposit: ${d.deposit_amount}</span>
                        <span>Deductions: ${totalDed}</span>
                        {daysLeft !== null && daysLeft > 0 && <span>{daysLeft} days remaining</span>}
                        {d.move_out_date && <span>Moved out: {format(new Date(d.move_out_date), 'MMM d, yyyy')}</span>}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setShowDeduction(d)} className="gap-1">
                        <Plus className="w-3.5 h-3.5" /> Deduction
                      </Button>
                      <Button size="sm" onClick={() => handleGenerateStatement(d)} className="gap-1">
                        <FileText className="w-3.5 h-3.5" /> Generate Statement
                      </Button>
                    </div>
                  </div>

                  {depDeductions.length > 0 && (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Description</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Move-In Photo</TableHead>
                          <TableHead>Move-Out Photo</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {depDeductions.map(dd => (
                          <TableRow key={dd.id}>
                            <TableCell className="text-sm">{dd.description}</TableCell>
                            <TableCell className="text-sm font-medium">${dd.amount}</TableCell>
                            <TableCell>{dd.move_in_photo_url ? <a href={dd.move_in_photo_url} target="_blank" rel="noopener noreferrer" className="text-primary text-xs hover:underline">View</a> : '—'}</TableCell>
                            <TableCell>{dd.move_out_photo_url ? <a href={dd.move_out_photo_url} target="_blank" rel="noopener noreferrer" className="text-primary text-xs hover:underline">View</a> : '—'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Deposit Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Track Security Deposit</DialogTitle></DialogHeader>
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
              <div><Label>Deposit Amount ($)</Label><Input type="number" value={form.deposit_amount || ''} onChange={e => setForm({ ...form, deposit_amount: parseFloat(e.target.value) || 0 })} /></div>
              <div><Label>Move-Out Date</Label><Input type="date" value={form.move_out_date || ''} onChange={e => setForm({ ...form, move_out_date: e.target.value })} /></div>
            </div>
            <div>
              <Label>Return Deadline</Label>
              <Select value={String(form.return_deadline_days || 30)} onValueChange={v => setForm({ ...form, return_deadline_days: parseInt(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 days (default)</SelectItem>
                  <SelectItem value="60">60 days (if specified in lease)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={() => createMutation.mutate(form)} className="w-full" disabled={!form.property_id || !form.tenant_id || !form.deposit_amount}>
              Start Tracking
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Deduction Dialog */}
      <Dialog open={!!showDeduction} onOpenChange={() => setShowDeduction(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Itemized Deduction</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Description</Label><Input value={deductionForm.description || ''} onChange={e => setDeductionForm({ ...deductionForm, description: e.target.value })} placeholder="e.g. Carpet replacement due to pet damage" /></div>
            <div><Label>Amount ($)</Label><Input type="number" value={deductionForm.amount || ''} onChange={e => setDeductionForm({ ...deductionForm, amount: parseFloat(e.target.value) || 0 })} /></div>
            <div><Label>Move-In Photo (showing clean condition)</Label><Input type="file" accept="image/*" onChange={e => handleUploadFile(e, 'move_in_photo_url')} /></div>
            <div><Label>Move-Out Photo (showing damage)</Label><Input type="file" accept="image/*" onChange={e => handleUploadFile(e, 'move_out_photo_url')} /></div>
            <div><Label>Invoice / Receipt</Label><Input type="file" accept=".pdf,.jpg,.png" onChange={e => handleUploadFile(e, 'invoice_url')} /></div>
            <Button
              className="w-full"
              disabled={!deductionForm.description || !deductionForm.amount}
              onClick={() => {
                deductionMutation.mutate({ ...deductionForm, security_deposit_id: showDeduction.id, tenant_id: showDeduction.tenant_id });
              }}
            >Add Deduction</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Statement Preview */}
      <Dialog open={!!showStatement} onOpenChange={() => setShowStatement(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Itemized Deduction Statement</DialogTitle></DialogHeader>
          {showStatement && (
            <div className="space-y-4">
              <div className="bg-muted p-4 rounded-lg text-sm whitespace-pre-wrap">{showStatement.statement}</div>
              <div className="flex justify-between items-center p-3 bg-primary/5 rounded-lg">
                <div>
                  <p className="text-sm font-medium">Total Deductions: <span className="text-red-600">${showStatement.totalDeductions}</span></p>
                  <p className="text-sm font-medium">Amount to Return: <span className="text-emerald-600">${showStatement.amountReturned}</span></p>
                </div>
                <Button
                  onClick={() => {
                    updateMutation.mutate({
                      id: showStatement.deposit.id,
                      data: {
                        status: 'sent',
                        total_deductions: showStatement.totalDeductions,
                        amount_returned: showStatement.amountReturned,
                        statement_generated_at: new Date().toISOString(),
                      },
                    });
                    setShowStatement(null);
                  }}
                >Mark as Sent</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}