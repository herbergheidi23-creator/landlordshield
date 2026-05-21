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