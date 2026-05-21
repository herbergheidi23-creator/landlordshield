import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Sends a payment reminder email to a tenant for a specific RentPayment record
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { payment_id } = await req.json();
    if (!payment_id) return Response.json({ error: 'payment_id required' }, { status: 400 });

    const payments = await base44.entities.RentPayment.filter({ id: payment_id });
    const payment = payments[0];
    if (!payment) return Response.json({ error: 'Payment not found' }, { status: 404 });

    const tenants = await base44.asServiceRole.entities.Tenant.filter({ id: payment.tenant_id });
    const tenant = tenants[0];
    if (!tenant) return Response.json({ error: 'Tenant not found' }, { status: 404 });

    if (!tenant.email) {
      return Response.json({ success: false, reason: 'Tenant has no email address on file' });
    }

    const properties = await base44.asServiceRole.entities.Property.filter({ id: payment.property_id });
    const property = properties[0];

    const tenantName = `${tenant.first_name} ${tenant.last_name}`;
    const propertyName = property ? `${property.address}${tenant.unit_number ? `, Unit ${tenant.unit_number}` : ''}` : 'your rental unit';

    const today = new Date();
    const dueDate = new Date(payment.due_date);
    const overdueDays = Math.max(0, Math.floor((today - dueDate) / (1000 * 60 * 60 * 24)));

    const isOverdue = overdueDays > 0;
    const subject = isOverdue
      ? `Rent Payment Overdue – $${payment.amount_due.toLocaleString()} was due ${payment.due_date}`
      : `Rent Payment Reminder – $${payment.amount_due.toLocaleString()} due ${payment.due_date}`;

    const overdueNote = isOverdue
      ? `<p style="color:#b91c1c;font-weight:600;">Your payment is <strong>${overdueDays} day${overdueDays !== 1 ? 's' : ''} overdue.</strong> Please remit payment immediately to avoid further action.</p>`
      : `<p>This is a friendly reminder that your rent payment is due soon.</p>`;

    const body = `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1e293b;">
        <div style="background:#1e3a5f;padding:20px 28px;border-radius:8px 8px 0 0;">
          <h2 style="color:#fff;margin:0;font-size:18px;">LandlordComply — Rent ${isOverdue ? 'Overdue Notice' : 'Payment Reminder'}</h2>
        </div>
        <div style="background:#f8fafc;padding:24px 28px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 8px 8px;">
          <p>Dear <strong>${tenantName}</strong>,</p>
          ${overdueNote}
          <table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:14px;">
            <tr style="background:#f1f5f9;">
              <td style="padding:8px 12px;font-weight:600;">Property</td>
              <td style="padding:8px 12px;">${propertyName}</td>
            </tr>
            <tr>
              <td style="padding:8px 12px;font-weight:600;">Amount Due</td>
              <td style="padding:8px 12px;font-weight:700;color:#1e3a5f;">$${payment.amount_due.toLocaleString()}</td>
            </tr>
            <tr style="background:#f1f5f9;">
              <td style="padding:8px 12px;font-weight:600;">Due Date</td>
              <td style="padding:8px 12px;">${payment.due_date}</td>
            </tr>
            ${overdueDays > 0 ? `<tr>
              <td style="padding:8px 12px;font-weight:600;color:#b91c1c;">Days Overdue</td>
              <td style="padding:8px 12px;color:#b91c1c;font-weight:700;">${overdueDays} day${overdueDays !== 1 ? 's' : ''}</td>
            </tr>` : ''}
          </table>
          <p style="font-size:13px;color:#64748b;">
            Please contact your landlord if you have any questions or need to arrange a payment plan.
          </p>
          <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
          <p style="font-size:11px;color:#94a3b8;text-align:center;">
            This is an automated notice from LandlordComply. Please do not reply to this email.
          </p>
        </div>
      </div>
    `;

    await base44.integrations.Core.SendEmail({
      to: tenant.email,
      subject,
      body,
    });

    // Log the notification
    await base44.asServiceRole.entities.NotificationLog.create({
      notice_type: 'legal_notice',
      notice_id: payment.id,
      tenant_id: tenant.id,
      tenant_email: tenant.email,
      subject,
      status: 'sent',
      sent_at: new Date().toISOString(),
    });

    console.log(`Payment reminder sent to ${tenant.email} for payment ${payment_id}`);
    return Response.json({ success: true, sent_to: tenant.email });
  } catch (error) {
    console.error('sendPaymentReminder error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});