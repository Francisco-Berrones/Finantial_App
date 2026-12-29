import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, afterEach } from "vitest";
import InicioView from "./InicioView";

describe("InicioView", () => {
  const cuentas = [{ id: "c1", nombre: "Cuenta Nómina", saldo: 5000 }];
  const tarjetas = [{ id: "t1", nombre: "Oro", banco: "Banorte", linea_total: 10000, saldo_usado: 2000, dia_corte: 25, dia_pago: 15 }];

  it("shows the empty state and hides the summary cards when there are no cuentas or tarjetas", () => {
    render(
      <InicioView
        cuentas={[]}
        tarjetas={[]}
        movimientos={[]}
        onNavigateCuentas={vi.fn()}
        onVerTarjeta={vi.fn()}
        onAbrirResumen={vi.fn()}
        onAbrirHistorial={vi.fn()}
        onPagar={vi.fn()}
      />
    );
    expect(screen.getByText(/Todavía no tienes cuentas ni tarjetas/)).toBeInTheDocument();
    expect(screen.getByTestId("inicio-agregar-primera-button")).toBeInTheDocument();
  });

  it("shows the saldo total and recent movimientos", () => {
    const movimientos = [
      { id: 1, tipo_accion: "gasto_credito", target_id: "t1", target_nombre: "Oro", monto: 100, fecha: new Date().toISOString(), nota: "" },
    ];
    render(
      <InicioView
        cuentas={cuentas}
        tarjetas={tarjetas}
        movimientos={movimientos}
        onNavigateCuentas={vi.fn()}
        onVerTarjeta={vi.fn()}
        onAbrirResumen={vi.fn()}
        onAbrirHistorial={vi.fn()}
        onPagar={vi.fn()}
      />
    );
    expect(screen.getByText("$5,000.00")).toBeInTheDocument();
  });

  it("calls onAbrirHistorial when 'Ver todo' is clicked", () => {
    const onAbrirHistorial = vi.fn();
    render(
      <InicioView
        cuentas={cuentas}
        tarjetas={tarjetas}
        movimientos={[]}
        onNavigateCuentas={vi.fn()}
        onVerTarjeta={vi.fn()}
        onAbrirResumen={vi.fn()}
        onAbrirHistorial={onAbrirHistorial}
        onPagar={vi.fn()}
      />
    );
    fireEvent.click(screen.getByTestId("inicio-vertodo-button"));
    expect(onAbrirHistorial).toHaveBeenCalled();
  });

  const base = {
    cuentas, movimientos: [], onNavigateCuentas: vi.fn(), onAbrirResumen: vi.fn(), onAbrirHistorial: vi.fn(),
  };

  it("shows only what is due this week plus what is overdue, and pays each one", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 29, 10)); // martes; la semana termina el domingo 3 de enero
    const recordatorios = [
      { tipo: "tarjeta", id: "t1", nombre: "Oro", monto: 4587, estado: "atrasado", fecha_referencia: "2026-12-26", dias: 3 },
      { tipo: "suscripcion", id: "s1", nombre: "Renta", monto: 2500, estado: "al_dia", fecha_referencia: "2027-01-01", dias: 3 },
      { tipo: "suscripcion", id: "s2", nombre: "Gimnasio", monto: 500, estado: "al_dia", fecha_referencia: "2027-01-04", dias: 6 },
    ];
    const onPagar = vi.fn();
    render(<InicioView {...base} tarjetas={tarjetas} recordatorios={recordatorios} onPagar={onPagar} />);

    expect(screen.getByText("$7,087.00")).toBeInTheDocument();
    expect(screen.getByText("atrasado 3 días")).toBeInTheDocument();
    expect(screen.queryByTestId("inicio-pago-s2")).not.toBeInTheDocument();
    expect(screen.getByText(/Sigue: Gimnasio/)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("inicio-pagar-t1"));
    expect(onPagar).toHaveBeenCalledWith(expect.objectContaining({ tipo: "tarjeta", id: "t1" }));
    fireEvent.click(screen.getByTestId("inicio-pagar-s1"));
    expect(onPagar).toHaveBeenLastCalledWith(recordatorios[1]);
  });

  it("opens the estados de cuenta of a tarjeta, or of all of them", () => {
    const onAbrirEstados = vi.fn();
    render(<InicioView {...base} tarjetas={tarjetas} onAbrirEstados={onAbrirEstados} />);
    expect(screen.getByText("No tienes pagos esta semana.")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("inicio-tarjeta-t1"));
    expect(onAbrirEstados).toHaveBeenLastCalledWith("t1");
    fireEvent.click(screen.getByTestId("inicio-estados-button"));
    expect(onAbrirEstados).toHaveBeenLastCalledWith();
  });

  it("adds up every cuenta, and does not count a card payment as another expense", () => {
    const hoy = new Date().toISOString();
    const movimientos = [
      { id: 1, tipo_accion: "ingreso_cuenta", target_id: "c1", target_nombre: "Nómina", monto: 3000, fecha: hoy, nota: "" },
      { id: 2, tipo_accion: "gasto_credito", target_id: "t1", target_nombre: "Oro", monto: 1000, fecha: hoy, nota: "" },
      { id: 3, tipo_accion: "pago_tarjeta", target_id: "t1", target_nombre: "Oro", monto: 1000, fecha: hoy, nota: "" },
      { id: 4, tipo_accion: "gasto_debito", target_id: "c1", target_nombre: "Nómina", monto: 250, fecha: hoy, nota: "" },
    ];
    render(<InicioView {...base} movimientos={movimientos} cuentas={[...cuentas, { id: "c2", nombre: "Ahorro", saldo: 1500 }, { id: "c3", nombre: "Sobregirada", saldo: -200 }]} tarjetas={tarjetas} />);
    expect(screen.getByText("$6,300.00")).toBeInTheDocument();
    expect(screen.getByText("En 3 cuentas")).toBeInTheDocument();
    expect(screen.getByTestId("inicio-ingresos-mes")).toHaveTextContent("$3,000.00");
    expect(screen.getByTestId("inicio-gastos-mes")).toHaveTextContent("$1,250.00");
  });

  afterEach(() => {
    vi.useRealTimers();
  });
});
