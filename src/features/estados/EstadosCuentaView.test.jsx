import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import EstadosCuentaView from "./EstadosCuentaView";

const tarjetas = [
  { id: "nu", nombre: "Nu", saldo_usado: 1300, saldo_a_pagar: 0, dia_corte: 15, dia_pago: 25 },
  { id: "oro", nombre: "Oro", saldo_usado: 100 },
];
const msi = [{ id: "a", tarjeta_id: "nu", descripcion: "Audífonos", monto_total: 900, meses_total: 3, fecha_compra: "2026-12-20", monto_pagado: 0 }];

function Pantalla(props) {
  const [seleccion, setSeleccion] = useState(null);
  return <EstadosCuentaView tarjetas={tarjetas} comprasMsi={msi} movimientos={[]} seleccion={seleccion} onSeleccion={setSeleccion} onBack={vi.fn()} {...props} />;
}

describe("EstadosCuentaView", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 29, 10)); });
  afterEach(() => vi.useRealTimers());

  it("va de Todas a la tarjeta, cambia de mes y regresa", () => {
    const onPagar = vi.fn();
    render(<Pantalla onPagar={onPagar} />);
    expect(screen.getByText(/Falta el día de corte y de pago de Oro/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("estados-fila-2027-01-nu"));
    expect(screen.getByTestId("estados-total")).toHaveTextContent("$700.00");
    expect(screen.getByTestId("estados-mensualidades")).toHaveTextContent("$300.00");
    expect(screen.getByTestId("estados-compras")).toHaveTextContent("$400.00");
    expect(screen.getByText("1 de 3")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("estados-pagar-button"));
    expect(onPagar).toHaveBeenCalledWith("nu");

    fireEvent.click(screen.getByTestId("estados-barra-2027-02"));
    expect(screen.getByTestId("estados-total")).toHaveTextContent("$300.00");
    expect(screen.queryByTestId("estados-pagar-button")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("estados-barra-2027-05"));
    expect(screen.getByTestId("estados-total")).toHaveTextContent("$0.00");

    fireEvent.click(screen.getByTestId("estados-chip-todas"));
    fireEvent.click(screen.getByTestId("estados-pasados-tab"));
    expect(screen.getByText(/lo que ya pagaste cada mes/)).toBeInTheDocument();
  });

  it("muestra un solo mes a la vez y se cambia con las flechas o la tira", () => {
    render(<Pantalla />);
    expect(screen.getByTestId("estados-mes-2027-01")).toBeInTheDocument();
    expect(screen.queryByTestId("estados-mes-2027-02")).not.toBeInTheDocument();
    expect(screen.getByTestId("estados-mes-anterior")).toBeDisabled();

    fireEvent.click(screen.getByTestId("estados-mes-siguiente"));
    expect(screen.getByTestId("estados-mes-2027-02")).toBeInTheDocument();
    expect(screen.queryByTestId("estados-mes-2027-01")).not.toBeInTheDocument();
    expect(screen.getByTestId("estados-total")).toHaveTextContent("$300.00");

    // Último mes de la tira, sin nada comprometido.
    fireEvent.click(screen.getByTestId("estados-barra-2027-06"));
    expect(screen.getByTestId("estados-total")).toHaveTextContent("$0.00");
    expect(screen.getByText(/nada comprometido/)).toBeInTheDocument();
    expect(screen.getByTestId("estados-mes-siguiente")).toBeDisabled();
  });

  it("conserva el mes elegido al pasar de Todas a una tarjeta y de regreso", () => {
    render(<Pantalla />);
    fireEvent.click(screen.getByTestId("estados-barra-2027-03"));
    fireEvent.click(screen.getByTestId("estados-chip-nu"));
    expect(screen.getByTestId("estados-barra-2027-03")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("3 de 3")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("estados-chip-todas"));
    expect(screen.getByTestId("estados-mes-2027-03")).toBeInTheDocument();
  });

  it("en Pasados empieza en el mes más reciente y no se salta los meses sin pagos", () => {
    const pago = (id, fecha, monto) => ({ id, tipo_accion: "pago_tarjeta", target_id: "nu", target_nombre: "Nu", monto, fecha });
    render(<Pantalla movimientos={[pago("p1", "2026-12-05T12:00:00", 500), pago("p2", "2026-10-05T12:00:00", 200)]} />);
    fireEvent.click(screen.getByTestId("estados-pasados-tab"));
    expect(screen.getByTestId("estados-pasado-2026-12")).toHaveTextContent("$500.00");
    expect(screen.getByTestId("estados-mes-siguiente")).toBeDisabled();
    fireEvent.click(screen.getByTestId("estados-mes-anterior"));
    expect(screen.getByText(/No registraste pagos/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("estados-mes-anterior"));
    expect(screen.getByTestId("estados-pasado-2026-10")).toHaveTextContent("$200.00");
  });
});
