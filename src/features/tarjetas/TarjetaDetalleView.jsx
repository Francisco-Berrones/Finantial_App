import { useEffect, useState } from "react";
import { ArrowLeft, Plus, SlidersHorizontal } from "lucide-react";
import { fmt, fmtDiaCorto } from "../../shared/format";
import { diasHasta, formatDiasFaltantes } from "../../shared/dateUtils";
import { estiloTarjeta } from "../../shared/bancoColores";
import { ACCIONES } from "../../shared/constants";
import { estadosDeTarjeta, etiquetaTarjeta } from "../estados/estadosDeCuenta";
import { useMsiDetalle } from "./useMsiDetalle";
import NuevaCompraMsiModal from "./NuevaCompraMsiModal";
import TarjetaAjustesSheet from "./TarjetaAjustesSheet";
import TarjetaResumen, { ESTILO_RESUMEN } from "./TarjetaResumen";

const COMPRAS_VISIBLES = 4;
const MOVIMIENTOS_VISIBLES = 5;

function Dato({ label, valor, nota, testid }) {
  return (
    <div>
      <p className="td-dato-label">{label}</p>
      <p className="td-dato-valor mono" data-testid={testid}>{valor}</p>
      {nota && <p className="td-dato-label">{nota}</p>}
    </div>
  );
}

function ComprasAMeses({ compras, cargando, onAgregar }) {
  const [verTodas, setVerTodas] = useState(false);
  const alMes = compras.reduce((s, c) => s + (Number(c.mensualidad) || 0), 0);
  return (
    <>
      <div className="td-lista-head">
        <span>{compras.length > 0 && <>Pagas <strong className="mono">{fmt(alMes)}</strong> al mes</>}</span>
        <button type="button" className="td-link" data-testid="msi-add-link" onClick={onAgregar}><Plus size={16} /> Agregar</button>
      </div>
      {cargando && compras.length === 0 ? (
        <p className="td-vacio">Cargando...</p>
      ) : compras.length === 0 ? (
        <p className="td-vacio" data-testid="msi-empty-state">No tienes compras a meses activas en esta tarjeta.</p>
      ) : (
        <div className="td-lista">
          {(verTodas ? compras : compras.slice(0, COMPRAS_VISIBLES)).map((c) => (
            <div className="td-fila" key={c.id} data-testid={`msi-row-${c.id}`}>
              <div className="td-fila-texto">
                <span className="td-fila-nombre">{c.descripcion || "Compra a meses"}</span>
                <span className="td-fila-sub">{c.meses_transcurridos} de {c.meses_total} · Restan {fmt(c.saldo_pendiente)}</span>
                <span className="td-barra"><span style={{ width: `${c.meses_total > 0 ? Math.min(100, (c.meses_transcurridos / c.meses_total) * 100) : 0}%` }} /></span>
              </div>
              <span className="td-fila-monto mono">{fmt(c.mensualidad)}</span>
            </div>
          ))}
          {!verTodas && compras.length > COMPRAS_VISIBLES && (
            <button type="button" className="td-mas" data-testid="msi-ver-todas" onClick={() => setVerTodas(true)}>Ver las {compras.length} compras</button>
          )}
        </div>
      )}
    </>
  );
}

