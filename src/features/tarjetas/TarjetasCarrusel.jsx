import { fmt, fmtDiaCorto } from "../../shared/format";
import { estiloTarjeta } from "../../shared/bancoColores";
import { etiquetaTarjeta, tarjetasPorUrgencia } from "../estados/estadosDeCuenta";

function textos(estado, tarjeta) {
  if (!estado) return { titulo: "Saldo actual", monto: tarjeta.saldo_usado, detalle: "Faltan fechas de corte y pago" };
  if (estado.tipo === "cerrado") {
    return { titulo: "A pagar", monto: estado.total, detalle: `${estado.atrasado ? "Venció" : "Paga"} el ${fmtDiaCorto(estado.limite)}` };
  }
  return { titulo: "Próximo pago", monto: estado.total, detalle: `Corta el ${fmtDiaCorto(estado.corte)} · Paga el ${fmtDiaCorto(estado.limite)}` };
}

export default function TarjetasCarrusel({ tarjetas, comprasMsi, movimientos, onAbrir }) {
  return (
    <div className="tc-carrusel" data-testid="inicio-tarjetas-carrusel">
      <style>{`
        .tc-carrusel { display: flex; gap: 12px; margin: 0 -16px 12px; padding: 2px 16px 14px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding: 0 16px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
        .tc-carrusel::-webkit-scrollbar { display: none; }
        .tc-tarjeta { flex: 0 0 78%; min-width: 0; scroll-snap-align: start; border: none; border-radius: 20px; padding: 18px; text-align: left; font-family: Inter, sans-serif; cursor: pointer; box-shadow: 0 6px 14px rgba(13,28,47,0.16); transition: transform 0.15s ease; }
        .tc-tarjeta:only-child { flex-basis: 100%; }
        .tc-tarjeta:active { transform: scale(0.98); }
        .tc-tarjeta > span { display: block; }
        .tc-nombre { font-size: 16px; font-weight: 600; margin-bottom: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .tc-titulo { font-size: 13px; opacity: 0.9; }
        .tc-monto { font-size: 26px; font-weight: 700; letter-spacing: -0.01em; margin: 2px 0; }
        .tc-detalle { font-size: 13px; opacity: 0.9; min-height: 18px; }
        .tc-detalle.atrasado { font-weight: 700; opacity: 1; }
        .tc-barra { height: 6px; margin: 16px 0 8px; border-radius: 9999px; background: color-mix(in srgb, currentColor 28%, transparent); overflow: hidden; }
        .tc-barra > span { display: block; height: 100%; border-radius: 9999px; background: currentColor; }
        .tc-tarjeta > .tc-uso { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; opacity: 0.9; }
        .tc-uso > span:last-child { flex-shrink: 0; }
      `}</style>
      {tarjetasPorUrgencia(tarjetas, comprasMsi, movimientos).map(({ tarjeta, estado }) => {
        const { titulo, monto, detalle } = textos(estado, tarjeta);
        const { fondo, texto } = estiloTarjeta(tarjeta);
        const linea = Number(tarjeta.linea_total) || 0;
        const usado = Number(tarjeta.saldo_usado) || 0;
        const porcentaje = linea > 0 ? Math.min(100, Math.max(0, Math.round((usado / linea) * 100))) : 0;
        return (
          <button key={tarjeta.id} type="button" className="tc-tarjeta" data-testid={`inicio-tarjeta-${tarjeta.id}`} style={{ background: fondo, color: texto }} onClick={() => onAbrir(tarjeta.id)}>
            <span className="tc-nombre">{etiquetaTarjeta(tarjeta, tarjetas)}</span>
            <span className="tc-titulo">{titulo}</span>
            <span className="tc-monto mono">{fmt(monto)}</span>
            <span className={`tc-detalle ${estado?.atrasado ? "atrasado" : ""}`}>{detalle}</span>
            {linea > 0 && (
              <>
                <span className="tc-barra"><span style={{ width: `${porcentaje}%` }} /></span>
                <span className="tc-uso"><span>Disponible <span className="mono">{fmt(linea - usado)}</span></span><span>{porcentaje}% usado</span></span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
