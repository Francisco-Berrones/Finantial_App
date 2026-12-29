import { useState, useCallback } from "react";
import { supabase } from "../../shared/lib/supabaseClient";

export function useComprasMsi() {
  const [comprasMsi, setComprasMsi] = useState([]);

  const fetchComprasMsi = useCallback(async () => {
    const { data, error } = await supabase.from("compras_msi").select("*").order("fecha_compra");
    if (error) console.error(error);
    setComprasMsi(data || []);
  }, []);

  return { comprasMsi, fetchComprasMsi };
}
