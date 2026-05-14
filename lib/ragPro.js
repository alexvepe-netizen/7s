export function limpiarTextoLegal(texto = "") {
  return String(texto || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2200);
}

export function limpiarCampo(texto = "") {
  return String(texto || "")
    .replace(/\s+/g, " ")
    .trim();
}

export function construirContextoJuridico(docs = []) {
  const filtrados = docs
    .filter((d) => d && (d.texto || d.vector_base || d.resumen))
    .sort((a, b) => (b.similarity || 0) - (a.similarity || 0))
    .slice(0, 8);

  return filtrados
    .map((d, index) => {
      const textoLegal = limpiarTextoLegal(d.texto);
      const vectorBase = limpiarCampo(d.vector_base);
      const resumen = limpiarCampo(d.resumen);

      return `
FUENTE ${index + 1}
SIMILITUD: ${Number(d.similarity || 0).toFixed(4)}

NORMA:
${d.norma || "No especificada"}

ARTÍCULO:
${d.articulo || "No especificado"}

CAPÍTULO:
${d.capitulo || "No especificado"}

PÁRRAFO:
${d.parrafo || "No especificado"}

CLASIFICACIÓN:
${d.clasificacion || d.tipo_norma || "No especificada"}

TEMA:
${d.tema || "No especificado"}

SUBTEMA:
${d.subtema || "No especificado"}

PALABRAS CLAVE:
${d.palabras_clave || "No especificadas"}

MECANISMO DE COMPRA:
${d.mecanismo_compra || "No especificado"}

MODALIDAD DE COMPRA:
${d.modalidad_compra || "No especificada"}

TIPO DE CONTRATO:
${d.tipo_contrato || "No especificado"}

APLICACIÓN POR TIPO DE CONTRATO:
- Suministro: ${d.suministro || "No aplica"}
- Adquisición: ${d.adquisicion || "No aplica"}
- Obras: ${d.obras || "No aplica"}
- Servicios: ${d.servicios || "No aplica"}
- Concesión: ${d.concesion || "No aplica"}

RESUMEN:
${resumen}

VECTOR JURÍDICO OPTIMIZADO:
${vectorBase}

TEXTO LEGAL:
${textoLegal}
`;
    })
    .join("\n\n==============================\n\n");
}