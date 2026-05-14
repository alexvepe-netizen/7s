export function dividirTexto(texto, tamaño = 2000) {
  const partes = [];
  for (let i = 0; i < texto.length; i += tamaño) {
    partes.push(texto.slice(i, i + tamaño));
  }
  return partes;
}