import "@/lib/serverEnv";
import { createClient } from "@supabase/supabase-js";
import { checkFeatureAccess, insertHistory, rateLimit } from "@/lib/security";

function limpiar(value = "") {
  return String(value || "")
    .replace(/\uFEFF/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizar(value = "") {
  return limpiar(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function normalizarAlias(value = "") {
  const original = limpiar(value);
  const norm = normalizar(original);

  const aliases = {
    "convenios marco": "Convenio Marco",
    "convenio marco": "Convenio Marco",

    "grandes compras de convenios marco": "Gran Compra Convenio Marco",
    "gran compra convenio marco": "Gran Compra Convenio Marco",
    "gran compra por convenio marco": "Gran Compra Convenio Marco",

    "dialogos competitivos de innovacion": "Diálogo Competitivo de Innovación",
    "dialogo competitivo de innovacion": "Diálogo Competitivo de Innovación",
    "dialogo competitivo de innovación": "Diálogo Competitivo de Innovación",
    "diálogos competitivos de innovación": "Diálogo Competitivo de Innovación",

    "subasta inversa electronica": "Subasta Inversa Electrónica",
    "subasta inversa electrónica": "Subasta Inversa Electrónica",

    "trato directo o contratacion excepcional directa con publicidad":
      "Trato Directo|Contratación Directa con Publicidad",

    "trato directo o contratación excepcional directa con publicidad":
      "Trato Directo|Contratación Directa con Publicidad",

    "contratacion excepcional directa con publicidad":
      "Contratación Directa con Publicidad",

    "contratación excepcional directa con publicidad":
      "Contratación Directa con Publicidad",

    "contratacion directa con publicidad":
      "Contratación Directa con Publicidad",

    "contratación directa con publicidad":
      "Contratación Directa con Publicidad",

    siempre: "Todos",
    general: "Todos",
  };

  return aliases[norm] || original;
}

function dividirPipe(value = "") {
  return limpiar(value)
    .split("|")
    .map((v) => limpiar(v))
    .filter(Boolean);
}

function partesNormalizadas(campo = "") {
  return dividirPipe(campo).flatMap((parte) => {
    const alias = normalizarAlias(parte);
    return dividirPipe(alias).map((v) => normalizar(v));
  });
}

function coincidePipe(campo = "", filtro = "") {
  const filtroAlias = normalizarAlias(filtro);
  const filtrosNorm = partesNormalizadas(filtroAlias);

  if (!filtrosNorm.length) return true;

  const partes = partesNormalizadas(campo);

  if (!partes.length) return false;

  if (partes.includes("todos")) return true;
  if (partes.includes("no aplica")) return true;
  if (partes.includes("no directo")) return true;

  return filtrosNorm.some((filtroNorm) => partes.includes(filtroNorm));
}

function obtenerAlcances(alcance = "") {
  const valores = String(alcance || "")
    .split(",")
    .map((v) => limpiar(v))
    .filter(Boolean);

  if (!valores.length) return ["especifica"];

  return valores;
}

function tipoAlcanceMecanismo(campo = "", modalidadCompra = "") {
  const filtroNorm = normalizar(normalizarAlias(modalidadCompra));

  if (!filtroNorm) return "sin_filtro";

  const partes = partesNormalizadas(campo);

  if (!partes.length) return "sin_mecanismo";

  const contiene = partes.includes(filtroNorm);

  if (!contiene) return "no_coincide";

  if (partes.length === 1) return "especifica";

  return "general";
}

function pasaAlcanceNormativo(row, modalidadCompra, alcance = "") {
  const tieneFiltroModalidad = Boolean(limpiar(modalidadCompra));

  if (!tieneFiltroModalidad) return true;

  const alcancesPermitidos = obtenerAlcances(alcance);
  const tipo = tipoAlcanceMecanismo(row.mecanismo_compra, modalidadCompra);

  return alcancesPermitidos.includes(tipo);
}

function coincideMapa(campoMapa = "", mapaSeleccionado = "") {
  const mapaNorm = normalizar(mapaSeleccionado);

  if (!mapaNorm) return true;

  const temas = dividirPipe(campoMapa).map((v) => normalizar(v));

  return temas.some((tema) => {
    return (
      tema === mapaNorm ||
      tema.includes(mapaNorm) ||
      mapaNorm.includes(tema)
    );
  });
}

function mecanismoFila(row) {
  return row.mecanismo_compra || row.modalidad_compra || "";
}

function filaPasaFiltros(row, modalidadCompra, tipoContrato, alcance) {
  const mecanismo = mecanismoFila(row);

  return (
    coincidePipe(mecanismo, modalidadCompra) &&
    coincidePipe(row.tipo_contrato, tipoContrato) &&
    pasaAlcanceNormativo({ ...row, mecanismo_compra: mecanismo }, modalidadCompra, alcance)
  );
}

async function cargarTodasLasFilas(supabase) {
  const pageSize = 1000;
  let desde = 0;
  let todas = [];

  while (true) {
    const hasta = desde + pageSize - 1;

    const { data, error } = await supabase
      .schema("core")
      .from("base_juridica")
      .select(`
        id,
        texto,
        fuente,
        tipo,
        norma,
        capitulo,
        parrafo,
        articulo,
        clasificacion,
        tipo_norma,
        tema,
        subtema,
        palabras_clave,
        mecanismo_compra,
        modalidad_compra,
        tipo_contrato,
        mapa,
        resumen,
        url
      `)
      .not("mapa", "is", null)
      .order("id", { ascending: true })
      .range(desde, hasta);

    if (error) {
      throw error;
    }

    const lote = data || [];
    todas = todas.concat(lote);

    if (lote.length < pageSize) {
      break;
    }

    desde += pageSize;
  }

  return todas;
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);

    const modalidadCompra = normalizarAlias(
      limpiar(searchParams.get("modalidadCompra"))
    );

    const tipoContrato = normalizarAlias(
      limpiar(searchParams.get("tipoContrato"))
    );

    const alcance = limpiar(searchParams.get("alcance")) || "especifica";
    const mapaSeleccionado = limpiar(searchParams.get("mapa"));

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

    const limited = rateLimit(req, `mapa-consulta:${user.id}`, { limit: 30, windowMs: 60_000 });
    if (!limited.ok) {
      return Response.json({ error: "RATE_LIMIT", mensaje: limited.error }, { status: limited.status });
    }

    let db = supabase;
    let acceso = null;
    if (mapaSeleccionado) {
      acceso = await checkFeatureAccess(user.id, "mapa_consulta");
      if (!acceso.ok) {
        return Response.json({ error: acceso.code, mensaje: acceso.message }, { status: acceso.status });
      }
      db = acceso.service;
    } else {
      try {
        const { createServiceClient } = await import("@/lib/security");
        db = createServiceClient();
      } catch {}
    }

    const filas = await cargarTodasLasFilas(db);

    const filasFiltradas = filas.filter((row) =>
      filaPasaFiltros(row, modalidadCompra, tipoContrato, alcance)
    );

    const temasMap = new Map();

    for (const row of filasFiltradas) {
      const temas = dividirPipe(row.mapa);

      for (const tema of temas) {
        const clave = normalizar(tema);

        if (clave && !temasMap.has(clave)) {
          temasMap.set(clave, tema);
        }
      }
    }

    const mapas = Array.from(temasMap.values()).sort((a, b) =>
      String(a).localeCompare(String(b), "es")
    );

    let resultados = [];

    if (mapaSeleccionado) {
      resultados = filasFiltradas.filter((row) =>
        coincideMapa(row.mapa, mapaSeleccionado)
      );
    }

    if (mapaSeleccionado && acceso?.service) {
      await insertHistory(acceso.service, {
        user_id: user.id,
        pregunta: `Mapa de Consulta: ${mapaSeleccionado}`,
        respuesta: `Resultados encontrados: ${resultados.length}`,
        tipo: "mapa_consulta",
        metadata: {
          modalidadCompra,
          tipoContrato,
          alcance,
          mapa: mapaSeleccionado,
          total: resultados.length,
        },
      });
    }

    console.log("🗺️ mapa-consulta debug", {
      modalidadCompra,
      tipoContrato,
      alcance,
      mapaSeleccionado,
      filasTotales: filas.length,
      filasFiltradas: filasFiltradas.length,
      mapas: mapas.length,
      resultados: resultados.length,
    });

    return Response.json({
      ok: true,
      filtros: {
        modalidadCompra,
        tipoContrato,
        alcance,
        mapa: mapaSeleccionado,
      },
      mapas,
      resultados,
      total: resultados.length,
      debug: {
        filasTotales: filas.length,
        filasFiltradas: filasFiltradas.length,
        mapas: mapas.length,
        resultados: resultados.length,
      },
    });
  } catch (err) {
    console.error("❌ Error mapa-consulta:", err);

    return Response.json(
      { error: err.message || "Error interno del servidor" },
      { status: 500 }
    );
  }
}
