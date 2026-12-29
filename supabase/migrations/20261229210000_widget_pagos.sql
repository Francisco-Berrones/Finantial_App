-- Widget de pagos: los mismos recordatorios que Inicio, con la llave del widget de tarjetas.
-- Suma las tarjetas que aún no cortan como estimado (est = true). Los días se cuentan en hora de Monterrey.
create function public._proximos_pagos(p_user uuid) returns jsonb
language sql stable security definer set search_path to 'public' set timezone to 'America/Monterrey' as $$
  with p as (
    select s.nombre, s.monto, e.fecha_referencia fecha, coalesce(nullif(trim(t.banco), ''), t.nombre) con, false est
    from suscripciones s
    left join tarjetas t on s.target_tipo = 'tarjeta' and t.id = s.target_id and t.user_id = p_user
    cross join lateral estado_ciclo(s.frecuencia, s.dia_cobro, s.mes_cobro, s.fecha_ultimo_cobro) e
    where s.user_id = p_user and s.activa
    union all
    select coalesce(nullif(trim(banco), ''), nombre), saldo_a_pagar, fecha_limite_pago, null, false
    from tarjetas where user_id = p_user and saldo_a_pagar > 0 and fecha_limite_pago is not null
    union all
    select r->>'nombre', (r->>'pagar')::numeric, (r->>'vence')::date, null, true
    from jsonb_array_elements(_resumen_tarjetas(p_user)->'tarjetas') r
    where (r->>'pagar')::numeric > 0 and r->>'vence' is not null
      and not exists (select 1 from tarjetas t where t.user_id = p_user and t.saldo_a_pagar > 0
                      and coalesce(nullif(trim(t.banco), ''), t.nombre) = r->>'nombre')
  )
  select jsonb_build_object('at', now(), 'pagos', coalesce(jsonb_agg(
    jsonb_build_object('nombre', nombre, 'monto', monto, 'fecha', fecha, 'con', con, 'est', est) order by fecha, monto desc), '[]'::jsonb)) from p;
$$;
revoke all on function public._proximos_pagos(uuid) from public, anon, authenticated;

create function public.proximos_pagos(p_llave text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_user uuid;
begin
  update llaves_widget set ultimo_uso = now()
  where huella = encode(sha256(convert_to(coalesce(p_llave, ''), 'UTF8')), 'hex') returning user_id into v_user;
  if v_user is null then return jsonb_build_object('error', 'llave_invalida'); end if;
  return _proximos_pagos(v_user);
end $$;
revoke all on function public.proximos_pagos(text) from public;
grant execute on function public.proximos_pagos(text) to anon, authenticated;
