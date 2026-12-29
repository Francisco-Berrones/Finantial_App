import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import TarjetaDetalleView from "./TarjetaDetalleView";
import { useMsiDetalle } from "./useMsiDetalle";

vi.mock("./useMsiDetalle", () => ({
  useMsiDetalle: vi.fn(),
}));

describe("TarjetaDetalleView", () => {
  it("asks for the dates when dia_corte/dia_pago are missing", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const tarjeta = { id: "t1", nombre: "Oro", saldo_usado: 0, dia_corte: null, dia_pago: null };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} />);
    expect(screen.getByText("Faltan fechas de corte y pago")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("tarjeta-detalle-agregar-fechas"));
    expect(screen.getByTestId("tarjeta-detalle-dia-corte-input")).toBeInTheDocument();
  });

  it("shows what is due, its date and the available credit once, apart from the total debt", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const tarjeta = {
      id: "t1", nombre: "Titular", banco: "Nu", linea_total: 10000,
      dia_corte: 25, dia_pago: 15, saldo_usado: 5800, saldo_a_pagar: 4587, fecha_limite_pago: "2099-08-15",
    };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} />);

    const resumen = screen.getByTestId("tarjeta-detalle-resumen");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Nu");
    expect(resumen).toHaveTextContent("A pagar$4,587.00Paga el 15 Ago");
    expect(resumen).toHaveTextContent("Disponible $4,200.00 de $10,000.00");
    expect(screen.getByTestId("tarjeta-detalle-saldo-actual")).toHaveTextContent("$5,800.00");
    expect(screen.queryByTestId("tarjeta-detalle-agregar-fechas")).not.toBeInTheDocument();
  });

  it("shows the next payment instead of $0 when no corte has been registered yet", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const tarjeta = {
      id: "t1", nombre: "Oro", dia_corte: 25, dia_pago: 15, linea_total: 10000,
      saldo_usado: 1200, saldo_a_pagar: null, fecha_limite_pago: null,
    };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} />);
    expect(screen.getByTestId("tarjeta-detalle-resumen")).toHaveTextContent("Próximo pago$1,200.00");
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
  });

  it("shows días restantes when dia_corte/dia_pago are set", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const tarjeta = { id: "t1", nombre: "Oro", dia_corte: 15, dia_pago: 5 };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} />);
    expect(screen.getByText("Día 15")).toBeInTheDocument();
    expect(screen.getByText("Día 5")).toBeInTheDocument();
  });

  it("opens on movimientos when there are no compras a meses, one list at a time", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const tarjeta = { id: "t1", nombre: "Oro", dia_corte: 15, dia_pago: 5 };
    const movimientos = [
      { id: "m1", tipo_accion: "gasto_credito", target_id: "t1", monto: 350, fecha: "2026-12-20T12:00:00", nota: "Súper", categoria: { nombre: "Comida" } },
      { id: "m2", tipo_accion: "pago_tarjeta", target_id: "t1", monto: 900, fecha: "2026-12-21T12:00:00", nota: "" },
      { id: "m3", tipo_accion: "gasto_credito", target_id: "otra", monto: 1, fecha: "2026-12-22T12:00:00", nota: "De otra tarjeta" },
    ];
    render(<TarjetaDetalleView tarjeta={tarjeta} movimientos={movimientos} onBack={vi.fn()} />);
    expect(screen.getByTestId("tarjeta-detalle-mov-m1")).toHaveTextContent("Súper20 Dic · Comida$350.00");
    expect(screen.getByTestId("tarjeta-detalle-mov-m2")).toHaveTextContent("Pago a tarjeta21 Dic$900.00");
    expect(screen.queryByText("De otra tarjeta")).not.toBeInTheDocument();
    expect(screen.queryByTestId("msi-empty-state")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("tarjeta-tab-meses"));
    expect(screen.getByTestId("msi-empty-state")).toBeInTheDocument();
    expect(screen.queryByTestId("tarjeta-detalle-mov-m1")).not.toBeInTheDocument();
  });

  it("shows four compras a meses and the rest on demand", () => {
    const compra = (n) => ({ id: `c${n}`, descripcion: `Compra ${n}`, mensualidad: 100, meses_transcurridos: 1, meses_total: 6, saldo_pendiente: 500 });
    useMsiDetalle.mockReturnValue({ compras: [1, 2, 3, 4, 5, 6].map(compra), cargando: false, fetchMsi: vi.fn() });
    render(<TarjetaDetalleView tarjeta={{ id: "t1", nombre: "Oro", dia_corte: 15, dia_pago: 5 }} onBack={vi.fn()} />);
    expect(screen.getByText("$600.00")).toBeInTheDocument(); // lo que pagas al mes suma todas
    expect(screen.queryByTestId("msi-row-c5")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("msi-ver-todas"));
    expect(screen.getByTestId("msi-row-c6")).toBeInTheDocument();
  });

  it("renders active compras a MSI with mensualidad and progreso", () => {
    useMsiDetalle.mockReturnValue({
      compras: [
        {
          id: "msi-1",
          descripcion: "Laptop",
          mensualidad: 1000,
          meses_transcurridos: 2,
          meses_total: 12,
          saldo_pendiente: 8000,
        },
      ],
      cargando: false,
      fetchMsi: vi.fn(),
    });
    const tarjeta = { id: "t1", nombre: "Oro", dia_corte: 15, dia_pago: 5 };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} />);
    expect(screen.getByText("Laptop")).toBeInTheDocument();
    expect(screen.getByText("2 de 12 · Restan $8,000.00")).toBeInTheDocument();
  });

  it("calls onBack when the back button is clicked", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const onBack = vi.fn();
    const tarjeta = { id: "t1", nombre: "Oro", dia_corte: 15, dia_pago: 5 };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={onBack} />);
    screen.getByTestId("tarjeta-detalle-back-button").click();
    expect(onBack).toHaveBeenCalled();
  });

  it("edits and saves dia_corte/dia_pago", async () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const onGuardarCortePago = vi.fn().mockResolvedValue(true);
    const tarjeta = { id: "t1", nombre: "Oro", dia_corte: null, dia_pago: null };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} onGuardarCortePago={onGuardarCortePago} />);

    fireEvent.click(screen.getByTestId("tarjeta-detalle-editar-button"));
    fireEvent.change(screen.getByTestId("tarjeta-detalle-dia-corte-input"), { target: { value: "15" } });
    fireEvent.change(screen.getByTestId("tarjeta-detalle-dia-pago-input"), { target: { value: "5" } });
    fireEvent.click(screen.getByTestId("tarjeta-detalle-guardar-button"));

    expect(onGuardarCortePago).toHaveBeenCalledWith("t1", { diaCorte: "15", diaPago: "5" });
    await waitFor(() => expect(screen.queryByTestId("tarjeta-ajustes")).not.toBeInTheDocument());
  });

  it("does not save a day that does not exist", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const onGuardarCortePago = vi.fn();
    render(<TarjetaDetalleView tarjeta={{ id: "t1", nombre: "Oro", dia_corte: 15, dia_pago: 5 }} onBack={vi.fn()} onGuardarCortePago={onGuardarCortePago} />);
    fireEvent.click(screen.getByTestId("tarjeta-detalle-editar-button"));
    fireEvent.change(screen.getByTestId("tarjeta-detalle-dia-corte-input"), { target: { value: "45" } });
    fireEvent.click(screen.getByTestId("tarjeta-detalle-guardar-button"));
    expect(screen.getByRole("alert")).toHaveTextContent("del 1 al 31");
    expect(onGuardarCortePago).not.toHaveBeenCalled();
  });

  it("registers a new compra a meses and refreshes the list and the parent", async () => {
    const fetchMsi = vi.fn();
    const registrarCompra = vi.fn().mockResolvedValue(true);
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi, registrarCompra });
    const onRegistrada = vi.fn();
    const tarjeta = { id: "t1", nombre: "Oro", dia_corte: 15, dia_pago: 5 };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} onRegistrada={onRegistrada} />);

    fireEvent.click(screen.getByTestId("tarjeta-tab-meses"));
    fireEvent.click(screen.getByTestId("msi-add-link"));
    fireEvent.change(screen.getByTestId("nueva-compra-msi-descripcion-input"), { target: { value: "Laptop" } });
    fireEvent.change(screen.getByTestId("nueva-compra-msi-monto-input"), { target: { value: "12000" } });
    fireEvent.click(screen.getByTestId("nueva-compra-msi-guardar-button"));

    await waitFor(() => expect(onRegistrada).toHaveBeenCalled());
    expect(registrarCompra).toHaveBeenCalledWith({
      tarjetaId: "t1",
      monto: "12000",
      meses: "12",
      descripcion: "Laptop",
      categoriaId: null,
    });
  });

  it("lets you pick a categoria for a compra a meses and create a new one inline", async () => {
    const fetchMsi = vi.fn();
    const registrarCompra = vi.fn().mockResolvedValue(true);
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi, registrarCompra });
    const crearCategoria = vi.fn().mockResolvedValue({ id: "cat-nueva", nombre: "Tecnología" });
    const tarjeta = { id: "t1", nombre: "Oro", dia_corte: 15, dia_pago: 5 };
    render(
      <TarjetaDetalleView
        tarjeta={tarjeta}
        categorias={[]}
        crearCategoria={crearCategoria}
        onBack={vi.fn()}
        onRegistrada={vi.fn()}
      />
    );

    fireEvent.click(screen.getByTestId("tarjeta-tab-meses"));
    fireEvent.click(screen.getByTestId("msi-add-link"));
    fireEvent.click(screen.getByTestId("nueva-compra-msi-categoria-abrir-button"));
    fireEvent.click(screen.getByTestId("categoria-picker-crear-nueva"));
    fireEvent.change(screen.getByTestId("nuevo-mov-categoria-nueva-input"), { target: { value: "Tecnología" } });
    fireEvent.click(screen.getByTestId("nuevo-mov-categoria-crear-button"));

    expect(crearCategoria).toHaveBeenCalledWith("Tecnología", { icono: "home", color: "#131B2E" });

    await screen.findByTestId("nueva-compra-msi-categoria-abrir-button");
    fireEvent.change(screen.getByTestId("nueva-compra-msi-descripcion-input"), { target: { value: "Laptop" } });
    fireEvent.change(screen.getByTestId("nueva-compra-msi-monto-input"), { target: { value: "12000" } });
    fireEvent.click(screen.getByTestId("nueva-compra-msi-guardar-button"));

    expect(registrarCompra).toHaveBeenCalledWith({
      tarjetaId: "t1",
      monto: "12000",
      meses: "12",
      descripcion: "Laptop",
      categoriaId: "cat-nueva",
    });
  });

  it("registers a payment, and only deletes the tarjeta after confirming", async () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const onPagar = vi.fn();
    const onEliminar = vi.fn().mockResolvedValue();
    render(<TarjetaDetalleView tarjeta={{ id: "t1", nombre: "Titular", banco: "Nu", linea_total: 1000, saldo_usado: 300 }} onBack={vi.fn()} onPagar={onPagar} onEliminar={onEliminar} />);
    fireEvent.click(screen.getByTestId("tarjeta-detalle-pagar-button"));
    expect(onPagar).toHaveBeenCalledWith("t1");
    fireEvent.click(screen.getByTestId("tarjeta-detalle-editar-button"));
    fireEvent.click(screen.getByTestId("tarjeta-eliminar"));
    expect(screen.getByRole("alert")).toHaveTextContent("deuda de $300.00");
    expect(onEliminar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("tarjeta-eliminar-confirmar"));
    await waitFor(() => expect(onEliminar).toHaveBeenCalledWith("t1"));
    await waitFor(() => expect(screen.getByTestId("tarjeta-eliminar-confirmar")).toBeEnabled());
  });
});
