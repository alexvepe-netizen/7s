import "@/lib/serverEnv";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";
import { checkFeatureAccess, incrementLegacyCounter, insertHistory, rateLimit } from "@/lib/security";
import { construirContextoJuridico } from "@/lib/ragPro";
import { filtrarDocsPorAlcance, textoAlcance } from "@/lib/alcanceNormativo";

export const runtime = "nodejs";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SECCIONES = [
  "objeto",
  "admisibilidad",
  "garantia_seriedad",
  "garantia_fiel_cumplimiento",
  "criterios_evaluacion",
  "plazos",
  "presupuesto",
  "multas",
  "forma_pago",
  "administrador_contrato",
  "termino_contrato",
  "consultas_aclaraciones",
  "anexos",
];

function limpiar(value = "") {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function nombreSeccion(key) {
  const nombres = {
    objeto: "Objeto de la contratación",
    admisibilidad: "Requisitos de admisibilidad",
    garantia_seriedad: "Garantía de seriedad de la oferta",
    garantia_fiel_cumplimiento: "Garantía de fiel cumplimiento",
    criterios_evaluacion: "Criterios de evaluación",
    plazos: "Plazos",
    presupuesto: "Presupuesto",
    multas: "Multas",
    forma_pago: "Forma de pago",
    administrador_contrato: "Administrador del contrato",
    termino_contrato: "Causales de término",
    consultas_aclaraciones: "Consultas y aclaraciones",
    anexos: "Anexos y documentos",
  };

  return nombres[key] || key;
}

async function buscarContexto(supabase, texto, modalidadCompra = "", tipoContrato = "", alcance = "especifica,general") {
  const emb = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: texto.slice(0, 7000),
  });

  let { data: docs, error } = await supabase
    .schema("core")
    .rpc("match_documents", {
      query_embedding: emb.data[0].embedding,
      match_count: modalidadCompra || tipoContrato ? 80 : 8,
    });

  if (error) {
    console.error("❌ Error match_documents:", error);
    return { contexto: "", fuentes: [] };
  }

  const docsPorAlcance = filtrarDocsPorAlcance(
    docs || [],
    modalidadCompra,
    tipoContrato,
    alcance
  );

  let docsFiltrados =
    docsPorAlcance?.filter((d) => (d.similarity || 0) > 0.7)?.slice(0, 6) || [];

  if (!docsFiltrados.length && docsPorAlcance?.length) {
    docsFiltrados = docsPorAlcance.slice(0, 3);
  }

  return {
    contexto: construirContextoJuridico(docsFiltrados),
    fuentes: docsFiltrados.map((d) => ({
      id: d.id,
      articulo: d.articulo,
      norma: d.norma,
      resumen: d.resumen,
      similarity: d.similarity,
      url: d.url,
    })),
  };
}

function normalizarObservaciones(observaciones = [], seccionKey) {
  return observaciones
    .filter((o) => o && o.titulo && o.cita && o.impacto)
    .map((o) => ({
      seccion: seccionKey,
      seccion_nombre: nombreSeccion(seccionKey),
      titulo: limpiar(o.titulo),
      cita: limpiar(o.cita),
      impacto: limpiar(o.impacto),
      fundamento: limpiar(
        o.fundamento || "No identificado en base jurídica cargada"
      ),
      recomendacion: limpiar(
        o.recomendacion || "Revisar y ajustar la sección observada."
      ),
      nivel: ["critica", "moderada", "riesgo"].includes(
        String(o.nivel || "").toLowerCase()
      )
        ? String(o.nivel || "").toLowerCase()
        : "moderada",
    }));
}

