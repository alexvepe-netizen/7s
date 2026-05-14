import "@/lib/serverEnv";
import { createClient } from "@supabase/supabase-js";

const WINDOW_MS = 60_000;
const buckets = new Map();

export const FEATURE_CONFIG = {
  consulta: {
    historialTipo: "consulta",
    legacyCounter: "consultas_usadas",
    rateLimit: { limit: 10, windowMs: 60_000 },
    limits: { free: 3, premium: 100 },
    windowDays: { free: 7, premium: 30 },
  },
  mapa_consulta: {
    historialTipo: "mapa_consulta",
    legacyCounter: null,
    rateLimit: { limit: 30, windowMs: 60_000 },
    limits: { free: 3, premium: 100 },
    windowDays: { free: 7, premium: 30 },
  },
  mecanismo_compra: {
    historialTipo: "mecanismo_compra",
    legacyCounter: null,
    rateLimit: { limit: 30, windowMs: 60_000 },
    limits: { free: 3, premium: 100 },
    windowDays: { free: 7, premium: 30 },
  },
  auditoria_rapida: {
    historialTipo: "auditoria_rapida",
    legacyCounter: "analisis_usados",
    rateLimit: { limit: 2, windowMs: 5 * 60_000 },
    limits: { free: 2, premium: 10 },
    windowDays: { free: 7, premium: 30 },
  },
  auditoria_guiada: {
    historialTipo: "auditoria_guiada",
    legacyCounter: "auditorias_guiadas_usadas",
    rateLimit: { limit: 3, windowMs: 5 * 60_000 },
    limits: { free: 2, premium: 10 },
    windowDays: { free: 7, premium: 30 },
  },
  exportar_word: {
    historialTipo: null,
    legacyCounter: null,
    rateLimit: { limit: 10, windowMs: 10 * 60_000 },
    limits: { free: 50, premium: 500 },
    windowDays: { free: 7, premium: 30 },
  },
  extraer_docx: {
    historialTipo: null,
    legacyCounter: null,
    rateLimit: { limit: 6, windowMs: 5 * 60_000 },
    limits: { free: 50, premium: 500 },
    windowDays: { free: 7, premium: 30 },
  },
};

