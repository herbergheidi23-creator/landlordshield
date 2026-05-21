import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// State-specific grace periods (days after due date before it's "late")
// Most states: rent is due on the 1st, with a grace period before fees/legal action apply.
const STATE_GRACE_PERIODS = {
  AL: 5, AK: 0, AZ: 5, AR: 5, CA: 3, CO: 7, CT: 9, DE: 5, FL: 3, GA: 0,
  HI: 0, ID: 3, IL: 5, IN: 0, IA: 3, KS: 3, KY: 0, LA: 0, ME: 15, MD: 5,
  MA: 30, MI: 0, MN: 0, MS: 0, MO: 0, MT: 3, NE: 0, NV: 3, NH: 0, NJ: 5,
  NM: 3, NY: 5, NC: 5, ND: 0, OH: 0, OK: 5, OR: 4, PA: 0, RI: 15, SC: 5,
  SD: 0, TN: 5, TX: 2, UT: 3, VT: 0, VA: 5, WA: 0, WV: 0, WI: 0, WY: 0, DC: 0,
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { payment_id, tenant_id, property_id, paid_date, due_date, amount_paid, amount_due, days_late, notes, proof_url } = await req.json();

    if (!payment_id || !tenant_id) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Fetch tenant and property info
    const [tenant, property] = await Promise.all([
      base44.asServiceRole.entities.Tenant.filter({ id: tenant_id }).then(r => r[0]),
      property_id ? base44.asServiceRole.entities.Property.filter({ id: property_id }).then(r => r[0]) : null,
    ]);

    if (!tenant) {
      return Response.json({ error: 'Tenant not found' }, { status: 404 });
    }

    // Determine the state and grace period
    const stateCode = property?.state || 'CO';
    const gracePeriod = STATE_GRACE_PERIODS[stateCode] ?? 0;
    const isLate = days_late > gracePeriod;

    if (!isLate) {
      // Within grace period — no notification needed
      return Response.json({ notified: false, reason: 'within_grace_period', grace_period_days: gracePeriod });
    }

    const tenantName = `${tenant.first_name} ${tenant.last_name}`;
    const propName = property?.name || 'Unknown Property';
    const address = property?.address ? `${property.address}${property.city ? ', ' + property.city : ''}${property.state ? ', ' + property.state : ''}` : '';

    // Find landlord email from the property's created_by (or the app owner)
    // We'll send to the property creator's email if available, otherwise look up by role
    let landlordEmail = property?.created_by;
    if (!landlordEmail) {
      // Fallback: look for admin users
      const admins = await base44.asServiceRole.entities.User.filter({ role: 'admin' });
      landlordEmail = admins[0]?.email;
    }

    if (!landlordEmail) {
      console.log('No landlord email found to notify');
      return Response.json({ notified: false, reason: 'no_landlord_email' });
    }

    const subject = `⚠️ Late Payment Reported: ${tenantName} — ${propName}`;
    const proofLine = proof_url ? `\n\n📎 Proof of Payment: ${proof_url}` : '';
    const notesLine = notes ? `\nTenant Note: "${notes}"` : '';

    const body = `
A tenant has reported a late rent payment that exceeds the ${gracePeriod}-day grace period for ${stateCode}.

Tenant: ${tenantName}
Property: ${propName}${address ? '\nAddress: ' + address : ''}

Amount Due: $${(amount_due || 0).toLocaleString()}
Amount Paid: $${(amount_paid || 0).toLocaleString()}
Due Date: ${due_date}
Paid Date: ${paid_date}
Days Late: ${days_late} days (${gracePeriod}-day grace period in ${stateCode})${notesLine}${proofLine}

This payment has been flagged as a potential STRIKE on the tenant's record. Please log in to the Rent Ledger to reconcile this payment.

Note: This is an automated notification from LandlordComply. Always consult with a licensed attorney for legal advice.
    `.trim();

    await base44.asServiceRole.integrations.Core.SendEmail({
      to: landlordEmail,
      subject,
      body,
      from_name: 'LandlordComply',
    });

    console.log(`Late payment notification sent to ${landlordEmail} for tenant ${tenantName}`);

    return Response.json({ notified: true, landlord_email: landlordEmail, days_late, grace_period_days: gracePeriod, state: stateCode });
  } catch (error) {
    console.error('notifyLatePayment error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});