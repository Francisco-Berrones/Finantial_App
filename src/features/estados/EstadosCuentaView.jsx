import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { fmt, fmtDiaCorto } from "../../shared/format";
import { estadosDeTarjeta, etiquetaConAnio, etiquetaTarjeta, pagosPorMes, proximosPorMes, rangoDeMeses } from "./estadosDeCuenta";
import { MesActual, MesDeslizable, MesesBarras } from "./MesesNav";

const ESTATUS = { cerrado: "Falta pagarlo", abierto: "Periodo abierto", futuro: "Mensualidades comprometidas" };
const estatusDe = (e) => (e.atrasado ? "Atrasado" : ESTATUS[e.tipo]);
const MESES_MINIMOS = 6;

function Proximos({ tarjetas, proximos, mes, onMes, onAbrir }) {
  if (proximos.length === 0) return <p className="ec-vacio">No tienes pagos de tarjetas por venir.</p>;
  const meses = rangoDeMeses(proximos[0].mes, proximos[proximos.length - 1].mes, MESES_MINIMOS);
  const activo = meses.includes(mes) ? mes : meses[0];
  const actual = proximos.find((m) => m.mes === activo);
  const nav = { meses, activo, onMes };
  return (
    <>
      <MesesBarras {...nav} totales={new Map(proximos.map((m) => [m.mes, m.total]))} />
      <MesActual {...nav} total={actual?.total || 0} titulo={etiquetaConAnio(activo)} />
      <MesDeslizable {...nav}>
        {actual ? (
          <section className="ec-card" data-testid={`estados-mes-${activo}`}>
            {actual.filas.map(({ tarjeta, estado }) => (
              <button className="ec-fila ec-fila-btn" key={tarjeta.id} data-testid={`estados-fila-${activo}-${tarjeta.id}`} onClick={() => onAbrir(tarjeta.id, activo)}>
                <span>
                  <span className="ec-fila-nombre">{etiquetaTarjeta(tarjeta, tarjetas)} · {fmtDiaCorto(estado.limite)}</span>
                  <span className={`ec-estatus ${estado.atrasado ? "atrasado" : estado.tipo}`}>{estatusDe(estado)}</span>
                </span>
                <span className="mono">{fmt(estado.total)}</span>
              </button>
            ))}
          </section>
        ) : (
          <p className="ec-nota centrada">Todavía no hay nada comprometido para este mes.</p>
        )}
      </MesDeslizable>
    </>
  );
}

function Pasados({ pasados }) {
  const [mes, setMes] = useState(null);
  if (pasados.length === 0) return <p className="ec-vacio">Aquí verás lo que ya pagaste cada mes, cuando registres pagos a tus tarjetas.</p>;
  // `pasados` viene del más reciente al más viejo.
  const meses = rangoDeMeses(pasados[pasados.length - 1].mes, pasados[0].mes);
  const activo = meses.includes(mes) ? mes : pasados[0].mes;
  const actual = pasados.find((m) => m.mes === activo);
  const nav = { meses, activo, onMes: setMes };
  return (
    <>
      <MesesBarras {...nav} totales={new Map(pasados.map((m) => [m.mes, m.total]))} />
      <MesActual {...nav} total={actual?.total || 0} titulo={`Pagaste en ${etiquetaConAnio(activo).toLowerCase()}`} />
      <MesDeslizable {...nav}>
        {actual ? (
          <section className="ec-card" data-testid={`estados-pasado-${activo}`}>
            {actual.filas.map((f) => (
              <div className="ec-fila" key={f.id}><span className="ec-fila-nombre">{f.nombre}</span><span className="mono">{fmt(f.monto)}</span></div>
            ))}
          </section>
        ) : (
          <p className="ec-nota centrada">No registraste pagos a tarjetas este mes.</p>
        )}
      </MesDeslizable>
    </>
  );
}

