import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import NuevaCuentaView from "./NuevaCuentaView";

describe("NuevaCuentaView", () => {
  const session = { user: { id: "user-1" } };

  it("creates a cuenta with the form values and returns to the previous screen", async () => {
    const addCuenta = vi.fn().mockResolvedValue(true);
    const onChange = vi.fn().mockResolvedValue();
    const onBack = vi.fn();
    render(<NuevaCuentaView session={session} addCuenta={addCuenta} onChange={onChange} onBack={onBack} />);

    fireEvent.change(screen.getByTestId("nueva-cuenta-nombre-input"), { target: { value: "Ahorros para Viaje" } });
    fireEvent.change(screen.getByTestId("nueva-cuenta-saldo-input"), { target: { value: "500" } });
    fireEvent.click(screen.getByTestId("nueva-cuenta-proposito-viajes"));
    fireEvent.click(screen.getByTestId("nueva-cuenta-crear-button"));

    await waitFor(() => expect(addCuenta).toHaveBeenCalledWith({
      nombre: "Ahorros para Viaje",
      saldo: "500",
      proposito: "viajes",
      userId: "user-1",
    }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    await waitFor(() => expect(onBack).toHaveBeenCalled());
  });

  it("does not submit without a nombre", () => {
    const addCuenta = vi.fn();
    render(<NuevaCuentaView session={session} addCuenta={addCuenta} onChange={vi.fn()} onBack={vi.fn()} />);
    fireEvent.click(screen.getByTestId("nueva-cuenta-crear-button"));
    expect(addCuenta).not.toHaveBeenCalled();
  });

  it("toggles a proposito chip off when clicked again", () => {
    render(<NuevaCuentaView session={session} addCuenta={vi.fn()} onChange={vi.fn()} onBack={vi.fn()} />);
    const chip = screen.getByTestId("nueva-cuenta-proposito-educacion");
    fireEvent.click(chip);
    expect(chip).toHaveClass("selected");
    fireEvent.click(chip);
    expect(chip).not.toHaveClass("selected");
  });

  it("calls onBack when back or cancel is clicked", () => {
    const onBack = vi.fn();
    render(<NuevaCuentaView session={session} addCuenta={vi.fn()} onChange={vi.fn()} onBack={onBack} />);
    fireEvent.click(screen.getByTestId("nueva-cuenta-back-button"));
    expect(onBack).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("nueva-cuenta-cancelar-button"));
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it("creates a meta with its objetivo and fecha, and requires the objetivo", async () => {
    const addCuenta = vi.fn().mockResolvedValue(true);
    const onBack = vi.fn();
    render(<NuevaCuentaView esMeta session={session} addCuenta={addCuenta} onChange={vi.fn().mockResolvedValue()} onBack={onBack} />);
    expect(screen.queryByTestId("nueva-cuenta-proposito-viajes")).not.toBeInTheDocument();
    fireEvent.change(screen.getByTestId("nueva-cuenta-nombre-input"), { target: { value: "Japón" } });
    expect(screen.getByTestId("nueva-cuenta-crear-button")).toBeDisabled();
    fireEvent.change(screen.getByTestId("nueva-meta-monto-input"), { target: { value: "40000" } });
    fireEvent.change(screen.getByTestId("nueva-meta-fecha-input"), { target: { value: "2027-12-15" } });
    fireEvent.click(screen.getByTestId("nueva-cuenta-crear-button"));
    await waitFor(() => expect(onBack).toHaveBeenCalled());
    expect(addCuenta).toHaveBeenCalledWith({ nombre: "Japón", saldo: "", proposito: null, metaMonto: "40000", metaFecha: "2027-12-15", userId: "user-1" });
  });
});
