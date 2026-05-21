import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, FileText, Pencil, Trash2, Download, ChevronDown, ChevronUp } from 'lucide-react';
import TemplateEditor from '@/components/templates/TemplateEditor';
import GeneratePDFModal from '@/components/templates/GeneratePDFModal';

const CATEGORY_LABELS = {
  lease_addendum: 'Lease Addendum',
  legal_notice: 'Legal Notice',
  entry_notice: 'Entry Notice',
  general_correspondence: 'General Correspondence',
  other: 'Other',
};

const CATEGORY_COLORS = {
  lease_addendum: 'bg-blue-100 text-blue-700',
  legal_notice: 'bg-red-100 text-red-700',
  entry_notice: 'bg-amber-100 text-amber-700',
  general_correspondence: 'bg-emerald-100 text-emerald-700',
  other: 'bg-gray-100 text-gray-600',
};

const STARTER_TEMPLATES = [
  {
    title: 'Pet Addendum',
    category: 'lease_addendum',
    body: `PET ADDENDUM TO LEASE AGREEMENT

This Pet Addendum ("Addendum") is entered into on {{today_date}} and is incorporated into the Lease Agreement between {{landlord_name}} ("Landlord") and {{tenant_name}} ("Tenant") for the premises located at {{property_address}}, Unit {{unit_number}}.

1. PERMISSION TO KEEP PET
Tenant is hereby authorized to keep the following pet(s) on the premises: [Pet Description, Breed, Name].

2. PET DEPOSIT
Tenant agrees to pay a non-refundable pet fee of $[amount] upon execution of this Addendum.

3. TENANT RESPONSIBILITIES
Tenant agrees to keep the pet under control at all times, clean up after the pet, and ensure the pet does not cause damage to the property.

4. DAMAGE
Tenant shall be responsible for all damages caused by the pet, including but not limited to carpet, flooring, walls, and landscaping.

By signing below, Tenant acknowledges and agrees to these terms.

Landlord Signature: _________________________ Date: __________
Tenant Signature: __________________________ Date: __________`,
    notes: 'Use for tenants requesting to keep a pet on the premises.',
    variables: ['today_date', 'landlord_name', 'tenant_name', 'property_address', 'unit_number'],
  },
  {
    title: '10-Day Demand for Compliance or Possession',
    category: 'legal_notice',
    body: `10-DAY DEMAND FOR COMPLIANCE OR POSSESSION
(C.R.S. § 13-40-104(1)(d))

Date: {{today_date}}

To: {{tenant_name}}
Address: {{property_address}}, Unit {{unit_number}}

YOU ARE HEREBY NOTIFIED that you are in violation of your lease agreement for the premises described above. The violation is as follows:

[Describe violation in detail]

DEMAND IS HEREBY MADE that within TEN (10) days of service of this notice, you either:
  (a) Remedy the violation described above, OR
  (b) Vacate and surrender possession of the above-described premises.

If you fail to comply or vacate within the time allowed, legal proceedings will be commenced against you to recover possession of the premises, plus damages, court costs, and attorney fees.

Served by: {{landlord_name}}
Date: {{today_date}}

Landlord Signature: _________________________`,
    notes: 'Colorado statutory 10-day notice for lease violations.',
    variables: ['today_date', 'tenant_name', 'property_address', 'unit_number', 'landlord_name'],
  },
  {
    title: 'Lease Renewal Offer',
    category: 'general_correspondence',
    body: `LEASE RENEWAL OFFER

Date: {{today_date}}

Dear {{tenant_name}},

Your current lease for the property at {{property_address}}, Unit {{unit_number}}, is set to expire on {{lease_end}}.

We are pleased to offer you a renewal of your lease under the following terms:

  • New Lease Term: [Start Date] to [End Date]
  • Monthly Rent: $[New Rent Amount]
  • Security Deposit: No change / [Amount]

Please respond by [Response Deadline] to indicate your intention to renew.

If you have any questions, please contact us at your earliest convenience.

Sincerely,
{{landlord_name}}`,
    notes: 'Send 60–90 days before lease expiry.',
    variables: ['today_date', 'tenant_name', 'property_address', 'unit_number', 'lease_end', 'landlord_name'],
  },
];

