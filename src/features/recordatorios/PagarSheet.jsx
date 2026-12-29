import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { fmt, fmtFechaCorta } from "../../shared/format";
import Sheet from "../../shared/Sheet";
import { estadosDeTarjeta, etiquetaTarjeta } from "../estados/estadosDeCuenta";

const EFECTIVO = "efectivo";
const centavos = (n) => Math.round((Number(n) || 0) * 100);

// La cuenta del último pago a esta tarjeta, si todavía existe.
function cuentaDelUltimoPago(tarjeta, movimientos, cuentas) {
  const ultimo = movimientos
    .filter((m) => m.tipo_accion === "pago_tarjeta" && m.target_id === tarjeta.id)
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))[0];
  return cuentas.some((c) => c.id === ultimo?.origen_cuenta_id) ? ultimo.origen_cuenta_id : "";
}

// Confirma un pago sin salir de Inicio. Recibe `tarjeta` o `suscripcion`.
export default function PagarSheet({ tarjeta, suscripcion, cuentas, tarjetas, movimientos = [], comprasMsi = [], commitPagoTarjeta, confirmarCobro, onPagado, onClose }) {
  const pendiente = tarjeta ? Number(tarjeta.saldo_a_pagar) || 0 : Number(suscripcion.monto) || 0;
  const conTarjeta = !tarjeta && suscripcion.target_tipo === "tarjeta";
  const origenes = conTarjeta ? tarjetas : cuentas;

  const [monto, setMonto] = useState(pendiente > 0 ? pendiente.toFixed(2) : "");
  const [origenId, setOrigenId] = useState(() => {
    if (tarjeta) return cuentaDelUltimoPago(tarjeta, movimientos, cuentas);
    return origenes.some((o) => o.id === suscripcion.target_id) ? suscripcion.target_id : "";
  });
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const enCurso = useRef(false);

  const nombre = tarjeta ? etiquetaTarjeta(tarjeta, tarjetas) : suscripcion.nombre;
  const { estado, fecha_referencia: fecha } = tarjeta || suscripcion;

  const validar = () => {
    if (centavos(monto) <= 0) return "Escribe cuánto vas a pagar.";
    if (!origenId) return conTarjeta ? "Elige con qué tarjeta se paga." : "Elige de dónde sale el dinero.";
    const cuenta = !conTarjeta && cuentas.find((c) => c.id === origenId);
    if (cuenta && centavos(monto) > centavos(cuenta.saldo)) {
      return `No alcanza en ${cuenta.nombre}. Disponible: ${fmt(Math.max(0, Number(cuenta.saldo) || 0))}`;
    }
    return "";
  };

  // Al liquidar el corte también se abonan sus mensualidades. En un pago
  // parcial no hay forma de saber a qué compra corresponde, así que no se asigna.
  const mensualidadesPagadas = () => {
    const corte = estadosDeTarjeta(tarjeta, comprasMsi, movimientos).find((e) => e.tipo === "cerrado");
    if (!corte || centavos(monto) < centavos(corte.total)) return [];
    const suma = corte.mensualidades.reduce((s, m) => s + centavos(m.monto), 0);
    return suma <= centavos(monto) ? corte.mensualidades.map((m) => ({ compra_id: m.id, monto: m.monto })) : [];
  };

  const confirmar = async () => {
    if (enCurso.current) return;
    const problema = validar();
    setError(problema);
    if (problema) return;
    enCurso.current = true;
    setGuardando(true);
    try {
      const ok = tarjeta
        ? await commitPagoTarjeta({
            tarjetaId: tarjeta.id,
            monto,
            origenCuentaId: origenId === EFECTIVO ? null : origenId,
            asignaciones: mensualidadesPagadas(),
            nota: "",
          })
        : await confirmarCobro(suscripcion.id, { targetId: origenId });
      if (!ok) return;
      await onPagado();
      onClose();
    } finally {
      enCurso.current = false;
      setGuardando(false);
    }
  };

  const cerrar = () => { if (!enCurso.current) onClose(); };

  const vencido = estado === "atrasado";
  const vence = pendiente > 0 && fecha ? `${vencido ? "Venció" : "Vence"} el ${fmtFechaCorta(fecha)}` : null;

  return (
    <Sheet titulo={`Pagar ${nombre}`} sub={vence} alerta={vencido} testid="pagar-sheet" onClose={cerrar}>
      <label className="sheet-label" htmlFor="pagar-monto">Monto</label>
      <div className="sheet-campo monto">
        <span className="signo">$</span>
        <input id="pagar-monto" className="mono" inputMode="decimal" placeholder="0.00" data-testid="pagar-monto-input" value={monto} readOnly={!tarjeta} onChange={(e) => setMonto(e.target.value.replace(/[^0-9.]/g, ""))} />
      </div>

      <label className="sheet-label" htmlFor="pagar-origen">{conTarjeta ? "¿Con qué tarjeta se paga?" : "¿De dónde sale el dinero?"}</label>
      <div className="sheet-campo">
        <select id="pagar-origen" data-testid="pagar-origen-select" value={origenId} onChange={(e) => { setOrigenId(e.target.value); setError(""); }}>
          <option value="" disabled>{conTarjeta ? "Elige una tarjeta" : "Elige una cuenta"}</option>
          {origenes.map((o) => (
            <option key={o.id} value={o.id}>{conTarjeta ? etiquetaTarjeta(o, tarjetas) : `${o.nombre} · ${fmt(o.saldo)}`}</option>
          ))}
          {tarjeta && <option value={EFECTIVO}>Efectivo / fuera del sistema</option>}
        </select>
        <ChevronDown size={18} />
      </div>

      {error && <p className="sheet-error" role="alert">{error}</p>}

      <button type="button" className="sheet-btn" data-testid="pagar-confirmar-button" disabled={guardando} onClick={confirmar}>{guardando ? "Registrando…" : "Confirmar pago"}</button>
      <button type="button" className="sheet-btn texto" data-testid="pagar-cancelar-button" disabled={guardando} onClick={cerrar}>Cancelar</button>
    </Sheet>
  );
}
