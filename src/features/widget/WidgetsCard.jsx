import { useEffect, useState } from "react";
import { LayoutGrid } from "lucide-react";
import { supabase } from "../../shared/lib/supabaseClient";
import { fmtDiaCorto, fmtHoraCorta } from "../../shared/format";
import comun from "./comun.scriptable.js?raw";
import tarjetas from "./tarjetas.scriptable.js?raw";
import pagos from "./pagos.scriptable.js?raw";
import pulso from "./pulso.scriptable.js?raw";

export const armarScript = (widget, url, apikey, app) =>
  comun.replace("__URL__", () => url).replace("__APIKEY__", () => apikey).replace("__APP__", () => app) + "\n" + { tarjetas, pagos, pulso }[widget];

function BotonCopiar({ texto, children, testId }) {
  const [estado, setEstado] = useState("");
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); setEstado("ok"); } catch { setEstado("error"); }
  };
  return <button className="ajustes-btn dark" style={{ width: "100%", minHeight: 44, margin: "4px 0 12px" }} data-testid={testId} onClick={copiar}>{estado === "ok" ? "Copiado" : estado === "error" ? "No se pudo copiar" : children}</button>;
}

export default function WidgetsCard() {
  const [conexion, setConexion] = useState(null);
  const [llave, setLlave] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    supabase.from("llaves_widget").select("creada, ultimo_uso").maybeSingle().then(({ data }) => setConexion(data || null));
  }, []);

  const crearLlave = async () => {
    if (conexion && !window.confirm("Tus widgets dejarán de actualizarse hasta que pegues la llave nueva en Scriptable. ¿Crear otra?")) return;
    const { data, error } = await supabase.rpc("crear_llave_widget");
    if (error) { setMensaje("No se pudo crear la llave. Intenta de nuevo."); return; }
    setMensaje("");
    setLlave(data);
    setConexion({ ultimo_uso: null });
  };

  const quitar = async () => {
    if (!window.confirm("Tus widgets dejarán de leer la app. ¿Desconectarlos?")) return;
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("llaves_widget").delete().eq("user_id", user?.id);
    if (error) { setMensaje("No se pudo desconectar. Intenta de nuevo."); return; }
    setMensaje("");
    setLlave("");
    setConexion(null);
  };

  const estado = !conexion ? "Sin conectar" : conexion.ultimo_uso ? `Última lectura: ${fmtDiaCorto(conexion.ultimo_uso)}, ${fmtHoraCorta(conexion.ultimo_uso)}` : "Esperando la primera lectura";
  const script = (widget) => armarScript(widget, import.meta.env.VITE_SUPABASE_URL || "", import.meta.env.VITE_SUPABASE_ANON_KEY || "", window.location.origin);

  return (
    <section className="ajustes-section">
      <style>{`
        .wt-cuerpo { padding: 0 16px 16px; font-size: 14px; line-height: 1.5; }
        .wt-cuerpo ol { padding-left: 20px; margin: 0; } .wt-cuerpo li { margin-bottom: 6px; }
        .wt-cuerpo p { margin: 0 0 8px; color: var(--on-surface-variant); }
        .wt-quitar { min-height: 44px; }
      `}</style>
      <h3 className="ajustes-section-titulo">Widgets del iPhone</h3>
      <div className="ajustes-card">
        <div className="ajustes-row">
          <div className="ajustes-row-icon"><LayoutGrid size={18} /></div>
          <div className="ajustes-row-content">
            <p className="ajustes-row-titulo">Tarjetas, pagos y semana</p>
            <p className="ajustes-row-sub" data-testid="widget-estado">{estado}</p>
          </div>
          <button className="ajustes-row-action" aria-expanded={abierto} data-testid="widget-configurar-button" onClick={() => setAbierto(!abierto)}>{abierto ? "Cerrar" : "Configurar"}</button>
        </div>
        {abierto && (
          <div className="wt-cuerpo">
            <ol>
              <li>Instala <a href="https://apps.apple.com/app/scriptable/id1405459188" target="_blank" rel="noreferrer">Scriptable</a> en tu iPhone.</li>
              <li>Copia el script del widget que quieras. En Scriptable toca +, pégalo y ponle ese nombre.</li>
            </ol>
            <BotonCopiar texto={script("tarjetas")} testId="widget-copiar-tarjetas">Copiar Mis Tarjetas</BotonCopiar>
            <BotonCopiar texto={script("pagos")} testId="widget-copiar-pagos">Copiar Mis Pagos</BotonCopiar>
            <BotonCopiar texto={script("pulso")} testId="widget-copiar-pulso">Copiar Pulso Semanal</BotonCopiar>
            <ol start={3}><li>{conexion && !llave ? "Tu llave ya sirve para todos los widgets. No necesitas otra en este iPhone." : "Crea tu llave y cópiala. Sirve para todos los widgets."}</li></ol>
            {llave
              ? <BotonCopiar key={llave} texto={llave} testId="widget-copiar-llave">Copiar llave</BotonCopiar>
              : <button className="ajustes-btn dark" style={{ width: "100%", minHeight: 44, margin: "4px 0 12px" }} data-testid="widget-crear-llave" onClick={crearLlave}>{conexion ? "Crear otra llave" : "Crear mi llave"}</button>}
            <ol start={4}>
              <li>En Scriptable ejecuta el script. Si te pide la llave, pégala.</li>
              <li>Agrega el widget de Scriptable a tu pantalla de inicio. Mantenlo presionado, toca Editar widget y elige el script.</li>
            </ol>
            <p>La llave solo permite leer el resumen de tus tarjetas, tus próximos pagos y tu plan semanal. No se vuelve a mostrar; si la pierdes, crea otra.</p>
            {conexion && <button className="ajustes-row-action wt-quitar" data-testid="widget-desconectar" onClick={quitar}>Desconectar widgets</button>}
          </div>
        )}
        {mensaje && <p className="ajustes-msg" role="alert">{mensaje}</p>}
      </div>
    </section>
  );
}
