import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { fmtDiaCorto, fmtHoraCorta } from "../../shared/format";
import Sheet from "../../shared/Sheet";
import { etiquetaTarjeta } from "../estados/estadosDeCuenta";
import { nombreCompra } from "./compras";

// Revisa o corrige lo que se leyó del aviso. Se cierra sola al registrar o
// descartar, porque la compra deja de estar en la lista de pendientes.
export default function CompraSheet({ compra, tarjetas, onConfirmar, onDescartar, onClose }) {
  const [monto, setMonto] = useState(compra.monto ? String(compra.monto) : "");
  const [nota, setNota] = useState(compra.comercio || "");
  const [tarjetaId, setTarjetaId] = useState(compra.tarjeta_id || "");
  const [meses, setMeses] = useState(compra.meses ? String(compra.meses) : "");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const enCurso = useRef(false);

  const ejecutar = async (accion) => {
    if (enCurso.current) return;
    enCurso.current = true;
    setGuardando(true);
    try {
      await accion();
    } finally {
      enCurso.current = false;
      setGuardando(false);
    }
  };

  const registrar = () => {
    const problema = !(Number(monto) > 0) ? "Escribe el monto en pesos." : !tarjetaId ? "Elige con qué tarjeta compraste." : "";
    setError(problema);
    if (!problema) ejecutar(() => onConfirmar(compra.id, { tarjetaId, monto: Number(monto), nota, meses: Number(meses) || 1 }));
  };

  return (
    <Sheet titulo={nombreCompra(compra)} sub={`${compra.banco} · ${fmtDiaCorto(compra.recibida)}, ${fmtHoraCorta(compra.recibida)}`} testid="compra-sheet" onClose={() => { if (!enCurso.current) onClose(); }}>
      <style>{`.pc-aviso { margin: 0 0 20px; padding: 12px 14px; border-radius: 14px; background: var(--surface-low); font-size: 14px; line-height: 1.45; white-space: pre-line; overflow-wrap: anywhere; }`}</style>
      <p className="pc-aviso">{compra.texto}</p>

      <label className="sheet-label" htmlFor="compra-comercio">Comercio</label>
      <div className="sheet-campo"><input id="compra-comercio" value={nota} onChange={(e) => setNota(e.target.value)} /></div>

      <div className="sheet-dos">
        <div>
          <label className="sheet-label" htmlFor="compra-monto">Monto en pesos</label>
          <div className="sheet-campo"><input id="compra-monto" className="mono" inputMode="decimal" placeholder="0.00" value={monto} onChange={(e) => { setMonto(e.target.value.replace(/[^0-9.]/g, "")); setError(""); }} /></div>
        </div>
        <div>
          <label className="sheet-label" htmlFor="compra-meses">Meses</label>
          <div className="sheet-campo"><input id="compra-meses" inputMode="numeric" placeholder="1" value={meses} onChange={(e) => setMeses(e.target.value.replace(/[^0-9]/g, ""))} /></div>
        </div>
      </div>

      <label className="sheet-label" htmlFor="compra-tarjeta">Tarjeta</label>
      <div className="sheet-campo">
        <select id="compra-tarjeta" value={tarjetaId} onChange={(e) => { setTarjetaId(e.target.value); setError(""); }}>
          <option value="" disabled>Elige una tarjeta</option>
          {tarjetas.map((t) => <option key={t.id} value={t.id}>{etiquetaTarjeta(t, tarjetas)}</option>)}
        </select>
        <ChevronDown size={18} />
      </div>

      {error && <p className="sheet-error" role="alert">{error}</p>}

      <button type="button" className="sheet-btn" data-testid="compra-registrar-button" disabled={guardando} onClick={registrar}>Registrar compra</button>
      <button type="button" className="sheet-btn texto" style={{ marginTop: 16 }} data-testid="compra-descartar-button" disabled={guardando} onClick={() => ejecutar(() => onDescartar(compra.id))}>Descartar aviso</button>
    </Sheet>
  );
}
