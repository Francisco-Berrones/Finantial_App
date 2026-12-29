import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import TransferirSheet from "./TransferirSheet";

const cuentas = [
  { id: "c1", nombre: "Nómina", saldo: 1000.5 },
  { id: "c2", nombre: "Ahorro", saldo: 0 },
  { id: "c3", nombre: "Viaje", saldo: 200, meta_monto: 4000 },
];

function abrir(props = {}) {
  const f = { transferir: vi.fn().mockResolvedValue(true), onHecho: vi.fn().mockResolvedValue(), onClose: vi.fn() };
  render(<TransferirSheet cuentas={cuentas} {...f} {...props} />);
  return { ...f, ...props };
}
const poner = (id, value) => fireEvent.change(screen.getByTestId(`transferir-${id}`), { target: { value } });
const confirmar = () => fireEvent.click(screen.getByTestId("transferir-confirmar-button"));

describe("TransferirSheet", () => {
  it("pasa el dinero a la meta y refresca antes de cerrar", async () => {
    const f = abrir({ destinoId: "c3" });
    expect(screen.getByTestId("transferir-destino-select")).toHaveValue("c3");
    poner("origen-select", "c1");
    poner("monto-input", "1000.50");
    confirmar();
    await waitFor(() => expect(f.onClose).toHaveBeenCalledTimes(1));
    expect(f.transferir).toHaveBeenCalledWith({ origenId: "c1", destinoId: "c3", monto: 1000.5 });
    expect(f.onHecho).toHaveBeenCalledTimes(1);
  });

  it("no deja elegir la misma cuenta en los dos lados", () => {
    abrir({ destinoId: "c3" });
    poner("origen-select", "c3");
    const destino = screen.getByTestId("transferir-destino-select");
    expect(destino).toHaveValue("");
    expect(within(destino).queryByText(/Viaje/)).not.toBeInTheDocument();
  });

  it("con solo dos cuentas ya trae elegida la otra", () => {
    abrir({ cuentas: cuentas.slice(0, 2), origenId: "c1" });
    expect(screen.getByTestId("transferir-destino-select")).toHaveValue("c2");
    poner("origen-select", "c2");
    expect(screen.getByTestId("transferir-destino-select")).toHaveValue("c1");
  });

  it("explica qué falta y no transfiere más de lo que hay", () => {
    const f = abrir();
    confirmar();
    expect(screen.getByRole("alert")).toHaveTextContent("Escribe cuánto");
    poner("monto-input", "1000.51");
    confirmar();
    expect(screen.getByRole("alert")).toHaveTextContent("de dónde sale");
    poner("origen-select", "c1");
    confirmar();
    expect(screen.getByRole("alert")).toHaveTextContent("a dónde va");
    poner("destino-select", "c2");
    confirmar();
    expect(screen.getByRole("alert")).toHaveTextContent("No alcanza en Nómina. Disponible: $1,000.50");
    expect(f.transferir).not.toHaveBeenCalled();
  });

  it("un doble toque transfiere una sola vez, y si falla se queda abierta", async () => {
    let terminar;
    const f = abrir({ origenId: "c1", destinoId: "c2", transferir: vi.fn(() => new Promise((r) => { terminar = r; })) });
    poner("monto-input", "10");
    confirmar();
    confirmar();
    fireEvent.click(screen.getByTestId("transferir-sheet-backdrop"));
    expect(f.transferir).toHaveBeenCalledTimes(1);
    terminar(false);
    await waitFor(() => expect(screen.getByTestId("transferir-confirmar-button")).toBeEnabled());
    expect(f.onClose).not.toHaveBeenCalled();
    expect(f.onHecho).not.toHaveBeenCalled();
  });
});
