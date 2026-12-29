-- Widget de tarjetas: una llave por usuario que solo permite leer el resumen.
create table public.llaves_widget (
  user_id uuid primary key references auth.users(id) on delete cascade,
  huella text not null unique, -- solo se guarda la huella, nunca la llave
  creada timestamptz not null default now(),
  ultimo_uso timestamptz
);
alter table public.llaves_widget enable row level security;
create policy llaves_widget_ver on public.llaves_widget for select to authenticated using (auth.uid() = user_id);
create policy llaves_widget_quitar on public.llaves_widget for delete to authenticated using (auth.uid() = user_id);
revoke all on public.llaves_widget from anon, authenticated;
grant select (user_id, creada, ultimo_uso), delete on public.llaves_widget to authenticated;

create function public.crear_llave_widget() returns text
language plpgsql security definer set search_path to 'public' as $$
declare v text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  insert into llaves_widget (user_id, huella) values (auth.uid(), encode(sha256(convert_to(v, 'UTF8')), 'hex'))
  on conflict (user_id) do update set huella = excluded.huella, creada = now(), ultimo_uso = null;
  return v;
end $$;
revoke all on function public.crear_llave_widget() from public, anon;
grant execute on function public.crear_llave_widget() to authenticated;

-- Lo que toca pagar ahora, lo que queda del límite y lo que está a meses.
create function public._resumen_tarjetas(p_user uuid) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  with h as (select (now() at time zone 'America/Monterrey')::date hoy),
  b as (select t.*, _ultimo_corte(t.dia_corte, h.hoy) cerrado from tarjetas t, h where t.user_id = p_user),
  c as (select b.*, case when coalesce(saldo_a_pagar, 0) > 0 then cerrado else (cerrado + interval '1 month')::date end corte from b),
  d as (select c.*, coalesce(_msi_por_vencer(id, dia_corte, corte), 0) meses,
    case when coalesce(saldo_a_pagar, 0) > 0 then fecha_limite_pago
         else (date_trunc('month', corte) + case when dia_pago > dia_corte then interval '0' else interval '1 month' end
               + (dia_pago - 1) * interval '1 day')::date end vence from c)
  select jsonb_build_object(
    'at', now(),
    'semana', (select coalesce(sum(m.monto), 0) from movimientos m, h where m.user_id = p_user and m.tipo_accion = 'gasto_credito'
               and (m.fecha at time zone 'America/Monterrey')::date >= date_trunc('week', h.hoy)::date),
    'tarjetas', coalesce((select jsonb_agg(jsonb_build_object('nombre', coalesce(nullif(trim(banco), ''), nombre), 'limite', linea_total,
        'usado', saldo_usado, 'pagar', saldo_usado - meses, 'vence', vence) order by saldo_usado - meses desc) from d), '[]'::jsonb));
$$;
revoke all on function public._resumen_tarjetas(uuid) from public, anon, authenticated;

create function public.resumen_tarjetas(p_llave text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_user uuid;
begin
  update llaves_widget set ultimo_uso = now()
  where huella = encode(sha256(convert_to(coalesce(p_llave, ''), 'UTF8')), 'hex') returning user_id into v_user;
  if v_user is null then return jsonb_build_object('error', 'llave_invalida'); end if;
  return _resumen_tarjetas(v_user);
end $$;
revoke all on function public.resumen_tarjetas(text) from public;
grant execute on function public.resumen_tarjetas(text) to anon, authenticated;
