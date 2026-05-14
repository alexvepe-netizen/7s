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
    "contratacion directa con publicidad": "Contratación Directa con Publicidad",
    "contratación directa con publicidad": "Contratación Directa con Publicidad",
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
  const filtrosNorm = partesNormalizadas(normalizarAlias(filtro));

  if (!filtrosNorm.length) return true;

  const partes = partesNormalizadas(campo);

  if (!partes.length) return false;
  if (partes.includes("todos")) return true;
  if (partes.includes("no aplica")) return true;
  if (partes.includes("no directo")) return true;

  return filtrosNorm.some((filtroNorm) => partes.includes(filtroNorm));
}

function obtenerAlcances(alcance = "") {
  if (Array.isArray(alcance)) {
    return alcance.map((v) => limpiar(v)).filter(Boolean);
  }

  const valores = String(alcance || "")
    .split(",")
    .map((v) => limpiar(v))
    .filter(Boolean);

  if (!valores.length) return ["especifica", "general"];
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

function mecanismoFila(row = {}) {
  return row.mecanismo_compra || row.modalidad_compra || "";
}

function pasaAlcanceNormativo(row = {}, modalidadCompra = "", alcance = "") {
  const tieneFiltroModalidad = Boolean(limpiar(modalidadCompra));

  if (!tieneFiltroModalidad) return true;

  const alcancesPermitidos = obtenerAlcances(alcance);
  const tipo = tipoAlcanceMecanismo(mecanismoFila(row), modalidadCompra);

  return alcancesPermitidos.includes(tipo);
}

function filaPasaFiltrosNormativos(row = {}, modalidadCompra = "", tipoContrato = "", alcance = "") {
  const mecanismo = mecanismoFila(row);

  return (
    coincidePipe(mecanismo, modalidadCompra) &&
    coincidePipe(row.tipo_contrato, tipoContrato) &&
    pasaAlcanceNormativo({ ...row, mecanismo_compra: mecanismo }, modalidadCompra, alcance)
  );
}

function filtrarDocsPorAlcance(docs = [], modalidadCompra = "", tipoContrato = "", alcance = "") {
  return (docs || []).filter((doc) =>
    filaPasaFiltrosNormativos(doc, modalidadCompra, tipoContrato, alcance)
  );
}

function textoAlcance(alcance = "") {
  const valores = obtenerAlcances(alcance);
  const especifica = valores.includes("especifica");
  const general = valores.includes("general");

  if (especifica && general) return "normativa específica y general";
  if (especifica) return "normativa específica";
  if (general) return "normativa general";
  return "normativa específica y general";
}

export {
  limpiar,
  normalizar,
  normalizarAlias,
  dividirPipe,
  partesNormalizadas,
  coincidePipe,
  obtenerAlcances,
  pasaAlcanceNormativo,
  filaPasaFiltrosNormativos,
  filtrarDocsPorAlcance,
  textoAlcance,
};
