import { fmt } from "../../shared/format";
import { textoRecordatorio } from "../../shared/dateUtils";

// Filas altas y botones separados: se usan con el pulgar.
export default function PagoFilas({ pagos, prefijo, onPagar }) {
  return (
    <>
      <style>{`
        .ps-fila { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 72px; padding: 10px 0; }
        .ps-fila + .ps-fila, .ps-total + .ps-fila { border-top: 1px solid var(--surface-hi); }
        .ps-info { min-width: 0; }
        .ps-nombre { display: block; font-size: 15px; font-weight: 600; overflow-wrap: anywhere; }
        .ps-sub { display: flex; flex-wrap: wrap; gap: 2px 10px; margin-top: 2px; font-size: 14px; color: var(--on-surface-variant); }
        .ps-cuando.atrasado { color: var(--expense); font-weight: 600; }
        .ps-pagar { flex-shrink: 0; min-width: 84px; min-height: 44px; border: none; border-radius: 9999px; padding: 0 20px; background: var(--primary); color: var(--on-primary); font-family: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
        .ps-pagar:active { transform: scale(0.97); }
      `}</style>
      {pagos.map((r) => (
        <div className="ps-fila" key={`${r.tipo}-${r.id}`} data-testid={`${prefijo}-pago-${r.id}`}>
          <div className="ps-info">
            <span className="ps-nombre">{r.nombre}</span>
            <span className="ps-sub">
              <span className="mono">{fmt(r.monto)}</span>
              <span className={`ps-cuando ${r.estado === "atrasado" ? "atrasado" : ""}`}>{textoRecordatorio(r.estado, r.dias)}</span>
            </span>
          </div>
          <button type="button" className="ps-pagar" aria-label={`Pagar ${r.nombre}`} data-testid={`${prefijo}-pagar-${r.id}`} onClick={() => onPagar(r)}>Pagar</button>
        </div>
      ))}
    </>
  );
}
