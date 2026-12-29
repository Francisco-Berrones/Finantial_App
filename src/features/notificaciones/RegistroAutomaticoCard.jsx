import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { supabase } from "../../shared/lib/supabaseClient";
import { fmtDiaCorto, fmtHoraCorta } from "../../shared/format";
import { etiquetaTarjeta } from "../estados/estadosDeCuenta";

const URL_ATAJO = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/recibir_notificacion`;

function Copiable({ nombre, valor }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(valor); setCopiado(true); } catch { setCopiado(false); }
  };
  return (
    <div className="ra-copiable">
      <span><small>{nombre}</small><code>{valor}</code></span>
      <button className="ajustes-row-action" aria-label={`Copiar ${nombre}`} onClick={copiar}>{copiado ? "Copiado" : "Copiar"}</button>
    </div>
  );
}

export default function RegistroAutomaticoCard({ tarjetas, onCambio }) {
  const [conexion, setConexion] = useState(null);
  const [llave, setLlave] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    supabase.from("llaves_atajo").select("creada, ultimo_uso").maybeSingle().then(({ data }) => setConexion(data || null));
  }, []);

  const crearLlave = async () => {
    if (conexion && !window.confirm("La llave anterior dejará de funcionar y tendrás que cambiarla en tus automatizaciones. ¿Crear otra?")) return;
    const { data, error } = await supabase.rpc("crear_llave_atajo");
    if (error) { setMensaje("No se pudo crear la llave. Intenta de nuevo."); return; }
    setMensaje("");
    setLlave(data);
    setConexion({ ultimo_uso: null });
  };

  const alternar = async (tarjeta) => {
    const { error } = await supabase.from("tarjetas").update({ registro_automatico: !tarjeta.registro_automatico }).eq("id", tarjeta.id);
    if (error) { setMensaje("No se pudo cambiar. Intenta de nuevo."); return; }
    setMensaje("");
    await onCambio();
  };

  const estado = !conexion ? "Sin conectar" : conexion.ultimo_uso ? `Último aviso: ${fmtDiaCorto(conexion.ultimo_uso)}, ${fmtHoraCorta(conexion.ultimo_uso)}` : "Esperando el primer aviso";

  return (
    <section className="ajustes-section">
      <style>{`
        .ra-cuerpo { padding: 0 16px 16px; font-size: 14px; line-height: 1.5; }
        .ra-cuerpo ol { padding-left: 20px; margin: 0 0 12px; } .ra-cuerpo li { margin-bottom: 6px; }
        .ra-copiable { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 48px; border-top: 1px solid var(--outline-variant); }
        .ra-copiable span { min-width: 0; } .ra-copiable small { display: block; color: var(--on-surface-variant); }
        .ra-copiable code { display: block; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ra-cuerpo .ajustes-row-action { min-height: 44px; }
        .ra-tarjeta { display: flex; align-items: center; justify-content: space-between; min-height: 48px; }
        .ra-cuerpo h4 { margin: 16px 0 4px; font-size: 14px; }
        .ra-cuerpo p { margin: 0 0 8px; color: var(--on-surface-variant); }
      `}</style>
      <h3 className="ajustes-section-titulo">Registro de compras</h3>
      <div className="ajustes-card">
        <div className="ajustes-row">
          <div className="ajustes-row-icon"><BellRing size={18} /></div>
          <div className="ajustes-row-content">
            <p className="ajustes-row-titulo">Avisos de tus bancos</p>
            <p className="ajustes-row-sub" data-testid="registro-estado">{estado}</p>
          </div>
          <button className="ajustes-row-action" aria-expanded={abierto} data-testid="registro-configurar-button" onClick={() => setAbierto(!abierto)}>{abierto ? "Cerrar" : "Configurar"}</button>
        </div>
        {abierto && (
          <div className="ra-cuerpo">
            <button className="ajustes-btn dark" style={{ width: "100%", minHeight: 44 }} data-testid="registro-crear-llave-button" onClick={crearLlave}>{conexion ? "Crear otra llave" : "Crear mi llave"}</button>
            {llave && (
              <>
                <h4>En tu iPhone, una vez por banco</h4>
                <ol>
                  <li>Abre Atajos, entra a Automatización y crea una con Notificación.</li>
                  <li>Elige la app del banco y que se ejecute de inmediato.</li>
                  <li>Agrega la acción Obtener contenido de URL y pega la dirección.</li>
                  <li>Cambia el método a POST y agrega el encabezado <b>apikey</b>.</li>
                  <li>En el cuerpo JSON agrega cuatro textos: <b>p_llave</b>, <b>p_banco</b> (como aparece abajo), <b>p_titulo</b> y <b>p_texto</b>. En los dos últimos usa el título y el cuerpo de la notificación.</li>
                </ol>
                <p>Copia la llave ahora: no se vuelve a mostrar.</p>
                <Copiable nombre="p_llave" valor={llave} />
                <Copiable nombre="Dirección" valor={URL_ATAJO} />
                <Copiable nombre="apikey" valor={import.meta.env.VITE_SUPABASE_ANON_KEY || ""} />
              </>
            )}
            <h4>Registrar sin preguntar</h4>
            <p>Si está apagado, cada compra espera tu confirmación en Inicio.</p>
            {tarjetas.map((t) => (
              <div className="ra-tarjeta" key={t.id}>
                <span>{etiquetaTarjeta(t, tarjetas)}</span>
                <button className={`ajustes-switch${t.registro_automatico ? " on" : ""}`} role="switch" aria-checked={!!t.registro_automatico} aria-label={`Registrar sin preguntar: ${etiquetaTarjeta(t, tarjetas)}`} data-testid={`registro-auto-${t.id}`} onClick={() => alternar(t)}><span className="ajustes-switch-knob" /></button>
              </div>
            ))}
          </div>
        )}
        {mensaje && <p className="ajustes-msg" role="alert">{mensaje}</p>}
      </div>
    </section>
  );
}
