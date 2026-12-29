import { estiloTarjeta } from "../../shared/bancoColores";
import { etiquetaTarjeta, tarjetasPorUrgencia } from "../estados/estadosDeCuenta";
import TarjetaResumen, { ESTILO_RESUMEN } from "./TarjetaResumen";

export default function TarjetasCarrusel({ tarjetas, comprasMsi, movimientos, onAbrir }) {
  return (
    <div className="tc-carrusel" data-testid="inicio-tarjetas-carrusel">
      <style>{`
        ${ESTILO_RESUMEN}
        .tc-carrusel { display: flex; gap: 12px; margin: 0 -16px 12px; padding: 2px 16px 14px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding: 0 16px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
        .tc-carrusel::-webkit-scrollbar { display: none; }
        .tc-carrusel .tc-tarjeta { flex: 0 0 78%; min-width: 0; scroll-snap-align: start; cursor: pointer; transition: transform 0.15s ease; }
        .tc-carrusel .tc-tarjeta:only-child { flex-basis: 100%; }
        .tc-carrusel .tc-tarjeta:active { transform: scale(0.98); }
      `}</style>
      {tarjetasPorUrgencia(tarjetas, comprasMsi, movimientos).map(({ tarjeta, estado }) => {
        const { fondo, texto } = estiloTarjeta(tarjeta);
        return (
          <button key={tarjeta.id} type="button" className="tc-tarjeta" data-testid={`inicio-tarjeta-${tarjeta.id}`} style={{ background: fondo, color: texto }} onClick={() => onAbrir(tarjeta.id)}>
            <TarjetaResumen tarjeta={tarjeta} estado={estado} nombre={etiquetaTarjeta(tarjeta, tarjetas)} />
          </button>
        );
      })}
    </div>
  );
}
