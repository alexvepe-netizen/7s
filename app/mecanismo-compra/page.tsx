"use client";

import type React from "react";
import { useMemo, useState } from "react";
import AppShell from "@/components/AppShell";

type Seleccion = {
  paso: string;
  respuesta: string;
  fundamento: string;
};

type Resultado = {
  mecanismo: string;
  descripcion: string;
  fundamento: string;
  advertencias?: string[];
  pasos?: string[];
};

const OPCIONES_MONTO = [
  "Hasta 100 UTM",
  "Más de 100 y hasta 500 UTM",
  "Más de 500 y hasta 1.000 UTM",
  "Más de 1.000 y hasta 5.000 UTM",
  "Más de 5.000 UTM",
  "Más de 25.000 UTM",
];

const OPCIONES_TIPO = [
  "Bien o servicio estandarizado",
  "Bien o servicio no estandarizado",
  "Servicio especializado",
  "Obra",
  "Necesidad innovadora",
  "Emergencia o imprevisto",
  "Proveedor único",
  "Compra recurrente",
];

export default function MecanismoCompraPage() {
  const [monto, setMonto] = useState("");
  const [tipoRequerimiento, setTipoRequerimiento] = useState("");
  const [estaEnConvenioMarco, setEstaEnConvenioMarco] = useState("");
  const [mejoresCondicionesFueraCM, setMejoresCondicionesFueraCM] = useState("");
  const [licitacionPreviaDesierta, setLicitacionPreviaDesierta] = useState("");
  const [causalTratoDirecto, setCausalTratoDirecto] = useState("");
  const [variosOrganismos, setVariosOrganismos] = useState("");
  const [requiereInnovacion, setRequiereInnovacion] = useState("");
  const [bienEstandarizadoSinCM, setBienEstandarizadoSinCM] = useState("");

  function reiniciar() {
    setMonto("");
    setTipoRequerimiento("");
    setEstaEnConvenioMarco("");
    setMejoresCondicionesFueraCM("");
    setLicitacionPreviaDesierta("");
    setCausalTratoDirecto("");
    setVariosOrganismos("");
    setRequiereInnovacion("");
    setBienEstandarizadoSinCM("");
  }

  const selecciones: Seleccion[] = useMemo(() => {
    const lista: Seleccion[] = [];

    if (monto) {
      lista.push({
        paso: "Monto estimado",
        respuesta: monto,
        fundamento:
          "El monto estimado orienta la procedencia de modalidades simplificadas, licitación, gran compra o restricciones superiores.",
      });
    }

    if (tipoRequerimiento) {
      lista.push({
        paso: "Tipo de requerimiento",
        respuesta: tipoRequerimiento,
        fundamento:
          "La naturaleza del bien, servicio, obra o necesidad permite orientar si corresponde catálogo, licitación, procedimiento especial o causal excepcional.",
      });
    }

    if (estaEnConvenioMarco) {
      lista.push({
        paso: "Revisión de Convenio Marco",
        respuesta: estaEnConvenioMarco,
        fundamento:
          "El Convenio Marco debe revisarse como primera opción para bienes y servicios estandarizados de demanda regular.",
      });
    }

    if (mejoresCondicionesFueraCM) {
      lista.push({
        paso: "Mejores condiciones fuera de Convenio Marco",
        respuesta: mejoresCondicionesFueraCM,
        fundamento:
          "Si existen mejores condiciones mediante un procedimiento competitivo, puede evaluarse una licitación pública debidamente fundada.",
      });
    }

    if (licitacionPreviaDesierta) {
      lista.push({
        paso: "Licitación pública previa desierta",
        respuesta: licitacionPreviaDesierta,
        fundamento:
          "La licitación privada es excepcional y se utiliza, entre otros casos, cuando una licitación pública previa fue declarada desierta.",
      });
    }

    if (causalTratoDirecto) {
      lista.push({
        paso: "Causal de trato directo",
        respuesta: causalTratoDirecto,
        fundamento:
          "El trato directo exige una causal específica, resolución fundada y justificación suficiente.",
      });
    }

    if (variosOrganismos) {
      lista.push({
        paso: "Compra coordinada",
        respuesta: variosOrganismos,
        fundamento:
          "Cuando varios organismos requieren el mismo bien o servicio, puede evaluarse una compra coordinada para agrupar demanda.",
      });
    }

    if (requiereInnovacion) {
      lista.push({
        paso: "Necesidad de innovación",
        respuesta: requiereInnovacion,
        fundamento:
          "Las necesidades complejas o innovadoras pueden justificar procedimientos especiales de innovación.",
      });
    }

    if (bienEstandarizadoSinCM) {
      lista.push({
        paso: "Bien o servicio estandarizado sin Convenio Marco",
        respuesta: bienEstandarizadoSinCM,
        fundamento:
          "Si el bien o servicio es estandarizado y no está en Convenio Marco, puede evaluarse subasta inversa electrónica si corresponde.",
      });
    }

    return lista;
  }, [
    monto,
    tipoRequerimiento,
    estaEnConvenioMarco,
    mejoresCondicionesFueraCM,
    licitacionPreviaDesierta,
    causalTratoDirecto,
    variosOrganismos,
    requiereInnovacion,
    bienEstandarizadoSinCM,
  ]);

  const resultado = useMemo<Resultado | null>(() => {
    if (!monto || !tipoRequerimiento) return null;

    if (monto === "Más de 25.000 UTM") {
      return {
        mecanismo: "Revisión especial previa",
        descripcion:
          "El monto informado excede el límite referencial indicado para adquisiciones mediante Convenio Marco. Se recomienda evaluar un procedimiento competitivo y revisar autorización, planificación y estrategia de compra.",
        fundamento:
          "El documento base indica que el monto máximo permitido para adquisiciones mediante Convenio Marco es de 25.000 UTM, con una regla especial de 1.000 UTM para pasajes aéreos.",
        advertencias: [
          "Si el monto supera 5.000 UTM o la evaluación reviste gran complejidad, elaborar Análisis Técnico y Económico antes de las Bases o de la celebración del contrato.",
          "Revisar si existen reglas especiales aplicables al objeto contractual.",
          "Fundar adecuadamente la decisión de compra.",          
          "Evaluar licitación pública u otro procedimiento legalmente procedente.",
        ],
      };
    }

    if (variosOrganismos === "Sí") {
      return {
        mecanismo: "Compra Coordinada",
        descripcion:
          "La necesidad podría abordarse como compra coordinada si varios organismos públicos requieren el mismo bien o servicio.",
        fundamento:
          "La compra coordinada permite agrupar demanda de varios organismos para obtener mejores condiciones comerciales.",
        pasos: [
          "Coordinar organismos participantes.",
          "Definir intención de compra común.",
          "Aplicar la modalidad que corresponda, como Convenio Marco o Licitación Pública.",
        ],
      };
    }

    if (
      causalTratoDirecto === "Proveedor único" ||
      causalTratoDirecto === "Emergencia o imprevisto" ||
      causalTratoDirecto === "Seguridad nacional o confidencialidad" ||
      causalTratoDirecto === "Proveedor con experiencia comprobada"
    ) {
      return {
        mecanismo: "Trato Directo o Contratación Excepcional Directa",
        descripcion:
          "La compra podría tramitarse por trato directo si existe una causal legal o reglamentaria debidamente acreditada.",
        fundamento:
          "El trato directo se aplica en circunstancias específicas, como proveedor único, emergencia, servicios confidenciales, seguridad nacional o proveedores con experiencia comprobada, siempre mediante resolución fundada.",
        advertencias: [
          "No basta la conveniencia administrativa.",
          "Debe existir causal expresa y antecedentes de respaldo.",
          "Si supera 1.000 UTM, revisar publicación previa de intención de compra cuando corresponda.",
        ],
        pasos: [
          "Identificar causal específica.",
          "Reunir antecedentes que la acrediten.",
          "Emitir resolución fundada.",
          "Publicar en Mercado Público cuando corresponda.",
          "Negociar directamente con el proveedor.",
        ],
      };
    }

    if (licitacionPreviaDesierta === "Sí") {
      return {
        mecanismo: "Licitación Privada",
        descripcion:
          "La compra podría seguir mediante licitación privada si existe una licitación pública previa declarada desierta.",
        fundamento:
          "La licitación privada es un procedimiento excepcional que se utiliza cuando una licitación pública previa fue declarada desierta, invitando proveedores con las mismas bases de la licitación anterior.",
        pasos: [
          "Verificar acto que declaró desierta la licitación pública.",
          "Mantener las bases de la licitación anterior.",
          "Invitar proveedores determinados.",
          "Fundar el uso del procedimiento.",
        ],
      };
    }

    if (requiereInnovacion === "Sí") {
      if (tipoRequerimiento === "Necesidad innovadora") {
        return {
          mecanismo: "Diálogo Competitivo de Innovación o Contratos para la Innovación",
          descripcion:
            "La necesidad podría abordarse mediante un procedimiento especial de innovación si requiere diálogo técnico, desarrollo, validación o adquisición de soluciones innovadoras.",
          fundamento:
            "Los contratos para la innovación están diseñados para adquirir bienes o servicios innovadores que aún no están en el mercado, mientras que el diálogo competitivo de innovación permite abordar necesidades públicas complejas.",
          pasos: [
            "Definir el problema público o necesidad compleja.",
            "Evaluar si la solución existe en el mercado.",
            "Determinar si se requiere diálogo técnico con proveedores.",
            "Estructurar procedimiento especial de innovación.",
          ],
        };
      }
    }

    if (monto === "Hasta 100 UTM") {
      return {
        mecanismo: "Compra Ágil",
        descripcion:
          "La compra podría tramitarse mediante Compra Ágil si el monto no supera 100 UTM y el objeto contractual es compatible con esta modalidad.",
        fundamento:
          "La Compra Ágil se indica para adquisiciones hasta 100 UTM, solicitando al menos tres cotizaciones a proveedores locales y empresas de menor tamaño.",
        advertencias: [
          "Si no se elige la oferta más económica, debe justificarse en la Orden de Compra.",
          "Debe verificarse que no se eluda un procedimiento competitivo mayor.",
        ],
        pasos: [
          "Definir requerimiento.",
          "Solicitar al menos tres cotizaciones a proveedores locales y empresas de menor tamaño.",
          "Comparar condiciones.",
          "Justificar selección si no se elige la más económica.",
          "Emitir Orden de Compra.",
        ],
      };
    }

    if (estaEnConvenioMarco === "Sí" && mejoresCondicionesFueraCM !== "Sí") {
      if (
        monto === "Más de 1.000 y hasta 5.000 UTM" ||
        monto === "Más de 5.000 UTM" ||
        monto === "Más de 25.000 UTM"
      ) {
        return {
          mecanismo: "Gran Compra por Convenio Marco",
          descripcion:
            "Si el bien o servicio está disponible en Convenio Marco y el monto supera 1.000 UTM, corresponde evaluar Gran Compra dentro del catálogo respectivo.",
          fundamento:
            "Para compras superiores a 1.000 UTM mediante Convenio Marco, se debe realizar una Gran Compra, evaluando propuestas de los proveedores de la categoría.",
          pasos: [
            "Verificar disponibilidad en catálogo.",
            "Revisar categoría aplicable.",
            "Realizar Gran Compra.",
            "Evaluar propuestas de proveedores de la categoría.",
            "Emitir Orden de Compra al proveedor seleccionado.",
          ],
        };
      }

      return {
        mecanismo: "Convenio Marco",
        descripcion:
          "Si el bien o servicio está disponible en catálogo, puede emitirse Orden de Compra directamente al proveedor adjudicado, salvo que existan mejores condiciones fuera del catálogo debidamente evaluadas.",
        fundamento:
          "El Convenio Marco es la primera opción a revisar para bienes y servicios estandarizados con demanda regular.",
        pasos: [
          "Acceder al catálogo electrónico.",
          "Verificar disponibilidad del bien o servicio.",
          "Comparar condiciones disponibles.",
          "Emitir Orden de Compra al proveedor adjudicado.",
        ],
      };
    }

    if (bienEstandarizadoSinCM === "Sí") {
      return {
        mecanismo: "Subasta Inversa Electrónica",
        descripcion:
          "Si se trata de bienes o servicios estandarizados que no están en Convenio Marco, puede evaluarse Subasta Inversa Electrónica.",
        fundamento:
          "La Subasta Inversa Electrónica se aplica a bienes y servicios estandarizados no disponibles en Convenio Marco, permitiendo ofertas sucesivas y competencia en precios.",
        pasos: [
          "Confirmar que el bien o servicio es estandarizado.",
          "Verificar que no está en Convenio Marco.",
          "Definir especificaciones claras.",
          "Realizar procedimiento de subasta inversa electrónica.",
        ],
      };
    }

    if (
      estaEnConvenioMarco === "No" ||
      mejoresCondicionesFueraCM === "Sí" ||
      monto === "Más de 100 y hasta 500 UTM" ||
      monto === "Más de 500 y hasta 1.000 UTM" ||
      monto === "Más de 1.000 y hasta 5.000 UTM" ||
      monto === "Más de 5.000 UTM" ||
      monto === "Más de 25.000 UTM"
    ) {
      return {
        mecanismo: "Licitación Pública",
        descripcion:
          "La regla general recomendable es realizar una licitación pública cuando el bien o servicio no está disponible en Convenio Marco o cuando se pueden obtener mejores condiciones mediante un proceso competitivo.",
        fundamento:
          "La licitación pública procede cuando el bien o servicio no está disponible en Convenio Marco o cuando se estima que pueden obtenerse mejores condiciones mediante competencia.",
        pasos: [
          "Si el monto supera 5.000 UTM o la evaluación reviste gran complejidad, elaborar Análisis Técnico y Económico antes de las Bases o de la celebración del contrato.",
          "Elaborar bases de licitación claras y detalladas.",
          "Publicar en Mercado Público.",
          "Recibir ofertas.",
          "Evaluar objetivamente según criterios establecidos.",
          "Adjudicar la oferta más conveniente.",
        ],
      };
    }

    return {
      mecanismo: "Revisión jurídica del caso",
      descripcion:
        "Con los antecedentes ingresados no es posible determinar una modalidad única. Se recomienda revisar Convenio Marco, monto, objeto contractual, causales excepcionales y competencia disponible.",
      fundamento:
        "La elección del mecanismo depende de las necesidades institucionales, el tipo de bien o servicio y el monto estimado de la compra.",
    };
  }, [
    monto,
    tipoRequerimiento,
    estaEnConvenioMarco,
    mejoresCondicionesFueraCM,
    licitacionPreviaDesierta,
    causalTratoDirecto,
    variosOrganismos,
    requiereInnovacion,
    bienEstandarizadoSinCM,
  ]);

  const requiereAcuerdoConcejo =
    monto === "Más de 500 y hasta 1.000 UTM" ||
    monto === "Más de 1.000 y hasta 5.000 UTM" ||
    monto === "Más de 5.000 UTM" ||
    monto === "Más de 25.000 UTM";

  const requiereAnalisisTecnicoEconomico =
    monto === "Más de 5.000 UTM" ||
    monto === "Más de 25.000 UTM";

  return (
    <AppShell
      active="mecanismo"
      title="¿Qué mecanismo de compra utilizar?"
      subtitle="Flujograma interactivo para orientar la modalidad de contratación pública."
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) 420px",
          gap: 18,
          alignItems: "start",
        }}
      >
        <main style={{ display: "grid", gap: 18 }}>
          <section style={cardStyle}>
            <h2 style={sectionTitle}>Flujo de decisión</h2>
            <p style={muted}>
              Responde de lo general a lo específico. La ruta sugerida se irá formando automáticamente.<br />
              Recuerda siempre revisar si el producto requerido se encuentra disponible en el módulo de Economía Circular.
            </p>

            <Paso
              numero="1"
              titulo="Monto estimado de la compra"
              descripcion="Selecciona el tramo aproximado del requerimiento."
            >
              <BubbleGroup
                opciones={OPCIONES_MONTO}
                value={monto}
                onChange={setMonto}
              />
            </Paso>

            <Paso
              numero="2"
              titulo="Naturaleza del requerimiento"
              descripcion="Selecciona la categoría que mejor describe la necesidad."
            >
              <BubbleGroup
                opciones={OPCIONES_TIPO}
                value={tipoRequerimiento}
                onChange={setTipoRequerimiento}
              />
            </Paso>

            {monto && tipoRequerimiento && (
              <>
                <Paso
                  numero="3"
                  titulo="¿El bien o servicio está disponible en Convenio Marco?"
                  descripcion="El Convenio Marco es la primera opción que debe revisarse para bienes y servicios estandarizados."
                >
                  <BubbleGroup
                    opciones={["Sí", "No", "No estoy seguro"]}
                    value={estaEnConvenioMarco}
                    onChange={setEstaEnConvenioMarco}
                  />
                </Paso>

                {estaEnConvenioMarco === "Sí" && (
                  <Paso
                    numero="4"
                    titulo="¿Existen mejores condiciones fuera del Convenio Marco?"
                    descripcion="Si existen mejores condiciones en un procedimiento competitivo, puede evaluarse licitación pública debidamente fundada."
                  >
                    <BubbleGroup
                      opciones={["Sí", "No", "No estoy seguro"]}
                      value={mejoresCondicionesFueraCM}
                      onChange={setMejoresCondicionesFueraCM}
                    />
                  </Paso>
                )}

                <Paso
                  numero="5"
                  titulo="¿Existe una licitación pública previa declarada desierta?"
                  descripcion="Este antecedente puede habilitar licitación privada o, según el caso, trato directo."
                >
                  <BubbleGroup
                    opciones={["Sí", "No", "No aplica"]}
                    value={licitacionPreviaDesierta}
                    onChange={setLicitacionPreviaDesierta}
                  />
                </Paso>

                <Paso
                  numero="6"
                  titulo="¿Existe una causal excepcional de trato directo?"
                  descripcion="Selecciona solo si existe una causal concreta y acreditable."
                >
                  <BubbleGroup
                    opciones={[
                      "No",
                      "Proveedor único",
                      "Emergencia o imprevisto",
                      "Seguridad nacional o confidencialidad",
                      "Proveedor con experiencia comprobada",
                    ]}
                    value={causalTratoDirecto}
                    onChange={setCausalTratoDirecto}
                  />
                </Paso>

                <Paso
                  numero="7"
                  titulo="¿Varios organismos requieren el mismo bien o servicio?"
                  descripcion="Puede ser una señal para evaluar una compra coordinada."
                >
                  <BubbleGroup
                    opciones={["Sí", "No", "No estoy seguro"]}
                    value={variosOrganismos}
                    onChange={setVariosOrganismos}
                  />
                </Paso>

                <Paso
                  numero="8"
                  titulo="¿La necesidad requiere innovación, diálogo técnico o solución no disponible en el mercado?"
                  descripcion="Permite orientar hacia diálogo competitivo de innovación o contratos para la innovación."
                >
                  <BubbleGroup
                    opciones={["Sí", "No", "No estoy seguro"]}
                    value={requiereInnovacion}
                    onChange={setRequiereInnovacion}
                  />
                </Paso>

                <Paso
                  numero="9"
                  titulo="Si no está en Convenio Marco, ¿es un bien o servicio estandarizado?"
                  descripcion="Puede orientar a subasta inversa electrónica cuando corresponda."
                >
                  <BubbleGroup
                    opciones={["Sí", "No", "No estoy seguro"]}
                    value={bienEstandarizadoSinCM}
                    onChange={setBienEstandarizadoSinCM}
                  />
                </Paso>
              </>
            )}
          </section>

          {resultado && (
            <section style={resultadoStyle}>
              {requiereAcuerdoConcejo && (
                <div
                  style={{
                    background: "#fff7ed",
                    border: "1px solid #fed7aa",
                    color: "#9a3412",
                    borderRadius: 12,
                    padding: 14,
                    marginBottom: 16,
                    lineHeight: 1.6,
                    fontWeight: 600,
                  }}
                >
                  <strong>Advertencia municipal:</strong> para contrataciones superiores a
                  500 UTM, debe considerarse el acuerdo del Concejo Municipal para la
                  suscripción del contrato, antes de la formalización contractual.
                </div>
              )}

              {requiereAnalisisTecnicoEconomico && (
                <div
                  style={{
                    background: "#fff7ed",
                    border: "1px solid #fed7aa",
                    color: "#9a3412",
                    borderRadius: 12,
                    padding: 14,
                    marginBottom: 16,
                    lineHeight: 1.6,
                    fontWeight: 600,
                  }}
                >
                  <strong>Hito adicional:</strong> para licitaciones y contrataciones superiores a
                  5.000 UTM, debe elaborarse un Análisis Técnico y Económico antes de la
                  elaboración de las Bases o de la celebración del contrato, según corresponda.
                  Si resulta indispensable consultar a terceros ajenos a los organismos del
                  Estado, dicha consulta debe realizarse mediante consulta pública en el Sistema
                  de Información.
                </div>
              )}

              <div style={{ color: "#166534", fontWeight: 900, fontSize: 13 }}>
                Ruta sugerida
              </div>

              <h2
                style={{
                  margin: "6px 0 8px",
                  color: "#14532d",
                  fontSize: 28,
                  fontWeight: 950,
                }}
              >
                {resultado.mecanismo}
              </h2>

              <p style={{ color: "#166534", lineHeight: 1.7 }}>
                {resultado.descripcion}
              </p>

              <div
                style={{
                  marginTop: 12,
                  background: "#ffffff",
                  border: "1px solid #bbf7d0",
                  borderRadius: 12,
                  padding: 14,
                  color: "#14532d",
                  lineHeight: 1.6,
                }}
              >
                <strong>Fundamento:</strong> {resultado.fundamento}
              </div>

              {resultado.advertencias && resultado.advertencias.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <h3 style={{ color: "#92400e", marginBottom: 8 }}>
                    Advertencias
                  </h3>
                  <ul style={{ margin: 0, paddingLeft: 20, color: "#92400e" }}>
                    {resultado.advertencias.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}

              {resultado.pasos && resultado.pasos.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <h3 style={{ color: "#14532d", marginBottom: 8 }}>
                    Pasos sugeridos
                  </h3>
                  <ol style={{ margin: 0, paddingLeft: 20, color: "#14532d" }}>
                    {resultado.pasos.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ol>
                </div>
              )}
            </section>
          )}
        </main>

        <aside style={sideStyle}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>
                Ruta construida
              </h2>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                Selecciones realizadas y fundamento.
              </p>
            </div>

            <button onClick={reiniciar} style={buttonSecondary}>
              Reiniciar
            </button>
          </div>

          {selecciones.length === 0 ? (
            <div style={emptyStyle}>
              Aún no hay selecciones. Comienza indicando el monto estimado.
            </div>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {selecciones.map((s, index) => (
                <div key={`${s.paso}-${index}`} style={selectionCard}>
                  <div style={{ color: "#2563eb", fontWeight: 900, fontSize: 12 }}>
                    Paso {index + 1}
                  </div>
                  <div style={{ fontWeight: 900, color: "#0f172a", marginTop: 4 }}>
                    {s.paso}
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      background: "#eff6ff",
                      border: "1px solid #bfdbfe",
                      color: "#1d4ed8",
                      borderRadius: 999,
                      padding: "7px 10px",
                      display: "inline-block",
                      fontWeight: 800,
                      fontSize: 13,
                    }}
                  >
                    {s.respuesta}
                  </div>
                  <p style={{ color: "#475569", lineHeight: 1.55, fontSize: 13 }}>
                    {s.fundamento}
                  </p>
                </div>
              ))}
            </div>
          )}

          {resultado && (
            <div style={{ ...selectionCard, marginTop: 14, borderColor: "#86efac" }}>
              <div style={{ color: "#16a34a", fontWeight: 900, fontSize: 12 }}>
                Resultado actual
              </div>
              <div style={{ fontWeight: 950, color: "#14532d", marginTop: 5 }}>
                {resultado.mecanismo}
              </div>
            </div>
          )}

          {requiereAcuerdoConcejo && (
            <div
              style={{
                ...selectionCard,
                marginTop: 14,
                borderColor: "#fed7aa",
                background: "#fff7ed",
                color: "#9a3412",
              }}
            >
              <div style={{ fontWeight: 900, fontSize: 12 }}>
                Hito adicional municipal
              </div>

              <div style={{ marginTop: 6, lineHeight: 1.5 }}>
                Considerar acuerdo del Concejo Municipal para la suscripción del contrato,
                por tratarse de una contratación superior a 500 UTM.
              </div>
            </div>
          )}

          {requiereAnalisisTecnicoEconomico && (
            <div
              style={{
                ...selectionCard,
                marginTop: 14,
                borderColor: "#fed7aa",
                background: "#fff7ed",
                color: "#9a3412",
              }}
            >
              <div style={{ fontWeight: 900, fontSize: 12 }}>
                Hito adicional
              </div>

              <div style={{ marginTop: 6, lineHeight: 1.5 }}>
                Elaborar Análisis Técnico y Económico para contrataciones superiores a
                5.000 UTM. Si se requiere consultar a terceros ajenos al Estado, la consulta
                debe efectuarse públicamente a través del Sistema de Información.
              </div>
            </div>
          )}

        </aside>
      </div>
    </AppShell>
  );
}

