import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const PLANS = {
  starter: {
    name: "Starter Plan",
    price: "19.00",
    description: "Up to 5 properties, core compliance tools",
  },
  pro: {
    name: "Pro Plan",
    price: "49.00",
    description: "Up to 25 properties, all features + legal notices",
  },
  enterprise: {
    name: "Enterprise Plan",
    price: "99.00",
    description: "Unlimited properties, priority support",
  },
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { plan } = await req.json();
    const planConfig = PLANS[plan];
    if (!planConfig) {
      return Response.json({ error: "Invalid plan" }, { status: 400 });
    }

    const origin = req.headers.get("Origin") || "https://landlordcomply.com";

    const WIX_API_KEY = Deno.env.get("WIX_PAYMENTS_API_KEY");
    const WIX_SITE_ID = Deno.env.get("WIX_PAYMENTS_SITE_ID");

    const response = await fetch(
      "https://www.wixapis.com/payments/platform/v1/checkout-sessions/construct",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": WIX_API_KEY,
          "wix-site-id": WIX_SITE_ID,
        },
        body: JSON.stringify({
          cart: {
            items: [
              {
                name: planConfig.name,
                quantity: 1,
                price: planConfig.price,
                subscriptionInfo: {
                  subscriptionSettings: {
                    frequency: "MONTH",
                  },
                  title: planConfig.name,
                  description: planConfig.description,
                },
              },
            ],
            customerInfo: {
              email: user.email,
              firstName: user.full_name?.split(" ")[0] || "",
              lastName: user.full_name?.split(" ").slice(1).join(" ") || "",
            },
          },
          callbackUrls: {
            postFlowUrl: `${origin}/`,
            thankYouPageUrl: `${origin}/subscription-confirm`,
          },
        }),
      }
    );

    if (!response.ok) {
      const err = await response.json();
      console.error("Wix checkout error:", JSON.stringify(err));
      return Response.json({ error: "Failed to create checkout session", details: err }, { status: 500 });
    }

    const data = await response.json();
    const checkoutSession = data.checkoutSession;

    // Persist pending subscription record linked to the authenticated user (use service role to bypass RLS)
    await base44.asServiceRole.entities.Subscription.create({
      user_email: user.email,
      checkout_id: checkoutSession.id,
      plan,
      status: "pending",
      amount: parseFloat(planConfig.price),
    });

    return Response.json({ redirectUrl: checkoutSession.redirectUrl });
  } catch (error) {
    console.error("create-checkout error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});