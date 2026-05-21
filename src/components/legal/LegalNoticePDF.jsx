import React from 'react';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format, addDays } from 'date-fns';

const NOTICE_TYPES = {
  '10_day_demand': { label: '10-Day Demand for Compliance or Possession', days: 10, statute: 'C.R.S. § 13-40-104(1)(d)' },
  '5_day_demand': { label: '5-Day Demand for Compliance or Possession', days: 5, statute: 'C.R.S. § 13-40-104(1)(d), HB24-1098' },
  '3_day_quit': { label: '3-Day Notice to Quit', days: 3, statute: 'C.R.S. § 13-40-107.5' },
  '90_day_no_fault': { label: '90-Day No-Fault Notice to Vacate', days: 90, statute: 'C.R.S. § 13-40-107.5(5), HB24-1098' },
  '90_day_nonrenewal_strikes': { label: '90-Day Non-Renewal Notice (Three Strikes)', days: 90, statute: 'C.R.S. § 13-40-107.5(1)(b), HB24-1098' },
};

const NO_FAULT_REASONS = {
  selling: 'The landlord intends to sell the property.',
  major_renovation: 'The landlord intends to undertake substantial renovation or remodeling requiring the unit to be vacated.',
  owner_move_in: 'The landlord, or a qualifying family member, intends to occupy the unit as a primary residence.',
  other: 'Other qualified no-fault reason as defined under HB24-1098.',
};

function buildNoticeBody(notice, tenant, property) {
  const config = NOTICE_TYPES[notice.notice_type] || {};
  const deadlineDate = notice.deadline_date
    ? format(new Date(notice.deadline_date), 'MMMM d, yyyy')
    : format(addDays(new Date(), config.days || 10), 'MMMM d, yyyy');
  const todayStr = format(new Date(notice.generated_at || new Date()), 'MMMM d, yyyy');
  const tenantFullName = tenant ? `${tenant.first_name} ${tenant.last_name}` : '[TENANT NAME]';
  const address = property
    ? `${property.address}${tenant?.unit_number ? `, Unit ${tenant.unit_number}` : ''}, ${property.city}, CO ${property.zip || ''}`
    : '[PROPERTY ADDRESS]';

  let body = '';

  if (notice.notice_type === '10_day_demand' || notice.notice_type === '5_day_demand') {
    body = `
      <p>You are hereby notified that you are in violation of your lease agreement for the above-referenced premises. Specifically:</p>
      <blockquote>${notice.reason || '[DESCRIBE VIOLATION OR UNPAID RENT]'}</blockquote>
      <p>You are required to either <strong>cure the violation</strong> or <strong>vacate and surrender possession</strong> of the premises within <strong>${config.days} days</strong> of receipt of this notice, on or before <strong>${deadlineDate}</strong>.</p>
      <p>If you fail to comply with this notice within the stated period, legal proceedings will be initiated to recover possession of the premises, as well as any unpaid rent and damages, pursuant to <em>${config.statute}</em>.</p>
    `;
  } else if (notice.notice_type === '3_day_quit') {
    body = `
      <p>You are hereby notified that due to the following substantial lease violation, you are required to <strong>vacate and surrender possession</strong> of the above premises within <strong>3 days</strong> of receipt of this notice, on or before <strong>${deadlineDate}</strong>:</p>
      <blockquote>${notice.reason || '[DESCRIBE SUBSTANTIAL VIOLATION]'}</blockquote>
      <p>This notice does not provide a right to cure. Failure to vacate within the stated period will result in legal eviction proceedings pursuant to <em>${config.statute}</em>.</p>
    `;
  } else if (notice.notice_type === '90_day_no_fault') {
    body = `
      <p>You are hereby notified that your tenancy at the above-referenced premises will terminate in <strong>90 days</strong>, on or before <strong>${deadlineDate}</strong>.</p>
      <p><strong>Reason for Termination:</strong> ${NO_FAULT_REASONS[notice.no_fault_reason] || notice.reason || '[STATE REASON]'}</p>
      <p>This is a no-fault termination of tenancy as permitted under <em>${config.statute}</em>. You are required to vacate and surrender possession of the premises no later than <strong>${deadlineDate}</strong>.</p>
      <p>You may be entitled to relocation assistance under applicable Colorado law. Please contact the landlord if you have questions regarding your rights.</p>
    `;
  } else if (notice.notice_type === '90_day_nonrenewal_strikes') {
    body = `
      <p>You are hereby notified that your lease will <strong>not be renewed</strong> and your tenancy at the above-referenced premises will terminate in <strong>90 days</strong>, on or before <strong>${deadlineDate}</strong>.</p>
      <p><strong>Reason:</strong> Pursuant to Colorado HB24-1098, rent has been paid 10 or more days late on three (3) or more separate occasions during the current lease term, constituting grounds for non-renewal.</p>
      <p>You are required to vacate and surrender possession of the premises no later than <strong>${deadlineDate}</strong>, pursuant to <em>${config.statute}</em>.</p>
    `;
  }

  return { body, deadlineDate, todayStr, tenantFullName, address, config };
}

