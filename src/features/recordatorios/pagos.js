import { etiquetaTarjeta } from "../estados/estadosDeCuenta";

// Lo que toca pagar hoy y lo que resta de la semana (lunes a domingo), más lo
// atrasado. El seguimiento completo vive en el widget del celular.
export function pagosDeLaSemana(recordatorios, ahora = new Date()) {
  const domingo = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + ((7 - ahora.getDay()) % 7));
  const limite = `${domingo.getFullYear()}-${String(domingo.getMonth() + 1).padStart(2, "0")}-${String(domingo.getDate()).padStart(2, "0")}`;
  const porFecha = [...recordatorios].filter((r) => r.fecha_referencia).sort((a, b) => a.fecha_referencia.localeCompare(b.fecha_referencia));
  const toca = (r) => r.estado === "atrasado" || r.fecha_referencia <= limite;
  return { semana: porFecha.filter(toca), siguiente: porFecha.find((r) => !toca(r)) || null };
}

// Lo de la semana más las tarjetas que ya cortaron, aunque venzan después. Las
// suscripciones futuras no son un pendiente: se ven en su propia lista.
export function pagosPendientes(recordatorios, ahora = new Date()) {
  const { semana } = pagosDeLaSemana(recordatorios, ahora);
  const despues = recordatorios.filter((r) => r.tipo === "tarjeta" && r.fecha_referencia && !semana.includes(r));
  return [...semana, ...despues.sort((a, b) => a.fecha_referencia.localeCompare(b.fecha_referencia))];
}

// Los recordatorios traen el nombre del titular, que se repite entre tarjetas.
export function conNombreDeTarjeta(recordatorios, tarjetas) {
  return recordatorios.map((r) => {
    const tarjeta = r.tipo === "tarjeta" && tarjetas.find((t) => t.id === r.id);
    return tarjeta ? { ...r, nombre: etiquetaTarjeta(tarjeta, tarjetas) } : r;
  });
}
