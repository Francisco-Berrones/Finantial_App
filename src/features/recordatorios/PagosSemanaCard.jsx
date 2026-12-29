import { Plus } from "lucide-react";
import { fmt, fmtFechaCorta } from "../../shared/format";
import { textoRecordatorio } from "../../shared/dateUtils";

// Lo que toca pagar hoy y lo que resta de la semana (lunes a domingo), más lo
// atrasado. El seguimiento completo vive en el widget del celular.
export function pagosDeLaSemana(recordatorios, ahora = new Date()) {
  const domingo = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + ((7 - ahora.getDay()) % 7));
  const limite = `${domingo.getFullYear()}-${String(domingo.getMonth() + 1).padStart(2, "0")}-${String(domingo.getDate()).padStart(2, "0")}`;
  const porFecha = [...recordatorios].filter((r) => r.fecha_referencia).sort((a, b) => a.fecha_referencia.localeCompare(b.fecha_referencia));
  const toca = (r) => r.estado === "atrasado" || r.fecha_referencia <= limite;
  return { semana: porFecha.filter(toca), siguiente: porFecha.find((r) => !toca(r)) || null };
}

export default function PagosSemanaCard({ recordatorios, onAgregar, onPagar }) {
  const { semana, siguiente } = pagosDeLaSemana(recordatorios);
  const total = semana.reduce((s, r) => s + Number(r.monto), 0);

  return (
    <section>
      <style>{`
        .ps-card { background: var(--surface); border-radius: 12px; padding: 12px 16px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(13,28,47,0.04); }
        .ps-total { display: flex; justify-content: space-between; font-weight: 700; font-size: 16px; padding: 4px 0 6px; }
        .ps-fila { display: flex; align-items: center; gap: 12px; min-height: 48px; font-size: 15px; }
        .ps-fila > span:first-child { flex: 1; min-width: 0; }
        .ps-cuando { display: block; font-size: 13px; color: var(--on-surface-variant); }
        .ps-cuando.atrasado { color: var(--expense); font-weight: 600; }
        .ps-pagar { min-height: 44px; border: none; border-radius: 9999px; padding: 0 16px; background: var(--primary); color: var(--on-primary); font-family: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
        .ps-nota { margin: 4px 0; font-size: 14px; color: var(--on-surface-variant); }
        .ps-agregar { display: flex; align-items: center; gap: 4px; min-height: 44px; }
      `}</style>
      <div className="inicio-section-head">
        <h2 className="inicio-section-titulo">Pagos de la semana</h2>
        <button className="inicio-section-link ps-agregar" data-testid="inicio-agregar-recordatorio-button" onClick={onAgregar}><Plus size={14} /> Agregar</button>
      </div>
      <div className="ps-card" data-testid="inicio-pagos-semana">
        {semana.length === 0 ? (
          <p className="ps-nota">No tienes pagos esta semana.</p>
        ) : (
          <>
            {semana.length > 1 && <div className="ps-total"><span>Total</span><span className="mono">{fmt(total)}</span></div>}
            {semana.map((r) => (
              <div className="ps-fila" key={`${r.tipo}-${r.id}`} data-testid={`inicio-pago-${r.id}`}>
                <span>{r.nombre}<span className={`ps-cuando ${r.estado === "atrasado" ? "atrasado" : ""}`}>{textoRecordatorio(r.estado, r.dias)}</span></span>
                <strong className="mono">{fmt(r.monto)}</strong>
                <button className="ps-pagar" aria-label={`Pagar ${r.nombre}`} data-testid={`inicio-pagar-${r.id}`} onClick={() => onPagar(r)}>Pagar</button>
              </div>
            ))}
          </>
        )}
        {siguiente && <p className="ps-nota">Sigue: {siguiente.nombre}, {fmtFechaCorta(siguiente.fecha_referencia)} · {fmt(siguiente.monto)}</p>}
      </div>
    </section>
  );
}
