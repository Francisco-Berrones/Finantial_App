import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { supabase } from "./shared/lib/supabaseClient";
import App from "./App";

vi.mock("./shared/lib/supabaseClient", () => {
  const consulta = () => {
    const q = { then: (r) => Promise.resolve({ data: [], error: null }).then(r) };
    for (const m of ["select", "order", "eq", "gt", "maybeSingle"]) q[m] = () => q;
    return q;
  };
  return { supabase: { from: consulta, auth: { getSession: vi.fn(), onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }) } } };
});

const fondo = () => [document.documentElement.dataset.theme, document.querySelector('meta[name="theme-color"]').content];
const OSCURO = ["dark", "#101317"];
const CLARO = ["light", "#F7F9FB"];

describe("fondo de la página", () => {
  beforeEach(() => {
    document.head.innerHTML = '<meta name="theme-color" content="">';
    document.documentElement.dataset.theme = "dark"; // lo que deja index.html con el modo oscuro guardado
    const guardado = { "fintrack-modo-oscuro": "1" };
    vi.stubGlobal("localStorage", { getItem: (k) => guardado[k] ?? null, setItem: (k, v) => { guardado[k] = v; } });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("sigue al modo de la app y cambia con el interruptor", async () => {
    supabase.auth.getSession.mockResolvedValue({ data: { session: { user: { id: "u", email: "demo" } } } });
    render(<App />);
    await waitFor(() => expect(fondo()).toEqual(OSCURO));
    fireEvent.click(await screen.findByTestId("header-ajustes-button"));
    fireEvent.click(await screen.findByTestId("ajustes-modo-oscuro-toggle"));
    expect(fondo()).toEqual(CLARO);
    expect(document.querySelector(".app-root")).toHaveAttribute("data-theme", "light");
  });

  it("sin sesión queda claro, como la pantalla de entrada", async () => {
    supabase.auth.getSession.mockResolvedValue({ data: { session: null } });
    render(<App />);
    await waitFor(() => expect(fondo()).toEqual(CLARO));
  });
});
