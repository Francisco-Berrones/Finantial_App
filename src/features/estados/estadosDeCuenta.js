import { diaClamp, fechaPagoDeCorte } from "../../shared/dateUtils";

// Cálculo de estados de cuenta por tarjeta: el corte ya cerrado (si falta
// pagarlo), el periodo abierto y los meses futuros con mensualidades ya
// comprometidas. Usa la misma regla que `_msi_por_vencer` en la base.

// El nombre suele ser el del titular y se repite entre tarjetas, así que
// se identifican por banco. Si hay dos del mismo banco, se agrega el nombre.
export function etiquetaTarjeta(tarjeta, tarjetas = []) {
  const banco = (tarjeta.banco || "").trim();
  if (!banco) return tarjeta.nombre;
  const repetido = tarjetas.some((t) => t.id !== tarjeta.id && (t.banco || "").trim().toLowerCase() === banco.toLowerCase());
  return repetido ? `${banco} · ${tarjeta.nombre}` : banco;
}

const centavos = (n) => Math.round(n * 100) / 100;

function fechaLocal(iso) {
  const [anio, mes, dia] = String(iso).slice(0, 10).split("-").map(Number);
  return new Date(anio, mes - 1, dia);
}

const indiceMes = (fecha) => fecha.getFullYear() * 12 + fecha.getMonth();
export const claveMes = (fecha) => `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}`;