function Movimientos({ movimientos, onVerHistorial }) {
  return (
    <>
      <div className="td-lista-head">
        <span>Los más recientes</span>
        {onVerHistorial && <button type="button" className="td-link" data-testid="tarjeta-detalle-ver-historial" onClick={onVerHistorial}>Ver historial</button>}
      </div>
      {movimientos.length === 0 ? (
        <p className="td-vacio" data-testid="tarjeta-detalle-mov-empty">Todavía no hay movimientos en esta tarjeta.</p>
      ) : (
        <div className="td-lista">
          {movimientos.map((m) => {
            const esPago = m.tipo_accion === "pago_tarjeta";
            return (
              <div className="td-fila" key={m.id} data-testid={`tarjeta-detalle-mov-${m.id}`}>
                <div className="td-fila-texto">
                  <span className="td-fila-nombre">{m.nota?.trim() || ACCIONES[m.tipo_accion]?.label}</span>
                  <span className="td-fila-sub">{[fmtDiaCorto(m.fecha), esPago ? m.nota?.trim() && "Pago" : m.categoria?.nombre].filter(Boolean).join(" · ")}</span>
                </div>
                <span className={`td-fila-monto mono ${esPago ? "pago" : ""}`}>{fmt(m.monto)}</span>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function TarjetaDetalleView({ tarjeta, tarjetas = [], comprasMsi = [], categorias = [], movimientos = [], crearCategoria, onBack, onGuardarCortePago, onRegistrada, onVerHistorial, onPagar, onEliminar }) {
  const { compras, cargando, fetchMsi, registrarCompra } = useMsiDetalle(tarjeta?.id);
  const [tab, setTab] = useState(null);
  const [ajustando, setAjustando] = useState(false);
  const [showAddMsi, setShowAddMsi] = useState(false);

  useEffect(() => { fetchMsi(); }, [fetchMsi]);

  if (!tarjeta) return null;

  const estado = estadosDeTarjeta(tarjeta, comprasMsi, movimientos)[0] || null;
  const { fondo, texto } = estiloTarjeta(tarjeta);
  const faltanFechas = !tarjeta.dia_corte || !tarjeta.dia_pago;
  // Sin compras a meses, lo útil al abrir son los movimientos.
  const tabActiva = tab || (cargando || compras.length > 0 ? "meses" : "movimientos");

  const movimientosTarjeta = movimientos
    .filter((m) => m.target_id === tarjeta.id)
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
    .slice(0, MOVIMIENTOS_VISIBLES);

  const handleAddMsi = async ({ descripcion, monto, meses, categoriaId }) => {
    const ok = await registrarCompra({
      tarjetaId: tarjeta.id,
      monto,
      meses,
      descripcion,
      categoriaId,
    });
    if (ok) {
      await fetchMsi();
      await onRegistrada?.();
    }
    return ok;
  };

  return (
    <div className="td-root">
      <style>{`
        ${ESTILO_RESUMEN}
        .td-root {
          --bg: #F7F9FB; --surface: #FFFFFF; --surface-low: #F2F4F6; --surface-hi: #E6E8EA;
          --primary: #000000; --on-primary: #FFFFFF; --primary-container: #131B2E; --acento: #131B2E;
          --on-surface: #1A1C1E; --on-surface-variant: #44474E; --on-secondary-container: #57657B;
          --outline: #76777D; --outline-variant: #C6C6CD; --expense: #BA1A1A; --income: #1B5E20;
          min-height: 100vh; min-height: 100dvh; box-sizing: border-box; padding: 0 16px 32px;
          background: var(--bg); font-family: Inter, sans-serif; color: var(--on-surface);
        }
        .app-root[data-theme="dark"] .td-root {
          --bg: #101317; --surface: #1B1F23; --surface-low: #15181B; --surface-hi: #2A3036;
          --primary: #DAE2FD; --on-primary: #131B2E; --primary-container: #2A3550; --acento: #DAE2FD;
          --on-surface: #E2E2E6; --on-surface-variant: #C4C6D0; --secondary-container: #3A4A63; --on-secondary-container: #B8C6E0;
          --outline: #8D9199; --outline-variant: #43474E; --expense: #FFB4AB; --income: #6DDD8C;
        }
        .td-root button { font-family: inherit; cursor: pointer; }
        .td-header { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 8px; padding: 14px 0 10px; background: var(--bg); }
        .td-header h1 { flex: 1; min-width: 0; margin: 0; font-size: 22px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .td-redondo { width: 44px; height: 44px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border: none; border-radius: 9999px; background: var(--surface); color: var(--on-surface); }

        .td-datos { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 12px; margin: 16px 0; padding: 14px 16px; border-radius: 16px; background: var(--surface); }
        .td-dato-label { margin: 0; font-size: 13px; color: var(--on-surface-variant); }
        .td-dato-valor { margin: 0; font-size: 16px; font-weight: 700; padding: 2px 0; }
        .td-boton { width: 100%; min-height: 52px; margin-bottom: 16px; border: none; border-radius: 14px; background: var(--primary); color: var(--on-primary); font-size: 16px; font-weight: 600; }
        .td-boton.suave { background: var(--surface-hi); color: var(--on-surface); }

        .td-tabs { display: flex; padding: 4px; border-radius: 16px; background: var(--surface); }
        .td-tabs button { flex: 1; min-height: 44px; border: none; border-radius: 12px; background: none; color: var(--on-surface); font-size: 14px; font-weight: 600; }
        .td-tabs button.activo { background: var(--surface-hi); }
        .td-lista-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; padding: 4px 0 4px 4px; font-size: 14px; color: var(--on-surface-variant); }
        .td-lista-head strong { color: var(--on-surface); }
        .td-link { display: flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 4px; border: none; background: none; color: var(--on-surface); font-size: 14px; font-weight: 600; }
        .td-lista { padding: 2px 16px; border-radius: 16px; background: var(--surface); }
        .td-fila { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 0; }
        .td-fila + .td-fila, .td-mas { border-top: 1px solid var(--surface-hi); }
        .td-fila-texto { flex: 1; min-width: 0; }
        .td-fila-nombre { display: block; font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .td-fila-sub { display: block; margin-top: 2px; font-size: 13px; color: var(--on-surface-variant); }
        .td-fila-monto { flex-shrink: 0; font-size: 15px; font-weight: 600; }
        .td-fila-monto.pago { color: var(--income); }
        .td-barra { display: block; height: 4px; margin-top: 8px; border-radius: 9999px; background: var(--surface-hi); overflow: hidden; }
        .td-barra > span { display: block; height: 100%; border-radius: 9999px; background: var(--acento); }
        .td-mas { width: 100%; min-height: 48px; border-width: 1px 0 0; background: none; color: var(--on-surface); font-size: 14px; font-weight: 600; }
        .td-vacio { margin: 0; padding: 12px 4px; font-size: 14px; line-height: 1.5; color: var(--on-surface-variant); }
      `}</style>

      <div className="td-header">
        <button type="button" className="td-redondo" aria-label="Volver" data-testid="tarjeta-detalle-back-button" onClick={onBack}><ArrowLeft size={20} /></button>
        <h1>{etiquetaTarjeta(tarjeta, tarjetas)}</h1>
        <button type="button" className="td-redondo" aria-label="Ajustes de la tarjeta" data-testid="tarjeta-detalle-editar-button" onClick={() => setAjustando(true)}><SlidersHorizontal size={18} /></button>
      </div>

      <div className="tc-tarjeta" data-testid="tarjeta-detalle-resumen" style={{ background: fondo, color: texto }}>
        <TarjetaResumen tarjeta={tarjeta} estado={estado} conLimite />
      </div>

      <div className="td-datos">
        <Dato label="Debes en total" valor={fmt(tarjeta.saldo_usado)} testid="tarjeta-detalle-saldo-actual" />
        <Dato label="Corte" valor={tarjeta.dia_corte ? `Día ${tarjeta.dia_corte}` : "—"} nota={tarjeta.dia_corte && formatDiasFaltantes(diasHasta(tarjeta.dia_corte))} testid="tarjeta-detalle-corte" />
        <Dato label="Pago" valor={tarjeta.dia_pago ? `Día ${tarjeta.dia_pago}` : "—"} nota={tarjeta.dia_pago && formatDiasFaltantes(diasHasta(tarjeta.dia_pago))} testid="tarjeta-detalle-pago" />
      </div>

      {onPagar && Number(tarjeta.saldo_usado) > 0 && (
        <button type="button" className="td-boton" data-testid="tarjeta-detalle-pagar-button" onClick={() => onPagar(tarjeta.id)}>Registrar pago</button>
      )}
      {faltanFechas && (
        <button type="button" className="td-boton suave" data-testid="tarjeta-detalle-agregar-fechas" onClick={() => setAjustando(true)}>Agregar días de corte y pago</button>
      )}

      <div className="td-tabs" role="tablist" aria-label="Detalle de la tarjeta">
        <button type="button" role="tab" aria-selected={tabActiva === "meses"} className={tabActiva === "meses" ? "activo" : ""} data-testid="tarjeta-tab-meses" onClick={() => setTab("meses")}>A meses{compras.length > 0 && ` (${compras.length})`}</button>
        <button type="button" role="tab" aria-selected={tabActiva === "movimientos"} className={tabActiva === "movimientos" ? "activo" : ""} data-testid="tarjeta-tab-movimientos" onClick={() => setTab("movimientos")}>Movimientos</button>
      </div>

      {tabActiva === "meses" ? (
        <ComprasAMeses compras={compras} cargando={cargando} onAgregar={() => setShowAddMsi(true)} />
      ) : (
        <Movimientos movimientos={movimientosTarjeta} onVerHistorial={onVerHistorial} />
      )}

      {showAddMsi && (
        <NuevaCompraMsiModal
          categorias={categorias}
          crearCategoria={crearCategoria}
          onGuardar={handleAddMsi}
          onClose={() => setShowAddMsi(false)}
        />
      )}
      {ajustando && (
        <TarjetaAjustesSheet tarjeta={tarjeta} onGuardar={onGuardarCortePago} onEliminar={onEliminar} onClose={() => setAjustando(false)} />
      )}
    </div>
  );
}
