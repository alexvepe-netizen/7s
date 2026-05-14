"use client";

import { useState } from "react";

type Props = {
  modalidadCompra?: string;
  setModalidadCompra?: (value: string) => void;
  tipoContrato?: string;
  setTipoContrato?: (value: string) => void;
  onModalidadCompraChange?: (value: string) => void;
  onTipoContratoChange?: (value: string) => void;
  alcanceNormativo?: string[];
  onAlcanceNormativoChange?: (value: string[]) => void;
};

const PROCEDIMIENTOS = [
  {
    nombre: "Licitación Pública",
    descripcion:
      "Es el procedimiento de contratación general y obligatorio para las compras del Estado. Es un llamado abierto a todos los interesados a presentar sus ofertas, lo que asegura la igualdad de oportunidades, la libre competencia y la selección de la propuesta más ventajosa para el interés público. Su naturaleza pública garantiza la transparencia y probidad en el uso de los recursos fiscales.",
  },
  {
    nombre: "Licitación Privada",
    descripcion:
      "Es un procedimiento de contratación de carácter excepcional. La entidad compradora invita directamente a un grupo selecto de proveedores. Solo se puede utilizar cuando habiendo realizado una licitación pública previa no hubieron interesados o las ofertas fueron declaradas inadmisibles, debiendo para ello utilizar las mismas bases.",
  },
  {
    nombre: "Compra Ágil",
    descripcion:
      "Es un procedimiento especial de contratación abierto y competitivo, diseñado para la adquisición rápida de bienes y servicios de menor cuantía. Es una vía para responder con mayor flexibilidad a las necesidades operativas urgentes y, en su primera convocatoria, está dirigido únicamente a Empresas de Menor Tamaño (EMT), para compras iguales o inferiores a 100UTM. Es crucial que este procedimiento se realice con transparencia, eficiencia y probidad, describiendo claramente el requerimiento, documentando adecuadamente cada etapa y justificando la selección del proveedor cuando no sea la oferta más económica, evitando el fraccionamiento.",
  },
  {
    nombre: "Convenio Marco",
    descripcion:
      "Es un procedimiento especial de contratación, que consiste en un catálogo electrónico de productos y servicios previamente licitados y aprobados por ChileCompra. Las entidades pueden comprar directamente desde este catálogo, sin necesidad de una nueva licitación.",
  },
  {
    nombre: "Trato Directo",
    descripcion:
      "El Trato Directo o Contratación Excepcional Directa con Publicidad es un procedimiento excepcional que permite contratar sin licitación pública, bajo causales estrictamente reguladas por la Ley N° 19.886 y su Reglamento. Su uso debe estar debidamente fundado, justificado y documentado mediante resolución administrativa, resguardando los principios de probidad, transparencia y eficiencia.",
  },
  {
    nombre: "Compra por Cotización",
    descripcion:
      "Procedimiento especial de contratación que abre un espacio de negociación con un mínimo 3 cotizaciones cuando hay término de contrato anticipado (remanente menor a 1.000 UTM) o contratos con extranjeros ejecutados fuera del país.",
  },
  {
    nombre: "Subasta Inversa Electrónica",
    descripcion:
      "Es un procedimiento abierto y competitivo que aplica a bienes y servicios estandarizados en donde los proveedores interesados podrán competir ofreciendo precios cada vez más bajos.",
  },
  {
    nombre: "Diálogo Competitivo de Innovación",
    descripcion:
      "Es un procedimiento especial de contratación, de carácter competitivo, que contempla un diálogo estructurado con proveedores para identificar y definir soluciones a necesidades complejas, cuando existen diversas alternativas técnicas posibles en el mercado.",
  },
  {
    nombre: "Contratos para la Innovación",
    descripcion:
      "Es un procedimiento especial de contratación, de carácter competitivo, destinado a la adquisición de bienes o la contratación de servicios para satisfacer necesidades o resolver problemas respecto de los cuales no existen productos o servicios adecuados o disponibles en el mercado.",
  },
];

