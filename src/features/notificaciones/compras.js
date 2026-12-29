export const nombreCompra = (compra) => compra.comercio?.trim() || `Aviso de ${compra.banco}`;

// Lo que no se pudo leer del aviso y hace falta para registrar la compra.
export function faltaEnCompra(compra, tarjeta) {
  const falta = [!(Number(compra.monto) > 0) && "el monto", !tarjeta && "la tarjeta"].filter(Boolean);
  return falta.length > 0 ? `Falta ${falta.join(" y ")}` : "";
}
