-- Transferencias entre cuentas propias: un solo movimiento con cuenta de origen
-- (origen_cuenta_id) y de destino (target_id). No es ingreso ni gasto.
-- No modifica movimientos ni saldos existentes.

alter table public.movimientos drop constraint movimientos_tipo_accion_check;
alter table public.movimientos add constraint movimientos_tipo_accion_check
  check (tipo_accion in ('gasto_credito', 'gasto_debito', 'pago_tarjeta', 'ingreso_cuenta', 'transferencia'));

create or replace function public.registrar_transferencia(p_origen_id uuid, p_destino_id uuid, p_monto numeric, p_nota text default '')
 returns uuid
 language plpgsql
 security definer
 set search_path = public
as $function$
declare
  v_user_id uuid := auth.uid();
  v_origen cuentas%rowtype;
  v_destino cuentas%rowtype;
  v_mov_id uuid;
begin
  if p_monto is null or p_monto <= 0 then
    raise exception 'El monto debe ser mayor a 0';
  end if;
  if p_origen_id = p_destino_id then
    raise exception 'Elige dos cuentas distintas';
  end if;

  -- Siempre en el mismo orden, para que dos transferencias cruzadas no se bloqueen.
  perform 1 from cuentas
    where id in (p_origen_id, p_destino_id) and user_id = v_user_id
    order by id for update;

  select * into v_origen from cuentas where id = p_origen_id and user_id = v_user_id;
  select * into v_destino from cuentas where id = p_destino_id and user_id = v_user_id;
  if v_origen.id is null or v_destino.id is null then
    raise exception 'Cuenta no encontrada, o no te pertenece';
  end if;
  if v_origen.saldo < p_monto then
    raise exception 'Saldo insuficiente en %', v_origen.nombre;
  end if;

  update cuentas set saldo = saldo - p_monto where id = v_origen.id;
  update cuentas set saldo = saldo + p_monto where id = v_destino.id;

  -- La nota nunca queda vacía: las versiones anteriores de la app no conocen
  -- este tipo y necesitan un texto que mostrar.
  insert into movimientos (
    user_id, tipo_accion, target_tipo, target_id, target_nombre, monto, nota,
    origen_cuenta_id, origen_cuenta_nombre
  )
  values (
    v_user_id, 'transferencia', 'cuenta', v_destino.id, v_destino.nombre, p_monto,
    coalesce(nullif(trim(p_nota), ''), 'Transferencia'),
    v_origen.id, v_origen.nombre
  )
  returning id into v_mov_id;

  return v_mov_id;
end;
$function$;

revoke all on function public.registrar_transferencia(uuid, uuid, numeric, text) from public, anon;
grant execute on function public.registrar_transferencia(uuid, uuid, numeric, text) to authenticated;

create or replace function public.eliminar_movimiento(p_movimiento_id uuid)
 returns void
 language plpgsql
 security definer
as $function$
declare
  v_user_id uuid := auth.uid();
  v_mov movimientos%rowtype;
begin
  select * into v_mov from movimientos
    where id = p_movimiento_id and user_id = v_user_id;

  if v_mov.id is null then
    raise exception 'Movimiento no encontrado, o no te pertenece';
  end if;

  if v_mov.tipo_accion = 'gasto_credito' then
    update tarjetas set saldo_usado = saldo_usado - v_mov.monto
      where id = v_mov.target_id and user_id = v_user_id;

  elsif v_mov.tipo_accion = 'pago_tarjeta' then
    update tarjetas set saldo_usado = saldo_usado + v_mov.monto
      where id = v_mov.target_id and user_id = v_user_id;

    if v_mov.origen_cuenta_id is not null then
      update cuentas set saldo = saldo + v_mov.monto
        where id = v_mov.origen_cuenta_id and user_id = v_user_id;
    end if;

  elsif v_mov.tipo_accion = 'gasto_debito' then
    update cuentas set saldo = saldo + v_mov.monto
      where id = v_mov.target_id and user_id = v_user_id;

  elsif v_mov.tipo_accion = 'ingreso_cuenta' then
    update cuentas set saldo = saldo - v_mov.monto
      where id = v_mov.target_id and user_id = v_user_id;

  elsif v_mov.tipo_accion = 'transferencia' then
    -- Si una de las dos cuentas ya no existe, solo se borra el registro: mover
    -- un único lado haría aparecer o desaparecer dinero.
    if (select count(*) from cuentas
        where id in (v_mov.origen_cuenta_id, v_mov.target_id) and user_id = v_user_id) = 2 then
      update cuentas set saldo = saldo + v_mov.monto where id = v_mov.origen_cuenta_id;
      update cuentas set saldo = saldo - v_mov.monto where id = v_mov.target_id;
    end if;
  end if;

  delete from movimientos where id = p_movimiento_id and user_id = v_user_id;
end;
$function$;
