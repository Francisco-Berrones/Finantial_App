import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import NuevaSuscripcionSheet from "./NuevaSuscripcionSheet";

function abrir(addSuscripcion = vi.fn().mockResolvedValue(true)) {
  const f = { addSuscripcion, onChange: vi.fn().mockResolvedValue(), onClose: vi.fn() };
  render(
    <NuevaSuscripcionSheet
      cuentas={[{ id: "cuenta-1", nombre: "Nómina" }]}
      tarjetas={[{ id: "tarjeta-1", nombre: "Oro", banco: "Banorte" }]}
      categorias={[{ id: "cat-1", nombre: "Entretenimiento" }]}
      session={{ user: { id: "user-1" } }}
      {...f}
    />
  );
  return f;
}
const poner = (id, value) => fireEvent.change(screen.getByTestId(`suscripciones-${id}`), { target: { value } });
const guardar = () => fireEvent.click(screen.getByTestId("suscripciones-save-button"));

describe("NuevaSuscripcionSheet", () => {
  it("guarda la suscripción con los datos del formulario y cierra", async () => {
    const f = abrir();
    poner("nombre-input", "Netflix");
    poner("monto-input", "249");
    poner("dia-cobro-select", "8");
    poner("target-select", "tarjeta:tarjeta-1");
    poner("categoria-select", "cat-1");
    guardar();
    await waitFor(() => expect(f.onClose).toHaveBeenCalled());
    expect(f.addSuscripcion).toHaveBeenCalledWith({
      nombre: "Netflix", monto: "249", frecuencia: "mensual", diaCobro: "8", mesCobro: "",
      targetTipo: "tarjeta", targetId: "tarjeta-1", categoriaId: "cat-1", userId: "user-1",
    });
    expect(f.onChange).toHaveBeenCalled();
  });

  it("pide el mes solo si es anual, y dice qué falta en vez de no hacer nada", () => {
    const f = abrir();
    expect(screen.queryByTestId("suscripciones-mes-cobro-select")).not.toBeInTheDocument();
    guardar();
    expect(screen.getByRole("alert")).toHaveTextContent("Escribe el nombre");
    poner("nombre-input", "Dominio");
    poner("monto-input", "300");
    poner("frecuencia-select", "anual");
    poner("dia-cobro-select", "5");
    poner("target-select", "cuenta:cuenta-1");
    guardar();
    expect(screen.getByRole("alert")).toHaveTextContent("Elige el mes de cobro");
    expect(f.addSuscripcion).not.toHaveBeenCalled();
  });

  it("si falla el guardado conserva lo escrito para reintentar", async () => {
    const f = abrir(vi.fn().mockResolvedValue(false));
    poner("nombre-input", "Netflix");
    poner("monto-input", "249");
    poner("dia-cobro-select", "8");
    poner("target-select", "cuenta:cuenta-1");
    guardar();
    await waitFor(() => expect(screen.getByTestId("suscripciones-save-button")).toBeEnabled());
    expect(screen.getByTestId("suscripciones-nombre-input")).toHaveValue("Netflix");
    expect(f.onClose).not.toHaveBeenCalled();
  });
});
