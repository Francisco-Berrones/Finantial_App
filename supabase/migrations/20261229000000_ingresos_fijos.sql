-- Ingresos que caen el mismo día cada semana (sueldo, vales, fondo de ahorro).
-- Un proceso diario los registra como movimiento y los suma a su cuenta.
create table public.ingresos_fijos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cuenta_id uuid not null references public.cuentas(id) on delete cascade,
  nombre text not null check (char_length(trim(nombre)) > 0),
  monto numeric(12,2) not null check (monto > 0),
  dia_semana int not null check (dia_semana between 1 and 7), -- 1 = lunes, 4 = jueves
  activo boolean not null default true,
  ultimo_abono date not null, -- solo se registran los días posteriores a este
  unique (cuenta_id, nombre)
);
alter table public.ingresos_fijos enable row level security;
create policy ingresos_fijos_propios on public.ingresos_fijos for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from public.cuentas c where c.id = cuenta_id and c.user_id = auth.uid()));
revoke all on public.ingresos_fijos from anon;

create function public.aplicar_ingresos_fijos(p_hoy date default (now() at time zone 'America/Monterrey')::date)
returns int language plpgsql security definer set search_path to 'public' as $$
declare
  v ingresos_fijos%rowtype;
  v_dia date;
  v_cuenta text;
  n int := 0;
begin
  for v in select * from ingresos_fijos where activo and ultimo_abono < p_hoy for update loop
    -- Recorre los días pendientes, por si el proceso no corrió alguno.
    for v_dia in select d::date from generate_series(v.ultimo_abono + 1, p_hoy, interval '1 day') d
                 where extract(isodow from d) = v.dia_semana loop
      update cuentas set saldo = saldo + v.monto where id = v.cuenta_id and user_id = v.user_id returning nombre into v_cuenta;
      if not found then exit; end if;
      insert into movimientos (user_id, tipo_accion, target_tipo, target_id, target_nombre, monto, nota, fecha)
      values (v.user_id, 'ingreso_cuenta', 'cuenta', v.cuenta_id, v_cuenta, v.monto, v.nombre, (v_dia + time '20:00') at time zone 'America/Monterrey');
      update ingresos_fijos set ultimo_abono = v_dia where id = v.id;
      n := n + 1;
    end loop;
  end loop;
  return n;
end $$;
revoke all on function public.aplicar_ingresos_fijos(date) from public, anon, authenticated;

-- 2:00 UTC = 20:00 del día anterior en Monterrey.
select cron.schedule('aplicar_ingresos_fijos_diario', '0 2 * * *', 'select public.aplicar_ingresos_fijos();');
