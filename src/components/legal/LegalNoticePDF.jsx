import React from 'react';
import { Printer, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format, addDays } from 'date-fns';
import { buildPDFHtml, openPrintWindow } from './NoticePDFTemplate';

const NOTICE_TYPES = {
  '10_day_demand':           { label: '10-Day Demand for Compliance or Possession', days: 10, statute: 'C.R.S. § 13-40-104(1)(d)' },
  '5_day_demand':            { label: '5-Day Demand for Compliance or Possession',  days: 5,  statute: 'C.R.S. § 13-40-104(1)(d), HB24-1098' },
  '3_day_quit':              { label: '3-Day Notice to Quit',                        days: 3,  statute: 'C.R.S. § 13-40-107.5' },
  '90_day_no_fault':         { label: '90-Day No-Fault Notice to Vacate',            days: 90, statute: 'C.R.S. § 13-40-107.5(5), HB24-1098' },
  '90_day_nonrenewal_strikes':{ label: '90-Day Non-Renewal Notice (Three Strikes)',  days: 90, statute: 'C.R.S. § 13-40-107.5(1)(b), HB24-1098' },
};

const NO_FAULT_REASONS = {
  selling:          'The landlord intends to sell the property.',
  major_renovation: 'The landlord intends to undertake substantial renovation or remodeling requiring the unit to be vacated.',
  owner_move_in:    'The landlord, or a qualifying family member, intends to occupy the unit as a primary residence.',
  other:            'Other qualified no-fault reason as defined under HB24-1098.',
};

function buildBody(notice, config, deadlineDate) {
  if (notice.notice_type === '10_day_demand' || notice.notice_type === '5_day_demand') {
    return `
      <p>You are hereby notified that you are in violation of your lease agreement for the above-referenced premises. Specifically:</p>
      <blockquote>${notice.reason || '[DESCRIBE VIOLATION OR UNPAID RENT]'}</blockquote>
      <p>You are required to either <strong>cure the violation</strong> or <strong>vacate and surrender possession</strong> of the premises within <strong>${config.days} days</strong> of receipt of this notice, on or before <strong>${deadlineDate}</strong>.</p>
      <p>If you fail to comply with this notice within the stated period, legal proceedings will be initiated to recover possession of the premises, as well as any unpaid rent and damages, pursuant to <em>${config.statute}</em>.</p>
      <p>You have the right to cure the violation described above. If you cure the violation within the ${config.days}-day period, this notice will be void.</p>`;
  }
  if (notice.notice_type === '3_day_quit') {
    return `
      <p>You are hereby notified that due to the following <strong>substantial lease violation</strong>, you are required to <strong>vacate and surrender possession</strong> of the above premises within <strong>3 days</strong> of receipt of this notice, on or before <strong>${deadlineDate}</strong>:</p>
      <blockquote>${notice.reason || '[DESCRIBE SUBSTANTIAL VIOLATION]'}</blockquote>
      <p><strong>This notice does not provide a right to cure.</strong> Failure to vacate within the stated period will result in legal eviction proceedings pursuant to <em>${config.statute}</em>.</p>`;
  }
  if (notice.notice_type === '90_day_no_fault') {
    return `
      <p>You are hereby notified that your tenancy at the above-referenced premises will terminate in <strong>90 days</strong>, on or before <strong>${deadlineDate}</strong>.</p>
      <p><strong>Reason for Termination:</strong> ${NO_FAULT_REASONS[notice.no_fault_reason] || notice.reason || '[STATE REASON]'}</p>
      <p>This is a no-fault termination of tenancy as permitted under <em>${config.statute}</em>. You are required to vacate and surrender possession of the premises no later than <strong>${deadlineDate}</strong>.</p>
      <p>You may be entitled to relocation assistance under applicable Colorado law. Please contact your landlord if you have questions regarding your rights under HB24-1098.</p>`;
  }
  if (notice.notice_type === '90_day_nonrenewal_strikes') {
    return `
      <p>You are hereby notified that your lease will <strong>not be renewed</strong> and your tenancy at the above-referenced premises will terminate in <strong>90 days</strong>, on or before <strong>${deadlineDate}</strong>.</p>
      <p><strong>Reason:</strong> Pursuant to Colorado HB24-1098, rent has been paid 10 or more days late on <strong>three (3) or more separate occasions</strong> during the current lease term, constituting grounds for non-renewal.</p>
      <p>You are required to vacate and surrender possession of the premises no later than <strong>${deadlineDate}</strong>, pursuant to <em>${config.statute}</em>.</p>`;
  }
  return `<p>${notice.reason || ''}</p>`;
}

function buildHtml(notice, tenant, property) {
  const config = NOTICE_TYPES[notice.notice_type] || { label: notice.notice_type, days: 10, statute: '' };
  const deadlineDate = notice.deadline_date
    ? format(new Date(notice.deadline_date), 'MMMM d, yyyy')
    : format(addDays(new Date(), config.days || 10), 'MMMM d, yyyy');
  const today = format(new Date(notice.generated_at || new Date()), 'MMMM d, yyyy');
  const tenantFullName = tenant ? `${tenant.first_name} ${tenant.last_name}` : '[TENANT NAME]';
  const address = property
    ? `${property.address}${tenant?.unit_number ? `, Unit ${tenant.unit_number}` : ''}, ${property.city || ''}, CO ${property.zip || ''}`
    : '[PROPERTY ADDRESS]';

  const headerRows = [
    ['Date of Notice', today],
    ['To (Tenant)', tenantFullName],
    ['Premises Address', address],
    ['Unit Number', tenant?.unit_number || 'N/A'],
    ['Compliance Deadline', `<strong>${deadlineDate}</strong>`],
    ['Served Method', notice.served_method ? notice.served_method.replace(/_/g, ' ') : 'See Certificate of Service below'],
    ['Notice Status', notice.status ? notice.status.charAt(0).toUpperCase() + notice.status.slice(1) : 'Generated'],
  ];

  const bodyHtml = buildBody(notice, config, deadlineDate);
  const footerNote = `Retain a copy of this notice and the completed Certificate of Service for your records. Compliance deadlines are calculated from the date of service, not the date printed above.`;

  return buildPDFHtml({
    title: config.label,
    statute: config.statute,
    headerRows,
    bodyHtml,
    footerNote,
    today,
    deadline: deadlineDate,
  });
}

export default function LegalNoticePDF({ notice, tenant, property }) {
  const handlePrint = () => {
    const html = buildHtml(notice, tenant, property);
    const config = NOTICE_TYPES[notice.notice_type] || { label: notice.notice_type };
    openPrintWindow(html, `${config.label} - ${tenant?.last_name || 'Notice'}`);
  };

  return (
    <Button size="sm" variant="outline" className="gap-1.5" onClick={handlePrint}>
      <Printer className="w-3.5 h-3.5" /> Print / PDF
    </Button>
  );
}