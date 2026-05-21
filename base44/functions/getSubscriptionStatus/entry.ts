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

    if (!subs || subs.length === 0) {
      return Response.json({ subscription: null });
    }

    const sub = subs[0];
    return Response.json({ subscription: sub });
  } catch (error) {
    console.error("getSubscriptionStatus error:", error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});