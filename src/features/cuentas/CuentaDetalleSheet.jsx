import { useState } from "react";
import { fmt, fmtDiaCorto } from "../../shared/format";
import { ACCIONES } from "../../shared/constants";
import Sheet from "../../shared/Sheet";
import BotonEliminar from "../../shared/BotonEliminar";
import { avanceMeta, esMeta } from "./metas";

export default function CuentaDetalleSheet({ cuenta, movimientos = [], suscripciones = [], onTransferir, onGuardarMeta, onEliminar, onClose }) {
  const meta = esMeta(cuenta);
  const [editando, setEditando] = useState(false);
  const [monto, setMonto] = useState(meta ? String(cuenta.meta_monto) : "");
  const [fecha, setFecha] = useState(cuenta.meta_fecha || "");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const ultimos = movimientos.filter((m) => m.target_id === cuenta.id || m.origen_cuenta_id === cuenta.id).slice(0, 3);
  const cobros = suscripciones.filter((s) => s.target_tipo === "cuenta" && s.target_id === cuenta.id).length;

  const guardar = async (datos) => {
    if (guardando) return;
    setGuardando(true);
    const ok = await onGuardarMeta(cuenta.id, datos);
    setGuardando(false);
    if (ok) setEditando(false);
  };

  const guardarMeta = () => {
    if (!(parseFloat(monto) > 0)) return setError("Escribe cuánto quieres juntar.");
    setError("");
    return guardar({ metaMonto: monto, metaFecha: fecha });
  };

  return (
    <Sheet titulo={cuenta.nombre} sub={meta ? avanceMeta(cuenta).texto : "Cuenta de ahorro"} testid="cuenta-detalle" onClose={onClose}>
      <style>{`.cd-saldo { margin: 0 0 20px; font-size: 32px; font-weight: 700; letter-spacing: -0.01em; } .cd-saldo small { font-size: 15px; font-weight: 500; letter-spacing: 0; color: var(--on-surface-variant); } .cd-mover { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 12px; } .cd-mover .sheet-btn { margin: 0; }`}</style>
      <p className="cd-saldo mono">{fmt(cuenta.saldo)}{meta && <small> de {fmt(cuenta.meta_monto)}</small>}</p>

      {editando ? (
        <>
          <label className="sheet-label" htmlFor="meta-monto">¿Cuánto quieres juntar?</label>
          <div className="sheet-campo monto">
            <span className="signo">$</span>
            <input id="meta-monto" className="mono" inputMode="decimal" placeholder="0.00" data-testid="meta-monto-input" value={monto} onChange={(e) => setMonto(e.target.value.replace(/[^0-9.]/g, ""))} />
          </div>
          <label className="sheet-label" htmlFor="meta-fecha">¿Para cuándo? (opcional)</label>
          <div className="sheet-campo">
            <input id="meta-fecha" type="date" data-testid="meta-fecha-input" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          {error && <p className="sheet-error" role="alert">{error}</p>}
          <button type="button" className="sheet-btn" data-testid="meta-guardar-button" disabled={guardando} onClick={guardarMeta}>Guardar meta</button>
          {meta && <button type="button" className="sheet-btn texto" data-testid="meta-quitar-button" disabled={guardando} onClick={() => guardar({ metaMonto: null, metaFecha: null })}>Quitar meta y dejarla como cuenta</button>}
          <button type="button" className="sheet-btn texto" disabled={guardando} onClick={() => setEditando(false)}>Cancelar</button>
        </>
      ) : (
        <>
          {ultimos.map((m) => {
            const transferencia = m.tipo_accion === "transferencia";
            const entra = m.tipo_accion === "ingreso_cuenta" || (transferencia && m.target_id === cuenta.id);
            const texto = transferencia ? (entra ? `De ${m.origen_cuenta_nombre}` : `A ${m.target_nombre}`) : m.nota?.trim() || ACCIONES[m.tipo_accion].label;
            return (
              <div className="sheet-dato" key={m.id}>
                <span>{texto} · {fmtDiaCorto(m.fecha)}</span>
                <span className="mono">{entra ? "+" : "-"}{fmt(m.monto)}</span>
              </div>
            );
          })}
          {onTransferir && (meta ? (
            <div className="cd-mover">
              <button type="button" className="sheet-btn" data-testid="meta-agregar-dinero-button" onClick={() => onTransferir({ destinoId: cuenta.id })}>Agregar dinero</button>
              <button type="button" className="sheet-btn suave" data-testid="meta-sacar-dinero-button" onClick={() => onTransferir({ origenId: cuenta.id })}>Sacar dinero</button>
            </div>
          ) : (
            <button type="button" className="sheet-btn" style={{ marginTop: 12 }} data-testid="cuenta-transferir-button" onClick={() => onTransferir({ origenId: cuenta.id })}>Transferir</button>
          ))}
          <button type="button" className={`sheet-btn ${onTransferir ? "texto" : "suave"}`} style={{ marginTop: 12 }} data-testid="meta-editar-button" onClick={() => setEditando(true)}>{meta ? "Editar meta" : "Convertir en meta"}</button>
          <BotonEliminar
            texto={meta ? "Eliminar meta y su cuenta" : "Eliminar cuenta"}
            testid="cuenta-eliminar"
            aviso={`Se borra "${cuenta.nombre}" y sus ${fmt(cuenta.saldo)} dejan de contar en tu saldo total. Sus movimientos se quedan en Historial.${cobros > 0 ? ` Aquí se ${cobros === 1 ? "cobra 1 suscripción" : `cobran ${cobros} suscripciones`}: tendrás que elegir otra cuenta al pagar.` : ""}`}
            onEliminar={() => onEliminar(cuenta.id)}
          />
        </>
      )}
    </Sheet>
  );
}