export function getClientIp(req) {
  const forwarded = req.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export function createAuthClient(req) {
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

export function createServiceClient() {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE;

  if (!serviceKey) {
    throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY o SUPABASE_SERVICE_KEY en variables de entorno");
  }

  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function requireUser(req) {
  const supabase = createAuthClient(req);
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return { ok: false, status: 401, error: "No autenticado", supabase, user: null };
  }

  return { ok: true, supabase, user };
}

export function rateLimit(req, key, options = {}) {
  const limit = options.limit || 30;
  const windowMs = options.windowMs || WINDOW_MS;
  const now = Date.now();
  const ip = getClientIp(req);
  const bucketKey = `${key}:${ip}`;
  const current = buckets.get(bucketKey) || { count: 0, resetAt: now + windowMs };

  if (current.resetAt <= now) {
    current.count = 0;
    current.resetAt = now + windowMs;
  }

  current.count += 1;
  buckets.set(bucketKey, current);

  if (current.count > limit) {
    return {
      ok: false,
      status: 429,
      retryAfter: Math.ceil((current.resetAt - now) / 1000),
      error: "Demasiadas solicitudes. Intenta nuevamente en unos minutos.",
    };
  }

  return { ok: true };
}

export function normalizePlan(plan = "free") {
  const value = String(plan || "free").toLowerCase();
  if (["premium", "ilimitado", "admin"].includes(value)) return value;
  return "free";
}

export function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export async function getOrCreateSubscription(service, userId) {
  let { data: sub, error } = await service
    .schema("core")
    .from("suscripciones")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(`Error leyendo suscripción: ${error.message}`);

  if (!sub) {
    const now = new Date();
    const trialEnd = addDays(now, 7);

    const { data: created, error: createError } = await service
      .schema("core")
      .from("suscripciones")
      .insert({
        user_id: userId,
        plan: "free",
        estado: "trial",
        consultas_usadas: 0,
        analisis_usados: 0,
        auditorias_guiadas_usadas: 0,
        trial_inicio: now.toISOString(),
        trial_fin: trialEnd.toISOString(),
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      })
      .select("*")
      .single();

    if (createError) throw new Error(`Error creando trial: ${createError.message}`);
    sub = created;
  }

  return sub;
}

export function windowStartForPlan(sub, feature) {
  const cfg = FEATURE_CONFIG[feature] || FEATURE_CONFIG.consulta;
  const plan = normalizePlan(sub?.plan);

  if (plan === "free") {
    return sub?.trial_inicio ? new Date(sub.trial_inicio) : addDays(new Date(), -cfg.windowDays.free);
  }

  if (sub?.fecha_pago) return new Date(sub.fecha_pago);
  if (sub?.fecha_inicio) return new Date(sub.fecha_inicio);
  if (sub?.updated_at) return new Date(sub.updated_at);

  return addDays(new Date(), -(cfg.windowDays[plan] || 30));
}

export async function countFeatureUsage(service, userId, feature, sub) {
  const cfg = FEATURE_CONFIG[feature];
  if (!cfg?.historialTipo) return 0;

  const start = windowStartForPlan(sub, feature);

  const { count, error } = await service
    .schema("core")
    .from("historial_consultas")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("tipo", cfg.historialTipo)
    .gte("created_at", start.toISOString());

  if (error) throw new Error(`Error contando uso: ${error.message}`);
  return count || 0;
}

export async function checkFeatureAccess(userId, feature) {
  const service = createServiceClient();
  const sub = await getOrCreateSubscription(service, userId);
  const cfg = FEATURE_CONFIG[feature] || FEATURE_CONFIG.consulta;
  const plan = normalizePlan(sub?.plan);

  if (plan === "ilimitado" || plan === "admin") {
    return { ok: true, service, sub, plan, used: 0, limit: null };
  }

  if (plan === "premium" && sub.estado !== "activo") {
    return {
      ok: false,
      service,
      sub,
      plan,
      status: 403,
      code: "SIN_ACCESO",
      message: "Tu suscripción no está activa.",
    };
  }

  if (plan === "free") {
    const trialEnd = sub?.trial_fin ? new Date(sub.trial_fin) : null;
    if (!trialEnd || new Date() > trialEnd) {
      return {
        ok: false,
        service,
        sub,
        plan,
        status: 403,
        code: "TRIAL_FINALIZADO",
        message: "Tu periodo gratuito ha finalizado. Suscríbete para continuar.",
      };
    }
  }

  const used = await countFeatureUsage(service, userId, feature, sub);
  const limit = cfg.limits[plan] ?? cfg.limits.free;

  if (used >= limit) {
    return {
      ok: false,
      service,
      sub,
      plan,
      used,
      limit,
      status: 403,
      code: "LIMITE_USO",
      message: `Has alcanzado el límite de uso de esta función para tu plan (${used}/${limit}).`,
    };
  }

  return { ok: true, service, sub, plan, used, limit };
}

export async function incrementLegacyCounter(service, userId, sub, feature) {
  const cfg = FEATURE_CONFIG[feature];
  if (!cfg?.legacyCounter) return;

  const nextValue = Number(sub?.[cfg.legacyCounter] || 0) + 1;

  const { error } = await service
    .schema("core")
    .from("suscripciones")
    .update({
      [cfg.legacyCounter]: nextValue,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  if (error) console.error(`Error actualizando ${cfg.legacyCounter}:`, error.message);
}

export async function insertHistory(service, payload) {
  const { error } = await service
    .schema("core")
    .from("historial_consultas")
    .insert(payload);

  if (error) console.error("Error guardando historial:", error.message);
  return { error };
}

export function validateDocxFile(file, maxMb = Number(process.env.MAX_UPLOAD_MB || 8)) {
  if (!file) return { ok: false, status: 400, error: "No se recibió archivo" };

  const fileName = String(file.name || "");
  const lower = fileName.toLowerCase();

  if (!lower.endsWith(".docx")) {
    return { ok: false, status: 400, error: "Por ahora solo se aceptan archivos Word .docx" };
  }

  const maxBytes = maxMb * 1024 * 1024;
  if (file.size && file.size > maxBytes) {
    return { ok: false, status: 413, error: `El archivo supera el máximo permitido de ${maxMb} MB` };
  }

  return { ok: true, fileName };
}
