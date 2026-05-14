import mammoth from "mammoth";

export async function leerWord(buffer) {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}