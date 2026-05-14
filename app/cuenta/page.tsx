"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AppShell from "@/components/AppShell";

export default function CuentaPage() {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cargarCuenta();
  }, []);

  async function cargarCuenta() {
    setLoading(true);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    const res = await fetch("/api/cuenta", {
      headers: {
        Authorization: `Bearer ${session?.access_token}`,
      },
    });

    const json = await res.json();
    setData(json);
    setLoading(false);
  }

  async function suscribirse() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const res = await fetch("/api/pagos/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify({
        email: session?.user?.email,
      }),
    });

    const json = await res.json();

    if (json.url) {
      window.location.href = json.url;
    } else if (json.error) {
      alert(json.error);
    }
  }

  const sub = data?.suscripcion || {};
  const limites = data?.limites || {};
  const uso = data?.uso || {};

  return (
    <AppShell
      active="cuenta"
      title="Mi cuenta"
      subtitle="Estado de plan, uso y acceso de la plataforma."
    >
      {loading ? (
        <section style={cardStyle}>Cargando cuenta...</section>
      ) : (
        <>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginBottom: 16,
            }}
          >
            <button onClick={suscribirse} style={button("#22c55e")}>
              Suscribirse / Mejorar plan
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 16,
            }}
          >
            <Card title="Usuario" value={data?.user?.email || "-"} />
            <Card title="Plan" value={sub.plan || "free"} />
            <Card title="Estado" value={sub.estado || "trial"} />
            <Card
              title="Días de trial restantes"
              value={String(data?.diasTrialRestantes ?? 0)}
            />
          </div>

          <section style={{ ...cardStyle, marginTop: 18 }}>
            <h2 style={{ marginTop: 0 }}>Uso</h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 12,
              }}
            >
              <Metric
                label="Consultas realizadas"
                value={`${uso.consultasRealizadas || 0} / ${
                  limites.consultas || "-"
                }`}
              />

              <Metric
                label="Auditorías rápidas"
                value={`${uso.auditoriasRapidas || 0} / ${
                  limites.auditoriasRapidas || "-"
                }`}
              />

              <Metric
                label="Auditorías guiadas"
                value={`${uso.auditoriasGuiadas || 0} / ${
                  limites.auditoriasGuiadas || "-"
                }`}
              />

              <Metric
                label="Historial total"
                value={String(uso.historialTotal || 0)}
              />
            </div>
          </section>

          <section style={{ ...cardStyle, marginTop: 18 }}>
            <h2 style={{ marginTop: 0 }}>Límites del plan</h2>

            <ul style={{ color: "#334155", lineHeight: 1.8 }}>
              <li>
                Consultas mensuales/referenciales:{" "}
                <strong>{limites.consultas || "-"}</strong>
              </li>
              <li>
                Auditorías rápidas mensuales/referenciales:{" "}
                <strong>{limites.auditoriasRapidas || "-"}</strong>
              </li>
              <li>
                Auditorías guiadas mensuales/referenciales:{" "}
                <strong>{limites.auditoriasGuiadas || "-"}</strong>
              </li>
            </ul>
          </section>
        </>
      )}
    </AppShell>
  );
}

function Card({ title, value }: { title: string; value: string }) {
  return (
    <div style={cardStyle}>
      <div
        style={{
          color: "#64748b",
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        {title}
      </div>

      <div
        style={{
          color: "#0f172a",
          fontSize: 15,
          fontWeight: 800,
          marginTop: 8,
          wordBreak: "break-word",
        }}
      >
        {value}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        background: "#f8fafc",
        border: "1px solid #e2e8f0",
        borderRadius: 12,
        padding: 14,
      }}
    >
      <div
        style={{
          color: "#64748b",
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        {label}
      </div>

      <div
        style={{
          color: "#0f172a",
          fontSize: 22,
          fontWeight: 900,
          marginTop: 6,
        }}
      >
        {value}
      </div>
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  background: "white",
  border: "1px solid #e2e8f0",
  borderRadius: 16,
  padding: 18,
  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)",
};

function button(background: string): React.CSSProperties {
  return {
    background,
    color: "white",
    border: "none",
    borderRadius: 10,
    padding: "10px 14px",
    cursor: "pointer",
    fontWeight: 800,
  };
}