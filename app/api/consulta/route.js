import "@/lib/serverEnv";
import { createClient } from "@supabase/supabase-js";
import { checkFeatureAccess, incrementLegacyCounter, insertHistory, rateLimit } from "@/lib/security";
import OpenAI from "openai";
import { construirContextoJuridico } from "@/lib/ragPro";
import { filtrarDocsPorAlcance, textoAlcance } from "@/lib/alcanceNormativo";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function matchDocuments(supabase, vector, modalidadCompra, tipoContrato, alcance, matchCount = 15) {
  const fetchCount = modalidadCompra || tipoContrato ? Math.max(matchCount * 6, 80) : matchCount;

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

export async function POST(req) {
  try {
    const body = await req.json();
    const {
      query,
      modalidadCompra = "",
      tipoContrato = "",
      alcanceNormativo = ["especifica", "general"],
    } = body;

    const alcance = Array.isArray(alcanceNormativo)
      ? alcanceNormativo.join(",")
      : String(alcanceNormativo || "especifica,general");

    if (!query || !String(query).trim()) {
      return Response.json({ error: "Consulta vacía" }, { status: 400 });
    }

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

    const limited = rateLimit(req, `consulta:${user.id}`, { limit: 10, windowMs: 60_000 });
    if (!limited.ok) {
      return Response.json({ error: "RATE_LIMIT", mensaje: limited.error }, { status: limited.status });
    }

    const acceso = await checkFeatureAccess(user.id, "consulta");
    if (!acceso.ok) {
      return Response.json({ error: acceso.code, mensaje: acceso.message }, { status: acceso.status });
    }

    const db = acceso.service;
    const sub = acceso.sub;

    const preguntaEnriquecida = `
Modalidad de compra seleccionada: ${modalidadCompra || "No indicada"}
Tipo de contrato seleccionado: ${tipoContrato || "No indicado"}
Alcance normativo seleccionado: ${textoAlcance(alcance)}
Consulta del usuario: ${query}
`;

    const embeddingResponse = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: preguntaEnriquecida,
    });

    const vector = embeddingResponse.data[0].embedding;

    const { data: docs, error } = await matchDocuments(
      db,
      vector,
      modalidadCompra,
      tipoContrato,
      alcance,
      15
    );

    if (error) {
      console.error(error);
      throw new Error("Error en RAG");
    }

    if (!docs || docs.length === 0) {
      return Response.json({
        respuesta: "RESUMEN EJECUTIVO:\nNo se encontró información suficiente en la base jurídica para responder con seguridad.\n\nFUNDAMENTO:\nNo identificado en base jurídica cargada.\n\nRECOMENDACIÓN PRÁCTICA:\nRevisar la base jurídica o ampliar las fuentes disponibles.",
        fuentes: [],
      });
    }

    const docsFiltrados = docs.slice(0, 6);
    const contexto = construirContextoJuridico(docsFiltrados);

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: `
Eres abogado experto en compras públicas chilenas.

Responde SOLO con base en el contexto jurídico recuperado desde Supabase.

Marco seleccionado por el usuario:
- Modalidad de compra: ${modalidadCompra || "No indicada"}
- Tipo de contrato: ${tipoContrato || "No indicado"}
- Alcance normativo: ${textoAlcance(alcance)}

Tu respuesta debe respetar el alcance normativo seleccionado por el usuario.

FORMATO OBLIGATORIO:

RESUMEN EJECUTIVO:
Redacta un resumen potente y claro. Puede tener hasta 12 líneas. Debe responder directamente la pregunta y mencionar condiciones, excepciones o riesgos relevantes.

FUNDAMENTO:
Cita norma, artículo o fuente usada y explica la condición jurídica.

RECOMENDACIÓN PRÁCTICA:
Entrega pasos concretos para aplicar la respuesta.

REGLAS:
- No inventar normas.
- Si la base no contiene fundamento suficiente, dilo expresamente.
- Priorizar Ley > Reglamento > Dictámenes > Bases.
- No usar emojis.
- No agregar secciones adicionales.
`,
        },
        {
          role: "user",
          content: `
Pregunta:
${query}

Contexto jurídico:
${contexto}
`,
        },
      ],
    });

    const respuestaIA = completion.choices?.[0]?.message?.content || "";

    if (!respuestaIA) {
      throw new Error("OpenAI no devolvió respuesta");
    }

    const respuestaFinal = respuestaIA;

    await insertHistory(db, {
      user_id: user.id,
      pregunta: query,
      respuesta: respuestaFinal,
      tipo: "consulta",
      metadata: {
        modalidadCompra,
        tipoContrato,
        alcanceNormativo: alcance,
      },
    });

    await incrementLegacyCounter(db, user.id, sub, "consulta");

    return Response.json({
      respuesta: respuestaFinal,
      fuentes: docsFiltrados.map((doc, index) => ({
        numero: index + 1,
        id: doc.id,
        norma: doc.norma,
        fuente: doc.fuente,
        tipo: doc.tipo,
        capitulo: doc.capitulo,
        parrafo: doc.parrafo,
        articulo: doc.articulo,
        tema: doc.tema,
        subtema: doc.subtema,
        palabras_clave: doc.palabras_clave,
        clasificacion: doc.clasificacion || doc.tipo_norma,
        mecanismo_compra: doc.mecanismo_compra,
        modalidad_compra: doc.modalidad_compra,
        tipo_contrato: doc.tipo_contrato,
        suministro: doc.suministro,
        adquisicion: doc.adquisicion,
        obras: doc.obras,
        servicios: doc.servicios,
        concesion: doc.concesion,
        resumen: doc.resumen,
        texto: doc.texto,
        vector_base: doc.vector_base,
        similarity: doc.similarity,
        url: doc.url || null,
      })),
    });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
