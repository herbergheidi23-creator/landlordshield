import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Camera, Plus, Upload, Image, CheckCircle2, MapPin, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/shared/PageHeader';
import { format } from 'date-fns';
import InspectionReportGenerator from '@/components/inspections/InspectionReportGenerator';

export default function Inspections() {
  const [showForm, setShowForm] = useState(false);
  const [showPhotoUpload, setShowPhotoUpload] = useState(null);
  const [showReportGenerator, setShowReportGenerator] = useState(null);
  const [form, setForm] = useState({});
  const [photoForm, setPhotoForm] = useState({});
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  const { data: inspections = [], isLoading } = useQuery({
    queryKey: ['Inspection'], queryFn: () => base44.entities.Inspection.list('-created_date'), initialData: [],
  });
  const { data: photos = [] } = useQuery({
    queryKey: ['InspectionPhoto'], queryFn: () => base44.entities.InspectionPhoto.list(), initialData: [],
  });
  const { data: tenants = [] } = useQuery({ queryKey: ['Tenant'], queryFn: () => base44.entities.Tenant.list(), initialData: [] });
  const { data: properties = [] } = useQuery({ queryKey: ['Property'], queryFn: () => base44.entities.Property.list(), initialData: [] });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Inspection.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['Inspection'] }); setShowForm(false); setForm({}); },
  });

  const photoMutation = useMutation({
    mutationFn: (data) => base44.entities.InspectionPhoto.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['InspectionPhoto'] }); setPhotoForm({}); },
  });

  const tenantName = (id) => { const t = tenants.find(t => t.id === id); return t ? `${t.first_name} ${t.last_name}` : 'Unknown'; };
  const propName = (id) => properties.find(p => p.id === id)?.name || 'Unknown';

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });

    // Try to get GPS location
    let gps_lat = null, gps_lng = null;
    if (navigator.geolocation) {
      try {
        const pos = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 }));
        gps_lat = pos.coords.latitude;
        gps_lng = pos.coords.longitude;
      } catch (e) { /* GPS not available */ }
    }

    await photoMutation.mutateAsync({
      inspection_id: showPhotoUpload.id,
      property_id: showPhotoUpload.property_id,
      tenant_id: showPhotoUpload.tenant_id,
      file_url,
      room: photoForm.room || '',
      description: photoForm.description || '',
      captured_at: new Date().toISOString(),
      gps_lat,
      gps_lng,
      uploaded_by: 'landlord',
      type: showPhotoUpload.type,
    });
    setUploading(false);
  };

  if (isLoading) {
    return <div className="space-y-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div>
      <PageHeader title="Inspection Vault" description="HB25-1249 compliant move-in/move-out inspections with timestamped photo evidence">
        <Button onClick={() => setShowForm(true)} className="gap-2"><Plus className="w-4 h-4" /> New Inspection</Button>
      </PageHeader>

      {inspections.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Camera className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold mb-1">No inspections yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Create a move-in or move-out inspection.</p>
            <Button onClick={() => setShowForm(true)} variant="outline" className="gap-2"><Plus className="w-4 h-4" /> New Inspection</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {inspections.map(insp => {
            const inspPhotos = photos.filter(p => p.inspection_id === insp.id);
            return (
              <Card key={insp.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <CardTitle className="text-base">{propName(insp.property_id)}</CardTitle>
                        <Badge className={insp.type === 'move_in' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>
                          {insp.type === 'move_in' ? 'Move-In' : 'Move-Out'}
                        </Badge>
                        <Badge variant="secondary">{insp.status}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Tenant: {tenantName(insp.tenant_id)} · {insp.inspection_date && format(new Date(insp.inspection_date), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setShowReportGenerator(insp)}>
                        <FileText className="w-3.5 h-3.5" /> Report
                      </Button>
                      <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setShowPhotoUpload(insp)}>
                        <Upload className="w-3.5 h-3.5" /> Add Photos
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {inspPhotos.length === 0 ? (
                    <div className="text-center py-6 bg-muted/30 rounded-lg border-2 border-dashed">
                      <Image className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                      <p className="text-xs text-muted-foreground">No photos uploaded yet</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                      {inspPhotos.map(photo => (
                        <div key={photo.id} className="relative group rounded-lg overflow-hidden bg-muted aspect-square">
                          <img src={photo.file_url} alt={photo.description || 'Inspection photo'} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity p-2 flex flex-col justify-end">
                            <p className="text-white text-[10px] font-medium truncate">{photo.room || 'No room'}</p>
                            <p className="text-white/70 text-[10px]">{photo.captured_at && format(new Date(photo.captured_at), 'MMM d, h:mm a')}</p>
                            {photo.gps_lat && (
                              <p className="text-white/60 text-[10px] flex items-center gap-0.5">
                                <MapPin className="w-2.5 h-2.5" />{photo.gps_lat.toFixed(4)}, {photo.gps_lng.toFixed(4)}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {insp.notes && <p className="text-xs text-muted-foreground mt-3">{insp.notes}</p>}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* New Inspection Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Inspection</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Inspection Type</Label>
              <Select value={form.type || ''} onValueChange={v => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="move_in">Move-In Inspection</SelectItem>
                  <SelectItem value="move_out">Move-Out Inspection</SelectItem>
                </SelectContent>
              </Select>
            </div>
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
            <div>
              <Label>Inspection Date</Label>
              <Input type="date" value={form.inspection_date || ''} onChange={e => setForm({ ...form, inspection_date: e.target.value })} />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="General notes..." />
            </div>
            <Button onClick={() => createMutation.mutate(form)} className="w-full" disabled={!form.type || !form.property_id || !form.tenant_id}>
              Create Inspection
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Photo Upload Dialog */}
      <Dialog open={!!showPhotoUpload} onOpenChange={() => setShowPhotoUpload(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Upload Inspection Photo</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">Photos are automatically timestamped with date, time, and GPS location for legal compliance.</p>
            <div>
              <Label>Room / Area</Label>
              <Input value={photoForm.room || ''} onChange={e => setPhotoForm({ ...photoForm, room: e.target.value })} placeholder="e.g. Kitchen, Master Bedroom" />
            </div>
            <div>
              <Label>Description</Label>
              <Input value={photoForm.description || ''} onChange={e => setPhotoForm({ ...photoForm, description: e.target.value })} placeholder="What does this photo show?" />
            </div>
            <div>
              <Label>Photo</Label>
              <Input type="file" accept="image/*" capture="environment" onChange={handlePhotoUpload} disabled={uploading} />
            </div>
            {uploading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                Uploading and tagging metadata...
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Generator Dialog */}
      <InspectionReportGenerator
        inspection={showReportGenerator}
        open={!!showReportGenerator}
        onOpenChange={() => setShowReportGenerator(null)}
      />
    </div>
  );
}