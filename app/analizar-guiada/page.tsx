"use client";

import type React from "react";
import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AppShell from "@/components/AppShell";
import MarcoCompraSelector from "@/components/MarcoCompraSelector";

const SECCIONES = [
  { key: "objeto", nombre: "Objeto de la contratación", ayuda: "Describe qué se contrata y la finalidad pública." },
  { key: "admisibilidad", nombre: "Requisitos de admisibilidad", ayuda: "Documentos, condiciones habilitantes y requisitos mínimos." },
  { key: "garantia_seriedad", nombre: "Garantía de seriedad de la oferta", ayuda: "Monto, vigencia, forma y condiciones de cobro." },
  { key: "garantia_fiel_cumplimiento", nombre: "Garantía de fiel cumplimiento", ayuda: "Monto, vigencia, glosa, obligaciones y devolución." },
  { key: "criterios_evaluacion", nombre: "Criterios de evaluación", ayuda: "Ponderaciones, subcriterios, fórmulas y desempates." },
  { key: "plazos", nombre: "Plazos", ayuda: "Cierre, preguntas, respuestas, adjudicación, ejecución." },
  { key: "presupuesto", nombre: "Presupuesto", ayuda: "Monto disponible, moneda, impuestos, reajustes y límites presupuestarios." },
  { key: "multas", nombre: "Multas", ayuda: "Causales, cálculo, topes y procedimiento." },
  { key: "forma_pago", nombre: "Forma de pago", ayuda: "Hitos, recepción conforme, documentos tributarios." },
  { key: "administrador_contrato", nombre: "Administrador del contrato", ayuda: "Responsable de supervisión y control contractual." },
  { key: "termino_contrato", nombre: "Causales de término", ayuda: "Término anticipado, incumplimientos y liquidación." },
  { key: "consultas_aclaraciones", nombre: "Consultas y aclaraciones", ayuda: "Mecanismo, plazos y forma de responder." },
  { key: "anexos", nombre: "Anexos y documentos", ayuda: "Declaraciones, formularios, anexos técnicos y económicos." },
];

