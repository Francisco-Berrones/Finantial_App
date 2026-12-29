import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import TarjetaDetalleView from "./TarjetaDetalleView";
import { useMsiDetalle } from "./useMsiDetalle";

vi.mock("./useMsiDetalle", () => ({
  useMsiDetalle: vi.fn(),
}));

describe("TarjetaDetalleView", () => {
  it("shows 'No capturado' when dia_corte/dia_pago are missing", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const tarjeta = { id: "t1", nombre: "Oro", dia_corte: null, dia_pago: null };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} />);
    expect(screen.getAllByText("No capturado")).toHaveLength(2);
  });

  it("shows saldo a pagar with fecha límite, and a note that saldo actual is a different, larger number", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const tarjeta = {
      id: "t1",
      nombre: "Oro",
      dia_corte: 25,
      dia_pago: 15,
      saldo_usado: 5800,
      saldo_a_pagar: 4587,
      fecha_limite_pago: "2026-08-15",
      saldo_proximo_corte: 1213,
    };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} />);

    expect(screen.getByTestId("tarjeta-detalle-saldo-pagar")).toHaveTextContent("$4,587.00");
    expect(screen.getByText(/corte del 25/)).toBeInTheDocument();
    expect(screen.getByText(/fecha límite: 15 ago\.?\s*2026/)).toBeInTheDocument();
    expect(screen.getByTestId("tarjeta-detalle-saldo-actual")).toHaveTextContent("$5,800.00");
    expect(screen.getByText(/Incluye \$1,213.00 que todavía no toca pagar/)).toBeInTheDocument();
  });

  it("shows an explicit 'aún no se registra un corte' message instead of $0 when saldo_a_pagar is null", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const tarjeta = {
      id: "t1",
      nombre: "Oro",
      dia_corte: 25,
      dia_pago: 15,
      linea_total: 10000,
      saldo_usado: 1200,
      saldo_a_pagar: null,
      fecha_limite_pago: null,
      saldo_proximo_corte: 1200,
    };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} />);

    expect(screen.getByText("Aún no se registra un corte para esta tarjeta.")).toBeInTheDocument();
    expect(screen.getByTestId("tarjeta-detalle-saldo-pagar-sin-dato")).toBeInTheDocument();
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
    expect(screen.getByTestId("tarjeta-detalle-saldo-actual")).toHaveTextContent("$1,200.00");
  });

  it("shows días restantes when dia_corte/dia_pago are set", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const tarjeta = { id: "t1", nombre: "Oro", dia_corte: 15, dia_pago: 5 };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} />);
    expect(screen.getByText("Día 15")).toBeInTheDocument();
    expect(screen.getByText("Día 5")).toBeInTheDocument();
  });

  it("shows the empty state when there are no compras a MSI", () => {
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi: vi.fn() });
    const tarjeta = { id: "t1", nombre: "Oro", dia_corte: 15, dia_pago: 5 };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} />);
    expect(screen.getByTestId("msi-empty-state")).toBeInTheDocument();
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
    expect(screen.getByText("2 / 12 meses transcurridos")).toBeInTheDocument();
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
  });

  it("registers a new compra a meses and refreshes the list and the parent", async () => {
    const fetchMsi = vi.fn();
    const registrarCompra = vi.fn().mockResolvedValue(true);
    useMsiDetalle.mockReturnValue({ compras: [], cargando: false, fetchMsi, registrarCompra });
    const onRegistrada = vi.fn();
    const tarjeta = { id: "t1", nombre: "Oro", dia_corte: 15, dia_pago: 5 };
    render(<TarjetaDetalleView tarjeta={tarjeta} onBack={vi.fn()} onRegistrada={onRegistrada} />);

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
    fireEvent.click(screen.getByTestId("tarjeta-eliminar"));
    expect(screen.getByRole("alert")).toHaveTextContent("deuda de $300.00");
    expect(onEliminar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("tarjeta-eliminar-confirmar"));
    await waitFor(() => expect(onEliminar).toHaveBeenCalledWith("t1"));
    await waitFor(() => expect(screen.getByTestId("tarjeta-eliminar-confirmar")).toBeEnabled());
  });
});
