"use client";

import type React from "react";
import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AppShell from "@/components/AppShell";
import MarcoCompraSelector from "@/components/MarcoCompraSelector";

export const dynamic = "force-dynamic";

export default function ConsultaPage() {
  const [pregunta, setPregunta] = useState(
    "¿Qué requisitos debe considerar la garantía de seriedad de la oferta?"
  );
  const [respuesta, setRespuesta] = useState("");
  const [fuentes, setFuentes] = useState<any[]>([]);
  const [fuenteAbierta, setFuenteAbierta] = useState<string | number | null>(null);
  const [gruposAbiertos, setGruposAbiertos] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);
  const [tipoContrato, setTipoContrato] = useState("");
  const [modalidadCompra, setModalidadCompra] = useState("");
  const [alcanceNormativo, setAlcanceNormativo] = useState<string[]>([
    "especifica",
    "general",
  ]);

  async function consultar() {
    if (!pregunta.trim()) return;

    setLoading(true);
    setFuenteAbierta(null);
    setGruposAbiertos({});

    const {
      data: { session },
    } = await supabase.auth.getSession();

    const res = await fetch("/api/consulta", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({
        query: pregunta,
        modalidadCompra,
        tipoContrato,
        alcanceNormativo,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setLoading(false);

      if (data.error === "TRIAL_FINALIZADO") {
        alert("Tu trial terminó. Suscríbete para continuar.");
        setBloqueado(true);
        return;
      }

      if (data.error === "SIN_ACCESO") {
        alert("Tu suscripción no está activa.");
        return;
      }

      alert(data.mensaje || data.error || "Error al consultar");
      return;
    }

    setRespuesta(data.respuesta || "");
    setFuentes(data.fuentes || []);
    setLoading(false);
  }

  async function exportarWord() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/exportar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          pregunta,
          respuesta,
          fuentes,
        }),
      });

      const contentType = res.headers.get("content-type") || "";

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Error exportando Word:", errorText);
        alert("No se pudo exportar el Word. Revisa la consola del servidor.");
        return;
      }

      if (
        !contentType.includes(
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        )
      ) {
        const errorText = await res.text();
        console.error("La respuesta no es DOCX:", errorText);
        alert("El servidor no devolvió un archivo Word válido.");
        return;
      }

      const blob = await res.blob();

      if (!blob || blob.size < 1000) {
        alert("El archivo Word generado está vacío o incompleto.");
        return;
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;
      a.download = "informe.docx";
      document.body.appendChild(a);
      a.click();
      a.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error exportando Word:", error);
      alert("Error exportando Word.");
    }
  }

  function previewTexto(texto = "", largo = 350) {
    const limpio = String(texto || "")
      .replace(/\s+/g, " ")
      .trim();

    if (!limpio) return "Texto no disponible.";

    return limpio.length > largo ? `${limpio.slice(0, largo)}...` : limpio;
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

  function renderTextoSeguro(texto = "") {
    return (
      <>
        {String(texto || "")
          .split("\n")
          .filter((line) => line.trim())
          .map((line, i) => (
            <p key={i} style={{ margin: "0 0 8px", lineHeight: 1.7 }}>
              {line.replace(/\*\*/g, "")}
            </p>
          ))}
      </>
    );
  }

  const texto = respuesta || "";
  const parteResumen =
    texto.split(/RESUMEN EJECUTIVO:/i)[1]?.split(/FUNDAMENTO:/i)[0]?.trim() ||
    texto.split(/RESPUESTA:/i)[1]?.split(/FUNDAMENTO:/i)[0]?.trim() ||
    texto;

  return (
    <AppShell
      active="consulta"
      title="Consulta Jurídica"
      subtitle="Plataforma inteligente de compras públicas"
    >
      <MarcoCompraSelector
        tipoContrato={tipoContrato}
        modalidadCompra={modalidadCompra}
        onTipoContratoChange={setTipoContrato}
        onModalidadCompraChange={setModalidadCompra}
        alcanceNormativo={alcanceNormativo}
        onAlcanceNormativoChange={setAlcanceNormativo}
      />

      <section style={cardStyle}>
        <label
          style={{
            display: "block",
            fontWeight: 900,
            marginBottom: 8,
            color: "#0f172a",
          }}
        >
          Consulta del cliente
        </label>

        <textarea
          value={pregunta}
          disabled={bloqueado}
          onChange={(e) => setPregunta(e.target.value)}
          placeholder="Ejemplo: ¿La garantía de fiel cumplimiento es obligatoria para esta contratación?"
          style={{
            width: "100%",
            height: 130,
            padding: 15,
            borderRadius: 12,
            border: "1px solid #cbd5e1",
            fontSize: 15,
            lineHeight: 1.5,
            boxSizing: "border-box",
          }}
        />

        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            marginTop: 14,
          }}
        >
          <button
            onClick={consultar}
            disabled={bloqueado || loading}
            style={{
              ...buttonStyle(bloqueado || loading ? "#94a3b8" : "#0f172a"),
              cursor: bloqueado || loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Consultando" : "Consultar"}
          </button>

          {loading && (
            <span style={{ color: "#2563eb", fontWeight: 900 }}>⏳</span>
          )}

          {respuesta && (
            <button onClick={exportarWord} style={buttonStyle("#2563eb")}>
              Exportar Word
            </button>
          )}
        </div>
      </section>

      {respuesta && (
        <section style={{ marginTop: 24 }}>
          <div
            style={{
              background: "#ffffff",
              color: "#0f172a",
              padding: 22,
              borderRadius: 16,
              marginBottom: 20,
              border: "1px solid #e2e8f0",
              boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)",
            }}
          >
            <h2 style={{ marginTop: 0, marginBottom: 12 }}>
              Resumen Ejecutivo
            </h2>
            <div style={{ fontSize: 15 }}>{renderTextoSeguro(parteResumen)}</div>
          </div>

          <div>
            {fuentes.length > 0 && <h2 style={{ marginBottom: 12 }}>Fuentes</h2>}

            <div style={{ display: "grid", gap: 22 }}>
              {agruparFuentes(fuentes).map((grupo, grupoIndex) => {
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
                      <div style={{ display: "grid", gap: 12 }}>
                        {grupo.items.map((f, i) => {
                          const fuenteKey = f.id || `${grupo.titulo}-${i}`;
                          const abierta = fuenteAbierta === fuenteKey;

                          return (
                            <article
                              key={fuenteKey}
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
                                  Fuente {i + 1}
                                </div>

                                <h3
                                  style={{
                                    margin: 0,
                                    color: "#0f172a",
                                    fontSize: 18,
                                    fontWeight: 900,
                                  }}
                                >
                                  {valorFuente(f.articulo)}
                                </h3>

                                <div
                                  style={{
                                    marginTop: 8,
                                    color: "#64748b",
                                    fontSize: 14,
                                    lineHeight: 1.5,
                                  }}
                                >
                                  {[f.fuente, f.capitulo, f.parrafo, f.articulo]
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
                                {previewTexto(f.texto, 350)}
                              </div>

                              {abierta && (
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
                                  {f.texto || "Texto no disponible."}
                                </div>
                              )}

                              <div
                                style={{
                                  marginTop: 14,
                                  color: "#64748b",
                                  fontSize: 0,
                                }}
                              >
                                {f.modalidad_compra && (
                                  <span>
                                    Registro aplica a procedimiento: {f.modalidad_compra}
                                  </span>
                                )}

                                {f.tipo_contrato && (
                                  <span>
                                    · Registro aplica a tipo: {f.tipo_contrato}
                                  </span>
                                )}
                              </div>

                              {f.url && (
                                <div style={{ marginTop: 14 }}>
                                  <a
                                    href={f.url}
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
                                onClick={() =>
                                  setFuenteAbierta(abierta ? null : fuenteKey)
                                }
                                style={buttonVerMasStyle(abierta)}
                              >
                                {abierta ? "Ocultar texto completo" : "Ver más"}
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
          </div>
        </section>
      )}
    </AppShell>
  );
}

const cardStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 16,
  padding: 20,
  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)",
};

function buttonStyle(background: string): React.CSSProperties {
  return {
    background,
    color: "white",
    border: "none",
    borderRadius: 10,
    padding: "10px 14px",
    cursor: "pointer",
    fontWeight: 900,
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

function valorFuente(valor?: string, fallback = "Sin artículo específico") {
  return mostrarCampoFuente(valor) ? String(valor).trim() : fallback;
}
