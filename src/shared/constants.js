export const ACCIONES = {
  gasto_credito: { label: "Gasto con crédito", tono: "credito", targetTipo: "tarjeta" },
  gasto_debito: { label: "Gasto o retiro", tono: "credito", targetTipo: "cuenta" },
  pago_tarjeta: { label: "Pago a tarjeta", tono: "ahorro", targetTipo: "tarjeta" },
  ingreso_cuenta: { label: "Ingreso / depósito", tono: "ahorro", targetTipo: "cuenta" },
  // Entre cuentas propias: target es el destino y origen_cuenta_id de dónde sale. No es ingreso ni gasto.
  transferencia: { label: "Transferencia", tono: "ahorro", targetTipo: "cuenta" },
};

// Lo que cuenta como gasto en los totales. Pagar la tarjeta no es un gasto
// nuevo: la compra ya se contó al hacerla.
export const TIPOS_GASTO = ["gasto_credito", "gasto_debito"];
