import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Download, Eye, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { base44 } from '@/api/base44Client';

function resolveBody(body, values) {
  return body.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] || `[${key}]`);
}

function generatePDF(title, resolvedBody) {
  // Build a print-ready HTML document and open in new tab for PDF save
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>${title}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', Georgia, serif; font-size: 12pt; color: #1a1a2e; line-height: 1.7; background: #fff; }
    .page { max-width: 720px; margin: 0 auto; padding: 60px 60px; }
    .header { border-bottom: 2px solid #1a1a2e; padding-bottom: 18px; margin-bottom: 28px; display: flex; justify-content: space-between; align-items: flex-end; }
    .header-left h1 { font-size: 18pt; font-weight: 700; color: #1a1a2e; }
    .header-left p { font-size: 9pt; color: #666; margin-top: 4px; }
    .header-right { text-align: right; font-size: 9pt; color: #666; }
    .body { white-space: pre-wrap; font-size: 11pt; line-height: 1.85; color: #222; }
    .footer { margin-top: 60px; padding-top: 18px; border-top: 1px solid #ccc; font-size: 9pt; color: #888; display: flex; justify-content: space-between; }
    @media print {
      body { -webkit-print-color-adjust: exact; }
      .page { padding: 40px; }
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div class="header-left">
        <h1>${title}</h1>
        <p>LandlordComply — Document Template</p>
      </div>
      <div class="header-right">
        Generated: ${format(new Date(), 'MMMM d, yyyy')}<br/>
        <strong>LandlordComply</strong>
      </div>
    </div>
    <div class="body">${resolvedBody.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
    <div class="footer">
      <span>LandlordComply — for informational purposes only. Not legal advice.</span>
      <span>Page 1</span>
    </div>
  </div>
  <script>window.onload = () => { window.print(); }</script>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
}

function downloadBase64Pdf(base64, filename) {
  const linkSource = `data:application/pdf;base64,${base64}`;
  const downloadLink = document.createElement('a');
  downloadLink.href = linkSource;
  downloadLink.download = filename;
  downloadLink.click();
}

export default function GeneratePDFModal({ open, onClose, template, tenants, properties }) {
  const [values, setValues] = useState({});
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [preview, setPreview] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [useBackend, setUseBackend] = useState(true);

  const autoFill = (tenantId) => {
    setSelectedTenantId(tenantId);
    if (!tenantId) return;
    const tenant = tenants.find(t => t.id === tenantId);
    if (!tenant) return;
    const property = properties.find(p => p.id === tenant.property_id);
    setValues(prev => ({
      ...prev,
      tenant_name: `${tenant.first_name} ${tenant.last_name}`,
      tenant_first_name: tenant.first_name || '',
      tenant_last_name: tenant.last_name || '',
      tenant_email: tenant.email || '',
      tenant_phone: tenant.phone || '',
      property_address: property?.address || '',
      property_city: property?.city || '',
      property_state: property?.state || '',
      property_zip: property?.zip || '',
      property_full_address: property ? 
        `${property.address}${property.city ? ', ' + property.city : ''}${property.state ? ', ' + property.state : ''} ${property.zip || ''}` : '',
      unit_number: tenant.unit_number || '',
      rent_amount: tenant.rent_amount ? `$${tenant.rent_amount.toLocaleString()}` : '',
      security_deposit: tenant?.security_deposit ? `$${tenant.security_deposit.toLocaleString()}` : '',
      lease_start: tenant.lease_start ? format(new Date(tenant.lease_start), 'MMMM d, yyyy') : '',
      lease_end: tenant.lease_end ? format(new Date(tenant.lease_end), 'MMMM d, yyyy') : '',
      today_date: format(new Date(), 'MMMM d, yyyy'),
    }));
  };

  const handleGenerateBackend = async () => {
    if (!template || !selectedTenantId) return;
    
    setIsGenerating(true);
    try {
      const tenant = tenants.find(t => t.id === selectedTenantId);
      const response = await base44.functions.invoke('generateLegalDocument', {
        template_id: template.id,
        tenant_id: selectedTenantId,
        property_id: tenant?.property_id,
        custom_values: values,
      });

      if (response.data.success) {
        downloadBase64Pdf(response.data.pdf_base64, response.data.filename);
        onClose();
      }
    } catch (error) {
      console.error('Error generating document:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateFrontend = () => {
    const resolvedBody = resolveBody(template.body, values);
    generatePDF(template.title, resolvedBody);
    onClose();
  };

  const resolvedBody = template ? resolveBody(template.body, values) : '';
  const unresolvedVars = template ? [...(template.body.matchAll(/\{\{(\w+)\}\}/g))].map(m => m[1]).filter(v => !values[v]) : [];

  if (!template) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Generate PDF — {template.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Auto-fill from tenant */}
          {tenants.length > 0 && (
            <div className="p-3 bg-muted/40 rounded-lg">
              <Label className="mb-1.5 block">Auto-fill from Tenant (pulls all property & lease data)</Label>
              <Select value={selectedTenantId} onValueChange={autoFill}>
                <SelectTrigger><SelectValue placeholder="Select a tenant to pre-fill variables…" /></SelectTrigger>
                <SelectContent>
                  {tenants.filter(t => t.status === 'active').map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.first_name} {t.last_name} — {properties.find(p => p.id === t.property_id)?.address || 'Property'}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Manual variable fields */}
          {template.variables?.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-medium">Additional Variables (override auto-filled values)</p>
              <div className="grid grid-cols-2 gap-3">
                {template.variables.map(v => (
                  <div key={v}>
                    <Label className="font-mono text-xs text-primary">{`{{${v}}}`}</Label>
                    <Input
                      value={values[v] || ''}
                      onChange={e => setValues({ ...values, [v]: e.target.value })}
                      placeholder={`Enter ${v.replace(/_/g, ' ')}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {unresolvedVars.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap p-3 bg-amber-50 rounded-lg border border-amber-200">
              <span className="text-xs text-amber-700 font-medium">Still unfilled:</span>
              {unresolvedVars.map(v => <Badge key={v} className="bg-amber-100 text-amber-700 font-mono text-[10px]">{`{{${v}}}`}</Badge>)}
            </div>
          )}

          {/* Preview toggle */}
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setPreview(p => !p)}>
            <Eye className="w-3.5 h-3.5" /> {preview ? 'Hide' : 'Show'} Preview
          </Button>

          {preview && (
            <div className="rounded-lg border bg-white p-5 max-h-64 overflow-y-auto">
              <p className="text-xs text-muted-foreground mb-2 font-medium">{template.title}</p>
              <pre className="text-sm whitespace-pre-wrap leading-relaxed text-foreground font-sans">{resolvedBody}</pre>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button 
              className="gap-1.5" 
              onClick={selectedTenantId ? handleGenerateBackend : handleGenerateFrontend}
              disabled={isGenerating}
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {isGenerating ? 'Generating...' : 'Download / Print PDF'}
            </Button>
            <Button variant="outline" onClick={onClose}>Close</Button>
          </div>

          {selectedTenantId && (
            <p className="text-xs text-muted-foreground">
              ✓ Will auto-generate using tenant & property data from your records
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}