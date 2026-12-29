import { useState } from "react";
import { Trash2 } from "lucide-react";

// Borrar siempre pide confirmar y explica qué se pierde.
export default function BotonEliminar({ texto, aviso, testid, onEliminar }) {
  const [preguntando, setPreguntando] = useState(false);
  const [borrando, setBorrando] = useState(false);

  const eliminar = async () => {
    if (borrando) return;
    setBorrando(true);
    try {
      await onEliminar();
    } finally {
      setBorrando(false);
    }
  };

  return (
    <div className="eliminar">
      <style>{`
        .eliminar { margin-top: 20px; font-family: Inter, sans-serif; }
        .eliminar button { min-height: 48px; border: none; border-radius: 14px; font-family: inherit; font-size: 15px; font-weight: 600; cursor: pointer; }
        .eliminar-abrir { width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; background: none; color: var(--expense, #BA1A1A); }
        .eliminar-caja { border: 1px solid var(--expense, #BA1A1A); border-radius: 16px; padding: 16px; }
        .eliminar-caja p { margin: 0 0 14px; font-size: 14px; line-height: 1.45; color: var(--on-surface, #1A1C1E); }
        .eliminar-acciones { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .eliminar-no { background: var(--surface-hi, #E6E8EA); color: var(--on-surface, #1A1C1E); }
        .eliminar-si { background: #BA1A1A; color: #FFFFFF; }
        .eliminar-si:disabled { opacity: 0.6; }
      `}</style>
      {preguntando ? (
        <div className="eliminar-caja" role="alert">
          <p>{aviso}</p>
          <div className="eliminar-acciones">
            <button type="button" className="eliminar-no" disabled={borrando} onClick={() => setPreguntando(false)}>No, volver</button>
            <button type="button" className="eliminar-si" data-testid={`${testid}-confirmar`} disabled={borrando} onClick={eliminar}>{borrando ? "Eliminando…" : "Sí, eliminar"}</button>
          </div>
        </div>
      ) : (
        <button type="button" className="eliminar-abrir" data-testid={testid} onClick={() => setPreguntando(true)}><Trash2 size={16} /> {texto}</button>
      )}
    </div>
  );
}
