import { fmt, fmtFechaCorta } from "../../shared/format";
import Sheet from "../../shared/Sheet";
import BotonEliminar from "../../shared/BotonEliminar";
import { etiquetaTarjeta } from "../estados/estadosDeCuenta";

export default function SuscripcionDetalleSheet({ suscripcion: s, tarjetas, onPagar, onEliminar, onClose }) {
  const tarjeta = s.target_tipo === "tarjeta" && tarjetas.find((t) => t.id === s.target_id);
  const datos = [
    ["Monto", `${fmt(s.monto)} ${s.frecuencia === "anual" ? "al año" : "al mes"}`],
    [s.pendiente_confirmar ? "Venció" : "Próximo cobro", fmtFechaCorta(s.fecha_referencia)],
    ["Se paga con", tarjeta ? etiquetaTarjeta(tarjeta, tarjetas) : s.target_nombre || "Sin asignar"],
    ["Categoría", s.categoria_nombre || "Sin categoría"],
  ];
  return (
    <Sheet titulo={s.nombre} sub={s.pendiente_confirmar ? "Pendiente de pago" : "Al corriente"} alerta={s.pendiente_confirmar} testid="suscripcion-detalle" onClose={onClose}>
      {datos.map(([nombre, valor]) => <div className="sheet-dato" key={nombre}><span>{nombre}</span><span>{valor}</span></div>)}
      <button type="button" className="sheet-btn" style={{ marginTop: 12 }} data-testid="suscripcion-pagar-button" onClick={() => onPagar(s)}>{s.pendiente_confirmar ? "Pagar" : "Pagar por adelantado"}</button>
      <BotonEliminar texto="Eliminar suscripción" testid="suscripcion-eliminar" aviso={`Se borra "${s.nombre}" y ya no te avisaremos de sus cobros. Los pagos que ya registraste se quedan en Historial.`} onEliminar={() => onEliminar(s.id)} />
    </Sheet>
  );
}
