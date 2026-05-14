export default function TerminosPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top, #1e3a8a 0%, #0f172a 38%, #020617 100%)",
        padding: 28,
        fontFamily: "Arial, sans-serif",
        color: "#e5e7eb",
      }}
    >
      <section
        style={{
          maxWidth: 980,
          margin: "0 auto",
          background: "rgba(15, 23, 42, 0.88)",
          border: "1px solid rgba(148, 163, 184, 0.28)",
          borderRadius: 24,
          padding: 32,
          boxShadow: "0 24px 80px rgba(0,0,0,0.35)",
          backdropFilter: "blur(12px)",
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            alignItems: "center",
            flexWrap: "wrap",
            marginBottom: 30,
          }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 12,
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 14,
                  display: "grid",
                  placeItems: "center",
                  background:
                    "linear-gradient(135deg, #4f46e5 0%, #2563eb 55%, #7c3aed 100%)",
                  boxShadow: "0 12px 28px rgba(37,99,235,0.35)",
                  fontWeight: 950,
                  color: "#ffffff",
                }}
              >
                P
              </div>

              <div>
                <div
                  style={{
                    fontSize: 21,
                    fontWeight: 950,
                    letterSpacing: -0.4,
                    color: "#ffffff",
                  }}
                >
                  PavLex
                </div>
                <div style={{ color: "#93c5fd", fontSize: 13 }}>
                  Inteligencia jurídica para compras públicas chilenas
                </div>
              </div>
            </div>

            <h1
              style={{
                margin: 0,
                fontSize: 34,
                lineHeight: 1.1,
                fontWeight: 950,
                letterSpacing: -0.8,
                color: "#ffffff",
              }}
            >
              Términos de uso
            </h1>

            <p
              style={{
                color: "#cbd5e1",
                marginTop: 12,
                marginBottom: 0,
                lineHeight: 1.6,
                maxWidth: 760,
              }}
            >
              Condiciones generales aplicables al uso de la plataforma y a los
              servicios de asistencia jurídica automatizada.
            </p>
          </div>

          <a
            href="/mecanismo-compra"
            style={{
              background: "#ffffff",
              color: "#0f172a",
              border: "1px solid rgba(255,255,255,0.18)",
              borderRadius: 12,
              padding: "10px 14px",
              textDecoration: "none",
              fontWeight: 900,
              boxShadow: "0 12px 24px rgba(0,0,0,0.16)",
            }}
          >
            Volver al inicio
          </a>
        </header>

        <div
          style={{
            display: "grid",
            gap: 18,
          }}
        >
          <ArticleCard title="1. Alcance del servicio">
            Esta plataforma entrega asistencia jurídica automatizada basada en
            la información normativa, administrativa y documental cargada en la
            base jurídica del sistema. Sus respuestas, mapas de contenido,
            auditorías y recomendaciones tienen finalidad de apoyo técnico.
          </ArticleCard>

          <ArticleCard title="2. Naturaleza orientativa de las respuestas">
            Las respuestas generadas por la plataforma no reemplazan la revisión
            jurídica profesional, el control interno de la entidad usuaria, la
            decisión administrativa fundada ni el criterio del funcionario
            competente. El usuario debe verificar la información antes de adoptar
            decisiones, emitir actos administrativos, publicar bases o adjudicar
            procedimientos.
          </ArticleCard>

          <ArticleCard title="3. Responsabilidad del usuario">
            El usuario es responsable de revisar, contrastar y validar las
            respuestas con la normativa vigente, las bases de licitación, los
            actos administrativos, los antecedentes del procedimiento y las
            instrucciones aplicables al caso concreto.
          </ArticleCard>

          <ArticleCard title="4. Documentos subidos a la plataforma">
            Los documentos cargados se procesan para generar análisis,
            observaciones, resúmenes o informes. El usuario debe evitar subir
            información sensible innecesaria, datos personales no pertinentes,
            antecedentes reservados o información que no sea requerida para el
            análisis solicitado.
          </ArticleCard>

          <ArticleCard title="5. Limitaciones del sistema">
            La plataforma puede no detectar todos los riesgos, omisiones,
            contradicciones, errores de redacción o incumplimientos normativos.
            Cuando no exista fundamento suficiente en la base jurídica cargada,
            el sistema debe indicarlo o limitar su respuesta al alcance de los
            antecedentes disponibles.
          </ArticleCard>

          <ArticleCard title="6. Uso permitido">
            El servicio debe utilizarse para fines lícitos, profesionales y
            vinculados al análisis, consulta o revisión de materias de compras
            públicas, contratación administrativa y gestión documental. Queda
            prohibido su uso para alterar documentos, ocultar información,
            eludir controles o generar antecedentes engañosos.
          </ArticleCard>

          <ArticleCard title="7. Disponibilidad y mejoras">
            La plataforma puede ser modificada, actualizada o limitada para
            mejorar su funcionamiento, corregir errores, reforzar la seguridad,
            ajustar planes de uso o incorporar nuevas funcionalidades.
          </ArticleCard>
        </div>

        <footer
          style={{
            marginTop: 30,
            borderTop: "1px solid rgba(148, 163, 184, 0.24)",
            paddingTop: 18,
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            color: "#94a3b8",
            fontSize: 13,
          }}
        >
          <span>Última actualización: mayo de 2026</span>

          <div style={{ display: "flex", gap: 14 }}>
            <a href="/legal/privacidad" style={linkStyle}>
              Política de privacidad
            </a>
            <a href="/mecanismo-compra" style={linkStyle}>
              Inicio
            </a>
          </div>
        </footer>
      </section>
    </main>
  );
}

function ArticleCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <article
      style={{
        background: "rgba(30, 41, 59, 0.72)",
        border: "1px solid rgba(148, 163, 184, 0.22)",
        borderRadius: 18,
        padding: 20,
      }}
    >
      <h2
        style={{
          margin: "0 0 10px",
          color: "#ffffff",
          fontSize: 18,
          fontWeight: 900,
          letterSpacing: -0.2,
        }}
      >
        {title}
      </h2>

      <p
        style={{
          margin: 0,
          color: "#cbd5e1",
          lineHeight: 1.7,
          fontSize: 15,
        }}
      >
        {children}
      </p>
    </article>
  );
}

const linkStyle: React.CSSProperties = {
  color: "#93c5fd",
  textDecoration: "none",
  fontWeight: 800,
};