-- plan.falta: el dato que falta por confirmar, o vacío.
create or replace function public._pulso_semanal(p_user uuid) returns jsonb
language sql stable security definer set search_path to 'public' set timezone to 'America/Monterrey' as $$
  select jsonb_build_object('at', now(),
    'semanas', coalesce(p.plan->'semanas', '[]'::jsonb),
    'pagos', coalesce(p.plan->'pagos', '[]'::jsonb),
    'cortes', coalesce(p.plan->'cortes', '[]'::jsonb),
    'falta', coalesce(p.plan->>'falta', ''),
    'vivos', _proximos_pagos(p_user)->'pagos',
    'pagado', coalesce((select jsonb_agg(jsonb_build_object('que', coalesce(nullif(trim(t.banco), ''), t.nombre), 'monto', m.monto, 'fecha', m.fecha::date))
      from movimientos m join tarjetas t on t.id = m.target_id and t.user_id = p_user
      where m.user_id = p_user and m.tipo_accion = 'pago_tarjeta'
        and m.fecha::date >= (p.plan->'semanas'->0->>'lunes')::date), '[]'::jsonb))
  from (select 1) x left join plan_semanal p on p.user_id = p_user;
$$;
