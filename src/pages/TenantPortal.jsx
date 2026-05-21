import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import {
  Shield, Wrench, Clock, CheckCircle2, Send, Home, FileText,
  ExternalLink, Paperclip, AlertTriangle, ChevronDown, ChevronUp, MessageSquare,
  DollarSign, CalendarCheck, XCircle, Upload, Image, TrendingUp, AlertCircle, Users
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format, differenceInDays } from 'date-fns';

// ─── Login Screen ────────────────────────────────────────────────────────────
function LoginScreen({ value, onChange, onSubmit }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-sm shadow-2xl">
        <CardHeader className="text-center pb-2">
          <div className="w-14 h-14 rounded-2xl bg-primary mx-auto mb-4 flex items-center justify-center shadow-lg">
            <Shield className="w-7 h-7 text-primary-foreground" />
          </div>
          <CardTitle className="text-xl">Tenant Portal</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">Enter your access code to view your lease, submit repairs, and more.</p>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <Input
            value={value}
            onChange={e => onChange(e.target.value.toUpperCase())}
            placeholder="e.g. AB12CD"
            className="text-center text-xl tracking-[0.4em] font-mono h-12"
            onKeyDown={e => e.key === 'Enter' && onSubmit()}
          />
          <Button onClick={onSubmit} className="w-full h-11">Access My Portal</Button>
          <p className="text-center text-xs text-muted-foreground">Your access code was provided by your landlord.</p>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
const STATUS_COLORS = {
  submitted: 'bg-amber-100 text-amber-700',
  acknowledged: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-purple-100 text-purple-700',
  completed: 'bg-emerald-100 text-emerald-700',
  disputed: 'bg-red-100 text-red-700',
};

// ─── Request Card (repair history) ──────────────────────────────────────────
function RequestCard({ req }) {
  const [open, setOpen] = useState(false);
  const isEmergency = req.category === 'life_health_safety';

  return (
    <Card className={`overflow-hidden ${isEmergency ? 'border-red-200' : ''}`}>
      <CardContent className="p-4">
        <button className="w-full text-left" onClick={() => setOpen(o => !o)}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                {isEmergency && <span className="text-xs">🚨</span>}
                <span className="font-semibold text-sm">{req.title}</span>
                <Badge className={STATUS_COLORS[req.status] || 'bg-gray-100 text-gray-600'}>
                  {req.status?.replace(/_/g, ' ')}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Submitted {req.submitted_at && format(new Date(req.submitted_at), 'MMM d, yyyy h:mm a')}
              </p>
            </div>
            {open ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0 mt-1" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0 mt-1" />}
          </div>
        </button>

        {open && (
          <div className="mt-3 pt-3 border-t space-y-2">
            {req.description && <p className="text-sm text-muted-foreground">{req.description}</p>}
            
            {/* Photos uploaded by tenant */}
            {req.photo_urls && req.photo_urls.length > 0 && (
              <div>
                <p className="text-xs font-medium mb-2">Photos</p>
                <div className="grid grid-cols-3 gap-2">
                  {req.photo_urls.map((url, i) => (
                    <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                      <img src={url} alt={`Photo ${i}`} className="w-full h-24 object-cover rounded-lg border hover:opacity-80 transition-opacity" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {req.response_notes && (
              <div className="p-3 bg-blue-50 rounded-lg text-sm">
                <p className="font-medium text-blue-800 text-xs mb-1">Landlord Response</p>
                <p className="text-blue-700">{req.response_notes}</p>
                {req.contractor_name && (
                  <p className="text-xs text-blue-600 mt-1">
                    <Users className="w-3 h-3 inline mr-1" />
                    Contractor: {req.contractor_name}
                    {req.contractor_license && ` (${req.contractor_license})`}
                  </p>
                )}
              </div>
            )}
            {req.completion_notes && (
              <div className="p-3 bg-emerald-50 rounded-lg text-sm">
                <p className="font-medium text-emerald-800 text-xs mb-1">Completion Notes</p>
                <p className="text-emerald-700">{req.completion_notes}</p>
                {req.completed_at && <p className="text-xs text-emerald-600 mt-1">Completed: {format(new Date(req.completed_at), 'MMM d, yyyy')}</p>}
              </div>
            )}
            {/* Attachments on the request */}
            {req.attachments?.length > 0 && (
              <div>
                <p className="text-xs font-medium mb-1">Documents</p>
                <div className="space-y-1">
                  {req.attachments.map((f, i) => (
                    <a key={i} href={f.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 text-xs text-primary hover:underline">
                      <Paperclip className="w-3 h-3" /> {f.name}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Lease Documents Tab ─────────────────────────────────────────────────────
function LeaseDocuments({ tenant, property }) {
  const docs = tenant?.attachments || [];
  const propDocs = property?.attachments || [];

  const daysLeft = tenant?.lease_end
    ? differenceInDays(new Date(tenant.lease_end), new Date())
    : null;

  const getIcon = (name = '') => {
    if (/\.(jpg|jpeg|png|gif|webp)$/i.test(name)) return '🖼️';
    if (/\.pdf$/i.test(name)) return '📄';
    if (/\.(doc|docx)$/i.test(name)) return '📝';
    return '📎';
  };

  return (
    <div className="space-y-4">
      {/* Lease Summary */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Home className="w-4 h-4" /> Your Lease Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground mb-0.5">Property</p>
              <p className="font-medium">{property?.name || '—'}</p>
              {property?.address && <p className="text-xs text-muted-foreground">{property.address}</p>}
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground mb-0.5">Unit</p>
              <p className="font-medium">{tenant?.unit_number || 'N/A'}</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground mb-0.5">Monthly Rent</p>
              <p className="font-medium">{tenant?.rent_amount ? `$${tenant.rent_amount.toLocaleString()}` : '—'}</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground mb-0.5">Security Deposit</p>
              <p className="font-medium">{tenant?.security_deposit ? `$${tenant.security_deposit.toLocaleString()}` : '—'}</p>
            </div>
          </div>

          {tenant?.lease_start && tenant?.lease_end && (
            <div className={`p-3 rounded-lg text-sm ${daysLeft !== null && daysLeft < 60 ? 'bg-amber-50 border border-amber-200' : 'bg-muted'}`}>
              <p className="text-xs text-muted-foreground mb-0.5">Lease Period</p>
              <p className="font-medium">
                {format(new Date(tenant.lease_start), 'MMM d, yyyy')} — {format(new Date(tenant.lease_end), 'MMM d, yyyy')}
              </p>
              {daysLeft !== null && (
                <p className={`text-xs mt-0.5 ${daysLeft < 60 ? 'text-amber-700 font-medium' : 'text-muted-foreground'}`}>
                  {daysLeft > 0 ? `${daysLeft} days remaining` : 'Lease has ended'}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tenant Documents */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="w-4 h-4" /> Lease Documents
          </CardTitle>
        </CardHeader>
        <CardContent>
          {docs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No documents have been attached yet. Contact your landlord for copies.</p>
          ) : (
            <div className="space-y-2">
              {docs.map((f, i) => (
                <a
                  key={i}
                  href={f.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors group"
                >
                  <span className="text-xl leading-none">{getIcon(f.name)}</span>
                  <span className="flex-1 text-sm font-medium truncate">{f.name}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                </a>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Property Documents */}
      {propDocs.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Home className="w-4 h-4" /> Property Documents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {propDocs.map((f, i) => (
                <a
                  key={i}
                  href={f.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors group"
                >
                  <span className="text-xl leading-none">{getIcon(f.name)}</span>
                  <span className="flex-1 text-sm font-medium truncate">{f.name}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function TenantPortal() {
  const urlParams = new URLSearchParams(window.location.search);
  const accessCode = urlParams.get('code');
  const [enteredCode, setEnteredCode] = useState(accessCode || '');
  const [verified, setVerified] = useState(false);
  const [tenantId, setTenantId] = useState(null);
  const [codeError, setCodeError] = useState(false);
  const [form, setForm] = useState({});
  const [messageForm, setMessageForm] = useState('');
  const [paymentForm, setPaymentForm] = useState({});
  const queryClient = useQueryClient();

  const { data: tenants = [] } = useQuery({ queryKey: ['Tenant'], queryFn: () => base44.entities.Tenant.list(), initialData: [] });
  const { data: properties = [] } = useQuery({ queryKey: ['Property'], queryFn: () => base44.entities.Property.list(), initialData: [] });
  const { data: maintenance = [] } = useQuery({ queryKey: ['MaintenanceRequest'], queryFn: () => base44.entities.MaintenanceRequest.list('-created_date'), initialData: [] });
  const { data: entryNotices = [] } = useQuery({ queryKey: ['EntryNotice'], queryFn: () => base44.entities.EntryNotice.list('-created_date'), initialData: [] });
  const { data: communications = [] } = useQuery({ queryKey: ['Communication'], queryFn: () => base44.entities.Communication.list('-created_date'), initialData: [] });
  const { data: rentPayments = [] } = useQuery({ queryKey: ['RentPayment'], queryFn: () => base44.entities.RentPayment.list('-due_date'), initialData: [] });

  const tenant = tenants.find(t => t.id === tenantId);
  const property = tenant ? properties.find(p => p.id === tenant.property_id) : null;
  const myMaintenance = tenant ? maintenance.filter(m => m.tenant_id === tenant.id) : [];
  const myEntryNotices = tenant ? entryNotices.filter(e => e.tenant_id === tenant.id && e.status === 'scheduled') : [];
  const myComms = tenant ? communications.filter(c => c.tenant_id === tenant.id) : [];
  const myPayments = tenant ? rentPayments.filter(p => p.tenant_id === tenant.id) : [];

  const tryVerify = (code) => {
    const found = tenants.find(t => t.portal_access_code === (code || enteredCode));
    if (found) { setTenantId(found.id); setVerified(true); setCodeError(false); }
    else if (tenants.length > 0) setCodeError(true);
  };

  // Auto-verify from URL ?code= param once tenants load
  useEffect(() => {
    if (accessCode && tenants.length > 0 && !verified) tryVerify(accessCode);
  }, [accessCode, tenants]);

  const createRequestMutation = useMutation({
    mutationFn: (data) => base44.entities.MaintenanceRequest.create({
      ...data,
      tenant_id: tenant.id,
      property_id: tenant.property_id,
      submitted_at: new Date().toISOString(),
      deadline_hours: data.category === 'life_health_safety' ? 24 : 72,
      photo_urls: data.photo_urls || [],
    }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['MaintenanceRequest'] }); setForm({}); },
  });

  const sendMessageMutation = useMutation({
    mutationFn: (message) => base44.entities.Communication.create({
      tenant_id: tenant.id,
      property_id: tenant.property_id,
      sender_role: 'tenant',
      message,
      sent_at: new Date().toISOString(),
    }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['Communication'] }); setMessageForm(''); },
  });

  const [uploadingProof, setUploadingProof] = useState(false);

  const uploadProofImage = async (file) => {
    setUploadingProof(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setPaymentForm(prev => ({ ...prev, proof_url: file_url }));
    setUploadingProof(false);
  };

  // State-specific grace periods
  const STATE_GRACE_PERIODS = {
    AL:5,AK:0,AZ:5,AR:5,CA:3,CO:7,CT:9,DE:5,FL:3,GA:0,HI:0,ID:3,IL:5,IN:0,
    IA:3,KS:3,KY:0,LA:0,ME:15,MD:5,MA:30,MI:0,MN:0,MS:0,MO:0,MT:3,NE:0,NV:3,
    NH:0,NJ:5,NM:3,NY:5,NC:5,ND:0,OH:0,OK:5,OR:4,PA:0,RI:15,SC:5,SD:0,TN:5,
    TX:2,UT:3,VT:0,VA:5,WA:0,WV:0,WI:0,WY:0,DC:0,
  };

  const logPaymentMutation = useMutation({
    mutationFn: async (data) => {
      const stateCode = property?.state || 'CO';
      const gracePeriod = STATE_GRACE_PERIODS[stateCode] ?? 0;

      let savedPayment;

      if (data.existing_payment_id) {
        const existing = myPayments.find(p => p.id === data.existing_payment_id);
        const daysLate = Math.max(0, Math.floor((new Date(data.paid_date) - new Date(existing.due_date)) / 86400000));
        const isStrike = daysLate > gracePeriod;
        savedPayment = await base44.entities.RentPayment.update(data.existing_payment_id, {
          amount_paid: data.amount_paid,
          paid_date: data.paid_date,
          days_late: daysLate,
          is_strike: isStrike,
          status: isStrike ? 'late' : 'paid',
          reconciled: false,
          notes: data.notes || '',
          proof_url: data.proof_url || '',
        });
        // Notify landlord if late beyond grace period
        if (isStrike) {
          base44.functions.invoke('notifyLatePayment', {
            payment_id: data.existing_payment_id,
            tenant_id: tenant.id,
            property_id: tenant.property_id,
            paid_date: data.paid_date,
            due_date: existing.due_date,
            amount_paid: data.amount_paid,
            amount_due: existing.amount_due,
            days_late: daysLate,
            notes: data.notes || '',
            proof_url: data.proof_url || '',
          }).catch(console.error);
        }
      } else {
        const daysLate = Math.max(0, Math.floor((new Date(data.paid_date) - new Date(data.due_date)) / 86400000));
        const isStrike = daysLate > gracePeriod;
        savedPayment = await base44.entities.RentPayment.create({
          tenant_id: tenant.id,
          property_id: tenant.property_id,
          amount_due: data.amount_due,
          amount_paid: data.amount_paid,
          due_date: data.due_date,
          paid_date: data.paid_date,
          days_late: daysLate,
          is_strike: isStrike,
          status: isStrike ? 'late' : 'paid',
          reconciled: false,
          notes: data.notes || '',
          proof_url: data.proof_url || '',
        });
        if (isStrike) {
          base44.functions.invoke('notifyLatePayment', {
            payment_id: savedPayment.id,
            tenant_id: tenant.id,
            property_id: tenant.property_id,
            paid_date: data.paid_date,
            due_date: data.due_date,
            amount_paid: data.amount_paid,
            amount_due: data.amount_due,
            days_late: daysLate,
            notes: data.notes || '',
            proof_url: data.proof_url || '',
          }).catch(console.error);
        }
      }
      return savedPayment;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['RentPayment'] }); setPaymentForm({}); },
  });

  if (!verified || !tenant) {
    return (
      <LoginScreen
        value={enteredCode}
        onChange={(v) => { setEnteredCode(v); setCodeError(false); }}
        onSubmit={() => tryVerify()}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-10 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <Shield className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight">Tenant Portal</h1>
              <p className="text-[10px] text-muted-foreground">{tenant.first_name} {tenant.last_name} · {property?.name}</p>
            </div>
          </div>
          <Badge variant="outline" className="text-[10px] font-mono">{tenant.portal_access_code}</Badge>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {/* Entry Notice Alert */}
        {myEntryNotices.length > 0 && (
          <Card className="border-amber-300 bg-amber-50/50">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">Upcoming Entry Notice</p>
                  {myEntryNotices.map(e => (
                    <p key={e.id} className="text-xs text-amber-700 mt-0.5">
                      {e.reason?.replace(/_/g, ' ')} on {e.entry_date && format(new Date(e.entry_date), 'MMM d, yyyy')}
                      {e.entry_time && ` at ${e.entry_time}`}
                    </p>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="documents">
          <TabsList className="w-full grid grid-cols-5">
            <TabsTrigger value="documents" className="gap-1 text-xs"><FileText className="w-3.5 h-3.5" /><span className="hidden sm:inline">Docs</span></TabsTrigger>
            <TabsTrigger value="payments" className="gap-1 text-xs"><DollarSign className="w-3.5 h-3.5" /><span className="hidden sm:inline">Rent</span></TabsTrigger>
            <TabsTrigger value="request" className="gap-1 text-xs"><Wrench className="w-3.5 h-3.5" />Repair</TabsTrigger>
            <TabsTrigger value="history" className="gap-1 text-xs relative">
              <Clock className="w-3.5 h-3.5" /><span className="hidden sm:inline">History</span>
              {myMaintenance.filter(m => m.status !== 'completed').length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-white text-[9px] rounded-full flex items-center justify-center font-bold">
                  {myMaintenance.filter(m => m.status !== 'completed').length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="messages" className="gap-1 text-xs"><MessageSquare className="w-3.5 h-3.5" />Messages</TabsTrigger>
          </TabsList>

          {/* ── Lease Documents ── */}
          <TabsContent value="documents" className="mt-4">
            <LeaseDocuments tenant={tenant} property={property} />
          </TabsContent>

          {/* ── Rent Payments ── */}
          <TabsContent value="payments" className="mt-4">
            <div className="space-y-4">

              {/* Balance Summary */}
              {(() => {
                const pendingPayments = myPayments.filter(p => p.status === 'pending' || p.status === 'late');
                const totalOutstanding = pendingPayments.reduce((s, p) => s + (p.amount_due || 0), 0);
                const latePayments = myPayments.filter(p => p.status === 'late');
                const paidCount = myPayments.filter(p => p.status === 'paid').length;
                return (
                  <div className="grid grid-cols-3 gap-3">
                    <Card className={totalOutstanding > 0 ? 'border-amber-300' : ''}>
                      <CardContent className="p-3 text-center">
                        <p className="text-[10px] text-muted-foreground mb-0.5">Outstanding</p>
                        <p className={`text-lg font-bold ${totalOutstanding > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                          ${totalOutstanding.toLocaleString()}
                        </p>
                        <p className="text-[10px] text-muted-foreground">{pendingPayments.length} invoice{pendingPayments.length !== 1 ? 's' : ''}</p>
                      </CardContent>
                    </Card>
                    <Card className={latePayments.length > 0 ? 'border-red-300' : ''}>
                      <CardContent className="p-3 text-center">
                        <p className="text-[10px] text-muted-foreground mb-0.5">Late / Overdue</p>
                        <p className={`text-lg font-bold ${latePayments.length > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                          {latePayments.length}
                        </p>
                        <p className="text-[10px] text-muted-foreground">payments</p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-3 text-center">
                        <p className="text-[10px] text-muted-foreground mb-0.5">Paid On Time</p>
                        <p className="text-lg font-bold text-emerald-600">{paidCount}</p>
                        <p className="text-[10px] text-muted-foreground">payments</p>
                      </CardContent>
                    </Card>
                  </div>
                );
              })()}

              {/* Outstanding Invoices */}
              {myPayments.filter(p => p.status === 'pending' || p.status === 'late').length > 0 && (
                <Card className="border-amber-200 bg-amber-50/30">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <CardTitle className="text-sm font-semibold text-amber-800 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" /> Outstanding Invoices
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-2">
                    {myPayments.filter(p => p.status === 'pending' || p.status === 'late').map(p => {
                      const overdueDays = p.due_date ? Math.max(0, Math.floor((new Date() - new Date(p.due_date)) / (1000 * 60 * 60 * 24))) : 0;
                      
                      const handlePayOnline = async () => {
                        try {
                          const response = await base44.functions.invoke('create-rent-payment', { payment_id: p.id });
                          if (response.data?.redirectUrl) {
                            window.location.href = response.data.redirectUrl;
                          }
                        } catch (error) {
                          console.error('Payment error:', error);
                        }
                      };
                      
                      return (
                        <div key={p.id} className="flex items-center justify-between bg-white rounded-lg p-3 border border-amber-100">
                          <div>
                            <p className="font-semibold text-sm">${p.amount_due?.toLocaleString()}</p>
                            <p className="text-xs text-muted-foreground">Due {format(new Date(p.due_date), 'MMM d, yyyy')}</p>
                            {overdueDays > 0 && <p className="text-xs text-red-600 font-medium">{overdueDays} days overdue</p>}
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <Badge className={p.status === 'late' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}>
                              {p.status === 'late' ? 'Late' : 'Pending'}
                            </Badge>
                            <div className="flex gap-1">
                              <Button size="sm" className="text-xs h-7 bg-emerald-600 hover:bg-emerald-700"
                                onClick={handlePayOnline}>
                                Pay Online
                              </Button>
                              <Button size="sm" variant="outline" className="text-xs h-7"
                                onClick={() => setPaymentForm({ existing_payment_id: p.id, amount_paid: p.amount_due, due_date: p.due_date })}>
                                Report Payment
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              )}

              {/* Report / Log a payment */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4" />
                    {paymentForm.existing_payment_id ? 'Report Payment for Invoice' : 'Self-Report a Rent Payment'}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Upload proof of payment (receipt, bank screenshot, check image). Your landlord will confirm it.
                    {property?.state && (() => {
                      const STATE_GRACE_PERIODS = {AL:5,AK:0,AZ:5,AR:5,CA:3,CO:7,CT:9,DE:5,FL:3,GA:0,HI:0,ID:3,IL:5,IN:0,IA:3,KS:3,KY:0,LA:0,ME:15,MD:5,MA:30,MI:0,MN:0,MS:0,MO:0,MT:3,NE:0,NV:3,NH:0,NJ:5,NM:3,NY:5,NC:5,ND:0,OH:0,OK:5,OR:4,PA:0,RI:15,SC:5,SD:0,TN:5,TX:2,UT:3,VT:0,VA:5,WA:0,WV:0,WI:0,WY:0,DC:0};
                      const gp = STATE_GRACE_PERIODS[property.state] ?? 0;
                      return gp > 0 ? <span className="block mt-0.5 text-blue-600">ℹ️ {property.state} has a {gp}-day grace period before a payment is considered late.</span> : null;
                    })()}
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {paymentForm.existing_payment_id && (
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200 text-sm">
                      <span className="text-blue-800 font-medium">
                        Reporting for invoice due {paymentForm.due_date && format(new Date(paymentForm.due_date), 'MMM d, yyyy')}
                      </span>
                      <button className="text-xs text-blue-500 underline" onClick={() => setPaymentForm({})}>clear</button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Amount Paid ($)</Label>
                      <Input
                        type="number"
                        placeholder={tenant?.rent_amount?.toString() || ''}
                        value={paymentForm.amount_paid || ''}
                        onChange={e => setPaymentForm({ ...paymentForm, amount_paid: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <div>
                      <Label>Date Paid</Label>
                      <Input type="date" value={paymentForm.paid_date || ''} onChange={e => setPaymentForm({ ...paymentForm, paid_date: e.target.value })} />
                    </div>
                  </div>

                  {!paymentForm.existing_payment_id && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Amount Due ($)</Label>
                        <Input
                          type="number"
                          placeholder={tenant?.rent_amount?.toString() || ''}
                          value={paymentForm.amount_due || ''}
                          onChange={e => setPaymentForm({ ...paymentForm, amount_due: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div>
                        <Label>Rent Due Date</Label>
                        <Input type="date" value={paymentForm.due_date || ''} onChange={e => setPaymentForm({ ...paymentForm, due_date: e.target.value })} />
                      </div>
                    </div>
                  )}

                  <div>
                    <Label>Notes (optional)</Label>
                    <Input placeholder="e.g. paid via Venmo, check #1042, Zelle" value={paymentForm.notes || ''} onChange={e => setPaymentForm({ ...paymentForm, notes: e.target.value })} />
                  </div>

                  {/* Proof of payment upload */}
                  <div>
                    <Label>Proof of Payment</Label>
                    {paymentForm.proof_url ? (
                      <div className="mt-1.5 flex items-center gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                        <img src={paymentForm.proof_url} alt="Proof" className="w-16 h-16 object-cover rounded-md border" />
                        <div className="flex-1">
                          <p className="text-sm text-emerald-700 font-medium">Image uploaded</p>
                          <button className="text-xs text-emerald-600 underline" onClick={() => setPaymentForm(prev => ({ ...prev, proof_url: null }))}>Remove</button>
                        </div>
                      </div>
                    ) : (
                      <label className="mt-1.5 flex flex-col items-center justify-center gap-2 p-4 rounded-lg border-2 border-dashed border-border hover:border-primary/40 hover:bg-muted/30 transition-colors cursor-pointer">
                        {uploadingProof
                          ? <><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /><span className="text-xs text-muted-foreground">Uploading...</span></>
                          : <><Upload className="w-5 h-5 text-muted-foreground" /><span className="text-xs text-muted-foreground text-center">Tap to upload receipt, bank screenshot, or check image<br/><span className="text-[10px]">JPG, PNG, PDF accepted</span></span></>
                        }
                        <input type="file" accept="image/*,.pdf" className="hidden" onChange={e => e.target.files?.[0] && uploadProofImage(e.target.files[0])} />
                      </label>
                    )}
                  </div>

                  {logPaymentMutation.isSuccess && (
                    <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-lg">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <p className="text-sm text-emerald-700">Payment reported! Your landlord will confirm it shortly.</p>
                    </div>
                  )}

                  <Button
                    className="w-full"
                    onClick={() => logPaymentMutation.mutate(paymentForm)}
                    disabled={
                      !paymentForm.amount_paid || !paymentForm.paid_date ||
                      (!paymentForm.existing_payment_id && (!paymentForm.amount_due || !paymentForm.due_date)) ||
                      logPaymentMutation.isPending || uploadingProof
                    }
                  >
                    {logPaymentMutation.isPending ? 'Submitting...' : 'Submit Payment Report'}
                  </Button>
                </CardContent>
              </Card>

              {/* Full Payment History */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" /> Full Payment History
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {myPayments.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-6">No payment records yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {myPayments.map(p => (
                        <div key={p.id} className={`rounded-lg border p-3 text-sm ${p.status === 'late' ? 'border-red-200 bg-red-50/20' : p.status === 'pending' ? 'border-amber-200 bg-amber-50/20' : 'border-border'}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span className="font-semibold">
                                  {p.status === 'pending' ? `$${p.amount_due?.toLocaleString()} due` : `$${p.amount_paid?.toLocaleString()} paid`}
                                </span>
                                <Badge className={
                                  p.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                                  p.status === 'late' ? 'bg-red-100 text-red-700' :
                                  p.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                  'bg-gray-100 text-gray-600'
                                }>{p.status}</Badge>
                                {p.is_strike && <Badge className="bg-red-100 text-red-600 gap-1 text-[10px]"><XCircle className="w-2.5 h-2.5" />Strike</Badge>}
                                {p.reconciled && <Badge className="bg-emerald-100 text-emerald-700 text-[10px]">✓ Confirmed</Badge>}
                                {p.status !== 'pending' && !p.reconciled && <Badge className="bg-blue-100 text-blue-700 text-[10px]">Awaiting Confirmation</Badge>}
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Due {format(new Date(p.due_date), 'MMM d, yyyy')}
                                {p.paid_date && ` · Paid ${format(new Date(p.paid_date), 'MMM d, yyyy')}`}
                                {p.days_late > 0 && <span className="text-red-600"> · {p.days_late}d late</span>}
                              </p>
                              {p.notes && <p className="text-xs text-muted-foreground italic mt-0.5">{p.notes}</p>}
                            </div>
                            {p.proof_url && (
                              <a href={p.proof_url} target="_blank" rel="noopener noreferrer">
                                <img src={p.proof_url} alt="Proof" className="w-12 h-12 object-cover rounded-md border shrink-0 hover:opacity-80 transition-opacity" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

            </div>
          </TabsContent>

          {/* ── Submit Repair ── */}
          <TabsContent value="request" className="mt-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Submit a Repair Request</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Under Colorado law (SB24-094), your landlord must respond within <strong>24 hrs</strong> for emergencies or <strong>72 hrs</strong> for standard repairs.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Type of repair</Label>
                  <Select value={form.category || ''} onValueChange={v => setForm({ ...form, category: v })}>
                    <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="life_health_safety">🚨 Emergency — Life / Health / Safety (no heat, gas leak, flooding)</SelectItem>
                      <SelectItem value="standard">🔧 Standard Repair</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>What is the problem?</Label>
                  <Input value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Heater not working" />
                </div>
                <div>
                  <Label>Details</Label>
                  <Textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Please describe the issue in detail, including when it started." className="resize-none" rows={4} />
                </div>

                {/* Photo Upload */}
                <div>
                  <Label>Photos of the Issue</Label>
                  <p className="text-xs text-muted-foreground mb-2">Upload clear photos to help your landlord understand the problem.</p>
                  {form.photo_urls && form.photo_urls.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2 mb-2">
                      {form.photo_urls.map((url, i) => (
                        <div key={i} className="relative group">
                          <img src={url} alt={`Upload ${i}`} className="w-full h-24 object-cover rounded-lg border" />
                          <button
                            onClick={() => setForm({ ...form, photo_urls: form.photo_urls.filter((_, idx) => idx !== i) })}
                            className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <label className="flex flex-col items-center justify-center gap-2 p-4 rounded-lg border-2 border-dashed border-border hover:border-primary/40 hover:bg-muted/30 transition-colors cursor-pointer">
                    <Upload className="w-5 h-5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground text-center">Tap to upload photos<br/><span className="text-[10px]">JPG, PNG accepted</span></span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        const files = Array.from(e.target.files || []);
                        const urls = [];
                        for (const file of files) {
                          const { file_url } = await base44.integrations.Core.UploadFile({ file });
                          urls.push(file_url);
                        }
                        setForm({ ...form, photo_urls: [...(form.photo_urls || []), ...urls] });
                      }}
                    />
                  </label>
                </div>

                {form.category === 'life_health_safety' && (
                  <div className="flex items-start gap-2 p-3 bg-red-50 rounded-lg border border-red-200">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-red-700">If this is a gas leak or immediate danger, also call 911 and your gas/utility provider immediately.</p>
                  </div>
                )}

                {createRequestMutation.isSuccess && (
                  <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-lg">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <p className="text-sm text-emerald-700">Request submitted! Your landlord has been notified.</p>
                  </div>
                )}

                <Button
                  onClick={() => createRequestMutation.mutate(form)}
                  className="w-full"
                  disabled={!form.category || !form.title || createRequestMutation.isPending}
                >
                  {createRequestMutation.isPending ? 'Submitting...' : 'Submit Repair Request'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Repair History ── */}
          <TabsContent value="history" className="mt-4">
            <div className="space-y-3">
              {myMaintenance.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Wrench className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">No repair requests submitted yet.</p>
                  </CardContent>
                </Card>
              ) : myMaintenance.map(m => <RequestCard key={m.id} req={m} />)}
            </div>
          </TabsContent>

          {/* ── Messages ── */}
          <TabsContent value="messages" className="mt-4">
            <Card>
              <CardContent className="p-4">
                <div className="space-y-3 max-h-80 overflow-y-auto mb-4 pr-1">
                  {myComms.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-6">No messages yet.</p>
                  ) : myComms.map(c => (
                    <div key={c.id} className={`p-3 rounded-xl text-sm ${c.sender_role === 'tenant' ? 'bg-primary/10 ml-8' : 'bg-muted mr-8'}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{c.sender_role}</span>
                        <span className="text-[10px] text-muted-foreground">{c.sent_at && format(new Date(c.sent_at), 'MMM d, h:mm a')}</span>
                      </div>
                      <p>{c.message}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={messageForm}
                    onChange={e => setMessageForm(e.target.value)}
                    placeholder="Type a message to your landlord..."
                    onKeyDown={e => e.key === 'Enter' && messageForm && sendMessageMutation.mutate(messageForm)}
                  />
                  <Button size="icon" onClick={() => messageForm && sendMessageMutation.mutate(messageForm)} disabled={!messageForm || sendMessageMutation.isPending}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}