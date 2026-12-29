import { useState } from "react";
import { fmtDiaCorto, fmtHoraCorta } from "../../shared/format";
import { etiquetaTarjeta } from "../estados/estadosDeCuenta";

function Compra({ compra, tarjetas, onConfirmar, onDescartar }) {
  const [monto, setMonto] = useState(compra.monto ? String(compra.monto) : "");
  const [nota, setNota] = useState(compra.comercio || "");
  const [tarjetaId, setTarjetaId] = useState(compra.tarjeta_id || "");
  const [meses, setMeses] = useState(compra.meses ? String(compra.meses) : "");
  const [guardando, setGuardando] = useState(false);
  const montoNumero = Number(monto);
  const listo = montoNumero > 0 && tarjetaId && !guardando;

  const ejecutar = async (accion) => {
    setGuardando(true);
    await accion();
    setGuardando(false);
  };

  return (
    <div className="pc-compra" data-testid={`por-confirmar-${compra.id}`}>
      <p className="pc-origen">{fmtDiaCorto(compra.recibida)}, {fmtHoraCorta(compra.recibida)} · {compra.banco}</p>
      <p className="pc-texto">{compra.texto}</p>
      <div className="pc-campos">
        <label className="pc-ancho">Comercio<input value={nota} onChange={(e) => setNota(e.target.value)} /></label>
        <label>Monto en pesos<input inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value.replace(/[^0-9.]/g, ""))} /></label>
        <label>Meses<input inputMode="numeric" placeholder="1" value={meses} onChange={(e) => setMeses(e.target.value.replace(/[^0-9]/g, ""))} /></label>
        <label className="pc-ancho">Tarjeta
          <select value={tarjetaId} onChange={(e) => setTarjetaId(e.target.value)}>
            <option value="">Elige una tarjeta</option>
            {tarjetas.map((t) => <option key={t.id} value={t.id}>{etiquetaTarjeta(t, tarjetas)}</option>)}
          </select>
        </label>
      </div>
      <div className="pc-botones">
        <button disabled={guardando} onClick={() => ejecutar(() => onDescartar(compra.id))}>Descartar</button>
        <button className="pc-principal" disabled={!listo} onClick={() => ejecutar(() => onConfirmar(compra.id, { tarjetaId, monto: montoNumero, nota, meses: Number(meses) || 1 }))}>Registrar compra</button>
      </div>
    </div>
  );
}

export default function PorConfirmarCard({ compras, tarjetas, onConfirmar, onDescartar }) {
  if (compras.length === 0) return null;
  return (
    <section>
      <style>{`
        .pc-compra { background: var(--surface); border-radius: 12px; padding: 16px; margin-bottom: 12px; box-shadow: 0 2px 8px rgba(13,28,47,0.04); }
        .pc-compra:last-child { margin-bottom: 20px; }
        .pc-origen { margin: 0; font-size: 13px; color: var(--on-surface-variant); }
        .pc-texto { margin: 4px 0 12px; font-size: 14px; white-space: pre-line; overflow-wrap: anywhere; }
        .pc-campos { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .pc-ancho { grid-column: 1 / -1; }
        .pc-campos label { font-size: 13px; color: var(--on-surface-variant); min-width: 0; }
        .pc-campos input, .pc-campos select { display: block; box-sizing: border-box; width: 100%; min-height: 44px; margin-top: 4px; padding: 0 12px; border: 1px solid var(--outline-variant); border-radius: 10px; background: var(--surface-low); color: var(--on-surface); font-family: inherit; font-size: 16px; }
        .pc-botones { display: flex; gap: 16px; margin-top: 14px; }
        .pc-botones button { flex: 1; min-height: 44px; border-radius: 9999px; border: 1px solid var(--outline-variant); background: none; color: var(--on-surface); font-family: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
        .pc-botones .pc-principal { flex: 2; border: none; background: var(--primary); color: var(--on-primary); }
        .pc-botones button:disabled { opacity: 0.5; cursor: default; }
      `}</style>
      <div className="inicio-section-head"><h2 className="inicio-section-titulo">Compras por confirmar</h2></div>
      {compras.map((c) => <Compra key={c.id} compra={c} tarjetas={tarjetas} onConfirmar={onConfirmar} onDescartar={onDescartar} />)}
    </section>
  );
}
