import "@/lib/serverEnv";
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import { requireUser, rateLimit } from "@/lib/security";

export const runtime = "nodejs";

function limpiarTexto(value = "") {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function paragraph(text = "", options = {}) {
  return new Paragraph({
    children: [
      new TextRun({
        text: limpiarTexto(text),
        ...options,
      }),
    ],
    spacing: { after: 160 },
  });
}

function labelValue(label, value) {
  return new Paragraph({
    children: [
      new TextRun({
        text: `${label}: `,
        bold: true,
      }),
      new TextRun({
        text: limpiarTexto(value || "-"),
      }),
    ],
    spacing: { after: 120 },
  });
}

export async function POST(req) {
  try {
    const auth = await requireUser(req);
    if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });

    const limited = rateLimit(req, `exportar-auditoria:${auth.user.id}`, { limit: 10, windowMs: 10 * 60_000 });
    if (!limited.ok) return Response.json({ error: "RATE_LIMIT", mensaje: limited.error }, { status: limited.status });

    const body = await req.json();

    const nombreArchivo = body.nombreArchivo || "auditoria_guiada";
    const resultado = body.resultado || {};

    const observaciones = Array.isArray(resultado.observaciones)
      ? resultado.observaciones
      : [];

    const score = resultado.score ?? "-";
    const semaforo = resultado.semaforo ?? "-";

    const conteo = resultado.conteo || {};
    const total = conteo.total ?? observaciones.length;
    const criticas = conteo.criticas ?? 0;
    const moderadas = conteo.moderadas ?? 0;
    const riesgos = conteo.riesgos ?? 0;

    const children = [
      new Paragraph({
        text: "AUDITORÍA GUIADA PRO",
        heading: HeadingLevel.TITLE,
        spacing: { after: 300 },
      }),

      labelValue("Documento analizado", nombreArchivo),
      labelValue("Score", String(score)),
      labelValue("Semáforo", String(semaforo)),
      labelValue("Total de observaciones", String(total)),
      labelValue("Críticas", String(criticas)),
      labelValue("Moderadas", String(moderadas)),
      labelValue("Riesgos", String(riesgos)),

      new Paragraph({
        text: "OBSERVACIONES",
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 300, after: 200 },
      }),
    ];

    if (!observaciones.length) {
      children.push(
        paragraph("No se detectaron observaciones relevantes.")
      );
    }

    observaciones.forEach((obs, index) => {
      children.push(
        new Paragraph({
          text: `${index + 1}. ${limpiarTexto(obs.titulo || "Observación")}`,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 260, after: 120 },
        })
      );

      children.push(labelValue("Nivel", obs.nivel || "-"));

      if (obs.seccion_nombre || obs.seccion) {
        children.push(
          labelValue(
            "Sección",
            obs.seccion_nombre || obs.seccion || "-"
          )
        );
      }

      if (obs.cita) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: "Cita textual: ",
                bold: true,
              }),
              new TextRun({
                text: `“${limpiarTexto(obs.cita)}”`,
                italics: true,
              }),
            ],
            spacing: { after: 140 },
          })
        );
      }

      if (obs.impacto) {
        children.push(labelValue("Impacto", obs.impacto));
      }

      if (obs.fundamento) {
        children.push(labelValue("Fundamento", obs.fundamento));
      }

      if (obs.recomendacion) {
        children.push(labelValue("Recomendación", obs.recomendacion));
      }

      children.push(paragraph(" "));
    });

    const doc = new Document({
      sections: [
        {
          properties: {},
          children,
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition":
          'attachment; filename="auditoria_guiada.docx"',
      },
    });
  } catch (error) {
    console.error("❌ Error exportando auditoría guiada:", error);

    return new Response(
      JSON.stringify({
        error: "Error al exportar auditoría guiada",
        detalle: error?.message || "Error desconocido",
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
  }
}