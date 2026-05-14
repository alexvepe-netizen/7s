"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AppShell from "@/components/AppShell";
import MarcoCompraSelector from "@/components/MarcoCompraSelector";

type ResultadoMapa = {
  id: number;
  texto?: string;
  fuente?: string;
  tipo?: string;
  norma?: string;
  capitulo?: string;
  parrafo?: string;
  articulo?: string;
  clasificacion?: string;
  tipo_norma?: string;
  tema?: string;
  subtema?: string;
  palabras_clave?: string;
  mecanismo_compra?: string;
  modalidad_compra?: string;
  tipo_contrato?: string;
  mapa?: string;
  resumen?: string;
  url?: string;
};

export default function MapaConsultaPage() {
  const [modalidadCompra, setModalidadCompra] = useState("");
  const [tipoContrato, setTipoContrato] = useState("");
  const [alcanceNormativo, setAlcanceNormativo] = useState<string[]>([
    "especifica",
  ]);

  const [mapas, setMapas] = useState<string[]>([]);
  const [mapaSeleccionado, setMapaSeleccionado] = useState("");

  const [resultados, setResultados] = useState<ResultadoMapa[]>([]);
  const [loadingMapas, setLoadingMapas] = useState(false);
  const [loadingResultados, setLoadingResultados] = useState(false);
  const [abiertos, setAbiertos] = useState<Record<number, boolean>>({});
  const [gruposAbiertos, setGruposAbiertos] = useState<Record<string, boolean>>({});

  useEffect(() => {
    cargarMapas();
    setMapaSeleccionado("");
    setResultados([]);
    setAbiertos({});
  }, [modalidadCompra, tipoContrato, alcanceNormativo]);

  async function obtenerToken() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    return session?.access_token;
  }

  async function cargarMapas() {
    setLoadingMapas(true);

    try {
      const token = await obtenerToken();

      const params = new URLSearchParams();

      if (modalidadCompra) {
        params.set("modalidadCompra", modalidadCompra);
      }

      if (tipoContrato) {
        params.set("tipoContrato", tipoContrato);
      }

      if (alcanceNormativo.length) {
        params.set("alcance", alcanceNormativo.join(","));
      }

      const res = await fetch(`/api/mapa-consulta?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Error cargando mapa de contenido");
        return;
      }

      setMapas(data.mapas || []);
    } catch (err: any) {
      alert(err.message || "Error cargando mapa de contenido");
    } finally {
      setLoadingMapas(false);
    }
  }

  async function cargarResultados(mapa: string) {
    setMapaSeleccionado(mapa);
    setResultados([]);
    setAbiertos({});
    setLoadingResultados(true);

    try {
      const token = await obtenerToken();

      const params = new URLSearchParams();

      if (modalidadCompra) {
        params.set("modalidadCompra", modalidadCompra);
      }

      if (tipoContrato) {
        params.set("tipoContrato", tipoContrato);
      }

      if (alcanceNormativo.length) {
        params.set("alcance", alcanceNormativo.join(","));
      }

      params.set("mapa", mapa);

      const res = await fetch(`/api/mapa-consulta?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Error cargando textos del mapa");
        return;
      }

      setResultados(data.resultados || []);
    } catch (err: any) {
      alert(err.message || "Error cargando textos del mapa");
    } finally {
      setLoadingResultados(false);
    }
  }

  function toggleGrupo(titulo: string) {
    setGruposAbiertos((prev) => ({
      ...prev,
      [titulo]: !(prev[titulo] ?? true),
    }));
  }

  function grupoEstaAbierto(titulo: string) {
    return gruposAbiertos[titulo] ?? false;
  }

  function toggleAbierto(id: number) {
    setAbiertos((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }

  function previewTexto(texto = "", largo = 350) {
    const limpio = String(texto || "")
      .replace(/\s+/g, " ")
      .trim();

    if (!limpio) return "Texto no disponible.";

    return limpio.length > largo
      ? `${limpio.slice(0, largo)}...`
      : limpio;
  }

  return (
    <AppShell
      active="mapa"
      title="Mapa de Contenido"
      subtitle="Explora temas recurrentes de la base jurídica y revisa las fuentes asociadas."
    >
      <MarcoCompraSelector
        modalidadCompra={modalidadCompra}
        setModalidadCompra={setModalidadCompra}
        tipoContrato={tipoContrato}
        setTipoContrato={setTipoContrato}
        alcanceNormativo={alcanceNormativo}
        onAlcanceNormativoChange={setAlcanceNormativo}
      />

      <section style={cardStyle}>
        <div style={{ marginBottom: 14 }}>
          <h2
            style={{
              margin: 0,
              color: "#0f172a",
              fontSize: 22,
              fontWeight: 900,
            }}
          >
            Mapa de Contenido
          </h2>

          <p
            style={{
              margin: "6px 0 0",
              color: "#64748b",
              fontSize: 14,
            }}
          >
            Selecciona un contenido del mapa para ver todas las fuentes jurídicas asociadas.
          </p>
        </div>

        {loadingMapas ? (
          <div style={{ color: "#64748b" }}>Cargando mapa...</div>
        ) : mapas.length === 0 ? (
          <div
            style={{
              background: "#fef3c7",
              border: "1px solid #facc15",
              color: "#92400e",
              padding: 14,
              borderRadius: 12,
            }}
          >
            No hay temas disponibles para el procedimiento o tipo de contrato seleccionado.
          </div>
        ) : (
          <>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                alignItems: "center",
              }}
            >
              {mapas.map((item) => {
                const activo = mapaSeleccionado === item;

                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      if (activo) {
                        setMapaSeleccionado("");
                        setResultados([]);
                        setAbiertos({});
                        return;
                      }

                      cargarResultados(item);
                    }}
                    style={{
                      minHeight: 38,
                      padding: "8px 14px",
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
                    {item}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>

      <section style={{ ...cardStyle, marginTop: 18 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            alignItems: "center",
            marginBottom: 16,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                color: "#0f172a",
                fontSize: 22,
                fontWeight: 900,
              }}
            >
              Fuentes Encontradas
            </h2>

            <p
              style={{
                margin: "6px 0 0",
                color: "#64748b",
                fontSize: 14,
              }}
            >
              Resultados donde la columna <strong>mapa</strong> coincide con el tema seleccionado.
            </p>
          </div>

          {(modalidadCompra || tipoContrato || mapaSeleccionado) && (
            <div
              style={{
                marginTop: 10,
                background: "#eef2ff",
                border: "1px solid #c7d2fe",
                color: "#3730a3",
                borderRadius: 10,
                padding: "10px 12px",
                fontSize: 14,
                fontWeight: 700,
              }}
            >
              Filtro aplicado:
              {modalidadCompra ? ` Procedimiento: ${modalidadCompra}.` : ""}
              {tipoContrato ? ` Tipo de contrato: ${tipoContrato}.` : ""}
              {modalidadCompra
                ? ` Alcance: ${textoAlcanceNormativo(alcanceNormativo)}.`
                : ""}
              {mapaSeleccionado ? ` Tema: ${mapaSeleccionado}.` : ""}
            </div>
          )}

          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              borderRadius: 12,
              padding: "10px 14px",
              color: "#0f172a",
              fontWeight: 500,
            }}
          >
            Total: {resultados.length}
          </div>
        </div>

        {!mapaSeleccionado ? (
          <div style={emptyStyle}>
            Selecciona un tema del mapa para visualizar los textos asociados.
          </div>
        ) : loadingResultados ? (
          <div style={{ color: "#64748b" }}>Cargando textos...</div>
        ) : resultados.length === 0 ? (
          <div style={emptyStyle}>
            No se encontraron textos asociados al tema seleccionado con los filtros actuales.
          </div>
        ) : (
          <div style={{ display: "grid", gap: 22 }}>
            {agruparFuentes(resultados).map((grupo, grupoIndex) => {
              const abiertoGrupo = grupoEstaAbierto(grupo.titulo);

              return (
                <section key={grupo.titulo}>
                  <button
                    type="button"
                    onClick={() => toggleGrupo(grupo.titulo)}
                    style={{
                      ...grupoHeaderStyle(grupo.titulo),
                      width: "100%",
                      display: "grid",
                      gridTemplateColumns: "minmax(0, 1fr) 120px",
                      gap: 12,
                      alignItems: "center",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span
                      style={{
                        display: "block",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "normal",
                        lineHeight: 1.35,
                      }}
                    >
                      {grupoIndex + 1}. {grupo.titulo} ({grupo.items.length})
                    </span>

                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 800,
                        justifySelf: "end",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {abiertoGrupo ? "Ocultar ▾" : "Ver fuentes ▸"}
                    </span>
                  </button>

                  {abiertoGrupo && (
                    <div style={{ display: "grid", gap: 14 }}>
                      {grupo.items.map((item, index) => {
                        const abierto = Boolean(abiertos[item.id]);

                        return (
                      <article
                        key={item.id}
                        style={{
                          border: "1px solid #e2e8f0",
                          borderRadius: 14,
                          padding: 16,
                          background: "#ffffff",
                        }}
                      >
                        <div>
                          <div
                            style={{
                              color: "#2563eb",
                              fontWeight: 900,
                              fontSize: 0,
                              marginBottom: 6,
                            }}
                          >
                            Fuente {index + 1}
                          </div>

                          <h3
                            style={{
                              margin: 0,
                              color: "#0f172a",
                              fontSize: 18,
                              fontWeight: 900,
                            }}
                          >
                            {valorFuente(item.articulo)}                            
                          </h3>

                          <div
                            style={{
                              marginTop: 8,
                              color: "#64748b",
                              fontSize: 14,
                              lineHeight: 1.5,
                            }}
                          >
                            {[
                              item.fuente,
                              item.capitulo,
                              item.parrafo,
                              item.articulo,
                            ]
                              .filter(mostrarCampoFuente)
                              .join(" | ")}
                          </div>
                        </div>

                        <div
                          style={{
                            marginTop: 14,
                            background: "#f8fafc",
                            border: "1px solid #e2e8f0",
                            borderRadius: 12,
                            padding: 12,
                            color: "#334155",
                            fontSize: 14,
                            lineHeight: 1.55,
                          }}
                        >
                          {resaltarTexto(previewTexto(item.texto, 350), mapaSeleccionado)}
                        </div>

                        {abierto && (
                          <div
                            style={{
                              marginTop: 14,
                              background: "#0f172a",
                              color: "#ffffff",
                              borderRadius: 12,
                              padding: 14,
                              whiteSpace: "pre-wrap",
                              lineHeight: 1.6,
                              fontSize: 14,
                              maxHeight: 360,
                              overflowY: "auto",
                            }}
                          >
                            {resaltarTexto(item.texto || "Texto no disponible.", mapaSeleccionado)}
                          </div>
                        )}

                        <div
                          style={{
                            marginTop: 14,
                            color: "#64748b",
                            fontSize: 0,
                          }}
                        >
                          {item.modalidad_compra && (
                            <span>Registro aplica a procedimiento: {item.modalidad_compra}</span>
                          )}

                          {item.tipo_contrato && (
                            <span> · Registro aplica a tipo: {item.tipo_contrato}</span>
                          )}
                        </div>

                        {item.url && (
                          <div style={{ marginTop: 14 }}>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                color: "#2563eb",
                                fontWeight: 800,
                                textDecoration: "none",
                              }}
                            >
                              Abrir fuente oficial →
                            </a>
                          </div>
                        )}

                        <button
                          onClick={() => toggleAbierto(item.id)}
                          style={buttonVerMasStyle(abierto)}
                        >
                          {abierto ? "Ocultar texto completo" : "Ver más"}
                        </button>
                      </article>
                    );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </section>
    </AppShell>
  );
}

function textoAlcanceNormativo(alcance: string[]) {
  const incluyeEspecifica = alcance.includes("especifica");
  const incluyeGeneral = alcance.includes("general");

  if (incluyeEspecifica && incluyeGeneral) return "específica y general";
  if (incluyeGeneral) return "general";
  return "específica";
}

const cardStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 18,
  padding: 22,
  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)",
};

const emptyStyle: React.CSSProperties = {
  background: "#f8fafc",
  border: "1px dashed #cbd5e1",
  color: "#64748b",
  padding: 18,
  borderRadius: 12,
};

function buttonStyle(background: string): React.CSSProperties {
  return {
    background,
    color: "white",
    border: "none",
    borderRadius: 10,
    padding: "9px 12px",
    cursor: "pointer",
    fontWeight: 800,
  };
}

function buttonVerMasStyle(abierto: boolean): React.CSSProperties {
  return {
    width: "100%",
    marginTop: 16,
    background: "#ffffff",
    color: "#2563eb",
    border: "1px solid #2563eb",
    borderRadius: 10,
    padding: "11px 14px",
    cursor: "pointer",
    fontWeight: 900,
    textAlign: "center",
  };
}

function prioridadFuente(item: any) {
  const texto = `${item.norma || ""} ${item.fuente || ""} ${item.titulo || ""} ${item.articulo || ""}`.toLowerCase();

  if (
    texto.includes("decreto 661") ||
    texto.includes("decreto n° 661") ||
    texto.includes("decreto nº 661") ||
    texto.includes("decreto 661/2024")
  ) {
    return 1;
  }

  if (
    texto.includes("ley 19.886") ||
    texto.includes("ley n° 19.886") ||
    texto.includes("ley nº 19.886") ||
    texto.includes("ley de compras") ||
    texto.includes("bases sobre contratos administrativos")
  ) {
    return 2;
  }

  return 3;
}

function ordenarFuentes(fuentes: any[]) {
  return [...(fuentes || [])].sort((a, b) => {
    const pa = prioridadFuente(a);
    const pb = prioridadFuente(b);

    if (pa !== pb) return pa - pb;

    return Number(a.id || 0) - Number(b.id || 0);
  });
}

function nombreGrupoNorma(item: any) {
  const norma = String(item?.norma || "").trim();

  if (norma) {
    return norma;
  }

  return "Sin norma identificada";
}

function prioridadNorma(nombre: string) {
  const texto = String(nombre || "").toLowerCase();

  if (
    texto.includes("decreto 661") ||
    texto.includes("decreto n° 661") ||
    texto.includes("decreto nº 661") ||
    texto.includes("decreto 661/2024") ||
    texto.includes("ds 661")
  ) {
    return 1;
  }

  if (
    texto.includes("ley 19.886") ||
    texto.includes("ley n° 19.886") ||
    texto.includes("ley nº 19.886") ||
    texto.includes("ley de compras") ||
    texto.includes("bases sobre contratos administrativos")
  ) {
    return 2;
  }

  return 3;
}

function agruparFuentes(fuentes: any[]) {
  const grupos: Record<string, any[]> = {};

  for (const fuente of fuentes || []) {
    const grupo = nombreGrupoNorma(fuente);

    if (!grupos[grupo]) {
      grupos[grupo] = [];
    }

    grupos[grupo].push(fuente);
  }

  return Object.entries(grupos)
    .sort(([a], [b]) => {
      const pa = prioridadNorma(a);
      const pb = prioridadNorma(b);

      if (pa !== pb) return pa - pb;

      return a.localeCompare(b, "es");
    })
    .map(([titulo, items]) => ({
      titulo,
      items: [...items].sort((a, b) => Number(a.id || 0) - Number(b.id || 0)),
    }));
}

function grupoHeaderStyle(titulo: string): React.CSSProperties {
  const colores = colorGrupoNorma(titulo);

  return {
    marginBottom: 12,
    padding: "12px 14px",
    borderRadius: 12,
    background: colores.background,
    border: colores.border,
    color: colores.color,
    fontWeight: 800,
    fontSize: 14,
    letterSpacing: 0.2,
  };
}

function colorGrupoNorma(nombre: string) {
  const texto = String(nombre || "").toLowerCase();

  if (
    texto.includes("decreto 661") ||
    texto.includes("decreto n° 661") ||
    texto.includes("decreto nº 661") ||
    texto.includes("decreto 661/2024") ||
    texto.includes("ds 661")
  ) {
    return {
      background: "#eff6ff",
      border: "1px solid #bfdbfe",
      color: "#1d4ed8",
    };
  }

  if (
    texto.includes("ley 19.886") ||
    texto.includes("ley n° 19.886") ||
    texto.includes("ley nº 19.886") ||
    texto.includes("ley de compras") ||
    texto.includes("bases sobre contratos administrativos")
  ) {
    return {
      background: "#eff6ff",
      border: "1px solid #bfdbfe",
      color: "#1d4ed8",
    };
  }

  return {
    background: "#eff6ff",
    border: "1px solid #bfdbfe",
    color: "#1d4ed8",
  };
}

function escapeRegExp(texto: string) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function resaltarTexto(texto = "", termino = "") {
  const limpio = String(texto || "");

  if (!termino.trim()) return limpio;

  const regex = new RegExp(`(${escapeRegExp(termino)})`, "gi");
  const partes = limpio.split(regex);

  return partes.map((parte, index) => {
    const coincide = parte.toLowerCase() === termino.toLowerCase();

    if (!coincide) return parte;

    return (
      <mark
        key={index}
        style={{
          background: "#fef08a",
          color: "#0f172a",
          padding: "0 3px",
          borderRadius: 4,
          fontWeight: 800,
        }}
      >
        {parte}
      </mark>
    );
  });
}

function mostrarCampoFuente(valor?: string) {
  const limpio = String(valor || "").trim().toLowerCase();

  if (!limpio) return false;
  if (limpio === "no aplica") return false;
  if (limpio === "n/a") return false;
  if (limpio === "na") return false;
  if (limpio === "null") return false;
  if (limpio === "undefined") return false;

  return true;
}

function valorFuente(valor?: string, fallback = "") {
  return mostrarCampoFuente(valor) ? String(valor).trim() : fallback;
}