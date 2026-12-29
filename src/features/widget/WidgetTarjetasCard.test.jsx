import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { rpc, writeText } = vi.hoisted(() => ({ rpc: vi.fn(), writeText: vi.fn() }));
vi.mock("../../shared/lib/supabaseClient", () => ({
  supabase: { rpc, from: () => ({ select: () => ({ maybeSingle: () => Promise.resolve({ data: null }) }) }) },
}));
import WidgetTarjetasCard, { armarScript } from "./WidgetTarjetasCard";

describe("WidgetTarjetasCard", () => {
  beforeEach(() => { rpc.mockReset(); writeText.mockReset().mockResolvedValue(); Object.assign(navigator, { clipboard: { writeText } }); });

  it("arma el script con la dirección y sin dejar marcadores", () => {
    const s = armarScript("https://x.supabase.co", "publica", "https://app");
    expect(s).toContain('BASE = "https://x.supabase.co"');
    expect(s).not.toMatch(/__(URL|APIKEY|APP)__/);
  });

  it("crea la llave, la copia y no la mete en el script", async () => {
    rpc.mockResolvedValue({ data: "llave-secreta", error: null });
    render(<WidgetTarjetasCard />);
    fireEvent.click(screen.getByTestId("widget-configurar-button"));
    fireEvent.click(screen.getByTestId("widget-crear-llave"));
    fireEvent.click(await screen.findByTestId("widget-copiar-llave"));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("llave-secreta"));
    fireEvent.click(screen.getByTestId("widget-copiar-script"));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
    expect(writeText.mock.calls[1][0]).not.toContain("llave-secreta");
  });
});
