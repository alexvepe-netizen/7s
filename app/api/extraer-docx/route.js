import "@/lib/serverEnv";
import mammoth from "mammoth";
import { createClient } from "@supabase/supabase-js";
import { rateLimit, validateDocxFile } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        global: {
          headers: {
            Authorization: req.headers.get("Authorization") || "",
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return Response.json({ error: "No autenticado" }, { status: 401 });
    }

    const limited = rateLimit(req, `extraer-docx:${user.id}`, { limit: 6, windowMs: 5 * 60_000 });
    if (!limited.ok) {
      return Response.json({ error: "RATE_LIMIT", mensaje: limited.error }, { status: limited.status });
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file) {
      return Response.json({ error: "No se recibió archivo" }, { status: 400 });
    }

    const validacionArchivo = validateDocxFile(file);
    if (!validacionArchivo.ok) {
      return Response.json({ error: validacionArchivo.error }, { status: validacionArchivo.status });
    }

    const fileName = validacionArchivo.fileName;

    const buffer = Buffer.from(await file.arrayBuffer());

    const { value } = await mammoth.extractRawText({ buffer });

    const texto = String(value || "").trim();

    if (!texto || texto.length < 50) {
      return Response.json(
        { error: "Documento vacío o con texto insuficiente" },
        { status: 400 }
      );
    }

    return Response.json({
      ok: true,
      nombre: fileName,
      texto,
      caracteres: texto.length,
    });
  } catch (err) {
    console.error("❌ Error extraer-docx:", err);
    return Response.json(
      { error: err.message || "Error extrayendo documento" },
      { status: 500 }
    );
  }
}