export default function AnalizarGuiadaPage() {
  const [file, setFile] = useState<File | null>(null);
  const [textoDocumento, setTextoDocumento] = useState("");
  const [cargandoTexto, setCargandoTexto] = useState(false);
  const [secciones, setSecciones] = useState<Record<string, string>>({});
  const [seccionActiva, setSeccionActiva] = useState(SECCIONES[0].key);
  const [analizando, setAnalizando] = useState(false);
  const [resultado, setResultado] = useState<any | null>(null);
  const [tipoContrato, setTipoContrato] = useState("");
  const [modalidadCompra, setModalidadCompra] = useState("");
  const [alcanceNormativo, setAlcanceNormativo] = useState<string[]>([
    "especifica",
    "general",
  ]);

  const seccionActual = useMemo(
    () => SECCIONES.find((s) => s.key === seccionActiva) || SECCIONES[0],
    [seccionActiva]
  );

  async function obtenerToken() {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  }

  async function extraerDocumento() {
    if (!file) {
      alert("Selecciona un archivo Word .docx");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".docx")) {
      alert("Por ahora solo se aceptan archivos Word .docx");
      return;
    }
    setCargandoTexto(true);
    setTextoDocumento("");
    setResultado(null);

    try {
      const token = await obtenerToken();
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/extraer-docx", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Error extrayendo documento");
        return;
      }
      setTextoDocumento(data.texto || "");
    } catch (err: any) {
      alert(err.message || "Error extrayendo documento");
    } finally {
      setCargandoTexto(false);
    }
  }

  function agregarSeleccionASeccion() {
    const seleccion = window.getSelection()?.toString() || "";
    if (!seleccion.trim()) {
      alert("Selecciona texto desde la previsualización del documento");
      return;
    }
    setSecciones((prev) => ({
      ...prev,
      [seccionActiva]: `${prev[seccionActiva] || ""}\n\n${seleccion}`.trim(),
    }));
  }

  function limpiarSeccion(key: string) {
    setSecciones((prev) => ({ ...prev, [key]: "" }));
  }

  async function analizarSecciones() {
    const conTexto = Object.values(secciones).filter((v) => String(v || "").trim().length >= 20);
    if (!conTexto.length) {
      alert("Agrega texto al menos en una sección");
      return;
    }

    setAnalizando(true);
    setResultado(null);

    try {
      const token = await obtenerToken();
      const res = await fetch("/api/analizar-secciones", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ secciones, modalidadCompra, tipoContrato, alcanceNormativo }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Error analizando secciones");
        return;
      }
      setResultado(data);
    } catch (err: any) {
      alert(err.message || "Error analizando secciones");
    } finally {
      setAnalizando(false);
    }
  }

  async function exportarAuditoriaGuiada() {
    if (!resultado) {
      alert("Primero debes generar la auditoría guiada");
      return;
    }
    const token = await obtenerToken();
    const res = await fetch("/api/exportar-auditoria-guiada", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ nombreArchivo: file?.name || "auditoria_guiada", resultado }),
    });
    if (!res.ok) {
      alert("No se pudo exportar la auditoría guiada");
      return;
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "auditoria_guiada.docx";
    a.click();
    window.URL.revokeObjectURL(url);
  }

  return (
    <AppShell active="guiada" title="Auditoría Guiada" subtitle="Auditoría por secciones de las Bases Administrativas. Selecciona texto del documento y asígnalo a las secciones que quieras analizar.">
      <MarcoCompraSelector
        tipoContrato={tipoContrato}
        modalidadCompra={modalidadCompra}
        onTipoContratoChange={setTipoContrato}
        onModalidadCompraChange={setModalidadCompra}
        alcanceNormativo={alcanceNormativo}
        onAlcanceNormativoChange={setAlcanceNormativo}
      />

      <section style={cardStyle}>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <input
            id="archivo-guiada"
            type="file"
            accept=".docx"
            style={{ display: "none" }}
            onChange={(e) => {
              const selected = e.target.files?.[0] || null;
              if (selected && !selected.name.toLowerCase().endsWith(".docx")) {
                alert("Por ahora solo se aceptan archivos Word .docx");
                e.target.value = "";
                setFile(null);
                return;
              }
              setFile(selected);
              setTextoDocumento("");
              setResultado(null);
            }}
          />
          <label htmlFor="archivo-guiada" style={buttonStyle("#2563eb")}>Seleccionar archivo</label>
          <span style={{ color: "#475569", fontSize: 14 }}>{file ? file.name : "Ningún archivo seleccionado"}</span>
          <button onClick={extraerDocumento} disabled={cargandoTexto} style={buttonStyle(cargandoTexto ? "#94a3b8" : "#2563eb")}>{cargandoTexto ? "Extrayendo..." : "Previsualizar documento"}</button>
          <button onClick={analizarSecciones} disabled={analizando} style={buttonStyle(analizando ? "#94a3b8" : "#16a34a")}
          > 
          {analizando ? "⏳ Analizando..." : "Analizar secciones"} </button>
          <button onClick={exportarAuditoriaGuiada} disabled={!resultado} style={buttonStyle(resultado ? "#16a34a" : "#94a3b8")}>Exportar auditoría a Word</button>
        </div>
        {analizando && (
          <div style={{ marginTop: 18 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                color: "#334155",
                fontWeight: 800,
                marginBottom: 8,
              }}
            >
              <span style={spinnerStyle}>⏳</span>
              Analizando secciones seleccionadas...
            </div>

            <div
              style={{
                height: 10,
                background: "#e5e7eb",
                borderRadius: 999,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: "55%",
                  height: "100%",
                  background:
                    "linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #7c3aed 100%)",
                  borderRadius: 999,
                  animation: "progressMove 1.2s infinite ease-in-out",
                }}
              />
            </div>

            <div style={{ marginTop: 8, color: "#64748b", fontSize: 13 }}>
              Esto puede tardar algunos segundos según la extensión del documento.
            </div>
          </div>
        )}
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, alignItems: "start", marginTop: 22 }}>
        <div>
          <h2>Previsualización del documento</h2>
          <p style={{ color: "#64748b", fontSize: 13 }}>Selecciona con el mouse un fragmento del texto y luego presiona “Agregar selección a sección”.</p>
          <div style={{ border: "1px solid #cbd5e1", borderRadius: 12, padding: 14, height: 650, overflowY: "auto", whiteSpace: "pre-wrap", background: "#ffffff", lineHeight: 1.6, fontSize: 14 }}>
            {textoDocumento || "Carga un archivo .docx y presiona Previsualizar documento."}
          </div>
        </div>

        <div>
          <h2>Secciones mínimas</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            {SECCIONES.map((s) => {
              const tieneTexto = Boolean(secciones[s.key]?.trim());
              return (
                <button
                  key={s.key}
                  onClick={() => setSeccionActiva(s.key)}
                  style={{
                    border: "1px solid #cbd5e1",
                    background: tieneTexto ? "#16a34a" : seccionActiva === s.key ? "#2563eb" : "white",
                    color: tieneTexto || seccionActiva === s.key ? "white" : "#0f172a",
                    padding: "8px 10px",
                    borderRadius: 999,
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                >
                  {s.nombre}
                </button>
              );
            })}
          </div>

          <div style={cardStyle}>
            <h3 style={{ marginTop: 0 }}>{seccionActual.nombre}</h3>
            <p style={{ color: "#64748b", fontSize: 13 }}>{seccionActual.ayuda}</p>
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <button onClick={agregarSeleccionASeccion} style={buttonStyle("#0f172a")}>Agregar selección a sección</button>
              <button onClick={() => limpiarSeccion(seccionActiva)} style={{ background: "#fee2e2", color: "#991b1b", border: "1px solid #fecaca", borderRadius: 10, padding: "10px 14px", cursor: "pointer", fontWeight: 900 }}>Limpiar sección</button>
            </div>
            <textarea
              value={secciones[seccionActiva] || ""}
              onChange={(e) => setSecciones((prev) => ({ ...prev, [seccionActiva]: e.target.value }))}
              placeholder="Pega aquí el texto correspondiente a esta sección..."
              style={{ width: "100%", minHeight: 260, border: "1px solid #cbd5e1", borderRadius: 10, padding: 12, fontSize: 14, lineHeight: 1.5, boxSizing: "border-box" }}
            />
            <div style={{ marginTop: 10, color: "#64748b", fontSize: 13 }}>Caracteres en esta sección: {(secciones[seccionActiva] || "").length}</div>
          </div>
        </div>
      </div>

      {resultado && (
        <section style={{ ...cardStyle, marginTop: 30 }}>
          <h2 style={{ marginTop: 0 }}>Resultado de auditoría guiada</h2>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
            <Badge>Score: {resultado.score}</Badge>
            <Badge bg={resultado.semaforo === "ROJO" ? "#fee2e2" : resultado.semaforo === "AMARILLO" ? "#fef3c7" : "#dcfce7"} color={resultado.semaforo === "ROJO" ? "#991b1b" : resultado.semaforo === "AMARILLO" ? "#92400e" : "#166534"}>Semáforo: {resultado.semaforo}</Badge>
            <Badge>Observaciones: {resultado.conteo?.total || 0}</Badge>
            <Badge>Críticas: {resultado.conteo?.criticas || 0}</Badge>
            <Badge>Moderadas: {resultado.conteo?.moderadas || 0}</Badge>
            <Badge>Riesgos: {resultado.conteo?.riesgos || 0}</Badge>
          </div>
          <div style={{ display: "grid", gap: 14 }}>
            {resultado.observaciones?.map((obs: any, i: number) => <ObservacionCard key={i} obs={obs} index={i} />)}
          </div>
        </section>
      )}
    </AppShell>
  );
}

