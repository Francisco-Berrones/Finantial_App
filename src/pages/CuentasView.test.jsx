import { useState } from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import CuentasView from "./CuentasView";

const datos = {
  cuentas: [
    { id: "c1", nombre: "Nómina", saldo: 5000 },
    { id: "c2", nombre: "Viaje", saldo: 1000, meta_monto: 4000 },
  ],
  tarjetas: [
    { id: "t1", nombre: "Titular", banco: "Nu", linea_total: 10000, saldo_usado: 2500, saldo_a_pagar: 0, dia_corte: 15, dia_pago: 25 },
    { id: "t2", nombre: "Titular", banco: "Banorte", linea_total: 1000, saldo_usado: 600, saldo_a_pagar: 600, dia_corte: 26, dia_pago: 15, fecha_limite_pago: "2027-01-15" },
  ],
  movimientos: [{ id: "m1", tipo_accion: "gasto_debito", target_id: "c1", target_nombre: "Nómina", monto: 80, fecha: "2026-12-28T12:00:00", nota: "Café" }],
  comprasMsi: [],
  suscripciones: [
    { id: "s1", nombre: "Netflix", monto: 249, frecuencia: "mensual", target_tipo: "tarjeta", target_id: "t1", target_nombre: "Titular", pendiente_confirmar: true, fecha_referencia: "2026-12-27" },
    { id: "s2", nombre: "Dominio", monto: 1200, frecuencia: "anual", target_tipo: "cuenta", target_id: "c1", target_nombre: "Nómina", pendiente_confirmar: false, fecha_referencia: "2027-06-05" },
  ],
  recordatorios: [
    { tipo: "suscripcion", id: "s1", nombre: "Netflix", monto: 249, estado: "atrasado", fecha_referencia: "2026-12-27", dias: 2 },
    { tipo: "tarjeta", id: "t2", nombre: "Titular", monto: 600, estado: "al_dia", fecha_referencia: "2027-01-15", dias: 17 },
    { tipo: "suscripcion", id: "s2", nombre: "Dominio", monto: 1200, estado: "al_dia", fecha_referencia: "2027-06-05", dias: 158 },
  ],
};

function abrir(tab = "ahorro", props = {}) {
  const f = {
    addTarjeta: vi.fn().mockResolvedValue(true), deleteCuenta: vi.fn().mockResolvedValue(true),
    updateMeta: vi.fn().mockResolvedValue(true), deleteSuscripcion: vi.fn().mockResolvedValue(true), onTransferir: vi.fn(),
    onChange: vi.fn().mockResolvedValue(), onVerTarjeta: vi.fn(), onPagar: vi.fn(),
    onNuevaCuenta: vi.fn(), onNuevaMeta: vi.fn(), onNuevaSuscripcion: vi.fn(), ...props,
  };
  function Pantalla() {
    const [actual, setActual] = useState(tab);
    return <CuentasView tab={actual} onTab={setActual} session={{ user: { id: "user-1" } }} {...datos} {...f} />;
  }
  render(<Pantalla />);
  return f;
}
const tocar = (id) => fireEvent.click(screen.getByTestId(id));

