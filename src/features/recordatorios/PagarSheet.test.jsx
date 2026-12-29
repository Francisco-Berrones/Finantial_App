import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import PagarSheet from "./PagarSheet";

const cuentas = [
  { id: "c1", nombre: "Nómina", saldo: 5000 },
  { id: "c2", nombre: "Ahorro", saldo: 100 },
];
const tarjeta = {
  id: "t1", nombre: "Titular", banco: "Nu", saldo_usado: 900, saldo_a_pagar: 600,
  dia_corte: 26, dia_pago: 15, fecha_limite_pago: "2027-01-15", fecha_referencia: "2027-01-15", estado: "al_dia",
};
const tarjetas = [tarjeta, { id: "t2", nombre: "Titular", banco: "Banorte" }];
const comprasMsi = [{ id: "m1", tarjeta_id: "t1", descripcion: "Tele", monto_total: 300, meses_total: 3, fecha_compra: "2026-12-10", monto_pagado: 0 }];
const pagoPrevio = { id: "p", tipo_accion: "pago_tarjeta", target_id: "t1", origen_cuenta_id: "c1", monto: 50, fecha: "2026-11-20T12:00:00" };
const suscripcion = { id: "s1", nombre: "Netflix", monto: 249, target_tipo: "tarjeta", target_id: "t2", estado: "atrasado", fecha_referencia: "2026-12-27" };

function abrir(props = {}) {
  const fns = {
    commitPagoTarjeta: vi.fn().mockResolvedValue(true),
    confirmarCobro: vi.fn().mockResolvedValue(true),
    onPagado: vi.fn().mockResolvedValue(),
    onClose: vi.fn(),
  };
  render(<PagarSheet cuentas={cuentas} tarjetas={tarjetas} comprasMsi={comprasMsi} movimientos={[pagoPrevio]} {...fns} {...props} />);
  return { ...fns, ...props };
}
const confirmar = () => fireEvent.click(screen.getByTestId("pagar-confirmar-button"));
const escribir = (value) => fireEvent.change(screen.getByTestId("pagar-monto-input"), { target: { value } });

describe("PagarSheet", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 29, 10));
  });
  afterEach(() => { vi.useRealTimers(); });

  it("prellena monto y cuenta, y al liquidar el corte abona sus mensualidades", async () => {
    const f = abrir({ tarjeta });
    expect(screen.getByRole("dialog", { name: "Pagar Nu" })).toBeInTheDocument();
    expect(screen.getByTestId("pagar-monto-input")).toHaveValue("600.00");
    expect(screen.getByTestId("pagar-origen-select")).toHaveValue("c1");
    confirmar();
    await waitFor(() => expect(f.onClose).toHaveBeenCalled());
    expect(f.commitPagoTarjeta).toHaveBeenCalledWith({ tarjetaId: "t1", monto: "600.00", origenCuentaId: "c1", asignaciones: [{ compra_id: "m1", monto: 100 }], nota: "" });
    expect(f.onPagado).toHaveBeenCalledTimes(1);
  });

  it("en un pago parcial no asigna mensualidades", async () => {
    const f = abrir({ tarjeta });
    escribir("200");
    confirmar();
    await waitFor(() => expect(f.onClose).toHaveBeenCalled());
    expect(f.commitPagoTarjeta).toHaveBeenCalledWith(expect.objectContaining({ monto: "200", asignaciones: [] }));
  });

  it("sin pagos previos pide elegir el origen, y efectivo no descuenta de ninguna cuenta", async () => {
    const f = abrir({ tarjeta, movimientos: [] });
    confirmar();
    expect(screen.getByRole("alert")).toHaveTextContent("Elige de dónde sale el dinero");
    expect(f.commitPagoTarjeta).not.toHaveBeenCalled();
    fireEvent.change(screen.getByTestId("pagar-origen-select"), { target: { value: "efectivo" } });
    confirmar();
    await waitFor(() => expect(f.commitPagoTarjeta).toHaveBeenCalledWith(expect.objectContaining({ origenCuentaId: null })));
    await waitFor(() => expect(f.onClose).toHaveBeenCalled());
  });

  it("no paga sin monto ni con saldo insuficiente", () => {
    const f = abrir({ tarjeta });
    escribir("");
    confirmar();
    expect(screen.getByRole("alert")).toHaveTextContent("Escribe cuánto vas a pagar");
    escribir("600");
    fireEvent.change(screen.getByTestId("pagar-origen-select"), { target: { value: "c2" } });
    confirmar();
    expect(screen.getByRole("alert")).toHaveTextContent("No alcanza en Ahorro. Disponible: $100.00");
    expect(f.commitPagoTarjeta).not.toHaveBeenCalled();
  });

  it("un doble toque registra un solo pago y no deja cerrar a medias", async () => {
    let terminar;
    const f = abrir({ tarjeta, commitPagoTarjeta: vi.fn(() => new Promise((r) => { terminar = r; })) });
    confirmar();
    confirmar();
    fireEvent.click(screen.getByTestId("pagar-sheet-backdrop"));
    expect(f.commitPagoTarjeta).toHaveBeenCalledTimes(1);
    expect(f.onClose).not.toHaveBeenCalled();
    terminar(true);
    await waitFor(() => expect(f.onClose).toHaveBeenCalledTimes(1));
  });

  it("si falla el registro, la hoja sigue abierta para reintentar", async () => {
    const f = abrir({ tarjeta, commitPagoTarjeta: vi.fn().mockResolvedValue(false) });
    confirmar();
    await waitFor(() => expect(screen.getByTestId("pagar-confirmar-button")).toBeEnabled());
    expect(f.commitPagoTarjeta).toHaveBeenCalledTimes(1);
    expect(f.onPagado).not.toHaveBeenCalled();
    expect(f.onClose).not.toHaveBeenCalled();
  });

  it("suscripción: monto fijo, su tarjeta de siempre y opción de cambiarla", async () => {
    const f = abrir({ suscripcion });
    expect(screen.getByText(/Venció el/)).toBeInTheDocument();
    expect(screen.getByTestId("pagar-monto-input")).toHaveAttribute("readonly");
    expect(screen.getByTestId("pagar-origen-select")).toHaveValue("t2");
    fireEvent.change(screen.getByTestId("pagar-origen-select"), { target: { value: "t1" } });
    confirmar();
    await waitFor(() => expect(f.onClose).toHaveBeenCalled());
    expect(f.confirmarCobro).toHaveBeenCalledWith("s1", { targetId: "t1" });
  });
});
