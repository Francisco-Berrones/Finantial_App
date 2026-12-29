import { render, screen, fireEvent, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import TarjetasCarrusel from "./TarjetasCarrusel";

const sinFechas = { id: "sf", nombre: "Azul", banco: "BBVA", linea_total: 0, saldo_usado: 75 };
const alDia = { id: "ad", nombre: "Titular", banco: "Nu", linea_total: 10000, saldo_usado: 2500, saldo_a_pagar: 0, dia_corte: 15, dia_pago: 25 };
const porPagar = { id: "pp", nombre: "Titular", banco: "Banorte", linea_total: 1000, saldo_usado: 600, saldo_a_pagar: 600, dia_corte: 26, dia_pago: 15, fecha_limite_pago: "2027-01-15" };
const vencida = { id: "ve", nombre: "Titular", banco: "Revolut", linea_total: 1000, saldo_usado: 300, saldo_a_pagar: 300, dia_corte: 3, dia_pago: 23, fecha_limite_pago: "2026-12-23" };

describe("TarjetasCarrusel", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 29, 10));
  });
  afterEach(() => { vi.useRealTimers(); });

  it("pone primero lo que toca pagar, luego lo que va al corriente y al final lo que no tiene fechas", () => {
    render(<TarjetasCarrusel tarjetas={[sinFechas, alDia, porPagar, vencida]} onAbrir={vi.fn()} />);
    expect(screen.getAllByRole("button").map((b) => b.dataset.testid)).toEqual(["ve", "pp", "ad", "sf"].map((id) => `inicio-tarjeta-${id}`));
  });

  it("explica cada estado con su monto y su fecha", () => {
    render(<TarjetasCarrusel tarjetas={[sinFechas, alDia, porPagar, vencida]} onAbrir={vi.fn()} />);
    const de = (id) => within(screen.getByTestId(`inicio-tarjeta-${id}`));

    expect(de("pp").getByText("A pagar")).toBeInTheDocument();
    expect(de("pp").getByText("$600.00")).toBeInTheDocument();
    expect(de("pp").getByText("Paga el 15 Ene")).toBeInTheDocument();
    expect(de("ve").getByText("Venció el 23 Dic")).toBeInTheDocument();

    expect(de("ad").getByText("Próximo pago")).toBeInTheDocument();
    expect(de("ad").getByText("Corta el 15 Ene · Paga el 25 Ene")).toBeInTheDocument();
    expect(de("ad").getByText("25% usado")).toBeInTheDocument();
    expect(de("ad").getByText("$7,500.00")).toBeInTheDocument();

    expect(de("sf").getByText("Saldo actual")).toBeInTheDocument();
    expect(de("sf").getByText("Faltan fechas de corte y pago")).toBeInTheDocument();
    expect(de("sf").queryByText(/usado/)).not.toBeInTheDocument();
  });

  it("abre la tarjeta que tocas", () => {
    const onAbrir = vi.fn();
    render(<TarjetasCarrusel tarjetas={[alDia, porPagar]} onAbrir={onAbrir} />);
    fireEvent.click(screen.getByTestId("inicio-tarjeta-ad"));
    expect(onAbrir).toHaveBeenCalledWith("ad");
  });
});
