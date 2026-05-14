import "@/lib/serverEnv";
import OpenAI from "openai";
import mammoth from "mammoth";
import { createClient } from "@supabase/supabase-js";
import { checkFeatureAccess, incrementLegacyCounter, insertHistory, rateLimit, validateDocxFile } from "@/lib/security";
import { construirContextoJuridico } from "@/lib/ragPro";
import { filtrarDocsPorAlcance, textoAlcance } from "@/lib/alcanceNormativo";
import { generarWordPro } from "@/lib/wordPro";

export const runtime = "nodejs";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function matchDocuments(supabase, vector, modalidadCompra, tipoContrato, alcance, matchCount = 8) {
  const fetchCount = modalidadCompra || tipoContrato ? Math.max(matchCount * 8, 80) : matchCount;

  const res = await supabase
    .schema("core")
    .rpc("match_documents", {
      query_embedding: vector,
      match_count: fetchCount,
    });

  if (res.error) {
    console.error("RPC match_documents falló:", res.error.message);
    return res;
  }

  const docs = res.data || [];
  const filtrados = filtrarDocsPorAlcance(
    docs,
    modalidadCompra,
    tipoContrato,
    alcance
  ).slice(0, matchCount);

  return {
    ...res,
    data: modalidadCompra || tipoContrato ? filtrados : docs.slice(0, matchCount),
  };
}

////////////////////////////////////////////////////
// 📄 GENERAR WORD
////////////////////////////////////////////////////


//////////////////////////////////////////////////////////
// 🔥 CHUNKING INTELIGENTE
//////////////////////////////////////////////////////////
function dividirTexto(texto) {
  const size = 6000;
  const chunks = [];

  let i = 0;

  while (i < texto.length) {
    let end = i + size;

    while (end < texto.length && texto[end] !== " ") {
      end++;
    }

    chunks.push(texto.slice(i, end).trim());
    i = end;
  }

  return chunks.slice(0, 15); // 🔥 pequeño upgrade
}

