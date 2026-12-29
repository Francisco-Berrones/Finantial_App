import { fmt } from "../../shared/format";
import { etiquetaMes } from "../estados/estadosDeCuenta";

// Una meta es una cuenta de ahorro con un monto objetivo y, si quieres, una fecha.
export const esMeta = (cuenta) => Number(cuenta.meta_monto) > 0;

export function avanceMeta(cuenta, hoy = new Date()) {
  const objetivo = Number(cuenta.meta_monto);
  const saldo = Math.max(0, Number(cuenta.saldo) || 0);
  const falta = Math.max(0, Math.round((objetivo - saldo) * 100) / 100);
  return { porcentaje: Math.min(100, Math.floor((saldo / objetivo) * 100)), texto: textoMeta(falta, cuenta.meta_fecha, hoy) };
}

function textoMeta(falta, fecha, hoy) {
  if (falta === 0) return "¡Meta cumplida!";
  if (!fecha) return `Te faltan ${fmt(falta)}`;
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const cuando = `${etiquetaMes(fecha.slice(0, 7), "short")} ${anio}`;
  if (new Date(anio, mes - 1, dia + 1) <= hoy) return `Era para ${cuando}. Te faltan ${fmt(falta)}`;
  const meses = Math.max(1, anio * 12 + mes - 1 - (hoy.getFullYear() * 12 + hoy.getMonth()));
  return `Aparta ${fmt(Math.ceil(falta / meses))} al mes para ${cuando}`;
}
