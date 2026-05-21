import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Plus, Info } from 'lucide-react';

const CATEGORY_LABELS = {
  lease_addendum: 'Lease Addendum',
  legal_notice: 'Legal Notice',
  entry_notice: 'Entry Notice',
  general_correspondence: 'General Correspondence',
  other: 'Other',
};

const COMMON_VARIABLES = [
  'tenant_name', 'tenant_email', 'property_address', 'unit_number',
  'landlord_name', 'lease_start', 'lease_end', 'rent_amount',
  'due_date', 'today_date', 'notice_deadline', 'property_city',
];

export default function TemplateEditor({ template, onSave, onCancel, isSaving }) {
  const [form, setForm] = useState({
    title: '',
    category: 'lease_addendum',
    body: '',
    notes: '',
    variables: [],
    ...template,
  });

  // Auto-detect variables from body
  useEffect(() => {
    const found = [...(form.body.matchAll(/\{\{(\w+)\}\}/g))].map(m => m[1]);
    const unique = [...new Set(found)];
    setForm(prev => ({ ...prev, variables: unique }));
  }, [form.body]);

  const insertVariable = (varName) => {
    setForm(prev => ({ ...prev, body: prev.body + `{{${varName}}}` }));
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 sm:col-span-1">
          <Label>Template Title *</Label>
          <Input
            placeholder="e.g. Pet Addendum, 10-Day Demand Notice"
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <Label>Category</Label>
          <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                <SelectItem key={val} value={val}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Quick-insert variable chips */}
      <div>
        <Label className="flex items-center gap-1.5 mb-1.5">
          <Info className="w-3.5 h-3.5 text-muted-foreground" />
          Insert Variable (click to add at cursor end)
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_VARIABLES.map(v => (
            <button
              key={v}
              onClick={() => insertVariable(v)}
              className="text-xs px-2 py-1 rounded-md border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 text-primary font-mono transition-colors"
            >
              {`{{${v}}}`}
            </button>
          ))}
        </div>
      </div>

      {/* Body editor */}
      <div>
        <Label>Document Body *</Label>
        <p className="text-xs text-muted-foreground mb-1.5">Use {'{{variable_name}}'} for dynamic fields. They'll be filled in when generating a PDF.</p>
        <textarea
          className="w-full min-h-[280px] rounded-md border border-input bg-background px-3 py-2 text-sm font-mono leading-relaxed focus:outline-none focus:ring-1 focus:ring-ring resize-y"
          placeholder={"This Lease Addendum is entered into on {{today_date}} between {{landlord_name}} (\"Landlord\") and {{tenant_name}} (\"Tenant\") for the property located at {{property_address}}, Unit {{unit_number}}.\n\n..."}
          value={form.body}
          onChange={e => setForm({ ...form, body: e.target.value })}
        />
      </div>

      {/* Detected variables */}
      {form.variables.length > 0 && (
        <div>
          <Label>Detected Variables</Label>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {form.variables.map(v => (
              <Badge key={v} variant="secondary" className="font-mono text-xs">{`{{${v}}}`}</Badge>
            ))}
          </div>
        </div>
      )}

      <div>
        <Label>Internal Notes (optional)</Label>
        <Input
          placeholder="e.g. Use for tenants with pets"
          value={form.notes}
          onChange={e => setForm({ ...form, notes: e.target.value })}
        />
      </div>

      <div className="flex gap-2 pt-2">
        <Button onClick={() => onSave(form)} disabled={!form.title || !form.body || isSaving}>
          {isSaving ? 'Saving...' : template?.id ? 'Update Template' : 'Save Template'}
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}