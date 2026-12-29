import { Plus } from "lucide-react";
import { fmt, fmtFechaCorta } from "../../shared/format";
import { pagosDeLaSemana } from "./pagos";
import PagoFilas from "./PagoFilas";

export default function PagosSemanaCard({ recordatorios, onAgregar, onPagar }) {
  const { semana, siguiente } = pagosDeLaSemana(recordatorios);
  const total = semana.reduce((s, r) => s + Number(r.monto), 0);

  return (
    <section>
      <style>{`
        .ps-card { background: var(--surface); border-radius: 12px; padding: 12px 16px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(13,28,47,0.04); }
        .ps-total { display: flex; justify-content: space-between; font-weight: 700; font-size: 16px; padding: 4px 0 6px; }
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
            <PagoFilas pagos={semana} prefijo="inicio" onPagar={onPagar} />
          </>
        )}
        {siguiente && <p className="ps-nota">Sigue: {siguiente.nombre}, {fmtFechaCorta(siguiente.fecha_referencia)} · {fmt(siguiente.monto)}</p>}
      </div>
    </section>
  );
}
