import { ChevronRight, Repeat } from "lucide-react";
import { fmt, fmtFechaCorta } from "../../shared/format";
import { conNombreDeTarjeta, pagosPendientes } from "./pagos";
import PagoFilas from "./PagoFilas";

export default function PagosPanel({ recordatorios, suscripciones, tarjetas, onPagar, onAbrirSuscripcion }) {
  const pendientes = pagosPendientes(conNombreDeTarjeta(recordatorios, tarjetas));
  const total = pendientes.reduce((s, r) => s + Number(r.monto), 0);
  const alMes = suscripciones.reduce((s, x) => s + (x.frecuencia === "anual" ? Number(x.monto) / 12 : Number(x.monto)), 0);

  return (
    <>
      <p className="cv-total-label">Por pagar</p>
      <p className="cv-total mono">{fmt(total)}</p>
      {pendientes.length === 0 ? (
        <p className="cv-vacio">No tienes pagos pendientes.</p>
      ) : (
        <div className="cv-lista" data-testid="pagos-pendientes"><PagoFilas pagos={pendientes} prefijo="pagos" onPagar={onPagar} /></div>
      )}

      <div className="cv-seccion">
        <h3>Suscripciones</h3>
        {suscripciones.length > 0 && <span className="mono">{fmt(alMes)} al mes</span>}
      </div>
      {suscripciones.length === 0 ? (
        <p className="cv-vacio">Agrega tus pagos fijos, como renta o Netflix, y te avisamos cuándo toca cada uno.</p>
      ) : (
        <div className="cv-lista">
          {suscripciones.map((s) => (
            <button type="button" className="cv-fila" key={s.id} data-testid={`suscripcion-row-${s.id}`} onClick={() => onAbrirSuscripcion(s.id)}>
              <span className="cv-icono"><Repeat size={18} /></span>
              <span className="cv-texto">
                <span className="cv-nombre">{s.nombre}</span>
                <span className={`cv-sub ${s.pendiente_confirmar ? "alerta" : ""}`}>{s.pendiente_confirmar ? "Pendiente de pago" : fmtFechaCorta(s.fecha_referencia)}</span>
              </span>
              <span className="cv-derecha">
                <strong className="mono">{fmt(s.monto)}</strong>
                {s.frecuencia === "anual" && <span className="cv-sub">al año</span>}
              </span>
              <ChevronRight size={18} className="cv-flecha" />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
