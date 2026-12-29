import { useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { fmt, fmtDiaCorto } from "../../shared/format";
import { etiquetaTarjeta } from "../estados/estadosDeCuenta";
import CompraSheet from "./CompraSheet";
import { faltaEnCompra, nombreCompra } from "./compras";

function Fila({ compra, tarjetas, onAbrir, onConfirmar }) {
  const [guardando, setGuardando] = useState(false);
  const enCurso = useRef(false);
  const tarjeta = tarjetas.find((t) => t.id === compra.tarjeta_id);
  const falta = faltaEnCompra(compra, tarjeta);
  const nombre = nombreCompra(compra);

  const registrar = async () => {
    if (enCurso.current) return;
    enCurso.current = true;
    setGuardando(true);
    try {
      await onConfirmar(compra.id, { tarjetaId: tarjeta.id, monto: Number(compra.monto), nota: compra.comercio || "", meses: compra.meses || 1 });
    } finally {
      enCurso.current = false;
      setGuardando(false);
    }
  };

  return (
    <div className="pc-fila" data-testid={`por-confirmar-${compra.id}`}>
      <button type="button" className="pc-info" aria-label={`Revisar ${nombre}`} data-testid={`por-confirmar-abrir-${compra.id}`} onClick={onAbrir}>
        <span className="pc-nombre"><span>{nombre}</span><ChevronRight size={16} /></span>
        <span className="pc-sub">
          {Number(compra.monto) > 0 && <span className="mono">{fmt(compra.monto)}{compra.meses > 1 && ` a ${compra.meses} meses`}</span>}
          {falta ? <span className="pc-falta">{falta}</span> : <span>{etiquetaTarjeta(tarjeta, tarjetas)} · {fmtDiaCorto(compra.recibida)}</span>}
        </span>
      </button>
      {falta ? (
        <button type="button" className="pc-boton" aria-label={`Completar ${nombre}`} data-testid={`por-confirmar-completar-${compra.id}`} onClick={onAbrir}>Completar</button>
      ) : (
        <button type="button" className="pc-boton pc-principal" aria-label={`Registrar ${nombre}`} data-testid={`por-confirmar-registrar-${compra.id}`} disabled={guardando} onClick={registrar}>Registrar</button>
      )}
    </div>
  );
}

export default function PorConfirmarCard({ compras, tarjetas, onConfirmar, onDescartar }) {
  const [abiertaId, setAbiertaId] = useState(null);
  const abierta = compras.find((c) => c.id === abiertaId);

  if (compras.length === 0) return null;
  return (
    <section>
      <style>{`
        .pc-card { background: var(--surface); border-radius: 12px; padding: 2px 16px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(13,28,47,0.04); }
        .pc-fila { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 72px; }
        .pc-fila + .pc-fila { border-top: 1px solid var(--surface-hi); }
        .pc-info { flex: 1; min-width: 0; min-height: 72px; padding: 10px 0; border: none; background: none; color: var(--on-surface); font-family: inherit; text-align: left; cursor: pointer; }
        .pc-nombre { display: flex; align-items: center; gap: 4px; font-size: 15px; font-weight: 600; }
        .pc-nombre span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .pc-nombre svg { flex-shrink: 0; color: var(--on-surface-variant); }
        .pc-sub { display: flex; flex-wrap: wrap; gap: 2px 10px; margin-top: 2px; font-size: 14px; color: var(--on-surface-variant); }
        .pc-falta { color: var(--expense); font-weight: 600; }
        .pc-boton { flex-shrink: 0; min-height: 44px; padding: 0 16px; border: 1px solid var(--outline-variant); border-radius: 9999px; background: none; color: var(--on-surface); font-family: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
        .pc-principal { border-color: var(--primary); background: var(--primary); color: var(--on-primary); }
        .pc-boton:disabled { opacity: 0.5; cursor: default; }
      `}</style>
      <div className="inicio-section-head"><h2 className="inicio-section-titulo">Compras por confirmar</h2></div>
      <div className="pc-card">
        {compras.map((c) => <Fila key={c.id} compra={c} tarjetas={tarjetas} onAbrir={() => setAbiertaId(c.id)} onConfirmar={onConfirmar} />)}
      </div>
      {abierta && <CompraSheet key={abierta.id} compra={abierta} tarjetas={tarjetas} onConfirmar={onConfirmar} onDescartar={onDescartar} onClose={() => setAbiertaId(null)} />}
    </section>
  );
}
