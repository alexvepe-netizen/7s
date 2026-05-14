export default function PrivacidadPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at top, #312e81 0%, #0f172a 40%, #020617 100%)",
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
              Política de privacidad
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
              Información sobre el tratamiento de datos, documentos y registros
              generados durante el uso de la plataforma.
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

        <div style={{ display: "grid", gap: 18 }}>
          <ArticleCard title="1. Datos de cuenta">
            Para operar la plataforma se pueden registrar datos asociados a la
            cuenta del usuario, tales como correo electrónico, estado de
            suscripción, plan contratado, uso de consultas, auditorías generadas
            e historial de actividad dentro del sistema.
          </ArticleCard>

          <ArticleCard title="2. Consultas e historial">
            Las consultas realizadas, respuestas generadas, fuentes utilizadas,
            tipo de análisis, fecha de creación y metadatos asociados pueden
            almacenarse para permitir trazabilidad, historial, control de uso,
            mejora del servicio y continuidad operacional.
          </ArticleCard>

          <ArticleCard title="3. Documentos cargados">
            Los documentos subidos por el usuario pueden ser procesados para
            extraer texto, generar auditorías, identificar observaciones y crear
            informes. El usuario debe evitar cargar datos personales, sensibles o
            reservados que no sean necesarios para el análisis jurídico
            solicitado.
          </ArticleCard>

          <ArticleCard title="4. Finalidades del tratamiento">
            La información se utiliza para autenticar usuarios, controlar acceso
            a planes, generar respuestas, elaborar informes, mantener historial,
            mejorar la precisión del sistema, prevenir abuso de la plataforma y
            cumplir obligaciones técnicas, legales o contractuales aplicables.
          </ArticleCard>

          <ArticleCard title="5. Seguridad de la información">
            La plataforma debe operar con medidas razonables de seguridad,
            autenticación, control de acceso y restricción de uso. Sin perjuicio
            de ello, ningún sistema digital puede garantizar seguridad absoluta,
            por lo que el usuario debe adoptar medidas de resguardo respecto de
            la información que decide cargar.
          </ArticleCard>

          <ArticleCard title="6. Acceso y control del usuario">
            El usuario puede solicitar revisión, actualización o eliminación de
            ciertos datos cuando corresponda, sin perjuicio de los registros que
            deban mantenerse por razones de seguridad, auditoría, cumplimiento o
            trazabilidad del servicio.
          </ArticleCard>

          <ArticleCard title="7. Uso de proveedores tecnológicos">
            La plataforma puede utilizar servicios externos para autenticación,
            base de datos, procesamiento documental, generación de respuestas,
            pagos, hosting o analítica operacional. Dichos servicios se emplean
            exclusivamente para la prestación y mejora del sistema.
          </ArticleCard>

          <ArticleCard title="8. Conservación de información">
            Los datos e historiales podrán conservarse durante el tiempo
            necesario para prestar el servicio, controlar el uso de la cuenta,
            respaldar operaciones, resolver incidencias y mantener trazabilidad
            técnica o contractual.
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
            <a href="/legal/terminos" style={linkStyle}>
              Términos de uso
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