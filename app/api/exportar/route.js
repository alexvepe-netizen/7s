import "@/lib/serverEnv";
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import { requireUser, rateLimit } from "@/lib/security";

export const runtime = "nodejs";

function limpiarTexto(value = "") {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function cortar(texto = "", largo = 1200) {
  const limpio = limpiarTexto(texto);
  if (!limpio) return "";
  return limpio.length > largo ? `${limpio.slice(0, largo)}...` : limpio;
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

function grupoFuente(item = {}) {
  const texto = `${item.norma || ""} ${item.fuente || ""} ${item.titulo || ""} ${item.articulo || ""}`.toLowerCase();

  if (
    texto.includes("decreto 661") ||
    texto.includes("decreto n° 661") ||
    texto.includes("decreto nº 661") ||
    texto.includes("decreto 661/2024") ||
    texto.includes("ds 661")
  ) {
    return "Decreto 661";
  }

  if (
    texto.includes("ley 19.886") ||
    texto.includes("ley n° 19.886") ||
    texto.includes("ley nº 19.886") ||
    texto.includes("ley de compras") ||
    texto.includes("bases sobre contratos administrativos")
  ) {
    return "Ley 19.886";
  }

  return "Otras fuentes";
}

function prioridadGrupo(nombre) {
  if (nombre === "Decreto 661") return 1;
  if (nombre === "Ley 19.886") return 2;
  return 3;
}

function agruparFuentes(fuentes = []) {
  const grupos = {};

  for (const fuente of fuentes || []) {
    const grupo = grupoFuente(fuente || {});

    if (!grupos[grupo]) {
      grupos[grupo] = [];
    }

    grupos[grupo].push(fuente || {});
  }

  return Object.entries(grupos)
    .sort(([a], [b]) => prioridadGrupo(a) - prioridadGrupo(b))
    .map(([titulo, items]) => ({
      titulo,
      items,
    }));
}

export async function POST(req) {
  try {
    const auth = await requireUser(req);
    if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });

    const limited = rateLimit(req, `exportar-word:${auth.user.id}`, { limit: 10, windowMs: 10 * 60_000 });
    if (!limited.ok) return Response.json({ error: "RATE_LIMIT", mensaje: limited.error }, { status: limited.status });

    const body = await req.json();

    const pregunta = limpiarTexto(body.pregunta || "");
    const respuesta = limpiarTexto(body.respuesta || "");
    const fuentes = Array.isArray(body.fuentes) ? body.fuentes : [];

    const children = [
      new Paragraph({
        text: "INFORME DE CONSULTA JURÍDICA",
        heading: HeadingLevel.TITLE,
        spacing: { after: 300 },
      }),

      new Paragraph({
        text: "Consulta",
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 200, after: 160 },
      }),

      paragraph(pregunta || "Sin pregunta registrada."),

      new Paragraph({
        text: "Respuesta",
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 250, after: 160 },
      }),

      paragraph(respuesta || "Sin respuesta registrada."),
    ];

    if (fuentes.length > 0) {
      children.push(
        new Paragraph({
          text: "Fuentes legales utilizadas",
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 300, after: 200 },
        })
      );

      const grupos = agruparFuentes(fuentes);

      grupos.forEach((grupo) => {
        children.push(
          new Paragraph({
            text: `${grupo.titulo} (${grupo.items.length})`,
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 240, after: 160 },
          })
        );

        grupo.items.forEach((fuente, index) => {
          const tituloFuente = [
            fuente.articulo,
            fuente.norma,
            fuente.fuente,
          ]
            .filter(Boolean)
            .join(" - ");

          children.push(
            new Paragraph({
              text: `Fuente ${index + 1}: ${tituloFuente || "Fuente sin título"}`,
              heading: HeadingLevel.HEADING_3,
              spacing: { before: 180, after: 100 },
            })
          );

          children.push(labelValue("Norma", fuente.norma || "-"));
          children.push(labelValue("Artículo", fuente.articulo || "-"));
          children.push(labelValue("Fuente", fuente.fuente || "-"));
          children.push(labelValue("Tema", fuente.tema || "-"));
          children.push(labelValue("Subtema", fuente.subtema || "-"));

          const textoFuente =
            fuente.texto ||
            fuente.text ||
            fuente.contenido ||
            fuente.resumen ||
            "";

          children.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: "Texto: ",
                  bold: true,
                }),
                new TextRun({
                  text: cortar(textoFuente, 1500) || "Texto no disponible.",
                }),
              ],
              spacing: { after: 160 },
            })
          );

          if (fuente.url) {
            children.push(labelValue("URL", fuente.url));
          }

          children.push(paragraph(" "));
        });
      });
    } else {
      children.push(
        new Paragraph({
          text: "Fuentes legales utilizadas",
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 300, after: 200 },
        }),
        paragraph("No se registraron fuentes asociadas.")
      );
    }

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
        "Content-Disposition": 'attachment; filename="informe.docx"',
      },
    });
  } catch (error) {
    console.error("❌ Error exportando informe Word:", error);

    return new Response(
      JSON.stringify({
        error: "Error al generar documento",
        detalle: error.message,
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