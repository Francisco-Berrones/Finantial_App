import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import EstadosCuentaView from "./EstadosCuentaView";

const tarjetas = [{ id: "nu", nombre: "Nu", saldo_usado: 1300, saldo_a_pagar: 0, dia_corte: 15, dia_pago: 25 }];

function Pantalla() {
  const [seleccion, setSeleccion] = useState(null);
  return <EstadosCuentaView tarjetas={tarjetas} comprasMsi={[]} movimientos={[]} seleccion={seleccion} onSeleccion={setSeleccion} onBack={vi.fn()} />;
}

// Va en su propio archivo porque necesita el reloj real: con el simulado, las
// animaciones no avanzan.
// La app cambia de pantalla con AnimatePresence mode="wait": si algo de adentro
// no avisa que ya terminó, la pantalla se queda en blanco.
describe("EstadosCuentaView al salir", () => {
  it.each(["estados-chip-todas", "estados-chip-nu"])("deja pasar a la siguiente pantalla desde %s", async (chip) => {
    const App = ({ fuera }) => (
      <AnimatePresence mode="wait">
        {fuera ? (
          <p key="otra">Otra pantalla</p>
        ) : (
          <motion.div key="estados" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.01 }}><Pantalla /></motion.div>
        )}
      </AnimatePresence>
    );
    const { rerender } = render(<App />);
    fireEvent.click(screen.getByTestId(chip));
    fireEvent.click(screen.getByTestId("estados-mes-siguiente"));
    rerender(<App fuera />);
    await waitFor(() => expect(screen.getByText("Otra pantalla")).toBeInTheDocument());
  });
});
