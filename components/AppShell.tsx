"use client";

import React from "react";
import { supabase } from "@/lib/supabaseClient";
import {
  ShoppingCart,
  MessageSquare,
  Map,
  Database,
  ClipboardCheck,
  History,
  UserCog,
  Shield,
  FileText,
  LogOut,
  User,
} from "lucide-react";

type Props = {
  active?:
    | "mecanismo"
    | "consulta"
    | "mapa"
    | "analizar"
    | "guiada"
    | "historial"
    | "cuenta"
    | "admin"
    | "privacidad"
    | "terminos";
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

const SIDEBAR_WIDTH = 300;

const NAV_MAIN = [
  { key: "mecanismo", label: "Mecanismo", href: "/mecanismo-compra", icon: ShoppingCart },
  { key: "consulta", label: "Consulta", href: "/consulta", icon: MessageSquare },
  { key: "mapa", label: "Mapa de Contenido", href: "/mapa-consulta", icon: Map },
  { key: "analizar", label: "Analizar Bases", href: "/analizar", icon: Database },
  { key: "guiada", label: "Auditoría Guiada", href: "/analizar-guiada", icon: ClipboardCheck },
  { key: "historial", label: "Historial", href: "/historial", icon: History },
];

const NAV_SECONDARY = [
  { key: "admin", label: "Admin", href: "/admin", icon: UserCog },
  { key: "privacidad", label: "Privacidad", href: "/legal/privacidad", icon: Shield },
  { key: "terminos", label: "Términos", href: "/legal/terminos", icon: FileText },
];

export default function AppShell({ active, title, subtitle, children }: Props) {
  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: "#f8fafc",
        fontFamily: "Arial, sans-serif",
        color: "#0f172a",
      }}
    >
      <aside
        style={{
          width: SIDEBAR_WIDTH,
          background:
            "linear-gradient(180deg, #020617 0%, #0f172a 52%, #020617 100%)",
          color: "white",
          height: "100vh",
          padding: 22,
          display: "flex",
          flexDirection: "column",
          position: "fixed",
          left: 0,
          top: 0,
          bottom: 0,
          overflowY: "auto",
          boxSizing: "border-box",
          zIndex: 50,
          boxShadow: "18px 0 40px rgba(15, 23, 42, 0.18)",
        }}
      >
        <div style={{ marginBottom: 28 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 8,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                display: "grid",
                placeItems: "center",
                background:
                  "linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #7c3aed 100%)",
                boxShadow: "0 12px 24px rgba(37, 99, 235, 0.28)",
                fontWeight: 950,
              }}
            >
              P
            </div>

            <div style={{ fontSize: 20, fontWeight: 950, letterSpacing: -0.4 }}>
              PavLex
            </div>
          </div>

          <div
            style={{
              color: "#93c5fd",
              fontSize: 12.5,
              lineHeight: 1.45,
            }}
          >
            SaaS Beta · Inteligencia jurídica para compras públicas chilenas
          </div>
        </div>

        <nav style={{ display: "grid", gap: 8 }}>
          {NAV_MAIN.map((item) => {
            const activo = active === item.key;
            const Icon = item.icon;

            return (
              <a key={item.key} href={item.href} style={navStyle(activo)}>
                <span style={iconBoxStyle(activo)}>
                  <Icon size={17} strokeWidth={2.2} />
                </span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div style={{ flex: 1 }} />

        <nav
          style={{
            display: "grid",
            gap: 8,
            marginTop: 20,
            marginBottom: 18,
          }}
        >
          {NAV_SECONDARY.map((item) => {
            const activo = active === item.key;
            const Icon = item.icon;

            return (
              <a key={item.key} href={item.href} style={navStyle(activo)}>
                <span style={iconBoxStyle(activo)}>
                  <Icon size={17} strokeWidth={2.2} />
                </span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div
          style={{
            marginTop: "auto",
            borderTop: "1px solid rgba(148,163,184,0.22)",
            paddingTop: 14,
            background: "transparent",
            display: "grid",
            gap: 10,
          }}
        >
          <button
            onClick={() => (window.location.href = "/cuenta")}
            style={sidebarButton("#1e293b")}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <User size={18} strokeWidth={2.2} />
              Mi cuenta
            </span>
          </button>

          <button onClick={logout} style={sidebarButton("#991b1b")}>
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <LogOut size={18} strokeWidth={2.2} />
              Cerrar sesión
            </span>
          </button>
        </div>
      </aside>

      <main
        style={{
          flex: 1,
          minWidth: 0,
          marginLeft: SIDEBAR_WIDTH,
        }}
      >
        <header
          style={{
            height: 78,
            background: "rgba(255,255,255,0.92)",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 28px",
            position: "sticky",
            top: 0,
            zIndex: 10,
            backdropFilter: "blur(10px)",
          }}
        >
          <div>
            <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: -0.4 }}>
              {title}
            </div>

            {subtitle && (
              <div style={{ color: "#64748b", fontSize: 14, marginTop: 3 }}>
                {subtitle}
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => (window.location.href = "/mecanismo-compra")}
              style={topButton("#0f172a")}
            >
              Volver a inicio
            </button>

            <button onClick={logout} style={topButton("#ef4444")}>
              Cerrar sesión
            </button>
          </div>
        </header>

        <div style={{ padding: 28, maxWidth: 1280, margin: "0 auto" }}>
          {children}
        </div>
      </main>
    </div>
  );
}

function sidebarButton(background: string): React.CSSProperties {
  return {
    width: "100%",
    background,
    color: "white",
    border: "1px solid rgba(148,163,184,0.25)",
    borderRadius: 14,
    padding: "11px 12px",
    cursor: "pointer",
    fontWeight: 800,
    textAlign: "left",
    boxShadow: "0 10px 22px rgba(0,0,0,0.12)",
  };
}

function topButton(background: string): React.CSSProperties {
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

function navStyle(isActive: boolean): React.CSSProperties {
  return {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "11px 12px",
    borderRadius: 14,
    color: isActive ? "#ffffff" : "#cbd5e1",
    textDecoration: "none",
    fontWeight: isActive ? 850 : 650,
    background: isActive
      ? "linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #7c3aed 100%)"
      : "transparent",
    border: isActive
      ? "1px solid rgba(255,255,255,0.16)"
      : "1px solid transparent",
    boxShadow: isActive
      ? "0 12px 24px rgba(37, 99, 235, 0.24)"
      : "none",
    transition: "all 160ms ease",
  };
}

function iconBoxStyle(isActive: boolean): React.CSSProperties {
  return {
    width: 30,
    height: 30,
    borderRadius: 10,
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
    background: isActive
      ? "rgba(255,255,255,0.18)"
      : "rgba(148,163,184,0.10)",
    color: isActive ? "#ffffff" : "#93c5fd",
  };
}