function Todas({ tarjetas, proximos, pasados, sinFechas, mes, onMes, onAbrir }) {
  const [verPasados, setVerPasados] = useState(false);
  return (
    <>
      <div className="ec-tabs" role="tablist">
        <button role="tab" aria-selected={!verPasados} className={!verPasados ? "activo" : ""} data-testid="estados-proximos-tab" onClick={() => setVerPasados(false)}>Próximos</button>
        <button role="tab" aria-selected={verPasados} className={verPasados ? "activo" : ""} data-testid="estados-pasados-tab" onClick={() => setVerPasados(true)}>Pasados</button>
      </div>

      {verPasados ? (
        <Pasados pasados={pasados} />
      ) : (
        <>
          <Proximos tarjetas={tarjetas} proximos={proximos} mes={mes} onMes={onMes} onAbrir={onAbrir} />
          {sinFechas.length > 0 && (
            <p className="ec-vacio">Falta el día de corte y de pago de {sinFechas.map((t) => etiquetaTarjeta(t, tarjetas)).join(", ")}. Agrégalos en el detalle de la tarjeta.</p>
          )}
        </>
      )}
    </>
  );
}

function DeTarjeta({ tarjeta, estados, mes, onMes, onPagar, onVerTarjeta }) {
  if (estados.length === 0) {
    return (
      <div className="ec-vacio">
        <p>Agrega el día de corte y de pago de {etiquetaTarjeta(tarjeta)} para ver sus estados de cuenta.</p>
        <button className="ec-secundario" onClick={() => onVerTarjeta(tarjeta.id)}>Agregar fechas</button>
      </div>
    );
  }
  const meses = rangoDeMeses(estados[0].mes, estados[estados.length - 1].mes, MESES_MINIMOS);
  const mesActivo = meses.includes(mes) ? mes : estados[0].mes;
  const porMes = new Map(estados.map((e) => [e.mes, e]));
  const estado = porMes.get(mesActivo);
  const nav = { meses, activo: mesActivo, onMes };

  return (
    <>
      <MesesBarras {...nav} totales={new Map(estados.map((e) => [e.mes, e.total]))} />
      <MesActual
        {...nav}
        total={estado?.total || 0}
        titulo={estado && estado.tipo !== "futuro" ? `${etiquetaConAnio(mesActivo)} · ${estatusDe(estado)}` : etiquetaConAnio(mesActivo)}
        estatus={!estado ? "" : estado.atrasado ? "atrasado" : estado.tipo}
      />

      <MesDeslizable {...nav}>
        {!estado ? (
          <p className="ec-nota centrada">Todavía no hay nada comprometido para este mes.</p>
        ) : (
          <>
            <p className="ec-nota centrada">{estado.tipo === "cerrado" ? "Cerró" : "Corta"} el {fmtDiaCorto(estado.corte)} · Paga antes del {fmtDiaCorto(estado.limite)}</p>

            {estado.tipo !== "futuro" && estado.total > 0 && (
              <button className="ec-pagar" data-testid="estados-pagar-button" onClick={() => onPagar(tarjeta.id)}>Registrar pago</button>
            )}

            {estado.mensualidades.length > 0 && (
              <section className="ec-card">
                <div className="ec-card-head"><h3>Mensualidades</h3><strong className="mono" data-testid="estados-mensualidades">{fmt(estado.totalMensualidades)}</strong></div>
                {estado.mensualidades.map((m) => (
                  <div className="ec-mov" key={m.id}><span><span className="ec-fila-nombre">{m.descripcion}</span><span className="ec-mov-sub">{m.numero} de {m.meses}</span></span><span className="mono">{fmt(m.monto)}</span></div>
                ))}
              </section>
            )}

            {estado.tipo === "futuro" ? (
              <p className="ec-nota centrada">Las compras nuevas de ese periodo se irán sumando aquí.</p>
            ) : (
              <section className="ec-card">
                <div className="ec-card-head"><h3>Compras</h3><strong className="mono" data-testid="estados-compras">{fmt(estado.totalCompras)}</strong></div>
                {estado.compras.map((c) => (
                  <div className="ec-mov" key={c.id}><span><span className="ec-fila-nombre">{c.nota || c.categoria?.nombre || "Compra"}</span><span className="ec-mov-sub">{fmtDiaCorto(c.fecha)}</span></span><span className="mono">{fmt(c.monto)}</span></div>
                ))}
                {estado.compras.length === 0 && estado.sinDetalle === 0 && <p className="ec-mov-sub">Sin compras en este periodo.</p>}
                {estado.sinDetalle > 0 && (
                  <div className="ec-mov" data-testid="estados-sin-detalle"><span className="ec-mov-sub">Saldo sin movimientos registrados</span><span className="mono">{fmt(estado.sinDetalle)}</span></div>
                )}
              </section>
            )}
          </>
        )}
      </MesDeslizable>
      <button className="ec-secundario" data-testid="estados-ver-tarjeta-button" onClick={() => onVerTarjeta(tarjeta.id)}>Ver tarjeta y límite</button>
    </>
  );
}

