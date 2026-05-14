"use client";

import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AppShell from "@/components/AppShell";

type Item = {
  id?: number;
  pregunta?: string;
  respuesta?: any;
  tipo?: string;
  score?: number;
  metadata?: any;
  created_at?: string;
};

export default function HistorialPage() {
  const [historial, setHistorial] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState("todos");
  const [busqueda, setBusqueda] = useState("");
  const [abierto, setAbierto] = useState<number | string | null>(null);

  useEffect(() => {
    cargarHistorial();
  }, []);

  async function cargarHistorial() {
    setLoading(true);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    const res = await fetch("/api/historial", {
      headers: { Authorization: `Bearer ${session?.access_token}` },
    });

    const data = await res.json();
    setHistorial(data.historial || []);
    setLoading(false);
  }

  function tipoNormalizado(item: Item) {
    const tipo = String(item.tipo || item.metadata?.origen || "consulta").toLowerCase();

    if (tipo.includes("guiada")) return "guiada";
    if (tipo.includes("analizar") || tipo.includes("auditoria")) return "rapida";

    return "consulta";
  }

  const filtrados = useMemo(() => {
    return historial.filter((item) => {
      const tipo = tipoNormalizado(item);
      const pasaTipo = filtro === "todos" || filtro === tipo;

      const texto = `${item.pregunta || ""} ${serializar(item.respuesta)}`.toLowerCase();
      const pasaBusqueda =
        !busqueda.trim() || texto.includes(busqueda.toLowerCase());

      return pasaTipo && pasaBusqueda;
    });
  }, [historial, filtro, busqueda]);

  const totalConsultas = historial.filter(
    (h) => tipoNormalizado(h) === "consulta"
  ).length;

  const totalRapidas = historial.filter(
    (h) => tipoNormalizado(h) === "rapida"
  ).length;

  const totalGuiadas = historial.filter(
    (h) => tipoNormalizado(h) === "guiada"
  ).length;

  return (
    <AppShell
      active="historial"
      title="Historial"
      subtitle="Revisa consultas realizadas y auditorías generadas."
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 14,
          marginBottom: 22,
        }}
      >
        <Metric title="Actividad total" value={historial.length} />
        <Metric title="Consultas" value={totalConsultas} />
        <Metric title="Auditorías rápidas" value={totalRapidas} />
        <Metric title="Auditorías guiadas" value={totalGuiadas} />
      </div>

      <section style={cardStyle}>
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <FilterButton
              label={`Todo (${historial.length})`}
              active={filtro === "todos"}
              onClick={() => setFiltro("todos")}
            />

            <FilterButton
              label={`Consultas (${totalConsultas})`}
              active={filtro === "consulta"}
              onClick={() => setFiltro("consulta")}
            />

            <FilterButton
              label={`Auditorías rápidas (${totalRapidas})`}
              active={filtro === "rapida"}
              onClick={() => setFiltro("rapida")}
            />

            <FilterButton
              label={`Auditorías guiadas (${totalGuiadas})`}
              active={filtro === "guiada"}
              onClick={() => setFiltro("guiada")}
            />
          </div>

          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar en historial..."
            style={{
              border: "1px solid #cbd5e1",
              borderRadius: 12,
              padding: "11px 13px",
              minWidth: 300,
              outline: "none",
              fontSize: 14,
              background: "#ffffff",
            }}
          />
        </div>

        {loading ? (
          <EmptyBox>Cargando historial...</EmptyBox>
        ) : filtrados.length === 0 ? (
          <EmptyBox>No hay registros para este filtro.</EmptyBox>
        ) : (
          <div style={{ display: "grid", gap: 14 }}>
            {filtrados.map((item, i) => {
              const tipo = tipoNormalizado(item);
              const key = item.id || i;
              const abiertoActual = abierto === key;

              return (
                <article
                  key={key}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 16,
                    background: "#ffffff",
                    overflow: "hidden",
                    boxShadow: abiertoActual
                      ? "0 14px 34px rgba(15,23,42,0.08)"
                      : "0 6px 18px rgba(15,23,42,0.04)",
                  }}
                >
                  <div
                    style={{
                      padding: 18,
                      display: "grid",
                      gridTemplateColumns: "140px minmax(0, 1fr) 150px 130px",
                      gap: 16,
                      alignItems: "start",
                    }}
                  >
                    <div>
                      <TipoBadge tipo={tipo} />
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <h3
                        style={{
                          margin: 0,
                          color: "#0f172a",
                          fontSize: 16,
                          fontWeight: 900,
                          lineHeight: 1.35,
                        }}
                      >
                        {tituloHistorial(item, tipo)}
                      </h3>

                      <p
                        style={{
                          margin: "7px 0 0",
                          color: "#64748b",
                          fontSize: 13,
                          lineHeight: 1.45,
                        }}
                      >
                        {previewHistorial(item, tipo)}
                      </p>
                    </div>

                    <div>
                      <div
                        style={{
                          color: "#64748b",
                          fontSize: 12,
                          fontWeight: 800,
                          marginBottom: 5,
                        }}
                      >
                        Resultado
                      </div>

                      <div style={{ color: "#0f172a", fontWeight: 800 }}>
                        {resultadoHistorial(item, tipo)}
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <div
                        style={{
                          color: "#64748b",
                          fontSize: 12,
                          fontWeight: 800,
                          marginBottom: 5,
                        }}
                      >
                        Fecha
                      </div>

                      <div
                        style={{
                          color: "#0f172a",
                          fontWeight: 800,
                          fontSize: 13,
                          marginBottom: 10,
                        }}
                      >
                        {formatearFechaChile(item.created_at)}
                      </div>

                      <button
                        onClick={() => setAbierto(abiertoActual ? null : key)}
                        style={buttonStyle("#2563eb")}
                      >
                        {abiertoActual ? "Ocultar" : "Ver más"}
                      </button>
                    </div>
                  </div>

                  {abiertoActual && (
                    <div
                      style={{
                        borderTop: "1px solid #e2e8f0",
                        background: "#f8fafc",
                        padding: 18,
                      }}
                    >
                      {tipo === "consulta" ? (
                        <ConsultaDetalle item={item} />
                      ) : (
                        <AuditoriaDetalle item={item} />
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </AppShell>
  );
}

function ConsultaDetalle({ item }: { item: Item }) {
  return (
    <div
      style={{
        background: "#0f172a",
        color: "#ffffff",
        borderRadius: 14,
        padding: 16,
        whiteSpace: "pre-wrap",
        lineHeight: 1.65,
        fontSize: 14,
        maxHeight: 460,
        overflowY: "auto",
      }}
    >
      {limpiarMarkdownBasico(serializar(item.respuesta) || "Sin detalle disponible.")}
    </div>
  );
}

function AuditoriaDetalle({ item }: { item: Item }) {
  const data = normalizarAuditoria(item);

  const observaciones = Array.isArray(data.observaciones)
    ? data.observaciones
    : [];

  const conteo = data.conteo || {};

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <MiniBadge label="Score" value={String(data.score ?? item.score ?? "-")} />
        <MiniBadge label="Semáforo" value={String(data.semaforo || "-")} />
        <MiniBadge
          label="Observaciones"
          value={String(conteo.total ?? observaciones.length)}
        />
        <MiniBadge
          label="Críticas"
          value={String(conteo.criticas ?? contarNivel(observaciones, "critica"))}
        />
        <MiniBadge
          label="Moderadas"
          value={String(conteo.moderadas ?? contarNivel(observaciones, "moderada"))}
        />
        <MiniBadge
          label="Riesgos"
          value={String(conteo.riesgos ?? contarNivel(observaciones, "riesgo"))}
        />
      </div>

      {observaciones.length === 0 ? (
        <div
          style={{
            background: "#ffffff",
            border: "1px dashed #cbd5e1",
            color: "#64748b",
            padding: 16,
            borderRadius: 14,
          }}
        >
          No se encontraron observaciones estructuradas para este registro.
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {observaciones.map((obs: any, index: number) => (
            <ObservacionHistorial key={index} obs={obs} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}

function ObservacionHistorial({ obs, index }: { obs: any; index: number }) {
  const nivel = String(obs.nivel || obs.categoria || "moderada").toLowerCase();

  const color =
    nivel === "critica" || nivel === "crítica"
      ? "#dc2626"
      : nivel === "riesgo"
      ? "#2563eb"
      : "#d97706";

  const fondo =
    nivel === "critica" || nivel === "crítica"
      ? "#fef2f2"
      : nivel === "riesgo"
      ? "#eff6ff"
      : "#fffbeb";

  return (
    <article
      style={{
        background: fondo,
        border: `1px solid ${color}`,
        borderRadius: 14,
        padding: 16,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          alignItems: "flex-start",
          marginBottom: 10,
        }}
      >
        <h4
          style={{
            margin: 0,
            color: "#0f172a",
            fontSize: 15,
            fontWeight: 900,
            lineHeight: 1.35,
          }}
        >
          {index + 1}. {obs.titulo || obs.title || "Observación"}
        </h4>

        <span
          style={{
            background: color,
            color: "#ffffff",
            borderRadius: 999,
            padding: "4px 9px",
            fontSize: 12,
            fontWeight: 900,
            whiteSpace: "nowrap",
          }}
        >
          {normalizarNivelTexto(nivel)}
        </span>
      </div>

      {(obs.seccion_nombre || obs.seccion) && (
        <LineaDetalle label="Sección" value={obs.seccion_nombre || obs.seccion} />
      )}

      {obs.cita && (
        <div
          style={{
            background: "#ffffff",
            borderLeft: `4px solid ${color}`,
            padding: 12,
            borderRadius: 10,
            marginBottom: 10,
            color: "#334155",
            fontStyle: "italic",
            lineHeight: 1.5,
          }}
        >
          “{limpiarTextoCorto(obs.cita)}”
        </div>
      )}

      {obs.impacto && <LineaDetalle label="Impacto" value={obs.impacto} />}
      {obs.fundamento && <LineaDetalle label="Fundamento" value={obs.fundamento} />}
      {obs.recomendacion && <LineaDetalle label="Recomendación" value={obs.recomendacion} />}
    </article>
  );
}

function LineaDetalle({ label, value }: { label: string; value: any }) {
  return (
    <div
      style={{
        color: "#1e293b",
        lineHeight: 1.5,
        marginTop: 7,
        fontSize: 14,
      }}
    >
      <strong>{label}:</strong> {limpiarTextoCorto(value)}
    </div>
  );
}

function MiniBadge({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: 12,
        padding: "10px 12px",
        minWidth: 120,
      }}
    >
      <div
        style={{
          color: "#64748b",
          fontSize: 12,
          fontWeight: 800,
        }}
      >
        {label}
      </div>

      <div
        style={{
          color: "#0f172a",
          fontSize: 16,
          fontWeight: 950,
          marginTop: 4,
        }}
      >
        {value}
      </div>
    </div>
  );
}

function tipoLabel(tipo: string) {
  if (tipo === "guiada") return "Auditoría guiada";
  if (tipo === "rapida") return "Auditoría rápida";
  return "Consulta";
}

function TipoBadge({ tipo }: { tipo: string }) {
  const config =
    tipo === "guiada"
      ? {
          label: "Auditoría guiada",
          bg: "#eef2ff",
          color: "#3730a3",
          border: "#c7d2fe",
        }
      : tipo === "rapida"
      ? {
          label: "Auditoría rápida",
          bg: "#fff7ed",
          color: "#9a3412",
          border: "#fed7aa",
        }
      : {
          label: "Consulta",
          bg: "#f0fdf4",
          color: "#166534",
          border: "#bbf7d0",
        };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        borderRadius: 999,
        padding: "7px 10px",
        background: config.bg,
        color: config.color,
        border: `1px solid ${config.border}`,
        fontSize: 12,
        fontWeight: 900,
      }}
    >
      {config.label}
    </span>
  );
}

function Metric({ title, value }: { title: string; value: number }) {
  return (
    <div style={metricStyle}>
      <div style={{ color: "#64748b", fontSize: 13, fontWeight: 800 }}>
        {title}
      </div>

      <div
        style={{
          fontSize: 24,
          fontWeight: 950,
          marginTop: 8,
          color: "#0f172a",
        }}
      >
        {value}
      </div>
    </div>
  );
}

function FilterButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={buttonStyle(active ? "#2563eb" : "#f8fafc", active ? "white" : "#0f172a")}
    >
      {label}
    </button>
  );
}

function EmptyBox({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: "#f8fafc",
        border: "1px dashed #cbd5e1",
        color: "#64748b",
        padding: 18,
        borderRadius: 14,
      }}
    >
      {children}
    </div>
  );
}

function tituloHistorial(item: Item, tipo: string) {
  if (tipo === "guiada") return item.pregunta || "Auditoría guiada por secciones";
  if (tipo === "rapida") return item.pregunta || "Auditoría de bases administrativas";

  return item.pregunta || tipoLabel(tipo);
}

function resultadoHistorial(item: Item, tipo: string) {
  if (tipo === "consulta") {
    return item.score ? `${item.score}/100` : item.metadata?.semaforo || "Fundamentada";
  }

  const data = normalizarAuditoria(item);
  const score = data.score ?? item.score;
  const semaforo = data.semaforo || item.metadata?.semaforo;

  if (score !== undefined && score !== null) return `${score}/100`;
  if (semaforo) return semaforo;

  return "Registrada";
}

function previewHistorial(item: Item, tipo: string) {
  if (tipo === "guiada" || tipo === "rapida") {
    const data = normalizarAuditoria(item);
    const observaciones = Array.isArray(data.observaciones) ? data.observaciones : [];
    const primera = observaciones[0];

    if (primera?.titulo) {
      return `${observaciones.length} observación(es). Principal: ${primera.titulo}`;
    }

    if (data.score || data.semaforo) {
      return `Score ${data.score ?? "-"} · Semáforo ${data.semaforo ?? "-"}`;
    }

    return "Auditoría registrada.";
  }

  return previewTexto(serializar(item.respuesta), 150);
}

function previewTexto(texto = "", largo = 150) {
  const limpio = String(texto || "")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!limpio) return "Sin resumen disponible.";

  return limpio.length > largo ? `${limpio.slice(0, largo)}...` : limpio;
}

function limpiarMarkdownBasico(texto = "") {
  return String(texto || "").replace(/\*\*/g, "");
}

function normalizarAuditoria(item: Item) {
  const raw = item.respuesta;

  if (typeof raw === "object" && raw !== null) {
    return raw;
  }

  try {
    return JSON.parse(String(raw || ""));
  } catch {
    const texto = String(raw || "");
    const inicio = texto.indexOf("{");
    const fin = texto.lastIndexOf("}");

    if (inicio >= 0 && fin > inicio) {
      try {
        return JSON.parse(texto.slice(inicio, fin + 1));
      } catch {
        return respaldoAuditoria(item);
      }
    }

    return respaldoAuditoria(item);
  }
}

function respaldoAuditoria(item: Item) {
  return {
    score: item.score,
    semaforo: item.metadata?.semaforo,
    conteo: item.metadata?.conteo,
    observaciones: Array.isArray(item.metadata?.observaciones)
      ? item.metadata.observaciones
      : [],
  };
}

function contarNivel(observaciones: any[], nivel: string) {
  return observaciones.filter(
    (obs) => String(obs.nivel || obs.categoria || "").toLowerCase() === nivel
  ).length;
}

function limpiarTextoCorto(value: any) {
  return String(value || "")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizarNivelTexto(nivel: string) {
  if (nivel === "critica") return "crítica";
  return nivel;
}

function serializar(value: any) {
  if (value === undefined || value === null) return "";

  if (typeof value === "string") return value;

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

const cardStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 18,
  padding: 18,
  boxShadow: "0 8px 24px rgba(15,23,42,0.04)",
};

const metricStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 18,
  padding: 18,
  boxShadow: "0 8px 24px rgba(15,23,42,0.04)",
};

function buttonStyle(background: string, color = "white"): React.CSSProperties {
  return {
    background,
    color,
    border: "1px solid #cbd5e1",
    borderRadius: 11,
    padding: "9px 12px",
    cursor: "pointer",
    fontWeight: 850,
  };
}

function formatearFechaChile(fecha?: string) {
  if (!fecha) return "-";

  const fechaTexto = String(fecha);

  const tieneZonaHoraria =
    fechaTexto.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(fechaTexto);

  const fechaUTC = tieneZonaHoraria ? fechaTexto : `${fechaTexto}Z`;

  return new Date(fechaUTC).toLocaleString("es-CL", {
    timeZone: "America/Santiago",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}