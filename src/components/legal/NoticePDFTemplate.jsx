// Shared HTML/CSS template builder for notice PDFs
// Returns a full HTML string ready to print or pass to jsPDF

export function buildPDFHtml({ title, statute, headerRows, bodyHtml, footerNote, today, deadline }) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
  <style>
    @page { margin: 1in; size: letter; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Times New Roman', Times, serif;
      font-size: 12pt;
      color: #000;
      line-height: 1.65;
      max-width: 7.5in;
      margin: 0 auto;
    }

    /* ─── Letterhead ─── */
    .letterhead {
      text-align: center;
      border-bottom: 3px double #000;
      padding-bottom: 14px;
      margin-bottom: 22px;
    }
    .letterhead .app-name {
      font-size: 18pt;
      font-weight: bold;
      letter-spacing: 2px;
      text-transform: uppercase;
    }
    .letterhead .app-sub {
      font-size: 9pt;
      color: #444;
      margin-top: 2px;
    }
    .letterhead .notice-title {
      font-size: 13pt;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-top: 10px;
      border: 2px solid #000;
      display: inline-block;
      padding: 4px 18px;
    }

    /* ─── Header info grid ─── */
    .info-grid {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
      font-size: 11pt;
    }
    .info-grid td {
      padding: 4px 8px;
      vertical-align: top;
      border: 1px solid #ccc;
    }
    .info-grid td.lbl {
      font-weight: bold;
      background: #f5f5f5;
      white-space: nowrap;
      width: 1%;
    }

    /* ─── Body ─── */
    .section { margin-bottom: 14px; }
    .section p { margin: 7px 0; }
    blockquote {
      border-left: 4px solid #333;
      margin: 12px 28px;
      padding: 8px 14px;
      font-style: italic;
      background: #fafafa;
      font-size: 11pt;
    }
    strong { font-weight: bold; }
    em { font-style: italic; }

    /* ─── Compliance badge ─── */
    .compliance-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 4px;
      font-size: 10pt;
      font-weight: bold;
      margin-bottom: 14px;
    }
    .compliant { background: #d1fae5; color: #065f46; border: 1px solid #065f46; }
    .noncompliant { background: #fee2e2; color: #991b1b; border: 1px solid #991b1b; }

    /* ─── Certificate of Service ─── */
    .cos-box {
      border: 1px solid #aaa;
      padding: 14px 18px;
      margin-top: 24px;
      margin-bottom: 24px;
      background: #fafafa;
    }
    .cos-box h3 {
      font-size: 11pt;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin: 0 0 10px 0;
      border-bottom: 1px solid #bbb;
      padding-bottom: 6px;
    }
    .check-row { margin: 6px 0; font-size: 11pt; }
    .check-box { display: inline-block; width: 14px; height: 14px; border: 1px solid #555; margin-right: 8px; vertical-align: middle; }

    /* ─── Signature block ─── */
    .sig-block { margin-top: 36px; }
    .sig-line {
      display: inline-block;
      border-bottom: 1px solid #000;
      margin-top: 28px;
    }
    .sig-label { font-size: 9.5pt; margin-top: 3px; }

    /* ─── Footer ─── */
    .doc-footer {
      margin-top: 32px;
      font-size: 8.5pt;
      color: #555;
      border-top: 1px solid #ccc;
      padding-top: 8px;
    }
    .disclaimer {
      margin-top: 10px;
      font-size: 8pt;
      color: #888;
      font-style: italic;
    }
  </style>
</head>
<body>

  <div class="letterhead">
    <div class="app-name">LandlordComply</div>
    <div class="app-sub">Property Management &amp; Compliance Platform</div>
    <div class="notice-title">${title}</div>
    ${statute ? `<div style="font-size:9pt;color:#555;margin-top:6px;">Statutory Authority: <em>${statute}</em></div>` : ''}
  </div>

  <table class="info-grid">
    ${headerRows.map(([label, value]) => `
      <tr>
        <td class="lbl">${label}</td>
        <td>${value || '&nbsp;'}</td>
      </tr>`).join('')}
  </table>

  <div class="section">
    ${bodyHtml}
  </div>

  <div class="cos-box">
    <h3>Certificate of Service</h3>
    <p style="font-size:10.5pt;margin:0 0 10px 0;">Check the method by which this notice was served on the tenant:</p>
    <div class="check-row"><span class="check-box"></span> Personal delivery to tenant</div>
    <div class="check-row"><span class="check-box"></span> Posted on the main entrance door of the premises</div>
    <div class="check-row"><span class="check-box"></span> Sent via Certified Mail, Return Receipt Requested</div>
    <div class="check-row"><span class="check-box"></span> Sent via Email (with confirmation)</div>
    <div style="margin-top:14px; font-size:11pt;">
      <p>Date Served: ______________________________</p>
      <p>Served by (name): ______________________________</p>
    </div>
  </div>

  <div class="sig-block">
    <table style="width:100%; border-collapse:collapse;">
      <tr>
        <td style="width:45%; padding-right:20px;">
          <div class="sig-line" style="width:100%;">&nbsp;</div>
          <div class="sig-label">Landlord Signature</div>
        </td>
        <td style="width:25%; padding-right:20px;">
          <div class="sig-line" style="width:100%;">&nbsp;</div>
          <div class="sig-label">Date</div>
        </td>
        <td style="width:30%;">
          <div class="sig-line" style="width:100%;">&nbsp;</div>
          <div class="sig-label">Landlord Printed Name</div>
        </td>
      </tr>
    </table>
  </div>

  <div class="doc-footer">
    <strong>Document Date:</strong> ${today}
    ${deadline ? `&nbsp;&nbsp;|&nbsp;&nbsp;<strong>Compliance Deadline:</strong> ${deadline}` : ''}
    &nbsp;&nbsp;|&nbsp;&nbsp;<strong>Generated by:</strong> LandlordComply
    <br/>
    ${footerNote ? `<p>${footerNote}</p>` : ''}
    <p class="disclaimer">
      DISCLAIMER: This document was generated by LandlordComply for informational and organizational purposes only.
      It does not constitute legal advice and has not been reviewed by an attorney. Consult a licensed attorney
      in your jurisdiction before serving legal notices or taking any legal action against a tenant.
      The application developer assumes no liability for any legal outcomes.
    </p>
  </div>

</body>
</html>`;
}

export function openPrintWindow(html, filename) {
  const win = window.open('', '_blank', 'width=900,height=750');
  if (win) {
    win.document.write(html);
    win.document.close();
    win.onload = () => {
      win.document.title = filename;
      win.print();
    };
  }
}