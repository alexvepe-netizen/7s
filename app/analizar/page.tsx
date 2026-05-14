"use client";

import type React from "react";
import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import AppShell from "@/components/AppShell";
import MarcoCompraSelector from "@/components/MarcoCompraSelector";

export default function AnalizarPage() {
  const [file, setFile] = useState<File | null>(null);
  const [tipoContrato, setTipoContrato] = useState("");
  const [modalidadCompra, setModalidadCompra] = useState("");
  const [alcanceNormativo, setAlcanceNormativo] = useState<string[]>([
    "especifica",
    "general",
  ]);

  const [cargando, setCargando] = useState(false);
  const [estado, setEstado] = useState("");
  const [progreso, setProgreso] = useState({ actual: 0, total: 0 });

  const [informe, setInforme] = useState("");
  const [observaciones, setObservaciones] = useState<any[]>([]);
  const [score, setScore] = useState<number | null>(null);
  const [semaforo, setSemaforo] = useState("");
  const [word, setWord] = useState("");

  async function analizar() {
    if (!file) {
      alert("Selecciona un archivo");
      return;
    }

    if (!file.name.toLowerCase().endsWith(".docx")) {
      alert("Por ahora solo se aceptan archivos Word .docx");
      return;
    }

    setCargando(true);
    setInforme("");
    setObservaciones([]);
    setScore(null);
    setSemaforo("");
    setWord("");
    setEstado("");
    setProgreso({ actual: 0, total: 0 });

    const {
      data: { session },
    } = await supabase.auth.getSession();

    const formData = new FormData();
    formData.append("file", file);
    formData.append("modalidadCompra", modalidadCompra || "");
    formData.append("tipoContrato", tipoContrato || "");
    formData.append("alcance", alcanceNormativo.join(","));

    const res = await fetch("/api/analizar-bases", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: formData,
    });

    const reader = res.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      alert("No se pudo leer la respuesta del servidor");
      setCargando(false);
      return;
    }

    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data:")) continue;

        const jsonStr = line.replace("data: ", "").trim();

        try {
          const data = JSON.parse(jsonStr);

          if (data.step === "inicio") setEstado("Iniciando análisis...");
          if (data.step === "chunks") {
            setEstado("Dividiendo documento...");
            setProgreso({ actual: 0, total: data.total || 0 });
          }
          if (data.step === "progreso") {
            setEstado("Analizando cláusulas...");
            setProgreso({ actual: data.actual || 0, total: data.total || 0 });
          }
          if (data.step === "analizando") setEstado("Validando consistencia jurídica...");
          if (data.step === "finalizando") setEstado("Generando informe final...");
          if (data.step === "fin") {
            setInforme(data.resultado || "");
            setObservaciones(data.observaciones || []);
            setScore(data.score ?? null);
            setSemaforo(data.semaforo || "");
            setWord(data.word || "");
            setCargando(false);
          }
          if (data.step === "error") {
            alert(data.message || "Ocurrió un error");
            setCargando(false);
          }
        } catch {
          console.warn("JSON incompleto ignorado");
        }
      }
    }
  }

  function descargarWord() {
    if (!word) return;
    const link = document.createElement("a");
    link.href = `data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,${word}`;
    link.download = "auditoria_rapida.docx";
    link.click();
  }

  const criticas = observaciones.filter((o) => o.nivel === "critica").length;
  const moderadas = observaciones.filter((o) => o.nivel === "moderada").length;
  const riesgos = observaciones.filter((o) => o.nivel === "riesgo").length;

  return (
    <AppShell active="analizar" title="Analizar Bases" subtitle="Auditoría rápida de bases administrativas con apoyo jurídico.">
      <MarcoCompraSelector
        tipoContrato={tipoContrato}
        modalidadCompra={modalidadCompra}
        onTipoContratoChange={setTipoContrato}
        onModalidadCompraChange={setModalidadCompra}
        alcanceNormativo={alcanceNormativo}
        onAlcanceNormativoChange={setAlcanceNormativo}
      />

      <section style={cardStyle}>
        <div style={{ marginBottom: 14, fontWeight: 900, color: "#0f172a" }}>
          Documento a analizar
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <input
            id="archivo-rapido"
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
            }}
          />

          <label htmlFor="archivo-rapido" style={buttonStyle("#2563eb")}>
            Seleccionar archivo
          </label>

          <span style={{ color: "#475569", fontSize: 14 }}>
            {file ? file.name : "Ningún archivo seleccionado"}
          </span>

          <button
            onClick={analizar}
            disabled={cargando}
            style={{ ...buttonStyle(cargando ? "#94a3b8" : "#0f172a"), cursor: cargando ? "not-allowed" : "pointer" }}
          >
            {cargando ? "Analizando..." : "Analizar"}
          </button>
        </div>

        {cargando && (
          <div style={{ marginTop: 18 }}>
            <div style={{ marginBottom: 8, color: "#334155", fontWeight: 700 }}>{estado}</div>
            <div style={{ fontSize: 13, color: "#64748b" }}>{progreso.actual} / {progreso.total}</div>
            <div style={{ height: 10, background: "#e5e7eb", borderRadius: 999, marginTop: 8, overflow: "hidden" }}>
              <div style={{ width: `${progreso.total > 0 ? (progreso.actual / progreso.total) * 100 : 0}%`, height: "100%", background: "#22c55e" }} />
            </div>
          </div>
        )}
      </section>

      {informe && (
        <section style={{ ...cardStyle, marginTop: 24 }}>
          <h2 style={{ marginTop: 0, color: "#0f172a" }}>Informe de auditoría</h2>

          <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
            <Badge><strong>Score:</strong> {score ?? "-"}</Badge>
            <Badge bg={semaforo === "ROJO" ? "#fee2e2" : semaforo === "AMARILLO" ? "#fef3c7" : "#dcfce7"} color={semaforo === "ROJO" ? "#991b1b" : semaforo === "AMARILLO" ? "#92400e" : "#166534"}>
              <strong>Semáforo:</strong> {semaforo || "-"}
            </Badge>
            <Badge><strong>Observaciones:</strong> {observaciones.length}</Badge>
            <Badge><strong>Críticas:</strong> {criticas}</Badge>
            <Badge><strong>Moderadas:</strong> {moderadas}</Badge>
            <Badge><strong>Riesgos:</strong> {riesgos}</Badge>
          </div>

          {observaciones.length === 0 ? (
            <div style={{ background: "#dcfce7", border: "1px solid #86efac", color: "#166534", padding: 16, borderRadius: 10, marginBottom: 20 }}>
              No se detectaron observaciones relevantes.
            </div>
          ) : (
            <div style={{ display: "grid", gap: 14 }}>
              {observaciones.map((obs, index) => <ObservacionCard key={index} obs={obs} index={index} />)}
            </div>
          )}

          {word && (
            <button onClick={descargarWord} style={{ ...buttonStyle("#16a34a"), marginTop: 20 }}>
              Descargar Word
            </button>
          )}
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
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
        <h3 style={{ margin: 0, color: "#0f172a" }}>{index + 1}. {obs.titulo}</h3>
        <span style={{ background: color, color: "white", padding: "4px 8px", borderRadius: 999, fontSize: 12, fontWeight: 800, height: 24 }}>{nivel}</span>
      </div>
      {obs.cita && <div style={{ background: "white", borderLeft: `4px solid ${color}`, padding: 12, borderRadius: 8, marginBottom: 10, fontStyle: "italic", color: "#334155" }}>“{obs.cita}”</div>}
      {obs.impacto && <div style={lineStyle}><strong>Impacto:</strong> {obs.impacto}</div>}
      {obs.fundamento && <div style={lineStyle}><strong>Fundamento:</strong> {obs.fundamento}</div>}
      {obs.recomendacion && <div style={lineStyle}><strong>Recomendación:</strong> {obs.recomendacion}</div>}
    </div>
  );
}

function Badge({ children, bg = "#f8fafc", color = "#0f172a" }: { children: React.ReactNode; bg?: string; color?: string }) {
  return <div style={{ background: bg, color, padding: "12px 16px", borderRadius: 10, border: "1px solid #cbd5e1", fontWeight: 700 }}>{children}</div>;
}

const cardStyle: React.CSSProperties = { background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 16, padding: 20, boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)" };
const lineStyle: React.CSSProperties = { color: "#1e293b", lineHeight: 1.5, marginTop: 8 };
function buttonStyle(background: string): React.CSSProperties { return { background, color: "white", border: "none", borderRadius: 10, padding: "10px 14px", cursor: "pointer", fontWeight: 900, display: "inline-block" }; }
