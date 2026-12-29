import { ChevronRight, PiggyBank, Target } from "lucide-react";
import { fmt } from "../../shared/format";
import { esMeta } from "./metas";

const suma = (cuentas) => cuentas.reduce((s, c) => s + (Number(c.saldo) || 0), 0);

export default function AhorroPanel({ cuentas, onAbrir, onVerMetas }) {
  const metas = cuentas.filter(esMeta);
  const ahorro = cuentas.filter((c) => !esMeta(c));

  return (
    <>
      <p className="cv-total-label">Tienes</p>
      <p className="cv-total mono">{fmt(suma(cuentas))}</p>
      {cuentas.length === 0 ? (
        <p className="cv-vacio">Agrega tu primera cuenta: débito, efectivo o ahorro.</p>
      ) : (
        <div className="cv-lista">
          {ahorro.map((c) => (
            <button type="button" className="cv-fila" key={c.id} data-testid={`cuenta-row-${c.id}`} onClick={() => onAbrir(c.id)}>
              <span className="cv-icono"><PiggyBank size={18} /></span>
              <span className="cv-texto"><span className="cv-nombre">{c.nombre}</span></span>
              <strong className="mono">{fmt(c.saldo)}</strong>
              <ChevronRight size={18} className="cv-flecha" />
            </button>
          ))}
          {metas.length > 0 && (
            <button type="button" className="cv-fila" data-testid="ahorro-en-metas" onClick={onVerMetas}>
              <span className="cv-icono"><Target size={18} /></span>
              <span className="cv-texto"><span className="cv-nombre">En metas</span><span className="cv-sub">{metas.length} {metas.length === 1 ? "meta" : "metas"}</span></span>
              <strong className="mono">{fmt(suma(metas))}</strong>
              <ChevronRight size={18} className="cv-flecha" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
