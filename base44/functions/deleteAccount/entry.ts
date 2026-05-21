import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all entities owned by this user
    const entities = [
      'Property',
      'Tenant',
      'MaintenanceRequest',
      'RentPayment',
      'Notice',
      'EntryNotice',
      'Inspection',
      'InspectionPhoto',
      'SecurityDeposit',
      'DepositDeduction',
      'LeaseViolation',
      'Communication',
      'Vendor',
      'DocumentTemplate'
    ];

    // Delete all user data in reverse dependency order
    for (const entityName of entities) {
      try {
        const records = await base44.entities[entityName].filter({ created_by: user.email });
        for (const record of records) {
          try {
            await base44.entities[entityName].delete(record.id);
          } catch (err) {
            console.error(`Failed to delete ${entityName} ${record.id}:`, err.message);
          }
        }
      } catch (err) {
        console.error(`Failed to fetch ${entityName}:`, err.message);
      }
    }

    // Delete Subscription records
    try {
      const subscriptions = await base44.entities.Subscription.filter({ user_email: user.email });
      for (const sub of subscriptions) {
        try {
          await base44.entities.Subscription.delete(sub.id);
        } catch (err) {
          console.error(`Failed to delete subscription ${sub.id}:`, err.message);
        }
      }
    } catch (err) {
      console.error('Failed to fetch subscriptions:', err.message);
    }

    // Delete NotificationLog records
    try {
      const logs = await base44.entities.NotificationLog.filter({ tenant_email: user.email });
      for (const log of logs) {
        try {
          await base44.entities.NotificationLog.delete(log.id);
        } catch (err) {
          console.error(`Failed to delete notification log ${log.id}:`, err.message);
        }
      }
    } catch (err) {
      console.error('Failed to fetch notification logs:', err.message);
    }

    // Finally, delete the user account
    try {
      await base44.entities.User.delete(user.id);
    } catch (deleteError) {
      // App owner cannot be deleted - this is expected
      if (deleteError.message.includes('owner')) {
        return Response.json({ 
          error: 'App owner accounts cannot be deleted', 
          details: 'Please contact support to delete the app owner account' 
        }, { status: 403 });
      }
      throw deleteError;
    }

    return Response.json({ 
      success: true, 
      message: 'Account and all associated data deleted successfully' 
    });
  } catch (error) {
    console.error('Account deletion error:', error.message);
    return Response.json({ 
      error: 'Failed to delete account', 
      details: error.message 
    }, { status: 500 });
  }
});