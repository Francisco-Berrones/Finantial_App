import { useState } from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import PorConfirmarCard from "./PorConfirmarCard";

const tarjetas = [{ id: "nu", nombre: "Titular", banco: "Nu" }];
const compra = { id: "n1", banco: "Nu", texto: "Compraste $91.00 en Madcoffee", monto: 91, comercio: "Madcoffee", tarjeta_id: "nu", recibida: "2026-12-29T12:00:00" };
const incompleta = { ...compra, id: "n2", texto: "Compra por USD 24.90", monto: null, comercio: null, tarjeta_id: null };

// Como en la app: lo registrado o descartado sale de la lista, salvo que falle.
function abrir(iniciales, { falla = false } = {}) {
  const onConfirmar = vi.fn();
  const onDescartar = vi.fn();
  function Pantalla() {
    const [compras, setCompras] = useState(iniciales);
    const quitar = (espia) => async (id, ...resto) => { espia(id, ...resto); if (!falla) setCompras((c) => c.filter((x) => x.id !== id)); };
    return <PorConfirmarCard compras={compras} tarjetas={tarjetas} onConfirmar={quitar(onConfirmar)} onDescartar={quitar(onDescartar)} />;
  }
  render(<Pantalla />);
  return { onConfirmar, onDescartar };
}
const tocar = (id) => fireEvent.click(screen.getByTestId(id));
const sinHoja = () => waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

describe("PorConfirmarCard", () => {
  it("registra con un toque lo que se leyó del aviso, una sola vez", async () => {
    const { onConfirmar } = abrir([compra]);
    expect(screen.getByTestId("por-confirmar-n1")).toHaveTextContent("Madcoffee$91.00Nu · 29 Dic");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    tocar("por-confirmar-registrar-n1");
    fireEvent.click(screen.queryByTestId("por-confirmar-registrar-n1") || document.body);
    await waitFor(() => expect(screen.queryByText("Compras por confirmar")).not.toBeInTheDocument());
    expect(onConfirmar).toHaveBeenCalledTimes(1);
    expect(onConfirmar).toHaveBeenCalledWith("n1", { tarjetaId: "nu", monto: 91, nota: "Madcoffee", meses: 1 });
  });

  it("al tocar la compra se puede corregir antes de registrar", async () => {
    const { onConfirmar } = abrir([compra, incompleta]);
    tocar("por-confirmar-abrir-n1");
    expect(screen.getByRole("dialog", { name: "Madcoffee" })).toHaveTextContent("Compraste $91.00 en Madcoffee");
    fireEvent.change(screen.getByLabelText("Meses"), { target: { value: "3" } });
    tocar("compra-registrar-button");
    await sinHoja();
    expect(onConfirmar).toHaveBeenCalledWith("n1", { tarjetaId: "nu", monto: 91, nota: "Madcoffee", meses: 3 });
    expect(screen.getByTestId("por-confirmar-n2")).toBeInTheDocument();
  });

  it("si faltan datos pide completarlos, y permite descartar", async () => {
    const { onConfirmar, onDescartar } = abrir([incompleta]);
    expect(screen.getByTestId("por-confirmar-n2")).toHaveTextContent("Aviso de NuFalta el monto y la tarjeta");
    expect(screen.queryByTestId("por-confirmar-registrar-n2")).not.toBeInTheDocument();
    tocar("por-confirmar-completar-n2");
    tocar("compra-registrar-button");
    expect(screen.getByRole("alert")).toHaveTextContent("Escribe el monto");
    fireEvent.change(screen.getByLabelText("Monto en pesos"), { target: { value: "450" } });
    tocar("compra-registrar-button");
    expect(screen.getByRole("alert")).toHaveTextContent("Elige con qué tarjeta");
    expect(onConfirmar).not.toHaveBeenCalled();
    tocar("compra-descartar-button");
    await sinHoja();
    expect(onDescartar).toHaveBeenCalledWith("n2");
  });

  it("si no se pudo guardar, la hoja sigue abierta con lo que escribiste", async () => {
    const { onConfirmar } = abrir([compra], { falla: true });
    tocar("por-confirmar-abrir-n1");
    fireEvent.change(screen.getByLabelText("Comercio"), { target: { value: "Café" } });
    tocar("compra-registrar-button");
    await waitFor(() => expect(screen.getByTestId("compra-registrar-button")).toBeEnabled());
    expect(onConfirmar).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Comercio")).toHaveValue("Café");
  });
});
