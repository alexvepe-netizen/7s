import "@/lib/serverEnv";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function buscarUsuarioPorEmail(supabase, email) {
  if (!email) return null;

  const { data: users, error } = await supabase.auth.admin.listUsers();
  if (error) {
    console.error("Error listUsers:", error);
    return null;
  }

  return users.users.find((u) => u.email === email) || null;
}

async function actualizarSuscripcion(supabase, userId, payload) {
  const updateCompleto = {
    plan: payload.plan,
    estado: payload.estado,
    stripe_customer_id: payload.stripe_customer_id,
    stripe_subscription_id: payload.stripe_subscription_id,
  };

  let { error } = await supabase
    .schema("core")
    .from("suscripciones")
    .update(updateCompleto)
    .eq("user_id", userId);

  if (error) {
    console.warn("No se pudieron actualizar columnas Stripe extendidas. Reintentando básico:", error.message);

    const res = await supabase
      .schema("core")
      .from("suscripciones")
      .update({
        plan: payload.plan,
        estado: payload.estado,
      })
      .eq("user_id", userId);

    error = res.error;
  }

  if (error) throw error;
}

export async function POST(req) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error("❌ Error webhook:", err.message);
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const email = session.customer_details?.email || session.customer_email;
      const userId = session.metadata?.user_id || session.client_reference_id;
      const user = userId ? { id: userId } : await buscarUsuarioPorEmail(supabase, email);

      if (!user?.id) {
        console.error("Usuario no encontrado para checkout:", email);
        return new Response("Usuario no encontrado", { status: 404 });
      }

      await actualizarSuscripcion(supabase, user.id, {
        plan: "premium",
        estado: "activo",
        stripe_customer_id: session.customer || null,
        stripe_subscription_id: session.subscription || null,
      });

      console.log("✅ Usuario actualizado a PREMIUM:", email || user.id);
    }

    if (
      event.type === "customer.subscription.deleted" ||
      event.type === "invoice.payment_failed"
    ) {
      const obj = event.data.object;
      const subscriptionId = obj.subscription || obj.id;

      const { data: subs } = await supabase
        .schema("core")
        .from("suscripciones")
        .select("user_id")
        .eq("stripe_subscription_id", subscriptionId)
        .limit(1);

      const userId = subs?.[0]?.user_id;

      if (userId) {
        await actualizarSuscripcion(supabase, userId, {
          plan: "premium",
          estado: event.type === "invoice.payment_failed" ? "pago_fallido" : "cancelado",
          stripe_customer_id: obj.customer || null,
          stripe_subscription_id: subscriptionId || null,
        });
      }
    }

    if (event.type === "customer.subscription.updated") {
      const subscription = event.data.object;
      const estado = subscription.status === "active" ? "activo" : subscription.status;

      const { data: subs } = await supabase
        .schema("core")
        .from("suscripciones")
        .select("user_id")
        .eq("stripe_subscription_id", subscription.id)
        .limit(1);

      const userId = subs?.[0]?.user_id;

      if (userId) {
        await actualizarSuscripcion(supabase, userId, {
          plan: "premium",
          estado,
          stripe_customer_id: subscription.customer || null,
          stripe_subscription_id: subscription.id || null,
        });
      }
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch (err) {
    console.error("❌ Error procesando webhook:", err);
    return new Response("Error procesando webhook", { status: 500 });
  }
}
