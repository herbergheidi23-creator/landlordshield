import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FileText, Download, PenTool, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import SignatureModal from '@/components/documents/SignatureModal';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export default function InspectionReportGenerator({ inspection, open, onOpenChange }) {
  const [showLandlordSign, setShowLandlordSign] = useState(false);
  const [showTenantSign, setShowTenantSign] = useState(false);
  const [generating, setGenerating] = useState(false);
  const queryClient = useQueryClient();

  const updateInspection = useMutation({
    mutationFn: async ({ id, data }) => {
      return await base44.entities.Inspection.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Inspection'] });
    }
  });

  const handleSignLandlord = async (signatureData) => {
    try {
      await updateInspection.mutateAsync({
        id: inspection.id,
        data: {
          landlord_signed: true,
          landlord_signature_data: signatureData
        }
      });
      toast.success('Inspection signed successfully');
      setShowLandlordSign(false);
    } catch (error) {
      toast.error('Failed to sign inspection');
      console.error(error);
    }
  };

  const handleSignTenant = async (signatureData) => {
    try {
      await updateInspection.mutateAsync({
        id: inspection.id,
        data: {
          tenant_signed: true,
          tenant_signature_data: signatureData
        }
      });
      toast.success('Inspection signed successfully');
      setShowTenantSign(false);
    } catch (error) {
      toast.error('Failed to sign inspection');
      console.error(error);
    }
  };

  const handleGeneratePDF = async () => {
    try {
      setGenerating(true);
      
      const response = await base44.functions.invoke('generateInspectionReport', {
        inspection_id: inspection.id
      });

      // Create download link
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `inspection_report_${inspection.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Inspection report downloaded successfully');
    } catch (error) {
      toast.error('Failed to generate report: ' + error.message);
      console.error(error);
    } finally {
      setGenerating(false);
    }
  };

  if (!inspection) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Generate Inspection Report
            </DialogTitle>
            <DialogDescription>
              Create a comprehensive PDF report with photos, metadata, and digital signatures
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Inspection Summary */}
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <h4 className="font-semibold text-slate-900 mb-3">Inspection Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Type:</span>
                  <span className="font-medium">
                    {inspection.type === 'move_in' ? 'Move-In' : 'Move-Out'} Inspection
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Date:</span>
                  <span className="font-medium">
                    {inspection.inspection_date 
                      ? new Date(inspection.inspection_date).toLocaleDateString()
                      : 'Not specified'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Status:</span>
                  <span className="font-medium capitalize">{inspection.status}</span>
                </div>
              </div>
            </div>

            {/* Signatures Status */}
            <div className="space-y-3">
              <h4 className="font-semibold text-slate-900">Digital Signatures</h4>
              
              {/* Landlord Signature */}
              <div className="flex items-center justify-between p-3 border rounded-lg bg-white">
                <div className="flex items-center gap-3">
                  {inspection.landlord_signed ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-amber-600" />
                  )}
                  <div>
                    <p className="font-medium text-sm">Landlord Signature</p>
                    {inspection.landlord_signed && inspection.landlord_signature_data && (
                      <p className="text-xs text-slate-500">
                        Signed by {inspection.landlord_signature_data.full_name}
                        {inspection.landlord_signature_data.signed_at && 
                          ` on ${new Date(inspection.landlord_signature_data.signed_at).toLocaleDateString()}`
                        }
                      </p>
                    )}
                  </div>
                </div>
                {!inspection.landlord_signed && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowLandlordSign(true)}
                    className="gap-1"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    Sign
                  </Button>
                )}
              </div>

              {/* Tenant Signature */}
              <div className="flex items-center justify-between p-3 border rounded-lg bg-white">
                <div className="flex items-center gap-3">
                  {inspection.tenant_signed ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-amber-600" />
                  )}
                  <div>
                    <p className="font-medium text-sm">Tenant Signature</p>
                    {inspection.tenant_signed && inspection.tenant_signature_data && (
                      <p className="text-xs text-slate-500">
                        Signed by {inspection.tenant_signature_data.full_name}
                        {inspection.tenant_signature_data.signed_at && 
                          ` on ${new Date(inspection.tenant_signature_data.signed_at).toLocaleDateString()}`
                        }
                      </p>
                    )}
                  </div>
                </div>
                {!inspection.tenant_signed && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowTenantSign(true)}
                    className="gap-1"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    Sign
                  </Button>
                )}
              </div>
            </div>

            {/* Legal Notice */}
            <Alert className="bg-blue-50 border-blue-200">
              <AlertDescription className="text-sm text-blue-800">
                <strong>Legal Evidence:</strong> This inspection report serves as formal legal evidence 
                of property condition. All photos include timestamps and GPS coordinates. 
                Digital signatures are legally binding and include signer information and IP addresses.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter className="pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button
              onClick={handleGeneratePDF}
              disabled={generating}
              className="gap-2"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              {generating ? 'Generating...' : 'Download PDF Report'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Landlord Signature Modal */}
      <SignatureModal
        open={showLandlordSign}
        onOpenChange={setShowLandlordSign}
        onSign={handleSignLandlord}
        documentTitle={`Inspection Report - ${inspection.type === 'move_in' ? 'Move-In' : 'Move-Out'}`}
      />

      {/* Tenant Signature Modal */}
      <SignatureModal
        open={showTenantSign}
        onOpenChange={setShowTenantSign}
        onSign={handleSignTenant}
        documentTitle={`Inspection Report - ${inspection.type === 'move_in' ? 'Move-In' : 'Move-Out'}`}
      />
    </>
  );
}