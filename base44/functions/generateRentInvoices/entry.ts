import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Generates monthly rent invoice (RentPayment record) for every active tenant
// Skips tenants that already have an invoice for the target month
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Allow scheduled or admin calls
    try {
      const user = await base44.auth.me();
      if (user && user.role !== 'admin') {
        return Response.json({ error: 'Forbidden' }, { status: 403 });
      }
    } catch {
      // scheduled / no session — OK
    }

    const body = await req.json().catch(() => ({}));
    const targetDate = body.target_date ? new Date(body.target_date) : new Date();
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth(); // 0-indexed

    // Due on the 1st of the month
    const dueDate = new Date(year, month, 1).toISOString().split('T')[0];
    // Month window for duplicate check
    const monthStart = new Date(year, month, 1).toISOString().split('T')[0];
    const monthEnd   = new Date(year, month + 1, 0).toISOString().split('T')[0];

    const tenants = await base44.asServiceRole.entities.Tenant.filter({ status: 'active' });
    const existingPayments = await base44.asServiceRole.entities.RentPayment.list();

    let created = 0;
    let skipped = 0;
    const results = [];

    for (const tenant of tenants) {
      if (!tenant.rent_amount) {
        skipped++;
        results.push({ tenant_id: tenant.id, status: 'skipped', reason: 'no rent_amount on lease' });
        continue;
      }

      // Check if invoice already exists for this tenant this month
      const alreadyExists = existingPayments.some(p =>
        p.tenant_id === tenant.id &&
        p.due_date >= monthStart &&
        p.due_date <= monthEnd
      );

      if (alreadyExists) {
        skipped++;
        results.push({ tenant_id: tenant.id, status: 'skipped', reason: 'invoice already exists for this month' });
        continue;
      }

      await base44.asServiceRole.entities.RentPayment.create({
        property_id: tenant.property_id,
        tenant_id: tenant.id,
        amount_due: tenant.rent_amount,
        due_date: dueDate,
        status: 'pending',
        days_late: 0,
        is_strike: false,
        reconciled: false,
      });

      created++;
      results.push({ tenant_id: tenant.id, status: 'created', due_date: dueDate, amount: tenant.rent_amount });
    }

    console.log(`generateRentInvoices: created=${created} skipped=${skipped} month=${monthStart}`);

    return Response.json({ success: true, created, skipped, month: monthStart, results });
  } catch (error) {
    console.error('generateRentInvoices error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});