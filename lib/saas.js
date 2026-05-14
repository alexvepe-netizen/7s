export const PLANES = {
  free: {
    nombre: "Free Trial",
    consultas_mes: 3,
    auditorias_rapidas_mes: 2,
    auditorias_guiadas_mes: 2,
    mapa_contenido_mes: 3,
    mecanismo_compra_mes: 3,
    dias_trial: 7,
  },
  premium: {
    nombre: "Premium",
    consultas_mes: 100,
    auditorias_rapidas_mes: 10,
    auditorias_guiadas_mes: 10,
    mapa_contenido_mes: 100,
    mecanismo_compra_mes: 100,
    dias_trial: 30,
  },
  ilimitado: {
    nombre: "Ilimitado",
    consultas_mes: null,
    auditorias_rapidas_mes: null,
    auditorias_guiadas_mes: null,
    mapa_contenido_mes: null,
    mecanismo_compra_mes: null,
    dias_trial: null,
  },
};

export function normalizarPlan(plan = "free") {
  const key = String(plan || "free").toLowerCase();
  return PLANES[key] ? key : "free";
}

export function calcularTrialRestante(trialFin) {
  if (!trialFin) return 0;

  const fin = new Date(trialFin).getTime();
  const ahora = Date.now();
  const diff = fin - ahora;

  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function estadoAcceso(sub) {
  if (!sub) {
    return {
      plan: "free",
      estado: "trial",
      activo: true,
      motivo: "trial_no_creado",
    };
  }

  const plan = normalizarPlan(sub.plan);

  if (plan === "ilimitado") {
    return {
      plan: "ilimitado",
      estado: sub.estado || "activo",
      activo: true,
      motivo: "ilimitado_activo",
    };
  }

  if (plan === "premium") {
    return {
      plan: "premium",
      estado: sub.estado,
      activo: sub.estado === "activo",
      motivo: sub.estado === "activo" ? "premium_activo" : "premium_inactivo",
    };
  }

  const dias = calcularTrialRestante(sub.trial_fin);

  return {
    plan: "free",
    estado: sub.estado || "trial",
    activo: dias > 0,
    dias_trial_restantes: dias,
    motivo: dias <= 0 ? "trial_vencido" : "trial_activo",
  };
}
