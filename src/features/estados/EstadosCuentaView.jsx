import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { fmt, fmtDiaCorto } from "../../shared/format";
import { claveMes, estadosDeTarjeta, etiquetaMes, etiquetaTarjeta, pagosPorMes, proximosPorMes } from "./estadosDeCuenta";

const ESTATUS = { cerrado: "Falta pagarlo", abierto: "Periodo abierto", futuro: "Mensualidades comprometidas" };
const estatusDe = (e) => (e.atrasado ? "Atrasado" : ESTATUS[e.tipo]);
const MESES_MINIMOS = 6;

function etiquetaConAnio(mes) {
  const anio = mes.slice(0, 4);
  return anio === String(new Date().getFullYear()) ? etiquetaMes(mes) : `${etiquetaMes(mes)} ${anio}`;
}

function rangoDeMeses(estados) {
  const [anio, mes] = estados[0].mes.split("-").map(Number);
  const [anioFin, mesFin] = estados[estados.length - 1].mes.split("-").map(Number);
  const cuantos = Math.max(MESES_MINIMOS, (anioFin - anio) * 12 + mesFin - mes + 1);
  return Array.from({ length: cuantos }, (_, i) => claveMes(new Date(anio, mes - 1 + i, 1)));
}

function Todas({ tarjetas, proximos, pasados, sinFechas, onAbrir }) {
  const [verPasados, setVerPasados] = useState(false);
  return (
    <>
      <div className="ec-tabs" role="tablist">
        <button role="tab" aria-selected={!verPasados} className={!verPasados ? "activo" : ""} data-testid="estados-proximos-tab" onClick={() => setVerPasados(false)}>Próximos</button>
        <button role="tab" aria-selected={verPasados} className={verPasados ? "activo" : ""} data-testid="estados-pasados-tab" onClick={() => setVerPasados(true)}>Pasados</button>
      </div>

      {verPasados ? (
        pasados.length === 0 ? (
          <p className="ec-vacio">Aquí verás lo que ya pagaste cada mes, cuando registres pagos a tus tarjetas.</p>
        ) : (
          pasados.map((m) => (
            <section className="ec-card" key={m.mes} data-testid={`estados-pasado-${m.mes}`}>
              <div className="ec-card-head"><h2>Pagaste en {etiquetaConAnio(m.mes).toLowerCase()}</h2><strong className="mono">{fmt(m.total)}</strong></div>
              {m.filas.map((f) => (
                <div className="ec-fila" key={f.id}><span className="ec-fila-nombre">{f.nombre}</span><span className="mono">{fmt(f.monto)}</span></div>
              ))}
            </section>
          ))
        )
      ) : (
        <>
          {proximos.length === 0 && <p className="ec-vacio">No tienes pagos de tarjetas por venir.</p>}
          {proximos.map((m) => (
            <section className="ec-card" key={m.mes} data-testid={`estados-mes-${m.mes}`}>
              <div className="ec-card-head"><h2>{etiquetaConAnio(m.mes)}</h2><strong className="mono">{fmt(m.total)}</strong></div>
              {m.filas.map(({ tarjeta, estado }) => (
                <button className="ec-fila ec-fila-btn" key={tarjeta.id} data-testid={`estados-fila-${m.mes}-${tarjeta.id}`} onClick={() => onAbrir(tarjeta.id, m.mes)}>
                  <span>
                    <span className="ec-fila-nombre">{etiquetaTarjeta(tarjeta, tarjetas)} · {fmtDiaCorto(estado.limite)}</span>
                    <span className={`ec-estatus ${estado.atrasado ? "atrasado" : estado.tipo}`}>{estatusDe(estado)}</span>
                  </span>
                  <span className="mono">{fmt(estado.total)}</span>
                </button>
              ))}
            </section>
          ))}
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
  const meses = rangoDeMeses(estados);
  const mesActivo = meses.includes(mes) ? mes : estados[0].mes;
  const porMes = new Map(estados.map((e) => [e.mes, e]));
  const maximo = Math.max(...estados.map((e) => e.total), 1);
  const estado = porMes.get(mesActivo);

  return (
    <>
      <div className="ec-barras">
        {meses.map((m) => {
          const total = porMes.get(m)?.total || 0;
          return (
            <button key={m} className={`ec-barra ${m === mesActivo ? "activa" : ""}`} aria-pressed={m === mesActivo} aria-label={`${etiquetaConAnio(m)}: ${fmt(total)}`} data-testid={`estados-barra-${m}`} onClick={() => onMes(m)}>
              <span className="ec-barra-area"><span className="ec-barra-valor" style={{ height: `${Math.max(3, (total / maximo) * 100)}%` }} /></span>
              <span className="ec-barra-mes">{etiquetaMes(m, "short")}</span>
            </button>
          );
        })}
      </div>

      {!estado ? (
        <>
          <p className="ec-estatus futuro">{etiquetaConAnio(mesActivo)}</p>
          <p className="ec-total mono" data-testid="estados-total">{fmt(0)}</p>
          <p className="ec-nota">Todavía no hay nada comprometido para este mes.</p>
        </>
      ) : (
        <>
          <p className={`ec-estatus ${estado.atrasado ? "atrasado" : estado.tipo}`}>{etiquetaConAnio(mesActivo)} · {estatusDe(estado)}</p>
          <p className="ec-total mono" data-testid="estados-total">{fmt(estado.total)}</p>
          <p className="ec-nota">{estado.tipo === "cerrado" ? "Cerró" : "Corta"} el {fmtDiaCorto(estado.corte)} · Paga antes del {fmtDiaCorto(estado.limite)}</p>

          <section className="ec-card">
            <div className="ec-fila"><span>Mensualidades</span><span className="mono" data-testid="estados-mensualidades">{fmt(estado.totalMensualidades)}</span></div>
            <div className="ec-fila"><span>Compras</span><span className="mono" data-testid="estados-compras">{fmt(estado.totalCompras)}</span></div>
          </section>

          {estado.mensualidades.length > 0 && (
            <section>
              <h2 className="ec-subtitulo">Mensualidades</h2>
              {estado.mensualidades.map((m) => (
                <div className="ec-mov" key={m.id}><span><span className="ec-fila-nombre">{m.descripcion}</span><span className="ec-mov-sub">{m.numero} de {m.meses}</span></span><span className="mono">{fmt(m.monto)}</span></div>
              ))}
            </section>
          )}

          {estado.tipo === "futuro" ? (
            <p className="ec-nota">Las compras nuevas de ese periodo se irán sumando aquí.</p>
          ) : (
            <section>
              <h2 className="ec-subtitulo">Compras</h2>
              {estado.compras.map((c) => (
                <div className="ec-mov" key={c.id}><span><span className="ec-fila-nombre">{c.nota || c.categoria?.nombre || "Compra"}</span><span className="ec-mov-sub">{fmtDiaCorto(c.fecha)}</span></span><span className="mono">{fmt(c.monto)}</span></div>
              ))}
              {estado.compras.length === 0 && estado.sinDetalle === 0 && <p className="ec-nota">Sin compras en este periodo.</p>}
              {estado.sinDetalle > 0 && (
                <div className="ec-mov" data-testid="estados-sin-detalle"><span className="ec-mov-sub">Saldo sin movimientos registrados</span><span className="mono">{fmt(estado.sinDetalle)}</span></div>
              )}
            </section>
          )}

          {estado.tipo !== "futuro" && estado.total > 0 && (
            <button className="ec-pagar" data-testid="estados-pagar-button" onClick={() => onPagar(tarjeta.id)}>Registrar pago</button>
          )}
        </>
      )}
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
        .ec-card-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 4px 0 8px; font-size: 20px; }
        .ec-card-head h2 { font-size: 17px; font-weight: 600; margin: 0; }
        .ec-fila, .ec-mov { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 44px; padding: 6px 0; font-size: 15px; text-align: left; }
        .ec-fila-btn { background: none; border: none; }
        .ec-fila .mono, .ec-mov .mono { font-weight: 600; flex-shrink: 0; }
        .ec-fila-nombre { display: block; font-weight: 500; overflow-wrap: anywhere; }
        .ec-mov-sub { display: block; font-size: 13px; color: var(--on-surface-variant); }
        .ec-estatus { display: block; font-size: 13px; margin: 0; color: var(--on-surface-variant); }
        .ec-estatus.abierto { color: var(--abierto); } .ec-estatus.cerrado { color: var(--cerrado); } .ec-estatus.atrasado { color: var(--expense); font-weight: 600; }
        .ec-barras { display: flex; gap: 6px; overflow-x: auto; margin-bottom: 16px; }
        .ec-barra { flex: 1 0 38px; background: none; border: none; padding: 0; }
        .ec-barra-area { display: flex; align-items: flex-end; height: 112px; }
        .ec-barra-valor { width: 100%; border-radius: 6px; background: var(--barra); }
        .ec-barra.activa .ec-barra-valor { background: var(--primary); }
        .ec-barra-mes { display: block; margin-top: 6px; padding-bottom: 4px; font-size: 12px; color: var(--on-surface-variant); }
        .ec-barra.activa .ec-barra-mes { color: var(--on-surface); font-weight: 700; }
        .ec-total { font-size: 36px; font-weight: 700; letter-spacing: -0.02em; margin: 2px 0; }
        .ec-nota { font-size: 14px; color: var(--on-surface-variant); margin: 0 0 16px; }
        .ec-subtitulo { font-size: 16px; font-weight: 600; margin: 16px 0 4px; }
        .ec-pagar, .ec-secundario { width: 100%; min-height: 48px; border-radius: 9999px; font-size: 15px; font-weight: 600; margin-top: 16px; }
        .ec-pagar { border: none; } .ec-secundario { background: none; border: 1px solid var(--outline-variant); }
        .ec-vacio { color: var(--on-surface-variant); font-size: 14px; line-height: 1.5; padding: 16px 4px; margin: 0; }
      `}</style>

      <div className="ec-header">
        <button className="ec-back" aria-label="Volver" data-testid="estados-back-button" onClick={onBack}><ArrowLeft size={20} /></button>
        <h1>Estados de cuenta</h1>
      </div>

      <div className="ec-chips">
        <button className={`ec-chip ${!activa ? "activo" : ""}`} data-testid="estados-chip-todas" onClick={() => onSeleccion(null)}>Todas</button>
        {tarjetas.map((t) => (
          <button key={t.id} className={`ec-chip ${activa?.tarjeta.id === t.id ? "activo" : ""}`} data-testid={`estados-chip-${t.id}`} onClick={() => onSeleccion({ tarjetaId: t.id })}>{etiquetaTarjeta(t, tarjetas)}</button>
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
          onAbrir={(tarjetaId, mes) => onSeleccion({ tarjetaId, mes })}
        />
      )}
    </div>
  );
}
