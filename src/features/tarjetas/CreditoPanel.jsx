import { ChevronRight } from "lucide-react";
import { fmt, fmtDiaCorto } from "../../shared/format";
import { estiloTarjeta } from "../../shared/bancoColores";
import { etiquetaTarjeta, tarjetasPorUrgencia } from "../estados/estadosDeCuenta";

function fechaClave(estado) {
  if (!estado) return "Faltan fechas de corte y pago";
  if (estado.tipo === "cerrado") return `${estado.atrasado ? "Venció" : "Paga"} el ${fmtDiaCorto(estado.limite)}`;
  return `Corta el ${fmtDiaCorto(estado.corte)}`;
}

export default function CreditoPanel({ tarjetas, comprasMsi, movimientos, onAbrir }) {
  const deuda = tarjetas.reduce((s, t) => s + (Number(t.saldo_usado) || 0), 0);
  return (
    <>
      <p className="cv-total-label">Debes</p>
      <p className="cv-total mono">{fmt(deuda)}</p>
      {tarjetas.length === 0 ? (
        <p className="cv-vacio">Agrega una tarjeta para ver cuánto debes y cuándo toca pagar.</p>
      ) : (
        <div className="cv-lista">
          {tarjetasPorUrgencia(tarjetas, comprasMsi, movimientos).map(({ tarjeta, estado }) => {
            const linea = Number(tarjeta.linea_total) || 0;
            const usado = Number(tarjeta.saldo_usado) || 0;
            return (
              <button type="button" className="cv-fila" key={tarjeta.id} data-testid={`tarjeta-row-${tarjeta.id}`} onClick={() => onAbrir(tarjeta.id)}>
                <span className="cv-plastico" style={{ background: estiloTarjeta(tarjeta).fondo }} />
                <span className="cv-texto">
                  <span className="cv-nombre">{etiquetaTarjeta(tarjeta, tarjetas)}</span>
                  <span className={`cv-sub ${estado?.atrasado ? "alerta" : ""}`}>{fechaClave(estado)}</span>
                </span>
                <span className="cv-derecha">
                  <strong className="mono">{fmt(usado)}</strong>
                  {linea > 0 && <span className="cv-sub">{Math.round((usado / linea) * 100)}% usado</span>}
                </span>
                <ChevronRight size={18} className="cv-flecha" />
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
