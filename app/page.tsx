"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function HomePage() {
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  async function loginMagicLink() {
    if (!email.trim()) {
      alert("Ingresa tu correo electrónico");
      return;
    }

    setEnviando(true);
    setMensaje("");

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/mecanismo-compra`,
      },
    });

    setEnviando(false);

    if (error) {
      alert(error.message);
      return;
    }

    setMensaje("Te enviamos un enlace de acceso a tu correo.");
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top, #1e3a8a 0%, #0f172a 38%, #020617 100%)",
        display: "grid",
        placeItems: "center",
        padding: 24,
        fontFamily: "Arial, sans-serif",
        color: "#ffffff",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: 430,
          background: "rgba(15, 23, 42, 0.86)",
          border: "1px solid rgba(148, 163, 184, 0.25)",
          borderRadius: 24,
          padding: 30,
          boxShadow: "0 24px 80px rgba(0,0,0,0.35)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 16,
            display: "grid",
            placeItems: "center",
            background:
              "linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #7c3aed 100%)",
            boxShadow: "0 12px 28px rgba(37,99,235,0.35)",
            fontWeight: 950,
            marginBottom: 18,
          }}
        >
          P
        </div>

        <h1
          style={{
            margin: 0,
            fontSize: 28,
            fontWeight: 950,
            letterSpacing: -0.6,
          }}
        >
          PavLex
        </h1>

        <p
          style={{
            marginTop: 8,
            marginBottom: 24,
            color: "#cbd5e1",
            lineHeight: 1.5,
            fontSize: 15,
          }}
        >
          Inteligencia jurídica para compras públicas chilenas.
        </p>

        <label
          style={{
            display: "block",
            color: "#e2e8f0",
            fontSize: 13,
            fontWeight: 800,
            marginBottom: 8,
          }}
        >
          Correo electrónico
        </label>

        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nombre@correo.cl"
          type="email"
          style={{
            width: "100%",
            boxSizing: "border-box",
            background: "#020617",
            color: "#ffffff",
            border: "1px solid #334155",
            borderRadius: 14,
            padding: "13px 14px",
            fontSize: 15,
            outline: "none",
            marginBottom: 14,
          }}
        />

        <button
          onClick={loginMagicLink}
          disabled={enviando}
          style={{
            width: "100%",
            background: enviando
              ? "#64748b"
              : "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
            color: "#ffffff",
            border: "none",
            borderRadius: 14,
            padding: "13px 16px",
            cursor: enviando ? "not-allowed" : "pointer",
            fontWeight: 900,
            fontSize: 15,
            boxShadow: enviando
              ? "none"
              : "0 14px 28px rgba(34,197,94,0.24)",
          }}
        >
          {enviando ? "Enviando enlace..." : "Ingresar con Magic Link"}
        </button>

        {mensaje && (
          <div
            style={{
              marginTop: 14,
              background: "rgba(34, 197, 94, 0.12)",
              border: "1px solid rgba(34, 197, 94, 0.35)",
              color: "#bbf7d0",
              borderRadius: 12,
              padding: 12,
              fontSize: 13,
              lineHeight: 1.4,
            }}
          >
            {mensaje}
          </div>
        )}

        <div
          style={{
            marginTop: 22,
            color: "#94a3b8",
            fontSize: 12,
            lineHeight: 1.5,
          }}
        >
          Acceso exclusivo para usuarios autorizados. Las respuestas generadas
          por la plataforma deben ser revisadas por el usuario responsable.
        </div>

        <div
          style={{
            marginTop: 18,
            display: "flex",
            gap: 12,
            fontSize: 12,
          }}
        >
          <a
            href="/legal/terminos"
            style={{ color: "#93c5fd", textDecoration: "none" }}
          >
            Términos
          </a>

          <a
            href="/legal/privacidad"
            style={{ color: "#93c5fd", textDecoration: "none" }}
          >
            Privacidad
          </a>
        </div>
      </section>
    </main>
  );
}