export default function EstadosCuentaView({ tarjetas, comprasMsi, movimientos, seleccion, onSeleccion, onPagar, onVerTarjeta, onBack }) {
  const porTarjeta = useMemo(
    () => tarjetas.map((tarjeta) => ({ tarjeta, estados: estadosDeTarjeta(tarjeta, comprasMsi, movimientos) })),
    [tarjetas, comprasMsi, movimientos]
  );
  const activa = porTarjeta.find((p) => p.tarjeta.id === seleccion?.tarjetaId);

  return (
    <div className="ec-root">
      <style>{`
        .ec-root {
          --bg: #F7F9FB; --surface: #FFFFFF; --surface-hi: #E6E8EA; --primary: #131B2E; --on-primary: #FFFFFF; --barra: #B9C3D9;
          --on-surface: #1A1C1E; --on-surface-variant: #44474E; --outline-variant: #C6C6CD;
          --abierto: #1B6B4A; --cerrado: #9A4A12; --expense: #BA1A1A;
          min-height: 100vh; min-height: 100dvh; background: var(--bg); color: var(--on-surface); font-family: Inter, sans-serif; padding: 0 16px 40px;
        }
        .app-root[data-theme="dark"] .ec-root {
          --bg: #101317; --surface: #1B1F23; --surface-hi: #2A3036; --primary: #DAE2FD; --on-primary: #131B2E; --barra: #4A5470;
          --on-surface: #E2E2E6; --on-surface-variant: #C4C6D0; --outline-variant: #43474E;
          --abierto: #7FC7A2; --cerrado: #F2B48C; --expense: #FFB4AB;
        }
        .ec-root button { font-family: inherit; color: inherit; cursor: pointer; }
        .ec-header { position: sticky; top: 0; z-index: 10; background: var(--bg); display: flex; align-items: center; gap: 8px; padding: 14px 0 10px; }
        .ec-header h1 { font-size: 22px; font-weight: 700; margin: 0; }
        .ec-back { width: 44px; height: 44px; border-radius: 9999px; background: var(--surface); border: none; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .ec-chips { display: flex; gap: 8px; overflow-x: auto; margin: 0 -16px 16px; padding: 2px 16px; scrollbar-width: none; }
        .ec-chips::-webkit-scrollbar { display: none; }
        .ec-chip { flex-shrink: 0; min-height: 44px; padding: 0 16px; border: none; border-radius: 9999px; background: var(--surface); font-size: 14px; font-weight: 600; }
        .ec-root .ec-chip.activo, .ec-root .ec-pagar { background: var(--primary); color: var(--on-primary); }
        .ec-tabs { display: flex; background: var(--surface); border-radius: 16px; padding: 4px; margin-bottom: 16px; }
        .ec-tabs button { flex: 1; min-height: 44px; border: none; border-radius: 12px; background: none; font-size: 14px; font-weight: 600; }
        .ec-tabs button.activo { background: var(--surface-hi); }
        .ec-card { background: var(--surface); border-radius: 16px; padding: 12px 16px; margin-bottom: 16px; }
        .ec-card-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 4px 0 6px; font-size: 16px; }
        .ec-card-head h3 { font-size: 16px; font-weight: 600; margin: 0; }
        .ec-fila, .ec-mov { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 44px; padding: 6px 0; font-size: 15px; text-align: left; }
        .ec-fila-btn { min-height: 64px; background: none; border: none; } .ec-fila-btn + .ec-fila-btn { border-top: 1px solid var(--surface-hi); }
        .ec-fila .mono, .ec-mov .mono { font-weight: 600; flex-shrink: 0; }
        .ec-fila-nombre { display: block; font-weight: 500; overflow-wrap: anywhere; }
        .ec-mov-sub { display: block; font-size: 13px; color: var(--on-surface-variant); }
        .ec-estatus { display: block; font-size: 13px; margin: 0; color: var(--on-surface-variant); }
        .ec-estatus.abierto { color: var(--abierto); } .ec-estatus.cerrado { color: var(--cerrado); } .ec-estatus.atrasado { color: var(--expense); font-weight: 600; }
        .ec-barras { position: relative; display: flex; gap: 6px; overflow-x: auto; margin: 0 -16px 8px; padding: 0 16px; scrollbar-width: none; }
        .ec-barras::-webkit-scrollbar { display: none; }
        .ec-barra { flex: 1 0 46px; max-width: 84px; background: none; border: none; padding: 0; }
        .ec-barra-monto { display: block; margin-bottom: 4px; font-size: 12px; color: var(--on-surface-variant); white-space: nowrap; }
        .ec-barra-area { display: flex; align-items: flex-end; height: 64px; }
        .ec-barra-valor { width: 100%; border-radius: 6px; background: var(--barra); }
        .ec-barra.activa .ec-barra-valor { background: var(--primary); }
        .ec-barra-mes { display: block; margin-top: 6px; padding-bottom: 4px; font-size: 12px; color: var(--on-surface-variant); white-space: nowrap; }
        .ec-barra.activa .ec-barra-mes, .ec-barra.activa .ec-barra-monto { color: var(--on-surface); font-weight: 700; }
        .ec-mes { position: sticky; top: 68px; z-index: 9; display: flex; align-items: center; gap: 8px; margin: 0 -16px 8px; padding: 8px 16px; background: var(--bg); }
        .ec-mes-centro { flex: 1; min-width: 0; text-align: center; }
        .ec-mes-centro h2 { font-size: 14px; font-weight: 600; }
        .ec-flecha { width: 44px; height: 44px; flex-shrink: 0; border: none; border-radius: 9999px; background: var(--surface); display: flex; align-items: center; justify-content: center; }
        .ec-root .ec-flecha:disabled { opacity: 0.35; cursor: default; }
        .ec-deslizable { min-height: 180px; touch-action: pan-y; }
        .ec-total { font-size: 30px; line-height: 1.2; font-weight: 700; letter-spacing: -0.02em; margin: 0; }
        .ec-nota { font-size: 14px; color: var(--on-surface-variant); margin: 0 0 16px; }
        .ec-nota.centrada { text-align: center; }
        .ec-pagar, .ec-secundario { width: 100%; min-height: 48px; border-radius: 9999px; font-size: 15px; font-weight: 600; }
        .ec-pagar { border: none; margin-bottom: 16px; } .ec-secundario { background: none; border: 1px solid var(--outline-variant); }
        .ec-vacio { color: var(--on-surface-variant); font-size: 14px; line-height: 1.5; padding: 16px 4px; margin: 0; }
      `}</style>

      <div className="ec-header">
        <button className="ec-back" aria-label="Volver" data-testid="estados-back-button" onClick={onBack}><ArrowLeft size={20} /></button>
        <h1>Estados de cuenta</h1>
      </div>

      <div className="ec-chips">
        <button className={`ec-chip ${!activa ? "activo" : ""}`} data-testid="estados-chip-todas" onClick={() => onSeleccion({ mes: seleccion?.mes })}>Todas</button>
        {tarjetas.map((t) => (
          <button key={t.id} className={`ec-chip ${activa?.tarjeta.id === t.id ? "activo" : ""}`} data-testid={`estados-chip-${t.id}`} onClick={() => onSeleccion({ tarjetaId: t.id, mes: seleccion?.mes })}>{etiquetaTarjeta(t, tarjetas)}</button>
        ))}
      </div>

      {activa ? (
        <DeTarjeta tarjeta={activa.tarjeta} estados={activa.estados} mes={seleccion.mes} onMes={(mes) => onSeleccion({ tarjetaId: activa.tarjeta.id, mes })} onPagar={onPagar} onVerTarjeta={onVerTarjeta} />
      ) : (
        <Todas
          tarjetas={tarjetas}
          proximos={proximosPorMes(porTarjeta)}
          pasados={pagosPorMes(movimientos, tarjetas)}
          sinFechas={tarjetas.filter((t) => !t.dia_corte || !t.dia_pago)}
          mes={seleccion?.mes}
          onMes={(mes) => onSeleccion({ mes })}
          onAbrir={(tarjetaId, mes) => onSeleccion({ tarjetaId, mes })}
        />
      )}
    </div>
  );
}
