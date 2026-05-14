import JSZip from "jszip";
import { parseStringPromise, Builder } from "xml2js";

export function extraerObservaciones(informe) {
  const regex = /"([^"]+)"[\s\S]*?Cita:\s*"([^"]+)"[\s\S]*?Impacto:\s*([^\n]+)/gi;
  const obs = [];
  let match;

  while ((match = regex.exec(informe)) !== null) {
    obs.push({
      titulo: match[1],
      cita: match[2],
      impacto: match[3],
    });
  }

  return obs;
}

export async function generarWordPro(base64Docx, observaciones) {
  const zip = await JSZip.loadAsync(Buffer.from(base64Docx, "base64"));

  const xml = await zip.file("word/document.xml").async("string");
  const doc = await parseStringPromise(xml);

  const comments = {
    "w:comments": {
      $: { "xmlns:w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main" },
      "w:comment": [],
    },
  };

  let id = 0;

  const normalize = (txt) =>
    String(txt || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const paragraphs = doc["w:document"]["w:body"][0]["w:p"];

  paragraphs.forEach((p) => {
    const runs = p["w:r"];
    if (!runs) return;

    runs.forEach((r) => {
      const t = r["w:t"];
      if (!t) return;

      const textoOriginal = t[0];
      const textoNorm = normalize(textoOriginal);

      observaciones.forEach((o) => {
        if (!o.cita || typeof o.cita !== "string") return;

        const citaNorm = normalize(o.cita);

        if (textoNorm.includes(citaNorm.slice(0, 40))) {

          // 🟨 highlight
          r["w:rPr"] = r["w:rPr"] || [{}];
          r["w:rPr"][0]["w:highlight"] = [{ $: { "w:val": "yellow" } }];

          // 💬 comentario
          comments["w:comments"]["w:comment"].push({
            $: {
              "w:id": id,
              "w:author": "Auditor IA",
              "w:date": new Date().toISOString(),
            },
            "w:p": [
              {
                "w:r": [
                  {
                    "w:t": [`${o.titulo} → ${o.impacto}`],
                  },
                ],
              },
            ],
          });

          p["w:commentRangeStart"] = [
            ...(p["w:commentRangeStart"] || []),
            { $: { "w:id": id } },
          ];

          p["w:commentRangeEnd"] = [
            ...(p["w:commentRangeEnd"] || []),
            { $: { "w:id": id } },
          ];

          p["w:r"].push({
            "w:commentReference": [{ $: { "w:id": id } }],
          });

          id++;
        }
      });
    });
  });

  const builder = new Builder();
  zip.file("word/document.xml", builder.buildObject(doc));
  zip.file("word/comments.xml", builder.buildObject(comments));

  const buffer = await zip.generateAsync({ type: "nodebuffer" });
  return buffer.toString("base64");
}