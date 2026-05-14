import "@/lib/serverEnv";
import { requireUser, createServiceClient, getOrCreateSubscription, FEATURE_CONFIG } from "@/lib/security";

function desdePeriodo(sub, plan) {
  if (plan === "free") return sub?.trial_inicio || new Date(Date.now() - 7 * 86400000).toISOString();
  return sub?.fecha_pago || sub?.fecha_inicio || sub?.updated_at || new Date(Date.now() - 30 * 86400000).toISOString();
}

async function contar(service, userId, tipo, desde) {
  const { count } = await service
    .schema("core")
    .from("historial_consultas")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("tipo", tipo)
    .gte("created_at", desde);

  return count || 0;
}

export async function GET(req) {
  try {
    const auth = await requireUser(req);
    if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });

    const service = createServiceClient();
    const user = auth.user;
    const suscripcion = await getOrCreateSubscription(service, user.id);
    const plan = String(suscripcion?.plan || "free").toLowerCase();
    const ilimitado = plan === "ilimitado" || plan === "admin";
    const desde = desdePeriodo(suscripcion, plan);

    const [consultasRealizadas, auditoriasRapidas, auditoriasGuiadas, mapas, mecanismos, historialTotalResp] = await Promise.all([
      contar(service, user.id, "consulta", desde),
      contar(service, user.id, "auditoria_rapida", desde),
      contar(service, user.id, "auditoria_guiada", desde),
      contar(service, user.id, "mapa_consulta", desde),
      contar(service, user.id, "mecanismo_compra", desde),
      service.schema("core").from("historial_consultas").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    ]);

    let diasTrialRestantes = 0;
    if (suscripcion?.trial_fin) {
      const fin = new Date(suscripcion.trial_fin);
      diasTrialRestantes = Math.max(0, Math.ceil((fin.getTime() - Date.now()) / 86400000));
    }

    const limite = (feature) => {
      if (ilimitado) return "ilimitado";
      return FEATURE_CONFIG[feature]?.limits?.[plan] ?? FEATURE_CONFIG[feature]?.limits?.free ?? "-";
    };

    return Response.json({
      user: { id: user.id, email: user.email },
      suscripcion,
      diasTrialRestantes,
      periodoDesde: desde,
      uso: {
        consultasUsadas: consultasRealizadas,
        consultasRealizadas,
        auditoriasRapidas,
        auditoriasGuiadas,
        mapas,
        mecanismos,
        historialTotal: historialTotalResp.count || 0,
      },
      limites: {
        consultas: limite("consulta"),
        auditoriasRapidas: limite("auditoria_rapida"),
        auditoriasGuiadas: limite("auditoria_guiada"),
        mapaContenido: limite("mapa_consulta"),
        mecanismoCompra: limite("mecanismo_compra"),
      },
    });
  } catch (err) {
    console.error("❌ Error cuenta:", err);
    return Response.json({ error: "Error interno" }, { status: 500 });
  }
}
