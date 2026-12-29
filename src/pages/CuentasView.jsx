import { useState } from "react";
import { Plus } from "lucide-react";
import AhorroPanel from "../features/cuentas/AhorroPanel";
import MetasPanel from "../features/cuentas/MetasPanel";
import CuentaDetalleSheet from "../features/cuentas/CuentaDetalleSheet";
import CreditoPanel from "../features/tarjetas/CreditoPanel";
import NuevaTarjetaModal from "../features/tarjetas/NuevaTarjetaModal";
import PagosPanel from "../features/recordatorios/PagosPanel";
import SuscripcionDetalleSheet from "../features/suscripciones/SuscripcionDetalleSheet";

const TABS = [
  { id: "ahorro", nombre: "Ahorro", agregar: "Cuenta" },
  { id: "credito", nombre: "Crédito", agregar: "Tarjeta" },
  { id: "metas", nombre: "Metas", agregar: "Meta" },
  { id: "pagos", nombre: "Pagos", agregar: "Suscripción" },
];

export default function CuentasView({
  tab, onTab, cuentas, tarjetas, movimientos, comprasMsi, suscripciones, recordatorios, session,
  addTarjeta, deleteCuenta, updateMeta, deleteSuscripcion, onChange,
  onVerTarjeta, onPagar, onTransferir, onNuevaCuenta, onNuevaMeta, onNuevaSuscripcion,
}) {
  const [cuentaId, setCuentaId] = useState(null);
  const [suscripcionId, setSuscripcionId] = useState(null);
  const [nuevaTarjeta, setNuevaTarjeta] = useState(false);

  const actual = TABS.find((t) => t.id === tab) || TABS[0];
  const cuenta = cuentas.find((c) => c.id === cuentaId);
  const suscripcion = suscripciones.find((s) => s.id === suscripcionId);

  const agregar = { ahorro: onNuevaCuenta, credito: () => setNuevaTarjeta(true), metas: onNuevaMeta, pagos: onNuevaSuscripcion }[actual.id];

  const alTerminar = (accion, cerrar) => async (...args) => {
    const ok = await accion(...args);
    if (ok) {
      await onChange();
      cerrar?.();
    }
    return ok;
  };

  return (
    <div className="cv-root">
      <style>{`
        .cv-root {
          --surface: #FFFFFF; --surface-low: #F2F4F6; --surface-hi: #E6E8EA; --primary: #000000; --on-primary: #FFFFFF;
          --secondary-container: #D5E3FD; --on-secondary-container: #57657B; --on-surface: #1A1C1E; --on-surface-variant: #44474E;
          --outline-variant: #C6C6CD; --expense: #BA1A1A; --income: #1B5E20;
          font-family: Inter, sans-serif; color: var(--on-surface); padding: 0 16px 16px;
        }
        .app-root[data-theme="dark"] .cv-root {
          --surface: #1B1F23; --surface-low: #15181B; --surface-hi: #2C3238; --primary: #DAE2FD; --on-primary: #131B2E;
          --secondary-container: #3A4A63; --on-secondary-container: #B8C6E0; --on-surface: #E2E2E6; --on-surface-variant: #C4C6D0;
          --outline-variant: #43474E; --expense: #FFB4AB; --income: #6DDD8C;
        }
        .cv-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 0; }
        .cv-head h2 { margin: 0; font-size: 22px; font-weight: 700; }
        .cv-agregar { display: flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 16px; border: none; border-radius: 9999px; background: var(--primary); color: var(--on-primary); font-family: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
        .cv-tabs-fijo { position: sticky; top: 0; z-index: 10; margin: 0 -16px 20px; padding: 8px 16px; background: var(--bg); }
        .cv-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 4px; border-radius: 14px; background: var(--surface-hi); }
        .cv-tab { min-width: 0; min-height: 44px; padding: 0 4px; border: none; border-radius: 11px; background: none; color: var(--on-surface-variant); font-family: inherit; font-size: 14px; font-weight: 500; cursor: pointer; }
        .cv-tab[aria-selected="true"] { background: var(--surface); color: var(--on-surface); font-weight: 700; box-shadow: 0 1px 4px rgba(13,28,47,0.14); }
        .app-root[data-theme="dark"] .cv-tab[aria-selected="true"] { background: var(--primary); color: var(--on-primary); }
        .cv-total-label { margin: 0; font-size: 13px; font-weight: 500; color: var(--on-surface-variant); }
        .cv-total { margin: 2px 0 16px; font-size: 32px; font-weight: 700; letter-spacing: -0.02em; }
        .cv-lista { background: var(--surface); border-radius: 16px; padding: 0 16px; box-shadow: 0 2px 8px rgba(13,28,47,0.04); }
        .cv-fila { width: 100%; min-height: 68px; display: flex; align-items: center; gap: 12px; padding: 10px 0; border: none; background: none; color: var(--on-surface); font-family: inherit; font-size: 15px; text-align: left; cursor: pointer; }
        .cv-fila + .cv-fila { border-top: 1px solid var(--surface-hi); }
        .cv-icono { width: 38px; height: 38px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 9999px; background: var(--secondary-container); color: var(--on-secondary-container); }
        .cv-plastico { width: 38px; height: 26px; flex-shrink: 0; border-radius: 6px; box-shadow: inset 0 0 0 1px rgba(255,255,255,0.18); }
        .cv-texto { flex: 1; min-width: 0; }
        .cv-nombre { font-weight: 600; overflow-wrap: anywhere; }
        .cv-sub { display: block; margin-top: 2px; font-size: 13px; font-weight: 400; color: var(--on-surface-variant); }
        .cv-sub.alerta { color: var(--expense); font-weight: 600; }
        .cv-derecha { flex-shrink: 0; text-align: right; }
        .cv-flecha { flex-shrink: 0; margin-left: -4px; color: var(--on-surface-variant); }
        .cv-seccion { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin: 24px 0 10px; font-size: 14px; color: var(--on-surface-variant); }
        .cv-seccion h3 { margin: 0; font-size: 18px; font-weight: 600; color: var(--on-surface); }
        .cv-vacio { margin: 0; padding: 20px; border: 1.5px dashed var(--outline-variant); border-radius: 16px; font-size: 14px; line-height: 1.5; text-align: center; color: var(--on-surface-variant); }
      `}</style>

      <div className="cv-head">
        <h2>Mis cuentas</h2>
        <button type="button" className="cv-agregar" data-testid="cuentas-agregar-button" aria-label={`Agregar ${actual.agregar.toLowerCase()}`} onClick={agregar}><Plus size={16} /> {actual.agregar}</button>
      </div>

      <div className="cv-tabs-fijo">
        <div className="cv-tabs" role="tablist" aria-label="Secciones de Mis cuentas">
          {TABS.map((t) => (
            <button type="button" role="tab" key={t.id} className="cv-tab" aria-selected={t.id === actual.id} data-testid={`cuentas-tab-${t.id}`} onClick={() => onTab(t.id)}>{t.nombre}</button>
          ))}
        </div>
      </div>

      <div role="tabpanel" aria-label={actual.nombre}>
        {actual.id === "ahorro" && <AhorroPanel cuentas={cuentas} onAbrir={setCuentaId} onVerMetas={() => onTab("metas")} />}
        {actual.id === "credito" && <CreditoPanel tarjetas={tarjetas} comprasMsi={comprasMsi} movimientos={movimientos} onAbrir={onVerTarjeta} />}
        {actual.id === "metas" && <MetasPanel cuentas={cuentas} onAbrir={setCuentaId} />}
        {actual.id === "pagos" && <PagosPanel recordatorios={recordatorios} suscripciones={suscripciones} tarjetas={tarjetas} onPagar={onPagar} onAbrirSuscripcion={setSuscripcionId} />}
      </div>

      {cuenta && (
        <CuentaDetalleSheet
          key={cuenta.id}
          cuenta={cuenta}
          movimientos={movimientos}
          suscripciones={suscripciones}
          onTransferir={cuentas.length > 1 ? (datos) => { setCuentaId(null); onTransferir(datos); } : undefined}
          onGuardarMeta={alTerminar(updateMeta)}
          onEliminar={alTerminar(deleteCuenta, () => setCuentaId(null))}
          onClose={() => setCuentaId(null)}
        />
      )}
      {suscripcion && (
        <SuscripcionDetalleSheet
          suscripcion={suscripcion}
          tarjetas={tarjetas}
          onPagar={(s) => { setSuscripcionId(null); onPagar({ tipo: "suscripcion", id: s.id }); }}
          onEliminar={alTerminar(deleteSuscripcion, () => setSuscripcionId(null))}
          onClose={() => setSuscripcionId(null)}
        />
      )}
      {nuevaTarjeta && <NuevaTarjetaModal onGuardar={alTerminar((datos) => addTarjeta({ ...datos, userId: session.user.id }))} onClose={() => setNuevaTarjeta(false)} />}
    </div>
  );
}