function ObservacionCard({ obs, index }: { obs: any; index: number }) {
  const nivel = String(obs.nivel || "moderada").toLowerCase();
  const color = nivel === "critica" ? "#dc2626" : nivel === "moderada" ? "#d97706" : "#2563eb";
  const fondo = nivel === "critica" ? "#fef2f2" : nivel === "moderada" ? "#fffbeb" : "#eff6ff";
  return (
    <div style={{ border: `1px solid ${color}`, background: fondo, borderRadius: 12, padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
        <h3 style={{ marginTop: 0 }}>{index + 1}. {obs.titulo}</h3>
        <span style={{ background: color, color: "white", borderRadius: 999, padding: "4px 8px", fontSize: 12, fontWeight: 800, height: 24 }}>{nivel}</span>
      </div>
      {obs.cita && <div style={{ background: "white", borderLeft: `4px solid ${color}`, padding: 12, borderRadius: 8, fontStyle: "italic", marginBottom: 10 }}>“{obs.cita}”</div>}
      <div style={lineStyle}><strong>Sección:</strong> {obs.seccion_nombre}</div>
      {obs.impacto && <div style={lineStyle}><strong>Impacto:</strong> {obs.impacto}</div>}
      {obs.fundamento && <div style={lineStyle}><strong>Fundamento:</strong> {obs.fundamento}</div>}
      {obs.recomendacion && <div style={lineStyle}><strong>Recomendación:</strong> {obs.recomendacion}</div>}
    </div>
  );
}

function Badge({ children, bg = "#f8fafc", color = "#0f172a" }: { children: React.ReactNode; bg?: string; color?: string }) {
  return <div style={{ background: bg, color, padding: "10px 14px", borderRadius: 10, border: "1px solid #cbd5e1", fontWeight: 800 }}>{children}</div>;
}

const cardStyle: React.CSSProperties = { background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 16, padding: 20, boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)" };
const lineStyle: React.CSSProperties = { lineHeight: 1.5, marginTop: 6 };
function buttonStyle(background: string): React.CSSProperties { return { background, color: "white", border: "none", borderRadius: 10, padding: "10px 14px", cursor: "pointer", fontWeight: 900, display: "inline-block" }; }

const spinnerStyle: React.CSSProperties = {
  display: "inline-block",
  animation: "spin 1s linear infinite",
};