function Paso({
  numero,
  titulo,
  descripcion,
  children,
}: {
  numero: string;
  titulo: string;
  descripcion: string;
  children: React.ReactNode;
}) {
  return (
    <div style={pasoStyle}>
      <div style={pasoHeader}>
        <div style={numeroStyle}>{numero}</div>
        <div>
          <h3 style={{ margin: 0, color: "#0f172a", fontSize: 18, fontWeight: 900 }}>
            {titulo}
          </h3>
          <p style={{ margin: "5px 0 0", color: "#64748b", lineHeight: 1.5 }}>
            {descripcion}
          </p>
        </div>
      </div>
      <div style={{ marginTop: 14 }}>{children}</div>
    </div>
  );
}

function BubbleGroup({
  opciones,
  value,
  onChange,
}: {
  opciones: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      {opciones.map((opcion) => {
        const activo = value === opcion;

        return (
          <button
            key={opcion}
            type="button"
            onClick={() => onChange(activo ? "" : opcion)}
            style={{
              border: activo ? "1px solid #16a34a" : "1px solid #cbd5e1",
              background: activo ? "#16a34a" : "#ffffff",
              color: activo ? "#ffffff" : "#0f172a",
              borderRadius: 999,
              padding: "9px 13px",
              fontWeight: 500,
              cursor: "pointer",
              boxShadow: activo
                ? "0 6px 14px rgba(22, 163, 74, 0.18)"
                : "none",
            }}
          >
            {opcion}
          </button>
        );
      })}
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 18,
  padding: 24,
  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)",
};