const TIPOS_CONTRATO = [
  {
    nombre: "Adquisición",
    descripcion:
      "Compra de bienes o productos para satisfacer necesidades institucionales.",
  },
  {
    nombre: "Suministro",
    descripcion:
      "Entrega periódica o continuada de bienes, insumos o productos.",
  },
  {
    nombre: "Servicio",
    descripcion:
      "Prestaciones, apoyos técnicos, consultorías, mantenciones u otros servicios.",
  },
  {
    nombre: "Obras",
    descripcion:
      "Ejecución, reparación, construcción o mejoramiento de infraestructura.",
  },
  {
    nombre: "Concesión",
    descripcion:
      "Explotación, administración o prestación bajo régimen concesional.",
  },
];

export default function MarcoCompraSelector({
  modalidadCompra = "",
  setModalidadCompra,
  tipoContrato = "",
  setTipoContrato,
  onModalidadCompraChange,
  onTipoContratoChange,
  alcanceNormativo = ["especifica"],
  onAlcanceNormativoChange,
}: Props) {
  const [descripcionProcedimiento, setDescripcionProcedimiento] = useState("");
  const [descripcionTipo, setDescripcionTipo] = useState("");

  function seleccionarProcedimiento(nombre: string, descripcion: string) {
    const setter = setModalidadCompra || onModalidadCompraChange;

    if (typeof setter !== "function") {
      console.error(
        "MarcoCompraSelector: falta setModalidadCompra o onModalidadCompraChange"
      );
      return;
    }

    if (modalidadCompra === nombre) {
      setter("");
      setDescripcionProcedimiento("");
      return;
    }

    setter(nombre);
    setDescripcionProcedimiento(descripcion);
  }

  function seleccionarTipo(nombre: string, descripcion: string) {
    const setter = setTipoContrato || onTipoContratoChange;

    if (typeof setter !== "function") {
      console.error(
        "MarcoCompraSelector: falta setTipoContrato o onTipoContratoChange"
      );
      return;
    }

    if (tipoContrato === nombre) {
      setter("");
      setDescripcionTipo("");
      return;
    }

    setter(nombre);
    setDescripcionTipo(descripcion);
  }

  function toggleAlcance(valor: string) {
    const actual = Array.isArray(alcanceNormativo)
      ? alcanceNormativo
      : ["especifica"];

    let nuevo = actual.includes(valor)
      ? actual.filter((x) => x !== valor)
      : [...actual, valor];

    if (nuevo.length === 0) {
      nuevo = ["especifica"];
    }

    onAlcanceNormativoChange?.(nuevo);
  }

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #dbe3ef",
        borderRadius: 18,
        padding: 22,
        marginBottom: 24,
        boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)",
      }}
    >
      <h2
        style={{
          margin: 0,
          marginBottom: 6,
          fontSize: 22,
          fontWeight: 800,
          color: "#0f172a",
        }}
      >
        Filtros de la consulta jurídica
      </h2>

      <p
        style={{
          margin: 0,
          marginBottom: 22,
          color: "#64748b",
          fontSize: 14,
        }}
      >
        Si lo desea, puede seleccionar un procedimiento de contratación y un tipo de contrato para enfocar la búsqueda jurídica.<br />
      </p>

      <section style={{ marginBottom: 22 }}>
        <h3
          style={{
            margin: 0,
            marginBottom: 12,
            fontSize: 18,
            fontWeight: 800,
            color: "#0f172a",
          }}
        >
          1. Procedimiento de Contratación
        </h3>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
          }}
        >
          {PROCEDIMIENTOS.map((item) => {
            const activo = modalidadCompra === item.nombre;

            return (
              <button
                key={item.nombre}
                type="button"
                onClick={() =>
                  seleccionarProcedimiento(item.nombre, item.descripcion)
                }
                style={{
                  minHeight: 38,
                  maxHeight: 38,
                  minWidth: 120,
                  maxWidth: 250,
                  padding: "8px 12px",
                  borderRadius: 999,
                  border: activo ? "1px solid #16a34a" : "1px solid #cbd5e1",
                  background: activo ? "#16a34a" : "#f8fafc",
                  color: activo ? "#ffffff" : "#0f172a",
                  cursor: "pointer",
                  fontWeight: 500,
                  fontSize: 14,
                  lineHeight: 1.2,
                  textAlign: "center",
                  boxShadow: activo
                    ? "0 6px 14px rgba(22, 163, 74, 0.22)"
                    : "none",
                }}
              >
                {item.nombre}
              </button>
            );
          })}
        </div>



        {modalidadCompra && (
          <div
            style={{
              marginTop: 18,
              padding: 14,
              border: "1px solid #e2e8f0",
              borderRadius: 14,
              background: "#f8fafc",
            }}
          >
            <div
              style={{
                color: "#0f172a",
                fontSize: 14,
                fontWeight: 900,
                marginBottom: 8,
              }}
            >
              Alcance de normativa a mostrar
            </div>

            <div
              style={{
                display: "flex",
                gap: 12,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  cursor: "pointer",
                  color: "#334155",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                <input
                  type="checkbox"
                  checked={alcanceNormativo.includes("especifica")}
                  onChange={() => toggleAlcance("especifica")}
                />
                Normativa específica del procedimiento seleccionado
              </label>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  cursor: "pointer",
                  color: "#334155",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                <input
                  type="checkbox"
                  checked={alcanceNormativo.includes("general")}
                  onChange={() => toggleAlcance("general")}
                />
                Normativa general aplicable al procedimiento seleccionado
              </label>
            </div>

            <div
              style={{
                marginTop: 8,
                color: "#64748b",
                fontSize: 12,
                lineHeight: 1.45,
              }}
            >
              La normativa específica muestra registros donde el procedimiento aparece solo en mecanismo_compra.
              La normativa general muestra registros donde el procedimiento aparece junto a otros procedimientos.
            </div>
          </div>
        )}

        {descripcionProcedimiento && (
          <div
            style={{
              marginTop: 14,
              background: "#0f172a",
              color: "#ffffff",
              borderRadius: 12,
              padding: "12px 14px",
              fontSize: 14,
              lineHeight: 1.5,
              maxWidth: 1200,
              whiteSpace: "pre-line",
            }}
          >
            <strong>{modalidadCompra}:</strong> {descripcionProcedimiento}
          </div>
        )}
      </section>

      {/*<section>
        <h3
          style={{
            margin: 0,
            marginBottom: 12,
            fontSize: 18,
            fontWeight: 800,
            color: "#0f172a",
          }}
        >
          2. Tipo de contrato
        </h3>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
          }}
        >
          {TIPOS_CONTRATO.map((item) => {
            const activo = tipoContrato === item.nombre;

            return (
              <button
                key={item.nombre}
                type="button"
                onClick={() => seleccionarTipo(item.nombre, item.descripcion)}
                style={{
                  minHeight: 38,
                  maxHeight: 38,
                  minWidth: 110,
                  padding: "8px 12px",
                  borderRadius: 999,
                  border: activo ? "1px solid #16a34a" : "1px solid #cbd5e1",
                  background: activo ? "#16a34a" : "#f8fafc",
                  color: activo ? "#ffffff" : "#0f172a",
                  cursor: "pointer",
                  fontWeight: 500,
                  fontSize: 14,
                  lineHeight: 1.2,
                  textAlign: "center",
                  boxShadow: activo
                    ? "0 6px 14px rgba(22, 163, 74, 0.22)"
                    : "none",
                }}
              >
                {item.nombre}
              </button>
            );
          })}
        </div>

        {descripcionTipo && (
          <div
            style={{
              marginTop: 14,
              background: "#0f172a",
              color: "#ffffff",
              borderRadius: 12,
              padding: "12px 14px",
              fontSize: 14,
              lineHeight: 1.5,
              maxWidth: 1200,
            }}
          >
            <strong>{tipoContrato}:</strong> {descripcionTipo}
          </div>
        )}
      </section>*/}
    </div>
  );
}