export default function LegalNoticePDF({ notice, tenant, property }) {
  const handlePrint = () => {
    const { body, deadlineDate, todayStr, tenantFullName, address, config } = buildNoticeBody(notice, tenant, property);

    const landlordName = '[LANDLORD NAME]';
    const landlordAddress = '[LANDLORD ADDRESS]';

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>${config.label}</title>
  <style>
    @page { margin: 1in; }
    body { font-family: 'Times New Roman', Times, serif; font-size: 12pt; color: #000; line-height: 1.6; }
    h1 { font-size: 14pt; text-align: center; text-transform: uppercase; letter-spacing: 1px; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 20px; }
    .header-block { margin-bottom: 24px; }
    .header-block p { margin: 2px 0; font-size: 11pt; }
    .label { font-weight: bold; text-decoration: underline; }
    .section { margin-bottom: 16px; }
    blockquote { border-left: 3px solid #555; margin: 12px 24px; padding: 6px 12px; font-style: italic; background: #f9f9f9; }
    .signature-block { margin-top: 48px; }
    .sig-line { border-top: 1px solid #000; width: 280px; display: inline-block; margin-right: 40px; }
    .footer { margin-top: 40px; font-size: 9pt; color: #555; border-top: 1px solid #ccc; padding-top: 8px; }
    p { margin: 8px 0; }
    strong { font-weight: bold; }
    em { font-style: italic; }
  </style>
</head>
<body>
  <h1>${config.label}</h1>

  <div class="header-block">
    <p><span class="label">Date:</span> ${todayStr}</p>
    <p><span class="label">To (Tenant):</span> ${tenantFullName}</p>
    <p><span class="label">Property Address:</span> ${address}</p>
    <p><span class="label">From (Landlord):</span> ${landlordName}, ${landlordAddress}</p>
    <p><span class="label">Statutory Authority:</span> <em>${config.statute}</em></p>
  </div>

  <div class="section">
    ${body}
  </div>

  <div class="section">
    <p>If you have any questions regarding this notice, please contact the landlord immediately.</p>
  </div>

  <div class="signature-block">
    <p><strong>Landlord Signature:</strong></p>
    <br />
    <span class="sig-line"></span>&nbsp;&nbsp;<span class="sig-line" style="width:180px"></span>
    <p style="font-size:10pt; margin-top:4px;">Signature &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Date</p>
    <br />
    <p><strong>Landlord Printed Name:</strong> ________________________________</p>
  </div>

  <div class="footer">
    <p>This notice was prepared in accordance with Colorado Residential Tenancy law. Compliance deadlines are measured from the date of service. Retain a copy of this notice and proof of service for your records.</p>
    <p>Deadline Date: <strong>${deadlineDate}</strong></p>
  </div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=900,height=700');
    if (win) {
      win.document.write(html);
      win.document.close();
      win.onload = () => win.print();
    }
  };

  return (
    <Button size="sm" variant="outline" className="gap-1.5" onClick={handlePrint}>
      <Printer className="w-3.5 h-3.5" /> Print / PDF
    </Button>
  );
}