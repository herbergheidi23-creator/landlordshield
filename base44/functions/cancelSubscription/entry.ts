import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const subs = await base44.asServiceRole.entities.Subscription.filter(
      { user_email: user.email },
      "-created_date",
      1
    );

    if (!subs || subs.length === 0 || subs[0].status !== "active") {
      return Response.json({ error: "No active subscription found" }, { status: 404 });
    }

    const sub = subs[0];
    if (!sub.subscription_id) {
      return Response.json({ error: "Subscription ID not yet available" }, { status: 400 });
    }

    const WIX_API_KEY = Deno.env.get("WIX_PAYMENTS_API_KEY");
    const WIX_SITE_ID = Deno.env.get("WIX_PAYMENTS_SITE_ID");

    const response = await fetch(
      `https://www.wixapis.com/payments/base44/v1/subscriptions/${sub.subscription_id}/cancel`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": WIX_API_KEY,
          "wix-site-id": WIX_SITE_ID,
        },
        body: JSON.stringify({
          subscription_id: sub.subscription_id,
          immediate: false,
        }),
      }
    );

    if (!response.ok) {
      const err = await response.json();
      console.error("Cancel subscription error:", JSON.stringify(err));
      return Response.json({ error: "Failed to cancel", details: err }, { status: 500 });
    }

    return Response.json({ success: true, message: "Subscription will end at the end of the current billing cycle." });
  } catch (error) {
    console.error("cancelSubscription error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});