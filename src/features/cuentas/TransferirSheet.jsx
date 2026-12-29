import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { fmt } from "../../shared/format";
import Sheet from "../../shared/Sheet";

const centavos = (n) => Math.round((Number(n) || 0) * 100);

// Mueve dinero entre dos cuentas tuyas. No cuenta como ingreso ni como gasto.
export default function TransferirSheet({ cuentas, origenId = "", destinoId = "", transferir, onHecho, onClose }) {
  // Con solo dos cuentas, la que falta únicamente puede ser la otra.
  const laOtra = (id) => (cuentas.length === 2 && id ? cuentas.find((c) => c.id !== id).id : "");

  const [monto, setMonto] = useState("");
  const [origen, setOrigen] = useState(origenId || laOtra(destinoId));
  const [destino, setDestino] = useState(destinoId || laOtra(origenId));
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const enCurso = useRef(false);

  const cuentaOrigen = cuentas.find((c) => c.id === origen);

  const elegirOrigen = (id) => {
    setOrigen(id);
    if (id === destino || !destino) setDestino(laOtra(id));
    setError("");
  };

  const validar = () => {
    if (centavos(monto) <= 0) return "Escribe cuánto vas a pasar.";
    if (!cuentaOrigen) return "Elige de dónde sale el dinero.";
    if (!destino) return "Elige a dónde va el dinero.";
    if (centavos(monto) > centavos(cuentaOrigen.saldo)) {
      return `No alcanza en ${cuentaOrigen.nombre}. Disponible: ${fmt(Math.max(0, Number(cuentaOrigen.saldo) || 0))}`;
    }
    return "";
  };

  const confirmar = async () => {
    if (enCurso.current) return;
    const problema = validar();
    setError(problema);
    if (problema) return;
    enCurso.current = true;
    setGuardando(true);
    try {
      const ok = await transferir({ origenId: origen, destinoId: destino, monto: centavos(monto) / 100 });
      if (!ok) return;
      await onHecho();
      onClose();
    } finally {
      enCurso.current = false;
      setGuardando(false);
    }
  };

  const cerrar = () => { if (!enCurso.current) onClose(); };

  const opciones = (lista) => lista.map((c) => <option key={c.id} value={c.id}>{c.nombre} · {fmt(c.saldo)}</option>);

  return (
    <Sheet titulo="Transferir" sub="Entre tus cuentas. No cuenta como ingreso ni gasto." testid="transferir-sheet" onClose={cerrar}>
      <label className="sheet-label" htmlFor="transferir-monto">Monto</label>
      <div className="sheet-campo monto">
        <span className="signo">$</span>
        <input id="transferir-monto" className="mono" inputMode="decimal" placeholder="0.00" data-testid="transferir-monto-input" value={monto} onChange={(e) => { setMonto(e.target.value.replace(/[^0-9.]/g, "")); setError(""); }} />
      </div>

      <label className="sheet-label" htmlFor="transferir-origen">¿De dónde sale?</label>
      <div className="sheet-campo">
        <select id="transferir-origen" data-testid="transferir-origen-select" value={origen} onChange={(e) => elegirOrigen(e.target.value)}>
          <option value="" disabled>Elige una cuenta</option>
          {opciones(cuentas)}
        </select>
        <ChevronDown size={18} />
      </div>

      <label className="sheet-label" htmlFor="transferir-destino">¿A dónde va?</label>
      <div className="sheet-campo">
        <select id="transferir-destino" data-testid="transferir-destino-select" value={destino} onChange={(e) => { setDestino(e.target.value); setError(""); }}>
          <option value="" disabled>Elige una cuenta o meta</option>
          {opciones(cuentas.filter((c) => c.id !== origen))}
        </select>
        <ChevronDown size={18} />
      </div>

      {error && <p className="sheet-error" role="alert">{error}</p>}

      <button type="button" className="sheet-btn" data-testid="transferir-confirmar-button" disabled={guardando} onClick={confirmar}>{guardando ? "Transfiriendo…" : "Transferir"}</button>
      <button type="button" className="sheet-btn texto" data-testid="transferir-cancelar-button" disabled={guardando} onClick={cerrar}>Cancelar</button>
    </Sheet>
  );
}
