import { useEffect, useRef } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fmt, fmtCorto } from "../../shared/format";
import { etiquetaConAnio, etiquetaMes } from "./estadosDeCuenta";

const PASO_MINIMO = 60;

// En enero se agrega el año, para distinguir los meses cuando hay más de doce.
const etiquetaBarra = (mes) => (mes.endsWith("-01") ? `${etiquetaMes(mes, "short")} ${mes.slice(2, 4)}` : etiquetaMes(mes, "short"));

// Todos los meses en una sola tira: cuánto toca en cada uno y cuál estás viendo.
export function MesesBarras({ meses, totales, activo, onMes }) {
  const tira = useRef(null);
  const yaCentro = useRef(false);
  const maximo = Math.max(...meses.map((m) => totales.get(m) || 0), 1);

  useEffect(() => {
    const caja = tira.current;
    const barra = caja?.querySelector('[aria-pressed="true"]');
    if (!barra) return;
    caja.scrollTo?.({
      left: barra.offsetLeft - (caja.clientWidth - barra.offsetWidth) / 2,
      behavior: yaCentro.current ? "smooth" : "auto",
    });
    yaCentro.current = true;
  }, [activo]);

  return (
    <div className="ec-barras" ref={tira}>
      {meses.map((m) => {
        const total = totales.get(m) || 0;
        return (
          <button key={m} className={`ec-barra ${m === activo ? "activa" : ""}`} aria-pressed={m === activo} aria-label={`${etiquetaConAnio(m)}: ${fmt(total)}`} data-testid={`estados-barra-${m}`} onClick={() => onMes(m)}>
            <span className="ec-barra-monto">{fmtCorto(total)}</span>
            <span className="ec-barra-area"><span className="ec-barra-valor" style={{ height: `${Math.max(4, (total / maximo) * 100)}%` }} /></span>
            <span className="ec-barra-mes">{etiquetaBarra(m)}</span>
          </button>
        );
      })}
    </div>
  );
}

// Mes que se está viendo, con flechas. Se queda fijo al bajar, para poder
// cambiar de mes sin regresar hasta arriba.
export function MesActual({ meses, activo, total, titulo, estatus = "", onMes }) {
  const i = meses.indexOf(activo);
  return (
    <div className="ec-mes">
      <button className="ec-flecha" aria-label="Mes anterior" data-testid="estados-mes-anterior" disabled={i <= 0} onClick={() => onMes(meses[i - 1])}><ChevronLeft size={22} /></button>
      <div className="ec-mes-centro" aria-live="polite">
        <h2 className={`ec-estatus ${estatus}`}>{titulo}</h2>
        <p className="ec-total mono" data-testid="estados-total">{fmt(total)}</p>
      </div>
      <button className="ec-flecha" aria-label="Mes siguiente" data-testid="estados-mes-siguiente" disabled={i >= meses.length - 1} onClick={() => onMes(meses[i + 1])}><ChevronRight size={22} /></button>
    </div>
  );
}

// Contenido del mes: se desliza a los lados para pasar al anterior o al siguiente.
// Usa `onPan` y no `drag`: con `drag`, AnimatePresence nunca se entera de que la
// pantalla ya salió y la app se queda en blanco.
export function MesDeslizable({ meses, activo, onMes, children }) {
  const previo = useRef(activo);
  const deslizo = useRef(false);
  const x = useMotionValue(0);
  const sentido = Math.sign(activo.localeCompare(previo.current));
  useEffect(() => { previo.current = activo; }, [activo]);

  const alDeslizar = (_, { offset }) => {
    if (Math.abs(offset.x) <= Math.abs(offset.y)) return;
    deslizo.current = true;
    x.set(offset.x * 0.3);
  };

  const alSoltar = (_, { offset, velocity }) => {
    const rapido = Math.abs(velocity.x) > 400 && Math.abs(offset.x) > 20;
    const alcanza = Math.abs(offset.x) > Math.abs(offset.y) && (Math.abs(offset.x) >= PASO_MINIMO || rapido);
    const destino = alcanza && meses[meses.indexOf(activo) + (offset.x < 0 ? 1 : -1)];
    if (destino) onMes(destino);
    else animate(x, 0, { duration: 0.2, ease: "easeOut" });
  };

  return (
    <motion.div
      key={activo}
      className="ec-deslizable"
      data-testid="estados-deslizable"
      style={{ x }}
      initial={sentido === 0 ? false : { opacity: 0, x: sentido * 48 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      onPointerDownCapture={() => { deslizo.current = false; }}
      onPan={alDeslizar}
      onPanEnd={alSoltar}
      // Soltar el dedo sobre una fila después de deslizar no debe abrirla.
      onClickCapture={(e) => { if (deslizo.current) { e.preventDefault(); e.stopPropagation(); } }}
    >
      {children}
    </motion.div>
  );
}