export function etiquetaMes(clave, formato = "long") {
  const [anio, mes] = clave.split("-").map(Number);
  const texto = new Date(anio, mes - 1, 1).toLocaleDateString("es-MX", { month: formato }).replace(".", "");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function etiquetaConAnio(mes) {
  const anio = mes.slice(0, 4);
  return anio === String(new Date().getFullYear()) ? etiquetaMes(mes) : `${etiquetaMes(mes)} ${anio}`;
}

// Meses seguidos de `desde` a `hasta`, sin saltarse los que no tienen nada.
export function rangoDeMeses(desde, hasta, minimo = 1) {
  const [anio, mes] = desde.split("-").map(Number);
  const [anioFin, mesFin] = hasta.split("-").map(Number);
  const cuantos = Math.max(minimo, (anioFin - anio) * 12 + mesFin - mes + 1);
  return Array.from({ length: cuantos }, (_, i) => claveMes(new Date(anio, mes - 1 + i, 1)));
}

// Último corte ya cerrado antes de `hoy`. El día del corte todavía cuenta como
// periodo abierto: se cierra al terminar ese día.
export function ultimoCorteCerrado(diaCorte, hoy) {
  const candidato = diaClamp(hoy.getFullYear(), hoy.getMonth(), diaCorte);
  return candidato < hoy ? candidato : diaClamp(hoy.getFullYear(), hoy.getMonth() - 1, diaCorte);
}

function corteSiguiente(corte, diaCorte, n = 1) {
  return diaClamp(corte.getFullYear(), corte.getMonth() + n, diaCorte);
}

// Cortes que han pasado desde la compra, contando el de `corte`.
function cortesTranscurridos(compra, corte, diaCorte) {
  const corteBase = ultimoCorteCerrado(diaCorte, fechaLocal(compra.fecha_compra));
  return Math.max(0, indiceMes(corte) - indiceMes(corteBase));
}

// Lo que de una compra a meses todavía no toca pagar en `corte`.
function porVencer(compra, corte, diaCorte) {
  const total = Number(compra.monto_total) || 0;
  const meses = Number(compra.meses_total) || 1;
  const pagado = Math.min(Number(compra.monto_pagado) || 0, total);
  const cortes = cortesTranscurridos(compra, corte, diaCorte);
  const exigible = cortes >= meses ? total : centavos(total / meses) * cortes;
  return centavos(total - Math.max(pagado, exigible));
}

function mensualidadesDe(compras, corteAnterior, corte, diaCorte) {
  return compras
    .map((c) => ({
      id: c.id,
      descripcion: c.descripcion || "Compra a meses",
      numero: Math.min(cortesTranscurridos(c, corte, diaCorte), Number(c.meses_total)),
      meses: Number(c.meses_total),
      monto: centavos(porVencer(c, corteAnterior, diaCorte) - porVencer(c, corte, diaCorte)),
    }))
    .filter((m) => m.monto > 0);
}

const suma = (lista) => centavos(lista.reduce((s, x) => s + Number(x.monto), 0));

function comprasDelPeriodo(movimientos, idsMsi, tarjetaId, desde, hasta) {
  return movimientos
    .filter((m) => m.tipo_accion === "gasto_credito" && m.target_id === tarjetaId && !idsMsi.has(m.id))
    .filter((m) => {
      const f = new Date(m.fecha);
      f.setHours(0, 0, 0, 0);
      return f > desde && f <= hasta;
    });
}

function armarEstado({ tipo, total, corteAnterior, corte, tarjeta, compras, idsMsi, movimientos }) {
  const mensualidades = mensualidadesDe(compras, corteAnterior, corte, tarjeta.dia_corte);
  // Si ya se abonó una parte, lo que falta puede ser menos que las mensualidades.
  const totalMensualidades = Math.min(total, suma(mensualidades));
  const lista = tipo === "futuro" ? [] : comprasDelPeriodo(movimientos, idsMsi, tarjeta.id, corteAnterior, corte);
  const totalCompras = centavos(total - totalMensualidades);
  return {
    tipo,
    corte,
    total,
    mensualidades,
    totalMensualidades,
    totalCompras,
    compras: lista,
    sinDetalle: Math.max(0, centavos(totalCompras - suma(lista))),
  };
}

export function estadosDeTarjeta(tarjeta, comprasMsi, movimientos, ahora = new Date()) {
  if (!tarjeta.dia_corte || !tarjeta.dia_pago) return [];
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const { dia_corte: diaCorte, dia_pago: diaPago } = tarjeta;
  const compras = comprasMsi.filter((c) => c.tarjeta_id === tarjeta.id);
  const idsMsi = new Set(compras.map((c) => c.movimiento_id).filter(Boolean));
  const base = { tarjeta, compras, idsMsi, movimientos };
  const deuda = Number(tarjeta.saldo_usado) || 0;

  const cerrado = ultimoCorteCerrado(diaCorte, hoy);
  const abierto = corteSiguiente(cerrado, diaCorte);
  const pendiente = Math.max(0, Number(tarjeta.saldo_a_pagar) || 0);
  const estados = [];

  // Corte cerrado: solo mientras falte pagarlo. En cuanto se liquida, la
  // tarjeta pasa sola al siguiente periodo, sin esperar la fecha límite.
  if (pendiente > 0) {
    const limite = tarjeta.fecha_limite_pago
      ? fechaLocal(tarjeta.fecha_limite_pago)
      : fechaPagoDeCorte(cerrado, diaPago);
    estados.push({
      ...armarEstado({ ...base, tipo: "cerrado", total: pendiente, corteAnterior: corteSiguiente(cerrado, diaCorte, -1), corte: cerrado }),
      ...(tarjeta.fecha_ultimo_corte && { corte: fechaLocal(tarjeta.fecha_ultimo_corte) }),
      limite,
      atrasado: hoy > limite,
    });
  }

  const futuro = centavos(compras.reduce((s, c) => s + porVencer(c, abierto, diaCorte), 0));
  estados.push({
    ...armarEstado({ ...base, tipo: "abierto", total: Math.max(0, centavos(deuda - pendiente - futuro)), corteAnterior: cerrado, corte: abierto }),
    limite: fechaPagoDeCorte(abierto, diaPago),
  });

  let anterior = abierto;
  for (let n = 1; n <= 60; n++) {
    if (compras.every((c) => porVencer(c, anterior, diaCorte) <= 0)) break;
    const corte = corteSiguiente(abierto, diaCorte, n);
    const total = suma(mensualidadesDe(compras, anterior, corte, diaCorte));
    estados.push({
      ...armarEstado({ ...base, tipo: "futuro", total, corteAnterior: anterior, corte }),
      limite: fechaPagoDeCorte(corte, diaPago),
    });
    anterior = corte;
  }

  return estados.map((e) => ({ ...e, mes: claveMes(e.limite) }));
}

// Cada tarjeta con su próximo estado. Primero lo que ya toca pagar (corte
// cerrado), por fecha límite; luego lo que va al corriente y al final las que no
// tienen fechas configuradas.
export function tarjetasPorUrgencia(tarjetas, comprasMsi = [], movimientos = []) {
  const grupo = (e) => (!e ? 2 : e.tipo === "cerrado" ? 0 : 1);
  return tarjetas
    .map((tarjeta) => ({ tarjeta, estado: estadosDeTarjeta(tarjeta, comprasMsi, movimientos)[0] || null }))
    .sort((a, b) => grupo(a.estado) - grupo(b.estado) || (a.estado && b.estado ? a.estado.limite - b.estado.limite : 0));
}

// Todas las tarjetas, agrupadas por el mes en que se pagan.
export function proximosPorMes(estadosPorTarjeta) {
  const meses = new Map();
  estadosPorTarjeta.forEach(({ tarjeta, estados }) => {
    estados.filter((e) => e.total > 0).forEach((e) => {
      if (!meses.has(e.mes)) meses.set(e.mes, []);
      meses.get(e.mes).push({ tarjeta, estado: e });
    });
  });
  return [...meses.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mes, filas]) => ({
      mes,
      total: centavos(filas.reduce((s, f) => s + f.estado.total, 0)),
      filas: filas.sort((a, b) => a.estado.limite - b.estado.limite),
    }));
}

// Lo que ya se pagó a las tarjetas, por mes, según los pagos registrados.
export function pagosPorMes(movimientos, tarjetas) {
  const meses = new Map();
  const nombres = new Map(tarjetas.map((t) => [t.id, etiquetaTarjeta(t, tarjetas)]));
  movimientos.filter((m) => m.tipo_accion === "pago_tarjeta").forEach((m) => {
    const mes = claveMes(new Date(m.fecha));
    if (!meses.has(mes)) meses.set(mes, new Map());
    const fila = meses.get(mes).get(m.target_id) || { id: m.target_id, nombre: nombres.get(m.target_id) || m.target_nombre, monto: 0 };
    fila.monto = centavos(fila.monto + Number(m.monto));
    meses.get(mes).set(m.target_id, fila);
  });
  return [...meses.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([mes, filas]) => ({ mes, total: suma([...filas.values()]), filas: [...filas.values()] }));
}
