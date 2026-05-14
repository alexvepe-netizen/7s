import "@/lib/serverEnv";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        global: {
          headers: {
            Authorization: req.headers.get("Authorization") || "",
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const email = user?.email || body.email;

    if (!email) {
      return new Response(JSON.stringify({ error: "Email requerido" }), {
        status: 400,
      });
    }

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || req.headers.get("origin");

    const sessionConfig = {
      mode: "subscription",
      customer_email: email,
      client_reference_id: user?.id || undefined,
      metadata: {
        user_id: user?.id || "",
        email,
        producto: "biblioteca_compras",
      },
      subscription_data: {
        metadata: {
          user_id: user?.id || "",
          email,
          producto: "biblioteca_compras",
        },
      },
      success_url: `${baseUrl}/cuenta?checkout=success`,
      cancel_url: `${baseUrl}/cuenta?checkout=cancel`,
    };

    if (process.env.STRIPE_PREMIUM_PRICE_ID) {
      sessionConfig.line_items = [
        {
          price: process.env.STRIPE_PREMIUM_PRICE_ID,
          quantity: 1,
        },
      ];
    } else {
      sessionConfig.line_items = [
        {
          price_data: {
            currency: "clp",
            product_data: {
              name: "Plan Premium - Biblioteca Compras",
            },
            unit_amount: 9990,
            recurring: {
              interval: "month",
            },
          },
          quantity: 1,
        },
      ];
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    return new Response(JSON.stringify({ url: session.url }), { status: 200 });
  } catch (err) {
    console.error("Error checkout:", err);
    return new Response(JSON.stringify({ error: "Error creando pago" }), {
      status: 500,
    });
  }
}