//////////////////////////////////////////////////////////
// 🚀 STREAMING RESPONSE
//////////////////////////////////////////////////////////
export async function POST(req) {

////////////////////////////////////////////////////
// 🔐 SUPABASE + USUARIO
////////////////////////////////////////////////////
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

////////////////////////////////////////////////////
// 🔐 VALIDACIÓN DE ACCESO, PLAN Y RATE LIMIT
////////////////////////////////////////////////////
if (!user) {
  return new Response(
    JSON.stringify({ error: "No autenticado" }),
    { status: 401 }
  );
}

const limited = rateLimit(req, `analizar-bases:${user.id}`, { limit: 2, windowMs: 5 * 60_000 });
if (!limited.ok) {
  return new Response(
    JSON.stringify({ error: "RATE_LIMIT", mensaje: limited.error }),
    { status: limited.status }
  );
}

const acceso = await checkFeatureAccess(user.id, "auditoria_rapida");
if (!acceso.ok) {
  return new Response(
    JSON.stringify({ error: acceso.code, mensaje: acceso.message }),
    { status: acceso.status }
  );
}

const db = acceso.service;
const sub = acceso.sub;

////////////////////////////////////////////////////

const encoder = new TextEncoder();

const stream = new ReadableStream({
  async start(controller) {
    try {
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({ step: "inicio" })}\n\n`)
      );

      const formData = await req.formData();
      const file = formData.get("file");
      const modalidadCompra = String(formData.get("modalidadCompra") || "");
      const tipoContrato = String(formData.get("tipoContrato") || "");
      const alcance = String(formData.get("alcance") || "especifica,general");

      if (!file) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({
            step: "error",
            message: "No se recibió archivo",
          })}\n\n`)
        );
        controller.close();
        return;
      }

      const validacionArchivo = validateDocxFile(file);

      if (!validacionArchivo.ok) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({
            step: "error",
            message: validacionArchivo.error,
          })}\n\n`)
        );
        controller.close();
        return;
      }

      const buffer = Buffer.from(await file.arrayBuffer());

      const { value: texto } = await mammoth.extractRawText({ buffer });

      if (!texto || texto.length < 50) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({
            step: "error",
            message: "Documento vacío",
          })}\n\n`)
        );
        controller.close();
        return;
      }

      const chunks = dividirTexto(texto);

      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({
            step: "chunks",
            total: chunks.length,
          })}\n\n`
        )
      );

      let hallazgos = [];
      let contextoGlobal = ""; // 🔥 FIX

      //////////////////////////////////////////////////////
      // 🔥 LOOP CHUNKS
      //////////////////////////////////////////////////////
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];

        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              step: "progreso",
              actual: i + 1,
              total: chunks.length,
            })}\n\n`
          )
        );

        const consultaChunk = `
        Modalidad de compra seleccionada: ${modalidadCompra || "No indicada"}
        Tipo de contrato seleccionado: ${tipoContrato || "No indicado"}
        Alcance normativo seleccionado: ${textoAlcance(alcance)}
        Documento a analizar:
        ${chunk}
        `;

        const emb = await openai.embeddings.create({
          model: "text-embedding-3-small",
          input: consultaChunk,
        });

        const { data: docs } = await matchDocuments(
          db,
          emb.data[0].embedding,
          modalidadCompra,
          tipoContrato,
          alcance,
          8
        );

        let docsFiltrados = docs
          ?.filter(d => (d.similarity || 0) > 0.70)
          ?.slice(0, 6) || [];

        // Fallback: si el umbral deja sin fuentes, usar las 3 mejores
        if (!docsFiltrados.length && docs?.length) {
          docsFiltrados = docs.slice(0, 3);
        }

        const contexto = construirContextoJuridico(docsFiltrados);

        const fuentesAutorizadas = docsFiltrados
          .map((d, idx) => {
            return `
        FUENTE ${idx + 1}
        ID: ${d.id || ""}
        ARTICULO: ${d.articulo || "Sin artículo específico"}
        NORMA: ${d.norma || "Sin norma"}
        TEMA: ${d.tema || ""}
        SUBTEMA: ${d.subtema || ""}
        RESUMEN: ${d.resumen || ""}
        CLASIFICACION: ${d.clasificacion || d.tipo_norma || ""}
        MECANISMO: ${d.mecanismo_compra || ""}
        `;
          })
          .join("\n");

        // 🔥 FIX CLAVE
        if (contextoGlobal.length < 14000) {
          contextoGlobal += contexto.slice(0, 2500) + "\n\n";
        }

        const res = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          temperature: 0,
          messages: [
            {
              role: "system",
              content: `
              Eres auditor experto en bases administrativas de licitaciones públicas en Chile.

              OBJETIVO:
              Detectar SOLO problemas relevantes y verificables en el texto.
              Validar coherencia normativa con el CONTEXTO.

              Si una cláusula contradice normativa:
              → marcar como OBSERVACIÓN CRÍTICA

              Detectar:
              - contradicción normativa
              - error legal
              - incumplimiento DS 661

              CRITERIO DE FILTRO:
              Reportar SOLO si el problema:

              ✔ afecta igualdad de oferentes
              ✔ afecta evaluación
              ✔ afecta legalidad
              ✔ afecta ejecución contractual
              ✔ inconsistencias numéricas (montos, plazos, porcentajes)
              ✔ diferencias entre cifras dentro del mismo documento
              ✔ errores evidentes en valores (ej: 5.000.000 vs 500.000)
              ✔ contradicciones entre números y texto

              PRIORIDAD ALTA:
              - inconsistencias entre montos escritos y montos numéricos
              - inconsistencias entre porcentajes y montos
              - inconsistencias entre plazos mínimos y máximos
              - diferencias entre fechas, días corridos y días hábiles

              IMPORTANTE:
              Usar TEXTO LEGAL completo para validar consistencia normativa.
              No basarse solo en resúmenes.
              Validar coherencia de números en el documento:
              - comparar montos entre secciones
              - detectar diferencias entre cifras escritas en texto y números
              - detectar errores evidentes de digitación
              Si existe inconsistencia → reportar como observación moderada o crítica según impacto.

              FORMATO OBLIGATORIO:

              Cada observación debe incluir:

              1. TITULO CORTO
              2. CITA TEXTUAL EXACTA ENTRE COMILLAS
              3. EXPLICACIÓN BREVE DEL IMPACTO (máx 2 líneas)
              4. FUNDAMENTO: usar SOLO una fuente de FUENTES AUTORIZADAS PARA FUNDAMENTO
              5. RECOMENDACIÓN: acción concreta para corregir

              Ejemplo correcto:

              "Inconsistencia en plazo de ejecución"
              Cita: "PLAZO MINIMO: 30 días / PLAZO MAXIMO: 60 días"
              Impacto: No se especifica si son días hábiles o corridos, lo que puede afectar la comparabilidad de ofertas.

              PROHIBIDO:
              - inventar
              - generalizar
              - resumir sin citar
              - sin cita → eliminar
              - usar frases genéricas como "podría afectar" sin base
              - generar más de 3 observaciones por chunk
              - omitir inconsistencias numéricas relevantes
              - eliminar inconsistencias entre montos escritos en palabras y montos expresados en números
              - reemplazar fundamentos por normas no contenidas en FUENTES AUTORIZADAS
              - repetir observaciones sobre el mismo problema
              - reportar diferencias menores sin impacto jurídico real

              SI NO hay problemas:
              → "sin hallazgos relevantes"
              `
            },
            {
              role: "user",
              content: `
              CONTEXTO JURÍDICO:
              ${contexto}

              FUENTES AUTORIZADAS PARA FUNDAMENTO:
              ${fuentesAutorizadas}

              MARCO SELECCIONADO POR EL USUARIO:
              Modalidad de compra: ${modalidadCompra || "No indicada"}
              Tipo de contrato: ${tipoContrato || "No indicado"}

              DOCUMENTO:
              ${chunk}

              Analiza con criterio profesional.
              `,
            },
          ],
        });

        const content = res?.choices?.[0]?.message?.content || "";
        hallazgos.push(content);
      }
      
      ////////////////////////////////////////////////////
      // 🔥 LIMPIEZA DE HALLAZGOS (AQUÍ VA)
      ////////////////////////////////////////////////////
      hallazgos = hallazgos
        .filter(h => h && typeof h === "string")
        .map(h => h.trim())
        .filter(h => !h.toLowerCase().includes("sin hallazgos"))
        .filter(h => /cita\s*:|\"/i.test(h))
        .filter(h => h.length > 100); // más estricto
    
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({ step: "analizando" })}\n\n`)
      );
      //////////////////////////////////////////////////////
      // 🔥 CONSOLIDACIÓN FINAL
      //////////////////////////////////////////////////////
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ step: "finalizando" })}\n\n`
        )
      );
      

      const final = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        temperature: 0,
        messages: [
        {
          role: "system",
          content: `
          Eres auditor senior.

          DEVUELVE SIEMPRE EN JSON VÁLIDO.

          FORMATO OBLIGATORIO:

          {
            "observaciones": [
              {
                "titulo": "texto corto",
                "cita": "texto exacto copiado del documento",
                "impacto": "explicación breve y concreta",
                "fundamento": "solo norma, artículo o regla presente en el CONTEXTO JURÍDICO; si no existe, usar No identificado en base jurídica cargada",
                "recomendacion": "acción práctica para corregir",
                "categoria": "garantía | plazo | admisibilidad | evaluación | pago | multa | documento | otro",
                "nivel": "critica | moderada | riesgo"
              }
            ]
          }

          REGLAS:

          - "cita" debe ser texto literal del documento
          - mínimo 10 palabras en cita
          - sin cita → eliminar observación
          - máximo 6 observaciones finales
          - eliminar observaciones duplicadas o muy similares
          - si hay varias observaciones sobre el mismo tema, conservar solo la más grave
          - ordenar por gravedad e impacto práctico
          - priorizar incumplimientos normativos directos sobre recomendaciones generales

          CRITERIO DE NIVEL:

          Usar "critica" SOLO si:
          - existe contradicción directa con una norma recuperada desde la base jurídica
          - afecta admisibilidad de ofertas
          - altera igualdad de oferentes
          - altera evaluación
          - altera monto disponible o garantía de forma material
          - puede provocar invalidación del procedimiento

          Usar "moderada" si:
          - existe ambigüedad relevante
          - falta precisión en plazo, monto, documento o criterio
          - puede afectar comparabilidad de ofertas
          - requiere aclaración o corrección, pero no invalida por sí sola

          Usar "riesgo" si:
          - es una mejora preventiva
          - hay posible confusión interpretativa
          - falta precisión menor
          - no hay infracción normativa directa

          PROHIBIDO marcar como "critica" una observación basada solo en recomendación general.
          PROHIBIDO marcar como "critica" si el fundamento es "No identificado en base jurídica cargada".

          - mantener siempre las inconsistencias numéricas relevantes si existen
          - no eliminar observaciones sobre montos, porcentajes, plazos o fechas por deduplicación
          - El campo "fundamento" SOLO puede usar normas, artículos o reglas mencionadas expresamente en el CONTEXTO JURÍDICO.
          - PROHIBIDO usar normas externas que no estén en el CONTEXTO JURÍDICO.
          - PROHIBIDO mencionar Código del Trabajo, Ley 16.744, Ley 20.123, Ley 19.880, dictámenes u otras normas si no aparecen en el CONTEXTO JURÍDICO.
          - Si no hay fundamento normativo claro en el CONTEXTO JURÍDICO, escribir exactamente: No identificado en base jurídica cargada.
          - No completar fundamentos con conocimiento general del modelo.
          - Antes de usar "No identificado en base jurídica cargada", revisar si el CONTEXTO JURÍDICO contiene una fuente relacionada por tema, artículo, resumen, garantía, plazo, adjudicación, evaluación, bases, cumplimiento o ejecución contractual.
          - Si existe una fuente relacionada, usar como fundamento el artículo y resumen de esa fuente.

          CLASIFICACIÓN DEL FUNDAMENTO:

          - Si la fuente jurídica recuperada se relaciona directamente con la observación:
            escribir:
            Fundamento directo: [artículo] - [norma]. [resumen breve]

          - Si la fuente jurídica recuperada se relaciona solo de forma general:
            escribir:
            Fuente relacionada: [artículo o fuente] - [norma]. [resumen breve]

          - Si no existe relación clara con ninguna fuente recuperada:
            escribir exactamente:
            No identificado en base jurídica cargada

          REGLAS:
          - No forzar artículos.
          - No usar "Artículo ?" bajo ninguna circunstancia.
          - No inventar normas externas.
          - No usar fundamentos genéricos si existe artículo específico en el CONTEXTO JURÍDICO.
          
          - El fundamento debe usar este formato:
            Artículo o fuente: [ARTICULO de FUENTES AUTORIZADAS] - [NORMA]. [RESUMEN breve]

          - Si la fuente no tiene artículo específico:
            usar exactamente:
            Fuente relacionada sin artículo específico - [NORMA]. [RESUMEN breve]

          - PROHIBIDO escribir:
            Artículo ?
            artículo no identificado
            norma aplicable sin especificar

          - Priorizar fundamentos del Decreto 661 cuando estén disponibles en el CONTEXTO JURÍDICO.

          SI NO HAY OBSERVACIONES:
          {
            "observaciones": []
          }

          PROHIBIDO:
          - texto fuera del JSON
          - comentarios adicionales
          `,
          },
          {
            role: "user",
            content: `
        MARCO SELECCIONADO POR EL USUARIO:
        Modalidad de compra: ${modalidadCompra || "No indicada"}
        Tipo de contrato: ${tipoContrato || "No indicado"}
        Alcance normativo: ${textoAlcance(alcance)}

        CONTEXTO JURÍDICO:
        ${contextoGlobal}

        HALLAZGOS:
        ${hallazgos.join("\n")}
        `,
          },
        ]
      });
      
      let parsed;

      try {
        parsed = JSON.parse(final.choices[0].message.content);
      } catch (e) {
        console.error("❌ JSON inválido del modelo");
        parsed = { observaciones: [] };
      }

      const observaciones = Array.isArray(parsed.observaciones)
        ? parsed.observaciones
        : [];

      const observacionesFinales = observaciones
        .filter(o => o && o.titulo && o.cita && o.impacto)
        .map(o => {
          let fundamento = String(
            o.fundamento || "No identificado en base jurídica cargada"
          ).trim();

          const fundamentoLower = fundamento.toLowerCase();

          if (
            fundamento.includes("Artículo ?") ||
            fundamento.includes("artículo ?") ||
            fundamento.toLowerCase().includes("artículo no identificado") ||
            fundamento.toLowerCase().includes("norma aplicable sin especificar")
          ) {
            fundamento = "Fuente relacionada sin artículo específico - Base jurídica cargada";
          }

          const normasExternasProhibidas = [
            "código del trabajo",
            "codigo del trabajo",
            "ley 16.744",
            "ley n° 16.744",
            "ley 20.123",
            "ley n° 20.123",
            "ley 19.880",
            "ley n° 19.880",
            "dictamen",
            "contraloría",
            "contraloria",
            "código de ética",
            "codigo de ética",
            "codigo de etica",
            "código de etica",
          ];
          
          if (
            fundamento.includes("Artículo ?") ||
            fundamento.includes("artículo ?") ||
            fundamento.toLowerCase().includes("artículo no identificado")
          ) {
            fundamento = "Fuente relacionada sin artículo específico - Base jurídica cargada";
          }

          if (normasExternasProhibidas.some(n => fundamentoLower.includes(n))) {
            fundamento = "No identificado en base jurídica cargada";
          }

          let nivel = ["critica", "moderada", "riesgo"].includes(
            String(o.nivel || "").toLowerCase()
          )
            ? String(o.nivel || "").toLowerCase()
            : "moderada";

          // Si no hay fundamento en base jurídica, no permitir crítica salvo que sea numérica/material
          const tituloLower = String(o.titulo || "").toLowerCase();
          const impactoLower = String(o.impacto || "").toLowerCase();
          const citaLower = String(o.cita || "").toLowerCase();

          const esInconsistenciaMaterial =
            tituloLower.includes("monto") ||
            tituloLower.includes("presupuesto") ||
            tituloLower.includes("garantía") ||
            tituloLower.includes("garantia") ||
            tituloLower.includes("plazo") ||
            impactoLower.includes("igualdad de oferentes") ||
            impactoLower.includes("evaluación") ||
            impactoLower.includes("evaluacion") ||
            /\$|utm|%|días|dias|fecha|plazo|monto/i.test(citaLower);

          if (
            nivel === "critica" &&
            fundamento === "No identificado en base jurídica cargada" &&
            !esInconsistenciaMaterial
          ) {
            nivel = "moderada";
          }

          return {
            titulo: String(o.titulo || "").trim(),
            cita: String(o.cita || "").trim(),
            impacto: String(o.impacto || "").trim(),
            fundamento,
            recomendacion: String(
              o.recomendacion || "Revisar y ajustar la cláusula observada."
            ).trim(),
            categoria: String(o.categoria || "otro").trim().toLowerCase(),
            nivel,
          };
        })
        .slice(0, 6);

      const informeFinal = JSON.stringify(
        { observaciones: observacionesFinales },
        null,
        2
      );
              
      ////////////////////////////////////////////////////
      // 🔥 SCORING PRO POR CATEGORÍA
      ////////////////////////////////////////////////////
      let score = 100;

      let criticas = observacionesFinales.filter(o => o.nivel === "critica").length;
      let moderadas = observacionesFinales.filter(o => o.nivel === "moderada").length;
      let riesgos = observacionesFinales.filter(o => o.nivel === "riesgo").length;

      // Scoring equilibrado para cliente final
      score -= criticas * 18;
      score -= moderadas * 5;
      score -= riesgos * 2;

      // Penalización adicional solo si hay muchas críticas reales
      if (criticas >= 3) {
        score -= 10;
      }

      if (score < 0) score = 0;
      if (score > 100) score = 100;

      let semaforo = "VERDE";

      if (score < 85) semaforo = "AMARILLO";
      if (score < 55) semaforo = "ROJO";

      // Rojo automático solo si hay 2 o más críticas
      if (criticas >= 2) semaforo = "ROJO";

      ////////////////////////////////////////////////////
      // 💾 GUARDAR EN TU HISTORIAL REAL
      ////////////////////////////////////////////////////
      if (informeFinal && informeFinal.length > 50) {
        await insertHistory(db, {
          user_id: user?.id || null,
          pregunta: "Auditoría de bases administrativas",
          respuesta: informeFinal,
          tipo: "auditoria_rapida",
          score: score,
          metadata: {
            semaforo,
            origen: "analizar-bases",
            modalidadCompra,
            tipoContrato,
            alcanceNormativo: alcance,
            criticas,
            moderadas,
            riesgos,
          },
        });

        await incrementLegacyCounter(db, user.id, sub, "auditoria_rapida");
      }
      
      ////////////////////////////////////////////////////
      // 📄 GENERAR WORD
      ////////////////////////////////////////////////////
      // 🔥 crear documento base desde texto original
      const baseDoc = buffer.toString("base64");

      // 🔥 extraer observaciones desde informe
      // YA NO USAS extraerObservaciones
      // usas observaciones directas del JSON

      if (!observaciones.length) {
        console.warn("⚠️ No se detectaron citas para highlight");
      }

      const observacionesLimpias = observacionesFinales
        .filter(o => o.cita && typeof o.cita === "string")
        .map(o => ({
          ...o,
          cita: o.cita.trim()
        }));

      // 🔥 generar word con highlights + comentarios
      const wordBase64 = await generarWordPro(baseDoc, observacionesLimpias);

      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({
            step: "fin",
            resultado: informeFinal,
            observaciones: observacionesFinales,
            score,
            semaforo,
            word: wordBase64,
          })}\n\n`
        )
      );

      await new Promise(resolve => setTimeout(resolve, 50));
      controller.close();
    } catch (err) {
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({
            step: "error",
            message: err.message,
          })}\n\n`
        )
      );
      await new Promise(resolve => setTimeout(resolve, 50));
      controller.close();
    }
  },
});

return new Response(stream, {
  headers: {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  },
});
}