import "@/lib/serverEnv";
import { createClient } from "@supabase/supabase-js";

function crearSupabaseUsuario(req) {
  return createClient(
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
}

function crearSupabaseAdmin() {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY;

  if (!serviceKey) {
    throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY o SUPABASE_SERVICE_KEY");
  }

  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, serviceKey);
}

function esCorreoAdmin(email = "") {
  const permitidos = String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);

  return permitidos.includes(String(email || "").toLowerCase());
}

async function contar(query) {
  const { count, error } = await query;

  if (error) {
    console.error("Error contando:", error);
    return 0;
  }

  return count || 0;
}

export async function GET(req) {
  try {
    const supabaseUser = crearSupabaseUsuario(req);

    const {
      data: { user },
      error: userError,
    } = await supabaseUser.auth.getUser();

    if (userError || !user) {
      return Response.json({ error: "No autenticado" }, { status: 401 });
    }

    if (!esCorreoAdmin(user.email)) {
      return Response.json(
        { error: "No autorizado para ver el panel admin" },
        { status: 403 }
      );
    }

    const supabaseAdmin = crearSupabaseAdmin();

    const { data: suscripciones, error: suscripcionesError } =
      await supabaseAdmin
        .schema("core")
        .from("suscripciones")
        .select("user_id, plan, estado");

    if (suscripcionesError) {
      console.error("Error cargando suscripciones:", suscripcionesError);

      return Response.json(
        { error: "Error cargando suscripciones" },
        { status: 500 }
      );
    }

    const usuariosUnicos = new Set(
      (suscripciones || [])
        .map((s) => s.user_id)
        .filter(Boolean)
    );

    const usuarios = usuariosUnicos.size;

    const premium = (suscripciones || []).filter(
      (s) => s.plan === "premium" && s.estado === "activo"
    ).length;

    const ilimitado = (suscripciones || []).filter(
      (s) => s.plan === "ilimitado" && s.estado === "activo"
    ).length;

    const trial = (suscripciones || []).filter(
      (s) =>
        (s.plan === "free" || s.plan === "trial") &&
        (s.estado === "trial" || s.estado === "activo")
    ).length;

    const normas = await contar(
      supabaseAdmin
        .schema("core")
        .from("base_juridica")
        .select("*", { count: "exact", head: true })
    );

    const embeddingsPendientes = await contar(
      supabaseAdmin
        .schema("core")
        .from("base_juridica")
        .select("*", { count: "exact", head: true })
        .is("embedding", null)
    );

    const historial = await contar(
      supabaseAdmin
        .schema("core")
        .from("historial_consultas")
        .select("*", { count: "exact", head: true })
    );

    const consultas = await contar(
      supabaseAdmin
        .schema("core")
        .from("historial_consultas")
        .select("*", { count: "exact", head: true })
        .eq("tipo", "consulta")
    );

    const auditoriasRapidas = await contar(
      supabaseAdmin
        .schema("core")
        .from("historial_consultas")
        .select("*", { count: "exact", head: true })
        .eq("tipo", "auditoria_rapida")
    );

    const auditoriasGuiadas = await contar(
      supabaseAdmin
        .schema("core")
        .from("historial_consultas")
        .select("*", { count: "exact", head: true })
        .eq("tipo", "auditoria_guiada")
    );

    const mapaConsulta = await contar(
      supabaseAdmin
        .schema("core")
        .from("historial_consultas")
        .select("*", { count: "exact", head: true })
        .eq("tipo", "mapa_consulta")
    );

    const { data: ultimasInteracciones, error: ultimasError } =
      await supabaseAdmin
        .schema("core")
        .from("historial_consultas")
        .select("id, pregunta, tipo, score, metadata, created_at")
        .order("created_at", { ascending: false })
        .limit(12);

    if (ultimasError) {
      console.error("Error últimas interacciones:", ultimasError);
    }

    return Response.json({
      ok: true,
      metricas: {
        usuarios,
        premium,
        ilimitado,
        trial,
        normas,
        embeddingsPendientes,
        historial,
        consultas,
        auditoriasRapidas,
        auditoriasGuiadas,
        mapaConsulta,
      },
      ultimasInteracciones: ultimasInteracciones || [],
    });
  } catch (err) {
    console.error("Error admin metricas:", err);

    return Response.json(
      { error: err.message || "Error interno" },
      { status: 500 }
    );
  }
}