function TemplateCard({ template, onEdit, onDelete, onGenerate }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="font-semibold text-sm truncate">{template.title}</h3>
              <Badge className={`text-[10px] ${CATEGORY_COLORS[template.category] || CATEGORY_COLORS.other}`}>
                {CATEGORY_LABELS[template.category] || template.category}
              </Badge>
            </div>
            {template.notes && <p className="text-xs text-muted-foreground mb-2">{template.notes}</p>}
            {template.variables?.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {template.variables.map(v => (
                  <span key={v} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{`{{${v}}}`}</span>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-1.5 shrink-0">
            <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => onGenerate(template)} title="Generate PDF">
              <Download className="w-3.5 h-3.5" />
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onEdit(template)}>
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => onDelete(template.id)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
        <button
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => setExpanded(e => !e)}
        >
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          {expanded ? 'Hide' : 'Preview'} body
        </button>
        {expanded && (
          <pre className="mt-2 p-3 rounded-md bg-muted/50 text-xs font-mono whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed text-muted-foreground">
            {template.body}
          </pre>
        )}
      </CardContent>
    </Card>
  );
}

export default function DocumentTemplates() {
  const queryClient = useQueryClient();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [generateTarget, setGenerateTarget] = useState(null);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['DocumentTemplate'],
    queryFn: () => base44.entities.DocumentTemplate.list('-created_date'),
  });

  const { data: tenants = [] } = useQuery({
    queryKey: ['Tenant'],
    queryFn: () => base44.entities.Tenant.list(),
  });

  const { data: properties = [] } = useQuery({
    queryKey: ['Property'],
    queryFn: () => base44.entities.Property.list(),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => data.id
      ? base44.entities.DocumentTemplate.update(data.id, data)
      : base44.entities.DocumentTemplate.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['DocumentTemplate'] });
      setEditorOpen(false);
      setEditingTemplate(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.DocumentTemplate.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['DocumentTemplate'] }),
  });

  const seedStarters = async () => {
    for (const t of STARTER_TEMPLATES) {
      await base44.entities.DocumentTemplate.create(t);
    }
    queryClient.invalidateQueries({ queryKey: ['DocumentTemplate'] });
  };

  const handleEdit = (template) => {
    setEditingTemplate(template);
    setEditorOpen(true);
  };

  const handleNew = () => {
    setEditingTemplate(null);
    setEditorOpen(true);
  };

  const grouped = templates.reduce((acc, t) => {
    const cat = t.category || 'other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Document Templates"
        description="Create reusable lease addendums and notice templates with dynamic variables."
      >
        <Button variant="outline" size="sm" onClick={seedStarters} className="gap-1.5">
          <FileText className="w-3.5 h-3.5" /> Load Starter Templates
        </Button>
        <Button size="sm" onClick={handleNew} className="gap-1.5">
          <Plus className="w-3.5 h-3.5" /> New Template
        </Button>
      </PageHeader>

      {/* How it works */}
      <Card className="border-blue-200 bg-blue-50/30">
        <CardContent className="p-4">
          <p className="text-sm font-medium text-blue-800 mb-1">How it works</p>
          <p className="text-xs text-blue-700 leading-relaxed">
            Write template text using <code className="bg-blue-100 px-1 rounded font-mono">{'{{variable_name}}'}</code> placeholders.
            When you click <strong>Generate PDF</strong>, select a tenant to auto-fill fields like name, address, and lease dates — or fill them in manually.
            The finished document opens in a new tab ready to print or save as PDF.
          </p>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : templates.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium mb-1">No templates yet</p>
            <p className="text-sm text-muted-foreground mb-4">Create your first template or load the starter set.</p>
            <div className="flex justify-center gap-2">
              <Button onClick={seedStarters} variant="outline">Load Starter Templates</Button>
              <Button onClick={handleNew}>Create Template</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([cat, items]) => (
            <div key={cat}>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                {CATEGORY_LABELS[cat] || cat} ({items.length})
              </h2>
              <div className="space-y-3">
                {items.map(t => (
                  <TemplateCard
                    key={t.id}
                    template={t}
                    onEdit={handleEdit}
                    onDelete={(id) => deleteMutation.mutate(id)}
                    onGenerate={setGenerateTarget}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Editor Dialog */}
      <Dialog open={editorOpen} onOpenChange={v => { if (!v) { setEditorOpen(false); setEditingTemplate(null); } }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingTemplate?.id ? 'Edit Template' : 'New Document Template'}</DialogTitle>
          </DialogHeader>
          <TemplateEditor
            template={editingTemplate}
            onSave={(data) => saveMutation.mutate(data)}
            onCancel={() => { setEditorOpen(false); setEditingTemplate(null); }}
            isSaving={saveMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      {/* Generate PDF Modal */}
      <GeneratePDFModal
        open={!!generateTarget}
        onClose={() => setGenerateTarget(null)}
        template={generateTarget}
        tenants={tenants}
        properties={properties}
      />
    </div>
  );
}