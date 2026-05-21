import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { notice_type, notice_id, tenant_id, subject, body } = await req.json();

    if (!notice_type || !notice_id || !tenant_id || !subject || !body) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Look up tenant
    const tenants = await base44.asServiceRole.entities.Tenant.filter({ id: tenant_id });
    const tenant = tenants[0];

    if (!tenant) {
      return Response.json({ error: 'Tenant not found' }, { status: 404 });
    }

    if (!tenant.email) {
      // Log no-email attempt
      await base44.asServiceRole.entities.NotificationLog.create({
        notice_type,
        notice_id,
        tenant_id,
        tenant_email: '',
        subject,
        status: 'no_email',
        sent_at: new Date().toISOString(),
      });
      return Response.json({ success: false, reason: 'no_email', message: 'Tenant has no email address on file.' });
    }

    // Send email
    await base44.asServiceRole.integrations.Core.SendEmail({
      to: tenant.email,
      subject,
      body,
    });

    // Log success
    await base44.asServiceRole.entities.NotificationLog.create({
      notice_type,
      notice_id,
      tenant_id,
      tenant_email: tenant.email,
      subject,
      status: 'sent',
      sent_at: new Date().toISOString(),
    });

    return Response.json({ success: true, sent_to: tenant.email });

  } catch (error) {
    console.error('sendNoticeEmail error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});