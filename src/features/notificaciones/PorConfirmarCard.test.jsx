import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import PorConfirmarCard from "./PorConfirmarCard";

const tarjetas = [{ id: "nu", nombre: "Titular", banco: "Nu" }];
const compra = { id: "n1", banco: "Nu", texto: "Compraste $91.00 en Madcoffee", monto: 91, comercio: "Madcoffee", tarjeta_id: "nu", recibida: "2026-12-29T12:00:00" };

describe("PorConfirmarCard", () => {
  it("registra la compra con los datos detectados, o corregidos", async () => {
    const onConfirmar = vi.fn().mockResolvedValue();
    render(<PorConfirmarCard compras={[compra]} tarjetas={tarjetas} onConfirmar={onConfirmar} onDescartar={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Meses"), { target: { value: "3" } });
    fireEvent.click(screen.getByText("Registrar compra"));
    await waitFor(() => expect(onConfirmar).toHaveBeenCalledWith("n1", { tarjetaId: "nu", monto: 91, nota: "Madcoffee", meses: 3 }));
  });

  it("pide monto y tarjeta si no se detectaron, y permite descartar", async () => {
    const onDescartar = vi.fn().mockResolvedValue();
    render(<PorConfirmarCard compras={[{ ...compra, monto: null, tarjeta_id: null }]} tarjetas={tarjetas} onConfirmar={vi.fn()} onDescartar={onDescartar} />);
    expect(screen.getByText("Registrar compra")).toBeDisabled();
    fireEvent.click(screen.getByText("Descartar"));
    await waitFor(() => expect(onDescartar).toHaveBeenCalledWith("n1"));
  });
});
