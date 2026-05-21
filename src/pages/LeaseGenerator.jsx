import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { FileText, Download, Loader2, MapPin, DollarSign, Calendar, Users, Home, AlertCircle, CheckCircle2, PenTool, Signature } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import PageHeader from '@/components/shared/PageHeader';
import SignatureModal from '@/components/documents/SignatureModal';
import { format } from 'date-fns';
import { STATE_LAWS, US_STATES } from '@/lib/stateLaws';

export default function LeaseGenerator() {
  const [selectedState, setSelectedState] = useState('CO');
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [customTerms, setCustomTerms] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedLease, setGeneratedLease] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [documentRecord, setDocumentRecord] = useState(null);
  const queryClient = useQueryClient();

  const { data: tenants = [] } = useQuery({
    queryKey: ['Tenant'],
    queryFn: () => base44.entities.Tenant.list(),
  });

  const { data: properties = [] } = useQuery({
    queryKey: ['Property'],
    queryFn: () => base44.entities.Property.list(),
  });

  const stateLaws = STATE_LAWS[selectedState] || STATE_LAWS['CO'];

  const generateLeaseMutation = useMutation({
    mutationFn: async (data) => {
      const response = await base44.functions.invoke('generateStateCompliantLease', {
        state_code: data.state_code,
        tenant_id: data.tenant_id,
        property_id: data.property_id,
        custom_terms: data.custom_terms,
      });
      return response.data;
    },
  });

  const createDocumentMutation = useMutation({
    mutationFn: async (leaseData) => {
      const docData = {
        title: `Lease Agreement - ${selectedTenant ? `${selectedTenant.first_name} ${selectedTenant.last_name}` : selectedProperty?.name}`,
        document_type: 'lease',
        property_id: selectedPropertyId,
        tenant_id: selectedTenantId || null,
        pdf_base64: leaseData.pdf_base64,
        status: 'pending_signature',
        metadata: {
          lease_generated_at: new Date().toISOString()
        }
      };
      const result = await base44.entities.Document.create(docData);
      return result;
    },
  });

  const signDocumentMutation = useMutation({
    mutationFn: async ({ documentId, signatureData }) => {
      const doc = await base44.entities.Document.get(documentId);
      const updated = await base44.entities.Document.update(documentId, {
        tenant_signed: true,
        tenant_signature_data: signatureData,
        status: doc.landlord_signed ? 'signed' : 'pending_signature',
        fully_signed_at: doc.landlord_signed ? new Date().toISOString() : null
      });
      return updated;
    },
  });

  const handleGenerate = async () => {
    if (!selectedPropertyId) {
      alert('Please select a property');
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generateLeaseMutation.mutateAsync({
        state_code: selectedState,
        tenant_id: selectedTenantId,
        property_id: selectedPropertyId,
        custom_terms: customTerms,
      });

      if (result.success) {
        setGeneratedLease(result);
        // Create document record
        const doc = await createDocumentMutation.mutateAsync(result);
        setDocumentRecord(doc);
        setShowPreview(true);
      }
    } catch (error) {
      console.error('Error generating lease:', error);
      alert('Failed to generate lease. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSignDocument = async (signatureData) => {
    try {
      await signDocumentMutation.mutateAsync({
        documentId: documentRecord.id,
        signatureData
      });
      queryClient.invalidateQueries({ queryKey: ['Document'] });
      setShowSignatureModal(false);
      alert('Document signed successfully!');
    } catch (error) {
      console.error('Error signing document:', error);
      alert('Failed to sign document. Please try again.');
    }
  };

  const handleDownload = () => {
    if (!generatedLease?.pdf_base64) return;
    
    const linkSource = `data:application/pdf;base64,${generatedLease.pdf_base64}`;
    const downloadLink = document.createElement('a');
    downloadLink.href = linkSource;
    downloadLink.download = generatedLease.filename || 'lease-agreement.pdf';
    downloadLink.click();
  };

  const selectedTenant = tenants.find(t => t.id === selectedTenantId);
  const selectedProperty = properties.find(p => p.id === selectedPropertyId);

  return (
    <div className="space-y-6 max-w-6xl">
      <PageHeader
        title="AI Lease Generator"
        description="Generate state-compliant residential lease agreements using AI with your state's legal requirements"
      />

      {/* State Selection & Legal Info */}
      <Card className="border-blue-200 bg-blue-50/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-600" />
            Select State Jurisdiction
          </CardTitle>
          <CardDescription>
            The AI will incorporate {stateLaws.name}'s specific landlord-tenant laws into your lease
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Select value={selectedState} onValueChange={setSelectedState}>
            <SelectTrigger>
              <SelectValue placeholder="Select state" />
            </SelectTrigger>
            <SelectContent>
              {US_STATES.map(state => (
                <SelectItem key={state.code} value={state.code}>
                  {state.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="bg-white rounded-lg p-3 border">
              <div className="flex items-center gap-2 mb-1">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span className="font-semibold">Security Deposit Return</span>
              </div>
              <p className="text-muted-foreground">{stateLaws.securityDepositReturnDays} days after move-out</p>
            </div>
            <div className="bg-white rounded-lg p-3 border">
              <div className="flex items-center gap-2 mb-1">
                <Home className="w-3.5 h-3.5 text-blue-600" />
                <span className="font-semibold">Entry Notice Required</span>
              </div>
              <p className="text-muted-foreground">
                {typeof stateLaws.entryNoticeHours === 'number' 
                  ? `${stateLaws.entryNoticeHours} hours` 
                  : stateLaws.entryNoticeHours}
              </p>
            </div>
            <div className="bg-white rounded-lg p-3 border">
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle className="w-3.5 h-3.5 text-blue-600" />
                <span className="font-semibold">No-Fault Eviction Notice</span>
              </div>
              <p className="text-muted-foreground">{stateLaws.noFaultNoticeDays} days required</p>
            </div>
          </div>

          {stateLaws.notes && (
            <Alert className="bg-blue-100/50 border-blue-300">
              <AlertDescription className="text-xs text-blue-800">
                <strong>Legal Notes:</strong> {stateLaws.notes}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Property & Tenant Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Home className="w-5 h-5" />
              Select Property
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedPropertyId} onValueChange={setSelectedPropertyId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a property" />
              </SelectTrigger>
              <SelectContent>
                {properties.map(p => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} — {p.address}, {p.city}, {p.state}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedProperty && (
              <div className="mt-3 text-xs space-y-1 text-muted-foreground">
                <p>Type: {selectedProperty.property_type?.replace('_', ' ')}</p>
                <p>Units: {selectedProperty.unit_count}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Select Tenant (Optional)
            </CardTitle>
            <CardDescription>Auto-fill tenant information or leave blank for template</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedTenantId} onValueChange={setSelectedTenantId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a tenant (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={null}>No tenant (template only)</SelectItem>
                {tenants.filter(t => t.status === 'active').map(t => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.first_name} {t.last_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedTenant && (
              <div className="mt-3 text-xs space-y-1 text-muted-foreground">
                <p>Email: {selectedTenant.email}</p>
                <p>Rent: ${selectedTenant.rent_amount?.toLocaleString()}/month</p>
                <p>Deposit: ${selectedTenant.security_deposit?.toLocaleString()}</p>
                <p>Lease: {selectedTenant.lease_start ? format(new Date(selectedTenant.lease_start), 'MMM d, yyyy') : 'N/A'} - {selectedTenant.lease_end ? format(new Date(selectedTenant.lease_end), 'MMM d, yyyy') : 'N/A'}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Custom Terms */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Custom Lease Terms (Optional)
          </CardTitle>
          <CardDescription>
            Add specific terms, rules, or clauses you want included in the lease
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={customTerms}
            onChange={(e) => setCustomTerms(e.target.value)}
            placeholder="e.g., No smoking anywhere on the property. Tenant is responsible for lawn maintenance. Pet deposit of $500 required. Utilities included: water and trash."
            className="min-h-[120px]"
          />
        </CardContent>
      </Card>

      {/* Generate Button */}
      <div className="flex justify-end">
        <Button 
          onClick={handleGenerate} 
          disabled={isGenerating || !selectedPropertyId}
          className="gap-2"
          size="lg"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating Lease...
            </>
          ) : (
            <>
              <FileText className="w-4 h-4" />
              Generate State-Compliant Lease
            </>
          )}
        </Button>
      </div>

      {/* Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Lease Agreement Preview</span>
              <Badge className="bg-blue-100 text-blue-700">{stateLaws.name}</Badge>
            </DialogTitle>
          </DialogHeader>

          {generatedLease && (
            <div className="space-y-4">
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <AlertDescription className="text-sm text-green-800">
                  This lease incorporates {stateLaws.name} landlord-tenant law requirements
                </AlertDescription>
              </Alert>

              <div className="bg-muted/50 rounded-lg p-4 max-h-96 overflow-y-auto">
                <pre className="text-sm whitespace-pre-wrap font-sans leading-relaxed">
                  {generatedLease.lease_text}
                </pre>
              </div>

              <div className="flex gap-2 pt-4 border-t">
                <Button onClick={handleDownload} className="gap-2">
                  <Download className="w-4 h-4" />
                  Download PDF
                </Button>
                {documentRecord && documentRecord.status !== 'signed' && (
                  <Button 
                    onClick={() => setShowSignatureModal(true)} 
                    className="gap-2 bg-emerald-600 hover:bg-emerald-700"
                  >
                    <PenTool className="w-4 h-4" />
                    Sign Document
                  </Button>
                )}
                {documentRecord?.status === 'signed' && (
                  <Badge className="bg-green-100 text-green-700 px-3 py-1">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Signed
                  </Badge>
                )}
                <Button variant="outline" onClick={() => setShowPreview(false)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Signature Modal */}
      <SignatureModal
        open={showSignatureModal}
        onOpenChange={setShowSignatureModal}
        onSign={handleSignDocument}
        tenantName={selectedTenant ? `${selectedTenant.first_name} ${selectedTenant.last_name}` : ''}
        documentTitle={documentRecord?.title}
      />
    </div>
  );
}