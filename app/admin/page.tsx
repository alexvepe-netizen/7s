"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AppShell from "@/components/AppShell";

type Metricas = {
  usuarios: number;
  premium: number;
  ilimitado: number;
  trial: number;
  normas: number;
  embeddingsPendientes: number;
  historial: number;
  consultas: number;
  auditoriasRapidas: number;
  auditoriasGuiadas: number;
  mapaConsulta: number;
};

type Interaccion = {
  id?: string;
  pregunta?: string;
  tipo?: string;
  score?: number;
  metadata?: any;
  created_at?: string;
};

export default function AdminPage() {
  const [metricas, setMetricas] = useState<Metricas | null>(null);
  const [interacciones, setInteracciones] = useState<Interaccion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    cargarMetricas();
  }, []);

  async function cargarMetricas() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const res = await fetch("/api/admin/metricas", {
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "No se pudieron cargar las métricas");
        return;
      }

      setMetricas(data.metricas || null);
      setInteracciones(data.ultimasInteracciones || []);
    } catch (err: any) {
      setError(err.message || "Error cargando panel admin");
    } finally {
      setLoading(false);
    }
  }

  const m = metricas;

  return (
    <AppShell
      active="admin"
      title="Panel Admin"
      subtitle="Métricas operativas, uso de plataforma y estado general del SaaS."
    >
      {loading ? (
        <section style={cardStyle}>Cargando métricas...</section>
      ) : error ? (
        <section style={errorStyle}>{error}</section>
      ) : (
        <>
          <section style={heroStyle}>
            <div>
              <div style={eyebrowStyle}>Resumen operativo</div>
              <h2 style={heroTitleStyle}>Estado general de PavLex</h2>
              <p style={heroTextStyle}>
                Revisa usuarios, planes activos, uso de consultas, auditorías,
                mapa de contenido y estado de embeddings.
              </p>
            </div>

            <button onClick={cargarMetricas} style={refreshButtonStyle}>
              Actualizar métricas
            </button>
          </section>

          <div style={gridMetricasStyle}>
            <MetricCard
              title="Usuarios"
              value={m?.usuarios || 0}
              detail="Usuarios únicos registrados"
              tone="blue"
            />

            <MetricCard
              title="Premium"
              value={m?.premium || 0}
              detail="Planes premium activos"
              tone="green"
            />

            <MetricCard
              title="Ilimitado"
              value={m?.ilimitado || 0}
              detail="Usuarios con acceso ilimitado"
              tone="purple"
            />

            <MetricCard
              title="Trial / Free"
              value={m?.trial || 0}
              detail="Usuarios en prueba o acceso gratuito"
              tone="amber"
            />

            <MetricCard
              title="Normas"
              value={m?.normas || 0}
              detail="Registros en base jurídica"
              tone="slate"
            />

            <MetricCard
              title="Embeddings pendientes"
              value={m?.embeddingsPendientes || 0}
              detail="Registros sin embedding"
              tone={m?.embeddingsPendientes ? "red" : "green"}
            />
          </div>

          <section style={{ ...cardStyle, marginTop: 22 }}>
            <div style={sectionHeaderStyle}>
              <div>
                <h2 style={sectionTitleStyle}>Uso por módulo</h2>
                <p style={sectionSubtitleStyle}>
                  Actividad registrada en historial por tipo de interacción.
                </p>
              </div>

              <div style={totalBadgeStyle}>
                Historial total: {m?.historial || 0}
              </div>
            </div>

            <div style={moduleGridStyle}>
              <ModuleUsage
                title="Consultas"
                value={m?.consultas || 0}
                total={m?.historial || 0}
              />
              <ModuleUsage
                title="Auditorías rápidas"
                value={m?.auditoriasRapidas || 0}
                total={m?.historial || 0}
              />
              <ModuleUsage
                title="Auditorías guiadas"
                value={m?.auditoriasGuiadas || 0}
                total={m?.historial || 0}
              />
              <ModuleUsage
                title="Mapa de contenido"
                value={m?.mapaConsulta || 0}
                total={m?.historial || 0}
              />
            </div>
          </section>

          <section style={{ ...cardStyle, marginTop: 22 }}>
            <div style={sectionHeaderStyle}>
              <div>
                <h2 style={sectionTitleStyle}>Últimas interacciones</h2>
                <p style={sectionSubtitleStyle}>
                  Últimos registros generados por los usuarios de la plataforma.
                </p>
              </div>
            </div>

            {interacciones.length === 0 ? (
              <div style={emptyStyle}>No hay interacciones registradas.</div>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {interacciones.map((item, index) => (
                  <InteractionCard key={item.id || index} item={item} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </AppShell>
  );
}

function MetricCard({
  title,
  value,
  detail,
  tone,
}: {
  title: string;
  value: number;
  detail: string;
  tone: "blue" | "green" | "purple" | "amber" | "red" | "slate";
}) {
  const c = toneColor(tone);

  return (
    <article
      style={{
        background: "#ffffff",
        border: `1px solid ${c.border}`,
        borderRadius: 18,
        padding: 18,
        boxShadow: "0 8px 24px rgba(15,23,42,0.05)",
      }}
    >
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 12,
          background: c.bg,
          color: c.color,
          display: "grid",
          placeItems: "center",
          fontWeight: 950,
          marginBottom: 12,
        }}
      >
        {title.slice(0, 1)}
      </div>

      <div style={{ color: "#64748b", fontSize: 13, fontWeight: 800 }}>
        {title}
      </div>

      <div
        style={{
          color: "#0f172a",
          fontSize: 30,
          fontWeight: 950,
          letterSpacing: -0.7,
          marginTop: 6,
        }}
      >
        {value.toLocaleString("es-CL")}
      </div>

      <div
        style={{
          color: "#64748b",
          fontSize: 13,
          marginTop: 6,
          lineHeight: 1.35,
        }}
      >
        {detail}
      </div>
    </article>
  );
}

function ModuleUsage({
  title,
  value,
  total,
}: {
  title: string;
  value: number;
  total: number;
}) {
  const porcentaje = total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <div
      style={{
        border: "1px solid #e2e8f0",
        background: "#f8fafc",
        borderRadius: 14,
        padding: 14,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 10,
        }}
      >
        <div style={{ color: "#0f172a", fontWeight: 900 }}>{title}</div>
        <div style={{ color: "#2563eb", fontWeight: 900 }}>
          {value.toLocaleString("es-CL")}
        </div>
      </div>

      <div
        style={{
          height: 9,
          background: "#e2e8f0",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${porcentaje}%`,
            height: "100%",
            background:
              "linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #7c3aed 100%)",
          }}
        />
      </div>

      <div style={{ marginTop: 8, color: "#64748b", fontSize: 12 }}>
        {porcentaje}% del historial total
      </div>
    </div>
  );
}

function InteractionCard({ item }: { item: Interaccion }) {
  const tipo = item.tipo || "sin_tipo";

  return (
    <article
      style={{
        border: "1px solid #e2e8f0",
        borderRadius: 14,
        padding: 14,
        display: "grid",
        gridTemplateColumns: "150px minmax(0, 1fr) 150px",
        gap: 14,
        alignItems: "start",
        background: "#ffffff",
      }}
    >
      <div>
        <TipoBadge tipo={tipo} />
      </div>

      <div style={{ minWidth: 0 }}>
        <div
          style={{
            color: "#0f172a",
            fontWeight: 900,
            lineHeight: 1.35,
            marginBottom: 4,
          }}
        >
          {item.pregunta || tituloPorTipo(tipo)}
        </div>

        <div
          style={{
            color: "#64748b",
            fontSize: 13,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {item.metadata?.semaforo
            ? `Semáforo: ${item.metadata.semaforo}`
            : item.score
            ? `Score: ${item.score}`
            : "Interacción registrada"}
        </div>
      </div>

      <div
        style={{
          color: "#64748b",
          fontSize: 13,
          fontWeight: 800,
          textAlign: "right",
        }}
      >
        {formatearFechaChile(item.created_at)}
      </div>
    </article>
  );
}

function TipoBadge({ tipo }: { tipo: string }) {
  const normalizado = String(tipo || "").toLowerCase();

  const config =
    normalizado.includes("guiada")
      ? {
          label: "Auditoría guiada",
          bg: "#eef2ff",
          color: "#3730a3",
          border: "#c7d2fe",
        }
      : normalizado.includes("rapida") || normalizado.includes("auditoria")
      ? {
          label: "Auditoría rápida",
          bg: "#fff7ed",
          color: "#9a3412",
          border: "#fed7aa",
        }
      : normalizado.includes("mapa")
      ? {
          label: "Mapa de contenido",
          bg: "#f0f9ff",
          color: "#075985",
          border: "#bae6fd",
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
        whiteSpace: "nowrap",
      }}
    >
      {config.label}
    </span>
  );
}

function tituloPorTipo(tipo: string) {
  const normalizado = String(tipo || "").toLowerCase();

  if (normalizado.includes("guiada")) return "Auditoría guiada";
  if (normalizado.includes("rapida") || normalizado.includes("auditoria")) {
    return "Auditoría rápida";
  }
  if (normalizado.includes("mapa")) return "Mapa de contenido";

  return "Consulta";
}

function toneColor(tone: string) {
  const tones: Record<string, any> = {
    blue: {
      bg: "#eff6ff",
      color: "#1d4ed8",
      border: "#bfdbfe",
    },
    green: {
      bg: "#f0fdf4",
      color: "#166534",
      border: "#bbf7d0",
    },
    purple: {
      bg: "#f5f3ff",
      color: "#6d28d9",
      border: "#ddd6fe",
    },
    amber: {
      bg: "#fffbeb",
      color: "#92400e",
      border: "#fde68a",
    },
    red: {
      bg: "#fef2f2",
      color: "#991b1b",
      border: "#fecaca",
    },
    slate: {
      bg: "#f8fafc",
      color: "#334155",
      border: "#e2e8f0",
    },
  };

  return tones[tone] || tones.slate;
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

const heroStyle: React.CSSProperties = {
  background:
    "linear-gradient(135deg, #0f172a 0%, #1e293b 48%, #312e81 100%)",
  borderRadius: 22,
  padding: 24,
  color: "#ffffff",
  boxShadow: "0 18px 44px rgba(15,23,42,0.18)",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 18,
  marginBottom: 22,
};

const eyebrowStyle: React.CSSProperties = {
  color: "#93c5fd",
  fontSize: 13,
  fontWeight: 900,
  marginBottom: 8,
};

const heroTitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 28,
  fontWeight: 950,
  letterSpacing: -0.7,
};

const heroTextStyle: React.CSSProperties = {
  margin: "8px 0 0",
  color: "#cbd5e1",
  lineHeight: 1.5,
  maxWidth: 720,
};

const refreshButtonStyle: React.CSSProperties = {
  background: "#ffffff",
  color: "#0f172a",
  border: "none",
  borderRadius: 12,
  padding: "11px 14px",
  cursor: "pointer",
  fontWeight: 900,
  whiteSpace: "nowrap",
};

const gridMetricasStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
  gap: 14,
};

const cardStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 18,
  padding: 18,
  boxShadow: "0 8px 24px rgba(15,23,42,0.04)",
};

const errorStyle: React.CSSProperties = {
  ...cardStyle,
  background: "#fef2f2",
  border: "1px solid #fecaca",
  color: "#991b1b",
  fontWeight: 800,
};

const sectionHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  gap: 14,
  alignItems: "center",
  marginBottom: 16,
};

const sectionTitleStyle: React.CSSProperties = {
  margin: 0,
  color: "#0f172a",
  fontSize: 20,
  fontWeight: 950,
};

const sectionSubtitleStyle: React.CSSProperties = {
  margin: "5px 0 0",
  color: "#64748b",
  fontSize: 14,
};

const totalBadgeStyle: React.CSSProperties = {
  background: "#f8fafc",
  border: "1px solid #cbd5e1",
  color: "#0f172a",
  borderRadius: 12,
  padding: "10px 12px",
  fontWeight: 900,
};

const moduleGridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gap: 14,
};

const emptyStyle: React.CSSProperties = {
  background: "#f8fafc",
  border: "1px dashed #cbd5e1",
  color: "#64748b",
  padding: 18,
  borderRadius: 14,
};