import React from 'react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { buildPDFHtml, openPrintWindow } from './NoticePDFTemplate';

const ENTRY_REASONS = {
  general_maintenance: { label: 'General Maintenance',              minHours: 24 },
  inspection:          { label: 'Inspection',                       minHours: 24 },
  bedbug_inspection:   { label: 'Bedbug / Pest Inspection',         minHours: 48 },
  emergency:           { label: 'Emergency',                        minHours: 0  },
  showing:             { label: 'Showing to Prospective Tenants',   minHours: 24 },
  other:               { label: 'Other',                            minHours: 24 },
};

function buildHtml(entry, tenant, property) {
  const reasonConfig = ENTRY_REASONS[entry.reason] || ENTRY_REASONS.other;
  const today = format(new Date(entry.notice_sent_at || new Date()), 'MMMM d, yyyy h:mm a');
  const entryDateStr = entry.entry_date ? format(new Date(entry.entry_date), 'MMMM d, yyyy') : '[DATE]';
  const entryTimeStr = entry.entry_time || '[TIME]';
  const tenantFullName = tenant ? `${tenant.first_name} ${tenant.last_name}` : '[TENANT NAME]';
  const address = property
    ? `${property.address}${tenant?.unit_number ? `, Unit ${tenant.unit_number}` : ''}, ${property.city || ''}, CO ${property.zip || ''}`
    : '[PROPERTY ADDRESS]';

  const isCompliant = entry.is_compliant !== false;

  const headerRows = [
    ['Date &amp; Time of Notice', today],
    ['To (Tenant)', tenantFullName],
    ['Premises Address', address],
    ['Reason for Entry', reasonConfig.label],
    ['Planned Entry Date', `<strong>${entryDateStr}</strong>`],
    ['Planned Entry Time', `<strong>${entryTimeStr}</strong>`],
    ['Advance Notice Required', `${entry.minimum_hours_required || reasonConfig.minHours} hours`],
    ['Compliance Status', isCompliant
      ? `<span style="color:#065f46;font-weight:bold;">✓ COMPLIANT — Sufficient advance notice provided</span>`
      : `<span style="color:#991b1b;font-weight:bold;">⚠ NON-COMPLIANT — Insufficient advance notice</span>`],
  ];

  const bodyHtml = `
    <p>Dear ${tenantFullName},</p>
    <p>This constitutes formal written notice that your landlord, or an authorized agent, will be entering the above-referenced premises for the following reason:</p>
    <blockquote>${reasonConfig.label}${entry.notes ? `<br/><br/>${entry.notes}` : ''}</blockquote>
    <p>
      <strong>Date of Entry:</strong> ${entryDateStr}<br/>
      <strong>Time of Entry:</strong> ${entryTimeStr}<br/>
      <strong>Advance Notice Provided:</strong> Approximately ${entry.minimum_hours_required || reasonConfig.minHours}+ hours
    </p>
    ${reasonConfig.minHours > 0
      ? `<p>Colorado law (C.R.S. § 38-12-1028) generally requires a minimum of <strong>${reasonConfig.minHours} hours</strong> advance written notice before a landlord may enter a rental unit for ${reasonConfig.label.toLowerCase()}, except in cases of emergency.</p>`
      : `<p>Because this entry is due to an <strong>emergency</strong>, advance notice may not be required under C.R.S. § 38-12-1028. The landlord will endeavor to notify the tenant as soon as practicable.</p>`
    }
    <p>Entry will be made during normal business hours unless otherwise agreed. If you have questions or need to reschedule, please contact your landlord promptly.</p>
  `;

  const footerNote = `This notice was sent on ${today}. Retain a copy for your records. Statutory reference: C.R.S. § 38-12-1028 (Colorado Residential Tenancies — Right to Entry).`;

  return buildPDFHtml({
    title: `Notice of Landlord Entry — ${reasonConfig.label}`,
    statute: 'C.R.S. § 38-12-1028',
    headerRows,
    bodyHtml,
    footerNote,
    today,
    deadline: null,
  });
}

export default function EntryNoticePDF({ entry, tenant, property }) {
  const handlePrint = () => {
    const html = buildHtml(entry, tenant, property);
    const reasonConfig = ENTRY_REASONS[entry.reason] || ENTRY_REASONS.other;
    openPrintWindow(html, `Entry Notice - ${reasonConfig.label} - ${tenant?.last_name || 'Notice'}`);
  };

  return (
    <Button size="sm" variant="outline" className="gap-1.5" onClick={handlePrint}>
      <Printer className="w-3.5 h-3.5" /> Print / PDF
    </Button>
  );
}