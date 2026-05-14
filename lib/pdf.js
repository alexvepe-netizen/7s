import pdf from "pdf-parse";

export async function leerPDF(buffer) {
  const data = await pdf(buffer);
  return data.text;
}