export async function POST(req) {
  try {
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

    if (!user) {
      return Response.json({ error: "No autenticado" }, { status: 401 });
    }

    const limited = rateLimit(req, `analizar-secciones:${user.id}`, { limit: 3, windowMs: 5 * 60_000 });
    if (!limited.ok) {
      return Response.json({ error: "RATE_LIMIT", mensaje: limited.error }, { status: limited.status });
    }

    const acceso = await checkFeatureAccess(user.id, "auditoria_guiada");
    if (!acceso.ok) {
      return Response.json({ error: acceso.code, mensaje: acceso.message }, { status: acceso.status });
    }

    const db = acceso.service;
    const sub = acceso.sub;

    const body = await req.json();

    const {
      secciones = {},
      modalidadCompra = "",
      tipoContrato = "",
      alcanceNormativo = ["especifica", "general"],
    } = body;

    const alcance = Array.isArray(alcanceNormativo)
      ? alcanceNormativo.join(",")
      : String(alcanceNormativo || "especifica,general");

    const entradas = SECCIONES.map((key) => ({
      key,
      nombre: nombreSeccion(key),
      texto: limpiar(secciones[key] || ""),
    })).filter((s) => s.texto.length >= 20);

    if (!entradas.length) {
      return Response.json(
        { error: "No hay secciones con texto suficiente para analizar" },
        { status: 400 }
      );
    }

    let observacionesGlobales = [];
    let fuentesGlobales = [];

    for (const entrada of entradas) {
      const consultaContextual = `
      Sección de bases administrativas: ${entrada.nombre}
      Texto seleccionado: ${entrada.texto}
      Modalidad de compra seleccionada: ${modalidadCompra || "No indicada"}
      Tipo de contrato seleccionado: ${tipoContrato || "No indicado"}
      Alcance normativo seleccionado: ${textoAlcance(alcance)}
      Buscar normativa aplicable sobre ${entrada.nombre}, contratación pública, bases administrativas, requisitos, garantías, plazos, evaluación, presupuesto, monto disponible, moneda, impuestos, cumplimiento contractual.
      `;

      const { contexto, fuentes } = await buscarContexto(
        db,
        consultaContextual,
        modalidadCompra,
        tipoContrato,
        alcance
      );

      fuentesGlobales.push(
        ...fuentes.map((f) => ({
          ...f,
          seccion: entrada.key,
          seccion_nombre: entrada.nombre,
        }))
      );

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        temperature: 0,
        messages: [
          {
            role: "system",
            content: `
            Eres auditor jurídico experto en bases administrativas de contratación pública chilena.

            Analiza SOLO la sección entregada.

            Debes detectar problemas concretos, verificables y relevantes.

            Usa SOLO el CONTEXTO JURÍDICO recuperado desde Supabase para el campo fundamento.

            Si no existe fundamento claro en el contexto, escribe exactamente:
            No identificado en base jurídica cargada

            No inventes normas.
            No uses Código del Trabajo, Contraloría, dictámenes u otras normas si no aparecen en el contexto.

            FORMATO OBLIGATORIO JSON:

            {
              "observaciones": [
                {
                  "titulo": "texto corto",
                  "cita": "cita textual exacta de la sección analizada",
                  "impacto": "impacto breve y concreto",
                  "fundamento": "Fundamento directo o fuente relacionada desde el contexto",
                  "recomendacion": "acción concreta para corregir, basada en la fuente jurídica o en la ambigüedad detectada",
                  "nivel": "critica | moderada | riesgo"
                }
              ]
            }

            CRITERIO DE NIVEL:
            
            critica:
            - contradicción normativa directa con una fuente recuperada
            - error de monto, porcentaje o garantía que pueda afectar la igualdad de oferentes
            - requisito de admisibilidad ilegal o arbitrario
            - criterio de evaluación contradictorio o imposible de aplicar
            - cláusula que pueda invalidar el procedimiento
            - Si el fundamento es "No identificado en base jurídica cargada", NO marcar como critica salvo que exista inconsistencia numérica evidente.

            moderada:
            - ambigüedad relevante
            - falta precisión de plazo, monto, documento o criterio
            - puede afectar comparabilidad

            riesgo:
            - mejora preventiva
            - posible confusión interpretativa
            - falta precisión menor

            Reglas:
            - máximo 2 observaciones por sección
            - reportar solo observaciones con impacto jurídico real
            - PROHIBIDO recomendar plazos, porcentajes o montos específicos si no aparecen en el CONTEXTO JURÍDICO.
            - Si no existe plazo, porcentaje o monto normativo en el contexto, recomendar solo aclarar, precisar o justificar la cláusula.
            - Para secciones de garantía, buscar preferentemente fuentes sobre garantía de cumplimiento, garantía de seriedad, cauciones, vigencia, monto, glosa y cumplimiento contractual.
            - Si el contexto contiene una fuente sobre garantías, usarla como fundamento relacionado.
            - no reportar recomendaciones de mejora si no existe incumplimiento o ambigüedad relevante
            - cita mínima de 8 palabras
            - no repetir observaciones similares
            - devolver JSON válido
            - si no hay observaciones, devolver {"observaciones":[]}

            REGLA DE FUNDAMENTO:
            - Si la fuente recuperada se relaciona directamente con la observación, escribir "Fundamento directo: ..."
            - Si la fuente recuperada solo se relaciona de forma general, escribir "Fuente relacionada: ..."
            - No presentar como fundamento directo una norma que solo se relaciona indirectamente.

            REGLA DE REDACCIÓN:
            - No usar títulos categóricos como "no conforme", "ilegal", "incumplimiento" o "contrario a norma" salvo que exista contradicción normativa directa en el CONTEXTO JURÍDICO.
            - Si el problema es falta de claridad, usar títulos como:
              "Falta de claridad en..."
              "Ambigüedad en..."
              "Inconsistencia en..."
              "Necesidad de precisar..."
            - No afirmar incumplimiento si solo existe riesgo o ambigüedad.
            `,
          },
          {
            role: "user",
            content: `
            MARCO SELECCIONADO POR EL USUARIO:
            Modalidad de compra: ${modalidadCompra || "No indicada"}
            Tipo de contrato: ${tipoContrato || "No indicado"}
            Alcance normativo: ${textoAlcance(alcance)}

            SECCIÓN ANALIZADA:
            ${entrada.nombre}

            CONTEXTO JURÍDICO:
            ${contexto}

            TEXTO DE LA SECCIÓN:
            ${entrada.texto}
            `,
          },
        ],
      });

      let parsed = { observaciones: [] };

      try {
        parsed = JSON.parse(completion.choices[0].message.content);
      } catch (err) {
        console.error("❌ JSON inválido en sección:", entrada.key);
      }

      observacionesGlobales.push(
        ...normalizarObservaciones(parsed.observaciones || [], entrada.key)
      );
    }

    observacionesGlobales = observacionesGlobales.slice(0, 6);

    const criticas = observacionesGlobales.filter(
      (o) => o.nivel === "critica"
    ).length;
    const moderadas = observacionesGlobales.filter(
      (o) => o.nivel === "moderada"
    ).length;
    const riesgos = observacionesGlobales.filter(
      (o) => o.nivel === "riesgo"
    ).length;

    let score = 100;

    // Scoring más equilibrado para auditoría guiada
    score -= criticas * 15;
    score -= moderadas * 4;
    score -= riesgos * 2;

    if (criticas >= 3) {
      score -= 10;
    }

    if (score < 0) score = 0;
    if (score > 100) score = 100;

    let semaforo = "VERDE";

    if (score < 85) semaforo = "AMARILLO";
    if (score < 55) semaforo = "ROJO";

    // Rojo automático solo si hay 2 o más críticas reales
    if (criticas >= 2) semaforo = "ROJO";

    const resultado = {
      ok: true,
      score,
      semaforo,
      conteo: {
        total: observacionesGlobales.length,
        criticas,
        moderadas,
        riesgos,
      },
      observaciones: observacionesGlobales,
      fuentes: fuentesGlobales.slice(0, 20),
    };

    await insertHistory(db, {
      user_id: user.id,
      pregunta: "Auditoría guiada de bases administrativas",
      respuesta: JSON.stringify(resultado, null, 2),
      tipo: "auditoria_guiada",
      score,
      metadata: {
        semaforo,
        origen: "analizar-secciones",
        criticas,
        moderadas,
        riesgos,
        secciones: entradas.map((e) => e.key),
        modalidadCompra,
        tipoContrato,
        alcanceNormativo: alcance,
      },
    });

    await incrementLegacyCounter(db, user.id, sub, "auditoria_guiada");

    return Response.json(resultado);
  } catch (err) {
    console.error("❌ Error analizar-secciones:", err);
    return Response.json(
      { error: err.message || "Error analizando secciones" },
      { status: 500 }
    );
  }
}