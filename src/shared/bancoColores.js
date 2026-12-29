const GRADIENTES = {
  banorte: "linear-gradient(135deg, #E8574A, #9E2B22)",
  revolut: "linear-gradient(135deg, #E4E4E4, #9A9A9A)",
  nu: "linear-gradient(135deg, #A855C9, #6B1FA0)",
};

export const GRADIENTE_DEFAULT = "linear-gradient(135deg, #E8CE85, #B8934A)";

export function gradienteBanco(banco) {
  const key = (banco || "").trim().toLowerCase();
  return GRADIENTES[key] || GRADIENTE_DEFAULT;
}

// Fondo de una tarjeta y un color de texto que se lea encima. Los colores que
// elige el usuario son todos oscuros; de los degradados, solo Banorte y Nu.
export function estiloTarjeta(tarjeta) {
  if (tarjeta.color) return { fondo: tarjeta.color, texto: "#FFFFFF" };
  const oscuro = ["banorte", "nu"].includes((tarjeta.banco || "").trim().toLowerCase());
  return { fondo: gradienteBanco(tarjeta.banco), texto: oscuro ? "#FFFFFF" : "#1A1C1E" };
}
