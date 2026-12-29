-- Pulso Semanal: el plan por semana se guarda aquí y el widget lo cruza con lo real de la app.
-- plan = {semanas:[{lunes, sueldo, fondo, apartas:[{que, monto}]}], pagos:[{dia, que, monto, limite, est, apartado}]}
create table public.plan_semanal (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan jsonb not null,
  actualizado timestamptz not null default now()
);
alter table public.plan_semanal enable row level security;
create policy plan_semanal_ver on public.plan_semanal for select to authenticated using (auth.uid() = user_id);
revoke all on public.plan_semanal from anon, authenticated;
grant select on public.plan_semanal to authenticated;

create function public._pulso_semanal(p_user uuid) returns jsonb
language sql stable security definer set search_path to 'public' set timezone to 'America/Monterrey' as $$
  select jsonb_build_object('at', now(),
    'semanas', coalesce(p.plan->'semanas', '[]'::jsonb),
    'pagos', coalesce(p.plan->'pagos', '[]'::jsonb),
    'vivos', _proximos_pagos(p_user)->'pagos',
    'pagado', coalesce((select jsonb_agg(jsonb_build_object('que', coalesce(nullif(trim(t.banco), ''), t.nombre), 'monto', m.monto, 'fecha', m.fecha::date))
      from movimientos m join tarjetas t on t.id = m.target_id and t.user_id = p_user
      where m.user_id = p_user and m.tipo_accion = 'pago_tarjeta'
        and m.fecha::date >= (p.plan->'semanas'->0->>'lunes')::date), '[]'::jsonb))
  from (select 1) x left join plan_semanal p on p.user_id = p_user;
$$;
revoke all on function public._pulso_semanal(uuid) from public, anon, authenticated;

create function public.pulso_semanal(p_llave text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_user uuid;
begin
  update llaves_widget set ultimo_uso = now()
  where huella = encode(sha256(convert_to(coalesce(p_llave, ''), 'UTF8')), 'hex') returning user_id into v_user;
  if v_user is null then return jsonb_build_object('error', 'llave_invalida'); end if;
  return _pulso_semanal(v_user);
end $$;
revoke all on function public.pulso_semanal(text) from public;
grant execute on function public.pulso_semanal(text) to anon, authenticated;
