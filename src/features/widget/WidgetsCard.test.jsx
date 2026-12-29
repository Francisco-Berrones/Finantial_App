import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { rpc, writeText } = vi.hoisted(() => ({ rpc: vi.fn(), writeText: vi.fn() }));
vi.mock("../../shared/lib/supabaseClient", () => ({
  supabase: { rpc, from: () => ({ select: () => ({ maybeSingle: () => Promise.resolve({ data: null }) }) }) },
}));
import WidgetsCard, { armarScript } from "./WidgetsCard";

describe("WidgetsCard", () => {
  beforeEach(() => { rpc.mockReset(); writeText.mockReset().mockResolvedValue(); Object.assign(navigator, { clipboard: { writeText } }); });

  it.each([["tarjetas", "resumen_tarjetas"], ["pagos", "proximos_pagos"], ["pulso", "pulso_semanal"]])("arma el script de %s sin dejar marcadores", (widget, rpcUsada) => {
    const s = armarScript(widget, "https://x.supabase.co", "publica", "https://app");
    expect(s).toContain('BASE = "https://x.supabase.co"');
    expect(s).toContain(`rpc: "${rpcUsada}"`);
    expect(s).not.toMatch(/__(URL|APIKEY|APP)__/);
  });

  it("crea la llave, la copia y no la mete en el script", async () => {
    rpc.mockResolvedValue({ data: "llave-secreta", error: null });
    render(<WidgetsCard />);
    fireEvent.click(screen.getByTestId("widget-configurar-button"));
    fireEvent.click(screen.getByTestId("widget-crear-llave"));
    fireEvent.click(await screen.findByTestId("widget-copiar-llave"));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("llave-secreta"));
    fireEvent.click(screen.getByTestId("widget-copiar-pagos"));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
    expect(writeText.mock.calls[1][0]).not.toContain("llave-secreta");
  });
});

it.each(["tarjetas", "pagos", "pulso"])("%s tiene diseño para el extragrande del iPhone", (widget) => {
  expect(armarScript(widget, "", "", "")).toContain("extraLargePortrait: ");
});
