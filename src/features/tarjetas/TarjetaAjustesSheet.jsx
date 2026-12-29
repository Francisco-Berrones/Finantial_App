import { useState } from "react";
import { fmt } from "../../shared/format";
import Sheet from "../../shared/Sheet";
import BotonEliminar from "../../shared/BotonEliminar";
import { etiquetaTarjeta } from "../estados/estadosDeCuenta";

const soloNumeros = (e) => e.target.value.replace(/[^0-9]/g, "").slice(0, 2);
const diaValido = (dia) => dia === "" || (Number(dia) >= 1 && Number(dia) <= 31);

// Lo que casi nunca se cambia de una tarjeta: sus fechas, y borrarla.
export default function TarjetaAjustesSheet({ tarjeta, onGuardar, onEliminar, onClose }) {
  const [diaCorte, setDiaCorte] = useState(tarjeta.dia_corte ? String(tarjeta.dia_corte) : "");
  const [diaPago, setDiaPago] = useState(tarjeta.dia_pago ? String(tarjeta.dia_pago) : "");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const guardar = async () => {
    if (guardando) return;
    if (!diaValido(diaCorte) || !diaValido(diaPago)) {
      setError("Escribe un día del 1 al 31.");
      return;
    }
    setError("");
    setGuardando(true);
    const ok = await onGuardar(tarjeta.id, { diaCorte, diaPago });
    setGuardando(false);
    if (ok) onClose();
  };

  return (
    <Sheet titulo="Ajustes de la tarjeta" sub={[tarjeta.banco, tarjeta.nombre].filter(Boolean).join(" · ")} testid="tarjeta-ajustes" onClose={onClose}>
      <div className="sheet-dos">
        <div>
          <label className="sheet-label" htmlFor="tarjeta-dia-corte">Día de corte</label>
          <div className="sheet-campo">
            <input id="tarjeta-dia-corte" inputMode="numeric" placeholder="1 a 31" data-testid="tarjeta-detalle-dia-corte-input" value={diaCorte} onChange={(e) => setDiaCorte(soloNumeros(e))} />
          </div>
        </div>
        <div>
          <label className="sheet-label" htmlFor="tarjeta-dia-pago">Día de pago</label>
          <div className="sheet-campo">
            <input id="tarjeta-dia-pago" inputMode="numeric" placeholder="1 a 31" data-testid="tarjeta-detalle-dia-pago-input" value={diaPago} onChange={(e) => setDiaPago(soloNumeros(e))} />
          </div>
        </div>
      </div>
      {error && <p className="sheet-error" role="alert">{error}</p>}
      <button type="button" className="sheet-btn" data-testid="tarjeta-detalle-guardar-button" disabled={guardando} onClick={guardar}>Guardar fechas</button>
      {onEliminar && (
        <BotonEliminar
          texto="Eliminar tarjeta"
          testid="tarjeta-eliminar"
          aviso={`Se borra "${etiquetaTarjeta(tarjeta)}" con su deuda de ${fmt(tarjeta.saldo_usado)} y sus compras a meses. Los movimientos se quedan en Historial.`}
          onEliminar={() => onEliminar(tarjeta.id)}
        />
      )}
    </Sheet>
  );
}
