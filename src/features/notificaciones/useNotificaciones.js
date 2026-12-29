import { useState, useCallback } from "react";
import { supabase } from "../../shared/lib/supabaseClient";

export function useNotificaciones() {
  const [porConfirmar, setPorConfirmar] = useState([]);

  const fetchNotificaciones = useCallback(async () => {
    const { data, error } = await supabase
      .from("notificaciones_banco")
      .select("*")
      .eq("estado", "pendiente")
      .order("recibida", { ascending: false });
    if (error) console.error(error);
    setPorConfirmar(data || []);
  }, []);

  const confirmarNotificacion = useCallback(async (id, { tarjetaId, monto, nota, meses }) => {
    const { error } = await supabase.rpc("confirmar_notificacion", {
      p_id: id, p_tarjeta_id: tarjetaId, p_monto: monto, p_nota: nota.trim(), p_meses: meses > 1 ? meses : null,
    });
    if (error) alert("No se pudo registrar: " + error.message);
    return !error;
  }, []);

  const descartarNotificacion = useCallback(async (id) => {
    const { error } = await supabase.rpc("descartar_notificacion", { p_id: id });
    if (error) alert("No se pudo descartar: " + error.message);
    return !error;
  }, []);

  return { porConfirmar, fetchNotificaciones, confirmarNotificacion, descartarNotificacion };
}