describe("CuentasView", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 29, 10));
  });
  afterEach(() => { vi.useRealTimers(); });

  it("Ahorro suma todo tu dinero y agrupa lo que está en metas", () => {
    abrir();
    expect(screen.getByText("$6,000.00")).toBeInTheDocument();
    expect(screen.getByTestId("cuenta-row-c1")).toHaveTextContent("$5,000.00");
    expect(screen.queryByTestId("cuenta-row-c2")).not.toBeInTheDocument();
    expect(screen.getByTestId("ahorro-en-metas")).toHaveTextContent("$1,000.00");
    tocar("ahorro-en-metas");
    expect(screen.getByRole("tab", { name: "Metas" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("meta-row-c2")).toHaveTextContent("25%");
  });

  it("Crédito pone primero lo que toca pagar y abre la tarjeta", () => {
    const f = abrir("credito");
    expect(screen.getByText("$3,100.00")).toBeInTheDocument();
    const filas = screen.getAllByTestId(/^tarjeta-row-/);
    expect(filas.map((x) => x.dataset.testid)).toEqual(["tarjeta-row-t2", "tarjeta-row-t1"]);
    expect(filas[0]).toHaveTextContent("BanortePaga el 15 Ene");
    expect(filas[0]).toHaveTextContent("60% usado");
    fireEvent.click(filas[0]);
    expect(f.onVerTarjeta).toHaveBeenCalledWith("t2");
  });

  it("Pagos junta tarjetas y suscripciones que tocan, sin las suscripciones futuras", () => {
    const f = abrir("pagos");
    const pendientes = within(screen.getByTestId("pagos-pendientes"));
    expect(pendientes.getByText("Netflix")).toBeInTheDocument();
    expect(pendientes.getByText("Banorte")).toBeInTheDocument();
    expect(pendientes.queryByText("Dominio")).not.toBeInTheDocument();
    expect(screen.getByText("$849.00")).toBeInTheDocument();
    expect(screen.getByText("$349.00 al mes")).toBeInTheDocument();
    tocar("pagos-pagar-t2");
    expect(f.onPagar).toHaveBeenCalledWith(expect.objectContaining({ tipo: "tarjeta", id: "t2" }));
  });

  it("el botón de agregar depende de la pestaña", () => {
    const f = abrir();
    tocar("cuentas-agregar-button");
    expect(f.onNuevaCuenta).toHaveBeenCalled();
    tocar("cuentas-tab-metas");
    tocar("cuentas-agregar-button");
    expect(f.onNuevaMeta).toHaveBeenCalled();
    tocar("cuentas-tab-pagos");
    tocar("cuentas-agregar-button");
    expect(f.onNuevaSuscripcion).toHaveBeenCalled();
  });

  it("agrega una tarjeta con sus fechas y color", async () => {
    const f = abrir("credito");
    tocar("cuentas-agregar-button");
    fireEvent.change(screen.getByTestId("nueva-tarjeta-nombre-input"), { target: { value: "Platino" } });
    fireEvent.change(screen.getByTestId("nueva-tarjeta-dia-corte-select"), { target: { value: "15" } });
    fireEvent.change(screen.getByTestId("nueva-tarjeta-dia-pago-select"), { target: { value: "5" } });
    tocar("nueva-tarjeta-color-1e40af");
    tocar("nueva-tarjeta-guardar-button");
    expect(f.addTarjeta).toHaveBeenCalledWith({ nombre: "Platino", banco: "", lineaTotal: "", saldoUsado: "", diaCorte: "15", diaPago: "5", color: "#1e40af", userId: "user-1" });
    await waitFor(() => expect(screen.queryByTestId("nueva-tarjeta-backdrop")).not.toBeInTheDocument());
    expect(f.onChange).toHaveBeenCalled();
  });

  it("borrar una cuenta pide confirmar y se puede cancelar", async () => {
    const f = abrir();
    tocar("cuenta-row-c1");
    expect(screen.getByRole("dialog", { name: "Nómina" })).toHaveTextContent("Café");
    tocar("cuenta-eliminar");
    expect(f.deleteCuenta).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Aquí se cobra 1 suscripción");
    fireEvent.click(screen.getByText("No, volver"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    tocar("cuenta-eliminar");
    tocar("cuenta-eliminar-confirmar");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(f.deleteCuenta).toHaveBeenCalledWith("c1");
  });

  it("transfiere desde una cuenta, y mete o saca dinero de una meta", () => {
    const f = abrir();
    tocar("cuenta-row-c1");
    tocar("cuenta-transferir-button");
    expect(f.onTransferir).toHaveBeenLastCalledWith({ origenId: "c1" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    tocar("cuentas-tab-metas");
    tocar("meta-row-c2");
    tocar("meta-agregar-dinero-button");
    expect(f.onTransferir).toHaveBeenLastCalledWith({ destinoId: "c2" });
    tocar("meta-row-c2");
    tocar("meta-sacar-dinero-button");
    expect(f.onTransferir).toHaveBeenLastCalledWith({ origenId: "c2" });
  });

  it("en el detalle, la transferencia suma en el destino y resta en el origen", () => {
    const movimientos = [{ id: "m9", tipo_accion: "transferencia", target_id: "c2", target_nombre: "Viaje", origen_cuenta_id: "c1", origen_cuenta_nombre: "Nómina", monto: 300, fecha: "2026-12-28T12:00:00", nota: "Transferencia" }];
    abrir("ahorro", { movimientos });
    tocar("cuenta-row-c1");
    expect(screen.getByRole("dialog")).toHaveTextContent("A Viaje · 28 Dic-$300.00");
    fireEvent.click(screen.getByLabelText("Cerrar"));
    tocar("cuentas-tab-metas");
    tocar("meta-row-c2");
    expect(screen.getByRole("dialog")).toHaveTextContent("De Nómina · 28 Dic+$300.00");
  });

  it("con una sola cuenta no ofrece transferir", () => {
    abrir("ahorro", { cuentas: [datos.cuentas[0]] });
    tocar("cuenta-row-c1");
    expect(screen.queryByTestId("cuenta-transferir-button")).not.toBeInTheDocument();
  });

  it("convierte una cuenta en meta, y permite quitarla", async () => {
    const f = abrir();
    tocar("cuenta-row-c1");
    tocar("meta-editar-button");
    tocar("meta-guardar-button");
    expect(screen.getByRole("alert")).toHaveTextContent("Escribe cuánto quieres juntar");
    fireEvent.change(screen.getByTestId("meta-monto-input"), { target: { value: "20000" } });
    fireEvent.change(screen.getByTestId("meta-fecha-input"), { target: { value: "2027-12-01" } });
    tocar("meta-guardar-button");
    await waitFor(() => expect(screen.getByTestId("meta-editar-button")).toBeInTheDocument());
    expect(f.updateMeta).toHaveBeenCalledWith("c1", { metaMonto: "20000", metaFecha: "2027-12-01" });

    fireEvent.click(screen.getByLabelText("Cerrar"));
    tocar("cuentas-tab-metas");
    tocar("meta-row-c2");
    tocar("meta-editar-button");
    tocar("meta-quitar-button");
    await waitFor(() => expect(f.updateMeta).toHaveBeenLastCalledWith("c2", { metaMonto: null, metaFecha: null }));
    await waitFor(() => expect(screen.getByTestId("meta-editar-button")).toBeInTheDocument());
  });

  it("desde una suscripción se paga o se borra con confirmación", async () => {
    const f = abrir("pagos");
    tocar("suscripcion-row-s1");
    expect(screen.getByRole("dialog", { name: "Netflix" })).toHaveTextContent("Se paga conNu");
    tocar("suscripcion-pagar-button");
    expect(f.onPagar).toHaveBeenCalledWith({ tipo: "suscripcion", id: "s1" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    tocar("suscripcion-row-s2");
    tocar("suscripcion-eliminar");
    tocar("suscripcion-eliminar-confirmar");
    await waitFor(() => expect(f.deleteSuscripcion).toHaveBeenCalledWith("s2"));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("explica qué hacer cuando todo está vacío", () => {
    abrir("ahorro", { cuentas: [], tarjetas: [], suscripciones: [], recordatorios: [] });
    expect(screen.getByText(/Agrega tu primera cuenta/)).toBeInTheDocument();
    tocar("cuentas-tab-credito");
    expect(screen.getByText(/Agrega una tarjeta/)).toBeInTheDocument();
    tocar("cuentas-tab-metas");
    expect(screen.getByText(/Una meta es una cuenta de ahorro/)).toBeInTheDocument();
    tocar("cuentas-tab-pagos");
    expect(screen.getByText("No tienes pagos pendientes.")).toBeInTheDocument();
  });
});
