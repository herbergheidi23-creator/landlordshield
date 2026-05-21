import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Auto-marks overdue pending payments as 'late' based on today's date
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Allow both scheduled calls (no user) and manual admin calls
    let isScheduled = false;
    try {
      const user = await base44.auth.me();
      if (user && user.role !== 'admin') {
        return Response.json({ error: 'Forbidden' }, { status: 403 });
      }
    } catch {
      // No authenticated user — assume called from automation/scheduler
      isScheduled = true;
    }

    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    // Fetch all pending payments
    const payments = await base44.asServiceRole.entities.RentPayment.filter({ status: 'pending' });
    const tenants = await base44.asServiceRole.entities.Tenant.list();

    let updatedCount = 0;
    let lateCount = 0;

    for (const payment of payments) {
      const dueDate = new Date(payment.due_date);
      if (dueDate >= today) continue; // Not yet past due

      const daysLate = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));
      const isStrike = daysLate > 10;
      const newStatus = isStrike ? 'late' : 'pending'; // Still pending until 10+ days

      // Only update if 10+ days late (qualify as strike/late)
      if (daysLate > 0 && newStatus !== payment.status) {
        await base44.asServiceRole.entities.RentPayment.update(payment.id, {
          days_late: daysLate,
          is_strike: isStrike,
          status: isStrike ? 'late' : payment.status,
        });
        updatedCount++;
        if (isStrike) lateCount++;
      }
    }

    return Response.json({
      success: true,
      processed: payments.length,
      updated: updatedCount,
      markedLate: lateCount,
      runAt: todayStr,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});