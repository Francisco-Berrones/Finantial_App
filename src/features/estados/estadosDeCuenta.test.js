import { describe, it, expect } from "vitest";
import { estadosDeTarjeta, etiquetaTarjeta, resumenDeTarjeta, pagosPorMes, proximosPorMes } from "./estadosDeCuenta";

const hoy = new Date(2026, 11, 29, 10);
const nu = { id: "nu", nombre: "Nu", saldo_usado: 1800, saldo_a_pagar: 0, dia_corte: 15, dia_pago: 25, fecha_limite_pago: "2026-12-25" };
const revolut = { id: "rev", nombre: "Revolut", saldo_usado: 800, saldo_a_pagar: 600, dia_corte: 26, dia_pago: 15, fecha_limite_pago: "2027-01-15" };
const msi = [
  { id: "a", tarjeta_id: "nu", movimiento_id: "m-msi", descripcion: "Nueve", monto_total: 900, meses_total: 9, fecha_compra: "2026-12-01", monto_pagado: 100 },
  { id: "b", tarjeta_id: "nu", descripcion: "Tres", monto_total: 600, meses_total: 3, fecha_compra: "2026-12-20", monto_pagado: 0 },
  { id: "c", tarjeta_id: "rev", descripcion: "Tres", monto_total: 300, meses_total: 3, fecha_compra: "2026-12-10", monto_pagado: 0 },
];
const totales = (e) => e.map((x) => [x.mes, x.tipo, x.total]);

describe("estadosDeTarjeta", () => {
  it("cuadra los centavos cuando la mensualidad no es exacta", () => {
    const t = { id: "x", saldo_usado: 100, saldo_a_pagar: 0, dia_corte: 15, dia_pago: 25 };
    const compra = { id: "z", tarjeta_id: "x", monto_total: 100, meses_total: 3, fecha_compra: "2026-12-20", monto_pagado: 0 };
    expect(estadosDeTarjeta(t, [compra], [], hoy).map((e) => e.total)).toEqual([33.33, 33.33, 33.34]);
  });

  it("con el corte ya pagado muestra el periodo abierto y las mensualidades futuras", () => {
    const e = estadosDeTarjeta(nu, msi, [], hoy);
    expect(totales(e).slice(0, 4)).toEqual([
      ["2027-01", "abierto", 700],
      ["2027-02", "futuro", 300],
      ["2027-03", "futuro", 300],
      ["2027-04", "futuro", 100],
    ]);
    expect(e.at(-1).mes).toBe("2027-08");
    expect(e.reduce((s, x) => s + x.total, 0)).toBeCloseTo(1800, 2);
    expect(e[0].mensualidades.map((m) => [m.numero, m.meses])).toEqual([[2, 9], [1, 3]]);
  });

  it("con el corte sin pagar lo muestra primero, sin perder el resto de la deuda", () => {
    const e = estadosDeTarjeta(revolut, msi, [], hoy);
    expect(totales(e)).toEqual([
      ["2027-01", "cerrado", 600],
      ["2027-02", "abierto", 100],
      ["2027-03", "futuro", 100],
    ]);
    expect(e[0].totalMensualidades).toBe(100);
  });

  it("si corta el 15 y se paga ese mismo corte antes del 25, avanza al mes siguiente", () => {
    const t = { id: "x", saldo_usado: 800, saldo_a_pagar: 800, dia_corte: 15, dia_pago: 25, fecha_limite_pago: "2027-01-25" };
    const dia16 = new Date(2027, 0, 16);
    expect(totales(estadosDeTarjeta(t, [], [], dia16))[0]).toEqual(["2027-01", "cerrado", 800]);
    const pagada = { ...t, saldo_usado: 0, saldo_a_pagar: 0 };
    expect(totales(estadosDeTarjeta(pagada, [], [], dia16))).toEqual([["2027-02", "abierto", 0]]);
  });

  it("el día del corte sigue abierto y marca atrasado solo después de la fecha límite", () => {
    const t = { id: "x", saldo_usado: 100, saldo_a_pagar: 0, dia_corte: 15, dia_pago: 25 };
    expect(estadosDeTarjeta(t, [], [], new Date(2027, 0, 15))[0].mes).toBe("2027-01");
    const debe = { ...t, saldo_a_pagar: 100, fecha_limite_pago: "2027-01-25" };
    expect(estadosDeTarjeta(debe, [], [], new Date(2027, 0, 25))[0].atrasado).toBe(false);
    expect(estadosDeTarjeta(debe, [], [], new Date(2027, 0, 26))[0].atrasado).toBe(true);
  });

  it("separa las compras del periodo y no repite la compra a meses", () => {
    const movimientos = [
      { id: "m1", tipo_accion: "gasto_credito", target_id: "nu", monto: 60.5, fecha: new Date(2026, 11, 28, 12).toISOString() },
      { id: "m-msi", tipo_accion: "gasto_credito", target_id: "nu", monto: 900, fecha: new Date(2026, 11, 20).toISOString() },
      { id: "m0", tipo_accion: "gasto_credito", target_id: "nu", monto: 99, fecha: new Date(2026, 11, 15, 20).toISOString() },
    ];
    const [abierto] = estadosDeTarjeta(nu, msi, movimientos, hoy);
    expect(abierto.compras.map((c) => c.id)).toEqual(["m1"]);
    expect(abierto.sinDetalle).toBeCloseTo(700 - 300 - 60.5, 2);
  });

  it("no inventa estados sin fechas de corte y pago", () => {
    expect(estadosDeTarjeta({ id: "x", saldo_usado: 100 }, [], [], hoy)).toEqual([]);
  });
});

describe("resumenDeTarjeta", () => {
  it("separa lo que toca ahora de las mensualidades posteriores", () => {
    expect(resumenDeTarjeta(nu, msi, [], hoy)).toEqual({ saldoActual: 700, aMeses: 1100 });
    expect(resumenDeTarjeta(revolut, msi, [], hoy)).toEqual({ saldoActual: 600, aMeses: 200 });
  });
});

describe("etiquetaTarjeta", () => {
  it("usa el banco y solo agrega el nombre si el banco se repite", () => {
    const a = { id: 1, nombre: "Titular", banco: "Nu" };
    const b = { id: 2, nombre: "Titular", banco: "Banorte" };
    expect(etiquetaTarjeta(a, [a, b])).toBe("Nu");
    expect(etiquetaTarjeta(a, [a, { ...b, banco: "nu" }])).toBe("Nu · Titular");
    expect(etiquetaTarjeta({ nombre: "Oro" })).toBe("Oro");
  });
});

describe("agrupar por mes", () => {
  it("suma todas las tarjetas por mes de pago", () => {
    const meses = proximosPorMes([nu, revolut].map((tarjeta) => ({ tarjeta, estados: estadosDeTarjeta(tarjeta, msi, [], hoy) })));
    expect(meses[0].total).toBe(1300);
    expect(meses[0].filas.map((f) => f.tarjeta.id)).toEqual(["rev", "nu"]);
  });

  it("suma lo pagado por mes, del más reciente al más viejo", () => {
    const pago = (monto, fecha) => ({ tipo_accion: "pago_tarjeta", target_id: "nu", monto, fecha });
    const r = pagosPorMes([pago(100, "2026-11-10T12:00:00"), pago(50, "2026-12-10T12:00:00"), pago(25.5, "2026-12-12T12:00:00")], [nu]);
    expect(r.map((m) => [m.mes, m.total])).toEqual([["2026-12", 75.5], ["2026-11", 100]]);
    expect(r[0].filas).toEqual([{ id: "nu", nombre: "Nu", monto: 75.5 }]);
  });
});
