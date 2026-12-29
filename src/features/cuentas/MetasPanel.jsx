import { fmt } from "../../shared/format";
import { avanceMeta, esMeta } from "./metas";

export default function MetasPanel({ cuentas, onAbrir }) {
  const metas = cuentas.filter(esMeta);
  if (metas.length === 0) {
    return <p className="cv-vacio">Una meta es una cuenta de ahorro con un monto objetivo. Crea una, o abre una cuenta que ya tengas y conviértela en meta.</p>;
  }
  return (
    <div className="cv-metas">
      <style>{`
        .cv-metas { display: flex; flex-direction: column; gap: 12px; }
        .cv-meta { width: 100%; background: var(--surface); border: none; border-radius: 16px; padding: 16px; box-shadow: 0 2px 8px rgba(13,28,47,0.04); color: var(--on-surface); font-family: Inter, sans-serif; text-align: left; cursor: pointer; }
        .cv-meta > span { display: block; }
        .cv-meta > .cv-meta-top { display: flex; justify-content: space-between; gap: 12px; font-size: 16px; font-weight: 600; }
        .cv-meta-monto { margin-top: 4px; font-size: 14px; color: var(--on-surface-variant); }
        .cv-meta-monto strong { font-size: 18px; color: var(--on-surface); }
        .cv-meta-barra { height: 8px; margin: 12px 0 10px; border-radius: 9999px; background: var(--surface-hi); overflow: hidden; }
        .cv-meta-barra > span { display: block; height: 100%; border-radius: 9999px; background: var(--income); }
      `}</style>
      {metas.map((c) => {
        const { porcentaje, texto } = avanceMeta(c);
        return (
          <button type="button" className="cv-meta" key={c.id} data-testid={`meta-row-${c.id}`} onClick={() => onAbrir(c.id)}>
            <span className="cv-meta-top"><span className="cv-nombre">{c.nombre}</span><span>{porcentaje}%</span></span>
            <span className="cv-meta-monto"><strong className="mono">{fmt(c.saldo)}</strong> de {fmt(c.meta_monto)}</span>
            <span className="cv-meta-barra"><span style={{ width: `${porcentaje}%` }} /></span>
            <span className="cv-sub">{texto}</span>
          </button>
        );
      })}
    </div>
  );
}
