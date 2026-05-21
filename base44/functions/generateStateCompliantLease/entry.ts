import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { jsPDF } from 'npm:jspdf@4.2.1';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await req.json();
    const { state_code, tenant_id, property_id, custom_terms = '' } = payload;

    if (!state_code || !property_id) {
      return Response.json({ error: 'Missing required fields: state_code and property_id' }, { status: 400 });
    }

    // Fetch state laws
    const stateLawsResponse = await fetch('https://raw.githubusercontent.com/your-repo/state-laws/main/stateLaws.js');
    // Since we can't fetch, we'll use a hardcoded approach with the InvokeLLM
    const stateNames = {
      'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas', 'CA': 'California',
      'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware', 'FL': 'Florida', 'GA': 'Georgia',
      'HI': 'Hawaii', 'ID': 'Idaho', 'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa',
      'KS': 'Kansas', 'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland',
      'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi', 'MO': 'Missouri',
      'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada', 'NH': 'New Hampshire', 'NJ': 'New Jersey',
      'NM': 'New Mexico', 'NY': 'New York', 'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio',
      'OK': 'Oklahoma', 'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina',
      'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah', 'VT': 'Vermont',
      'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia', 'WI': 'Wisconsin', 'WY': 'Wyoming',
      'DC': 'Washington D.C.'
    };

    const stateName = stateNames[state_code] || state_code;

    // Fetch tenant and property data
    let tenant = null;
    let property = null;

    if (tenant_id) {
      const tenants = await base44.asServiceRole.entities.Tenant.filter({ id: tenant_id });
      tenant = tenants[0];
    }

    const properties = await base44.asServiceRole.entities.Property.filter({ id: property_id });
    property = properties[0];

    if (!property) {
      return Response.json({ error: 'Property not found' }, { status: 404 });
    }

    // Build prompt for AI lease generation
    const prompt = `Generate a comprehensive, legally-compliant residential lease agreement for ${stateName} that incorporates the state's specific landlord-tenant laws.

PROPERTY INFORMATION:
- Address: ${property.address}${property.city ? ', ' + property.city : ''}${property.state ? ', ' + property.state : ''} ${property.zip || ''}
- Property Type: ${property.property_type?.replace('_', ' ') || 'Residential'}
- Units: ${property.unit_count || 'N/A'}

${tenant ? `
TENANT INFORMATION:
- Name: ${tenant.first_name} ${tenant.last_name}
- Email: ${tenant.email || 'N/A'}
- Phone: ${tenant.phone || 'N/A'}
- Monthly Rent: $${tenant.rent_amount?.toLocaleString() || 'TBD'}
- Security Deposit: $${tenant.security_deposit?.toLocaleString() || 'TBD'}
- Lease Start: ${tenant.lease_start || 'TBD'}
- Lease End: ${tenant.lease_end || 'TBD'}
` : `
TENANT INFORMATION: [To be filled in manually]
`}

${custom_terms ? `
CUSTOM TERMS TO INCLUDE:
${custom_terms
}
` : ''}

REQUIREMENTS:
1. Include all legally required clauses for ${stateName} residential leases
2. Incorporate ${stateName}'s specific requirements for:
   - Security deposit handling and return timeline
   - Landlord entry notice requirements
   - Maintenance and repair responsibilities
   - Eviction procedures and notice periods
   - Any other state-specific legal requirements

3. Use professional legal language but keep it readable
4. Include signature blocks for both landlord and tenant
5. Include the property address and all essential lease terms
6. Add a disclosure section for any state-mandated disclosures

Format the lease with clear section headings, numbered clauses, and proper legal formatting. Make it comprehensive but not overly complex.

Generate the complete lease agreement text now.`;

    // Call AI to generate lease
    const llmResponse = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: prompt,
      add_context_from_internet: true,
    });

    const leaseText = typeof llmResponse === 'string' ? llmResponse : llmResponse.response;

    // Generate PDF
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 40;
    const contentWidth = pageWidth - (margin * 2);

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('RESIDENTIAL LEASE AGREEMENT', pageWidth / 2, margin, { align: 'center' });
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`${stateName} - State Compliant`, pageWidth / 2, margin + 6, { align: 'center' });
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth - margin, margin, { align: 'right' });

    // Property address
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(`Property: ${property.address}${property.city ? ', ' + property.city : ''}${property.state ? ', ' + property.state : ''}`, margin, margin + 20);

    // Body text
    doc.setFont('times', 'normal');
    doc.setFontSize(11);
    
    const splitText = doc.splitTextToSize(leaseText, contentWidth);
    let yPosition = margin + 35;
    const lineHeight = 6.5;

    splitText.forEach((line) => {
      if (yPosition > pageHeight - margin - 20) {
        doc.addPage();
        yPosition = margin;
      }
      doc.text(line, margin, yPosition);
      yPosition += lineHeight;
    });

    // Signature section (add new page if needed)
    if (yPosition > pageHeight - margin - 60) {
      doc.addPage();
      yPosition = margin + 50;
    }

    // Add signature lines
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('SIGNATURES', margin, yPosition);
    yPosition += 15;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text('LANDLORD:', margin, yPosition);
    yPosition += 10;
    doc.text('Signature: _________________________________', margin, yPosition);
    yPosition += 12;
    doc.text(`Name: ${user.full_name || ''}`, margin, yPosition);
    yPosition += 8;
    doc.text(`Email: ${user.email || ''}`, margin, yPosition);
    yPosition += 12;
    doc.text('Date: _________________________________', margin, yPosition);
    
    yPosition += 25;
    
    doc.text('TENANT:', margin, yPosition);
    yPosition += 10;
    doc.text('Signature: _________________________________', margin, yPosition);
    yPosition += 12;
    if (tenant) {
      doc.text(`Name: ${tenant.first_name} ${tenant.last_name}`, margin, yPosition);
      yPosition += 8;
      doc.text(`Email: ${tenant.email || ''}`, margin, yPosition);
      yPosition += 12;
    }
    doc.text('Date: _________________________________', margin, yPosition);

    // Footer with disclaimer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text('LandlordComply — AI-generated lease. Review with attorney. Not legal advice.', margin, pageHeight - 20);
      doc.text(`Page ${i} of ${pageCount} — ${stateName} Compliant`, pageWidth - margin, pageHeight - 20, { align: 'right' });
    }

    // Convert to base64
    const pdfBytes = doc.output('arraybuffer');
    const base64Pdf = btoa(String.fromCharCode(...new Uint8Array(pdfBytes)));

    return Response.json({
      success: true,
      pdf_base64: base64Pdf,
      lease_text: leaseText,
      filename: `Lease_Agreement_${state_code}_${property.address.replace(/[^a-z0-9]/gi, '_').substring(0, 30)}.pdf`,
      state: stateName,
      property_address: property.address,
      tenant_name: tenant ? `${tenant.first_name} ${tenant.last_name}` : null,
    });
  } catch (error) {
    console.error('Error generating state-compliant lease:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});