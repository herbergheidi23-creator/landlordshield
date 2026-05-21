import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import * as jose from 'npm:jose@5.9.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.text();

    const PUBLIC_KEY_PEM = Deno.env.get("WIX_PAYMENTS_WEBHOOK_PUBLIC_KEY");
    if (!PUBLIC_KEY_PEM) {
      console.error("Missing WIX_PAYMENTS_WEBHOOK_PUBLIC_KEY");
      return new Response("Unauthorized", { status: 401 });
    }

    // Step 1: Verify JWT signature
    let rawPayload;
    try {
      const publicKey = await jose.importSPKI(PUBLIC_KEY_PEM, "RS256");
      const { payload } = await jose.jwtVerify(body, publicKey, { algorithms: ["RS256"] });
      rawPayload = payload;
    } catch (err) {
      console.error("JWT verification failed:", err.message);
      return new Response("Unauthorized", { status: 401 });
    }

    // Step 2: Double-nested parse
    const event = JSON.parse(rawPayload.data);
    const eventData = JSON.parse(event.data);
    const eventType = event.eventType;

    console.log("Webhook event type:", eventType);

    if (eventType === "wix.ecom.v1.order_approved") {
      const order = eventData.actionEvent.body.order;
      const checkoutId = order.checkoutId;
      const buyerEmail = order.buyerInfo?.email || "";
      const metadata = order.metadata || {};

      // Check if this is a rent payment (has payment_id in metadata)
      if (metadata.payment_id) {
        // This is a rent payment
        const paymentId = metadata.payment_id;
        const tenantId = metadata.tenant_id;
        const propertyId = metadata.property_id;
        const amount = parseFloat(order.priceSummary?.total?.value || '0');
        
        console.log(`Processing rent payment: payment_id=${paymentId}, amount=${amount}`);
        
        // Update the RentPayment record
        const payments = await base44.asServiceRole.entities.RentPayment.filter({ id: paymentId });
        if (payments && payments.length > 0) {
          const payment = payments[0];
          const today = new Date().toISOString().split('T')[0];
          const daysLate = Math.max(0, Math.floor((new Date() - new Date(payment.due_date)) / (1000 * 60 * 60 * 24)));
          const isStrike = daysLate > 10;
          
          await base44.asServiceRole.entities.RentPayment.update(paymentId, {
            status: isStrike ? 'late' : 'paid',
            amount_paid: amount,
            paid_date: today,
            days_late: daysLate,
            is_strike: isStrike,
            reconciled: true, // Auto-reconcile Base44 Payments
            proof_url: null, // Payment is verified by Base44
          });
          
          console.log(`Rent payment ${paymentId} marked as paid for tenant ${tenantId}`);
          
          // Send confirmation email to tenant
          try {
            const tenants = await base44.asServiceRole.entities.Tenant.filter({ id: tenantId });
            const tenant = tenants[0];
            if (tenant && tenant.email) {
              const properties = await base44.asServiceRole.entities.Property.filter({ id: propertyId });
              const property = properties[0];
              
              const body = `
                <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1e293b;">
                  <div style="background:#059669;padding:20px 28px;border-radius:8px 8px 0 0;">
                    <h2 style="color:#fff;margin:0;font-size:18px;">Payment Received ✓</h2>
                  </div>
                  <div style="background:#f8fafc;padding:24px 28px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 8px 8px;">
                    <p>Dear <strong>${tenant.first_name} ${tenant.last_name}</strong>,</p>
                    <p style="color:#059669;font-weight:600;">Your rent payment has been successfully processed!</p>
                    <table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:14px;">
                      <tr style="background:#f1f5f9;">
                        <td style="padding:8px 12px;font-weight:600;">Property</td>
                        <td style="padding:8px 12px;">${property ? property.address : 'N/A'}${tenant.unit_number ? `, Unit ${tenant.unit_number}` : ''}</td>
                      </tr>
                      <tr>
                        <td style="padding:8px 12px;font-weight:600;">Amount Paid</td>
                        <td style="padding:8px 12px;font-weight:700;color:#059669;">$${amount.toLocaleString()}</td>
                      </tr>
                      <tr style="background:#f1f5f9;">
                        <td style="padding:8px 12px;font-weight:600;">Payment Date</td>
                        <td style="padding:8px 12px;">${today}</td>
                      </tr>
                      <tr>
                        <td style="padding:8px 12px;font-weight:600;">Due Date</td>
                        <td style="padding:8px 12px;">${payment.due_date}</td>
                      </tr>
                    </table>
                    <p style="font-size:13px;color:#64748b;">
                      Your payment has been automatically recorded and reconciled. Thank you for paying on time!
                    </p>
                    <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
                    <p style="font-size:11px;color:#94a3b8;text-align:center;">
                      This is an automated confirmation from LandlordComply.
                    </p>
                  </div>
                </div>
              `;
              
              await base44.integrations.Core.SendEmail({
                to: tenant.email,
                subject: `Rent Payment Received - $${amount.toLocaleString()}`,
                body,
              });
              
              console.log(`Payment confirmation sent to ${tenant.email}`);
            }
          } catch (emailError) {
            console.error('Failed to send payment confirmation:', emailError);
          }
        }
        
        return new Response("OK", { status: 200 });
      }

      // Otherwise, this is a subscription payment
      // Find the pending subscription by checkoutId
      const subs = await base44.asServiceRole.entities.Subscription.filter({ checkout_id: checkoutId });
      if (!subs || subs.length === 0) {
        console.warn("No pending subscription found for checkoutId:", checkoutId);
        return new Response("OK", { status: 200 });
      }

      const sub = subs[0];

      // Get subscription ID from line items
      let subscriptionId = null;
      for (const lineItem of order.lineItems || []) {
        if (lineItem.subscriptionInfo?.id) {
          subscriptionId = lineItem.subscriptionInfo.id;
          break;
        }
      }

      // Activate — do NOT overwrite user_email with buyerEmail
      await base44.asServiceRole.entities.Subscription.update(sub.id, {
        status: "active",
        subscription_id: subscriptionId,
        buyer_email: buyerEmail,
        currency: order.currency || "USD",
      });

      console.log("Subscription activated for user:", sub.user_email);

    } else if (
      eventType === "wix.ecom.subscription_contracts.v1.subscription_contract_canceled" ||
      eventType === "wix.ecom.subscription_contracts.v1.subscription_contract_expired"
    ) {
      const subscriptionContract = eventData.actionEvent.body.subscriptionContract;
      const subscriptionId = subscriptionContract.id;

      const subs = await base44.asServiceRole.entities.Subscription.filter({ subscription_id: subscriptionId });
      if (!subs || subs.length === 0) {
        console.warn("No subscription found for subscriptionId:", subscriptionId);
        return new Response("OK", { status: 200 });
      }

      const newStatus = eventType.includes("canceled") ? "canceled" : "ended";
      await base44.asServiceRole.entities.Subscription.update(subs[0].id, { status: newStatus });
      console.log(`Subscription ${newStatus} for subscriptionId:`, subscriptionId);
    }

    return new Response("OK", { status: 200 });
  } catch (error) {
    console.error("Webhook handler error:", error.message);
    return new Response("Internal Server Error", { status: 500 });
  }
});