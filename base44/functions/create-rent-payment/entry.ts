import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Creates a Base44 Payments checkout session for a tenant to pay rent
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { payment_id } = await req.json();
    if (!payment_id) {
      return Response.json({ error: 'payment_id required' }, { status: 400 });
    }

    // Get the payment record
    const payments = await base44.entities.RentPayment.filter({ id: payment_id });
    const payment = payments[0];
    
    if (!payment) {
      return Response.json({ error: 'Payment not found' }, { status: 404 });
    }

    // Verify this payment belongs to the authenticated user
    if (payment.tenant_id) {
      const tenants = await base44.entities.Tenant.filter({ id: payment.tenant_id });
      const tenant = tenants[0];
      if (!tenant || tenant.email !== user.email) {
        return Response.json({ error: 'Unauthorized - this payment does not belong to you' }, { status: 403 });
      }
    }

    // Get property info for description
    const properties = await base44.asServiceRole.entities.Property.filter({ id: payment.property_id });
    const property = properties[0];
    const propertyAddress = property ? `${property.address}${tenant?.unit_number ? `, Unit ${tenant.unit_number}` : ''}` : 'Rent Payment';

    const origin = req.headers.get('Origin') || 'https://landlordcomply.com';

    const WIX_API_KEY = Deno.env.get('WIX_PAYMENTS_API_KEY');
    const WIX_SITE_ID = Deno.env.get('WIX_PAYMENTS_SITE_ID');

    const response = await fetch(
      'https://www.wixapis.com/payments/platform/v1/checkout-sessions/construct',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': WIX_API_KEY,
          'wix-site-id': WIX_SITE_ID,
        },
        body: JSON.stringify({
          cart: {
            items: [
              {
                name: `Rent Payment - ${propertyAddress}`,
                quantity: 1,
                price: payment.amount_due.toString(),
                description: `Rent for ${payment.due_date}`,
              },
            ],
            customerInfo: {
              email: user.email,
              firstName: user.full_name?.split(' ')[0] || '',
              lastName: user.full_name?.split(' ').slice(1).join(' ') || '',
            },
          },
          callbackUrls: {
            postFlowUrl: `${origin}/tenant-portal`,
            thankYouPageUrl: `${origin}/tenant-portal?payment_success=${payment_id}`,
          },
          metadata: {
            payment_id: payment_id,
            tenant_id: payment.tenant_id,
            property_id: payment.property_id,
          },
        }),
      }
    );

    if (!response.ok) {
      const err = await response.json();
      console.error('Wix rent payment checkout error:', JSON.stringify(err));
      return Response.json({ error: 'Failed to create payment session', details: err }, { status: 500 });
    }

    const data = await response.json();
    const checkoutSession = data.checkoutSession;

    return Response.json({ redirectUrl: checkoutSession.redirectUrl });
  } catch (error) {
    console.error('create-rent-payment error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});