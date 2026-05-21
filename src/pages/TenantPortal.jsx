import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Shield, Wrench, Camera, MessageSquare, AlertTriangle, Clock, CheckCircle2, Send, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format } from 'date-fns';

export default function TenantPortal() {
  const urlParams = new URLSearchParams(window.location.search);
  const accessCode = urlParams.get('code');
  const [enteredCode, setEnteredCode] = useState(accessCode || '');
  const [verified, setVerified] = useState(!!accessCode);
  const [tenantId, setTenantId] = useState(null);
  const [form, setForm] = useState({});
  const [messageForm, setMessageForm] = useState('');
  const queryClient = useQueryClient();

  const { data: tenants = [] } = useQuery({
    queryKey: ['Tenant'], queryFn: () => base44.entities.Tenant.list(), initialData: [],
  });
  const { data: properties = [] } = useQuery({
    queryKey: ['Property'], queryFn: () => base44.entities.Property.list(), initialData: [],
  });
  const { data: maintenance = [] } = useQuery({
    queryKey: ['MaintenanceRequest'], queryFn: () => base44.entities.MaintenanceRequest.list('-created_date'), initialData: [],
  });
  const { data: entryNotices = [] } = useQuery({
    queryKey: ['EntryNotice'], queryFn: () => base44.entities.EntryNotice.list('-created_date'), initialData: [],
  });
  const { data: communications = [] } = useQuery({
    queryKey: ['Communication'], queryFn: () => base44.entities.Communication.list('-created_date'), initialData: [],
  });

  const tenant = tenants.find(t => t.id === tenantId || t.portal_access_code === enteredCode);

  const handleVerify = () => {
    const found = tenants.find(t => t.portal_access_code === enteredCode);
    if (found) {
      setTenantId(found.id);
      setVerified(true);
    }
  };

  useEffect(() => {
    if (accessCode && tenants.length > 0) {
      const found = tenants.find(t => t.portal_access_code === accessCode);
      if (found) { setTenantId(found.id); setVerified(true); }
    }
  }, [accessCode, tenants]);

  const createRequestMutation = useMutation({
    mutationFn: (data) => base44.entities.MaintenanceRequest.create({
      ...data,
      tenant_id: tenant.id,
      property_id: tenant.property_id,
      submitted_at: new Date().toISOString(),
      deadline_hours: data.category === 'life_health_safety' ? 24 : 72,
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

  const property = tenant ? properties.find(p => p.id === tenant.property_id) : null;
  const myMaintenance = tenant ? maintenance.filter(m => m.tenant_id === tenant.id) : [];
  const myEntryNotices = tenant ? entryNotices.filter(e => e.tenant_id === tenant.id && e.status === 'scheduled') : [];
  const myComms = tenant ? communications.filter(c => c.tenant_id === tenant.id) : [];

  if (!verified || !tenant) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="w-12 h-12 rounded-xl bg-primary mx-auto mb-3 flex items-center justify-center">
              <Shield className="w-6 h-6 text-primary-foreground" />
            </div>
            <CardTitle>Tenant Portal</CardTitle>
            <p className="text-sm text-muted-foreground">Enter your access code to continue</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              value={enteredCode}
              onChange={e => setEnteredCode(e.target.value.toUpperCase())}
              placeholder="Enter access code"
              className="text-center text-lg tracking-widest"
            />
            <Button onClick={handleVerify} className="w-full">Access Portal</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Shield className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-sm font-bold">CO Comply · Tenant Portal</h1>
              <p className="text-[10px] text-muted-foreground">{tenant.first_name} {tenant.last_name} · {property?.name}</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto p-4 space-y-6">
        {/* Entry Notices */}
        {myEntryNotices.length > 0 && (
          <Card className="border-amber-300 bg-amber-50/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-amber-700 flex items-center gap-2">
                <Clock className="w-4 h-4" /> Upcoming Entry Notices
              </CardTitle>
            </CardHeader>
            <CardContent>
              {myEntryNotices.map(e => (
                <div key={e.id} className="py-2 border-b last:border-0 text-sm">
                  <p className="font-medium">{e.reason?.replace(/_/g, ' ')}</p>
                  <p className="text-xs text-muted-foreground">
                    {e.entry_date && format(new Date(e.entry_date), 'MMM d, yyyy')} {e.entry_time && `at ${e.entry_time}`}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="request">
          <TabsList className="w-full">
            <TabsTrigger value="request" className="flex-1 gap-1"><Wrench className="w-3.5 h-3.5" /> Request Repair</TabsTrigger>
            <TabsTrigger value="history" className="flex-1 gap-1"><Clock className="w-3.5 h-3.5" /> My Requests</TabsTrigger>
            <TabsTrigger value="messages" className="flex-1 gap-1"><MessageSquare className="w-3.5 h-3.5" /> Messages</TabsTrigger>
          </TabsList>

          <TabsContent value="request">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Submit Repair Request</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Under Colorado law (SB24-094), your landlord must respond within 24 hours for emergencies or 72 hours for standard repairs.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Is this an emergency?</Label>
                  <Select value={form.category || ''} onValueChange={v => setForm({ ...form, category: v })}>
                    <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="life_health_safety">🚨 Life/Health/Safety Emergency (no heat, no water, gas leak)</SelectItem>
                      <SelectItem value="standard">Standard Repair</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>What's the problem?</Label><Input value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Brief description" /></div>
                <div><Label>Details</Label><Textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Please describe the issue in detail" /></div>
                <Button onClick={() => createRequestMutation.mutate(form)} className="w-full" disabled={!form.category || !form.title}>
                  Submit Request
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <div className="space-y-3">
              {myMaintenance.length === 0 ? (
                <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">No repair requests yet.</CardContent></Card>
              ) : myMaintenance.map(m => (
                <Card key={m.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-sm">{m.title}</h3>
                      <Badge className={m.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>
                        {m.status?.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{m.description}</p>
                    {m.submitted_at && <p className="text-xs text-muted-foreground mt-1">Submitted: {format(new Date(m.submitted_at), 'MMM d, yyyy h:mm a')}</p>}
                    {m.response_notes && <div className="mt-2 p-2 bg-muted rounded text-xs"><span className="font-medium">Landlord response: </span>{m.response_notes}</div>}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="messages">
            <Card>
              <CardContent className="p-4">
                <div className="space-y-3 max-h-96 overflow-y-auto mb-4">
                  {myComms.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No messages yet.</p>
                  ) : myComms.map(c => (
                    <div key={c.id} className={`p-3 rounded-lg text-sm ${c.sender_role === 'tenant' ? 'bg-primary/5 ml-8' : 'bg-muted mr-8'}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="secondary" className="text-[10px]">{c.sender_role}</Badge>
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
                    placeholder="Type a message..."
                    onKeyDown={e => e.key === 'Enter' && messageForm && sendMessageMutation.mutate(messageForm)}
                  />
                  <Button size="icon" onClick={() => messageForm && sendMessageMutation.mutate(messageForm)} disabled={!messageForm}>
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