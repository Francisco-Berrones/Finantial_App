import { describe, it, expect } from "vitest";
import { avanceMeta, esMeta } from "./metas";

const hoy = new Date(2026, 11, 29, 10);
const texto = (cuenta) => avanceMeta(cuenta, hoy).texto;

describe("metas", () => {
  it("solo es meta la cuenta con monto objetivo", () => {
    expect(esMeta({ meta_monto: 100 })).toBe(true);
    expect(esMeta({ meta_monto: null })).toBe(false);
    expect(esMeta({})).toBe(false);
  });

  it("calcula cuánto apartar al mes para llegar a la fecha", () => {
    const meta = { saldo: 4100, meta_monto: 40000, meta_fecha: "2027-12-15" };
    expect(avanceMeta(meta, hoy)).toEqual({ porcentaje: 10, texto: "Aparta $2,992.00 al mes para Dic 2027" });
  });

  it("pide todo lo que falta si la fecha es este mismo mes, incluso hoy", () => {
    expect(texto({ saldo: 50, meta_monto: 100, meta_fecha: "2026-12-29" })).toBe("Aparta $50.00 al mes para Dic 2026");
  });

  it("distingue sin fecha, vencida y cumplida", () => {
    expect(texto({ saldo: 25, meta_monto: 100 })).toBe("Te faltan $75.00");
    expect(texto({ saldo: 25, meta_monto: 100, meta_fecha: "2026-11-01" })).toBe("Era para Nov 2026. Te faltan $75.00");
    expect(avanceMeta({ saldo: 150, meta_monto: 100, meta_fecha: "2026-11-01" }, hoy)).toEqual({ porcentaje: 100, texto: "¡Meta cumplida!" });
  });

  it("no redondea a 100% antes de cumplirla ni baja de 0% con saldo negativo", () => {
    expect(avanceMeta({ saldo: 999.99, meta_monto: 1000 }, hoy).porcentaje).toBe(99);
    expect(avanceMeta({ saldo: -50, meta_monto: 100 }, hoy).porcentaje).toBe(0);
  });
});