const sideStyle: React.CSSProperties = {
  ...cardStyle,
  position: "sticky",
  top: 18,
};

const sectionTitle: React.CSSProperties = {
  margin: 0,
  color: "#0f172a",
  fontSize: 26,
  fontWeight: 950,
};

const muted: React.CSSProperties = {
  color: "#64748b",
  lineHeight: 1.6,
};

const pasoStyle: React.CSSProperties = {
  border: "1px solid #e2e8f0",
  borderRadius: 16,
  padding: 18,
  marginTop: 18,
  background: "#f8fafc",
};

const pasoHeader: React.CSSProperties = {
  display: "flex",
  gap: 12,
  alignItems: "flex-start",
};

const numeroStyle: React.CSSProperties = {
  width: 34,
  height: 34,
  borderRadius: 999,
  background: "#2563eb",
  color: "#ffffff",
  display: "grid",
  placeItems: "center",
  fontWeight: 900,
  flexShrink: 0,
};

const resultadoStyle: React.CSSProperties = {
  background: "#f0fdf4",
  border: "1px solid #86efac",
  borderRadius: 18,
  padding: 24,
  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)",
};

const emptyStyle: React.CSSProperties = {
  border: "1px dashed #cbd5e1",
  borderRadius: 14,
  padding: 16,
  color: "#64748b",
  background: "#f8fafc",
};

const selectionCard: React.CSSProperties = {
  border: "1px solid #e2e8f0",
  borderRadius: 14,
  padding: 14,
  background: "#ffffff",
};

const buttonSecondary: React.CSSProperties = {
  background: "#ffffff",
  color: "#2563eb",
  border: "1px solid #2563eb",
  borderRadius: 10,
  padding: "8px 10px",
  cursor: "pointer",
  fontWeight: 850,
};