-- Al borrar un pago de tarjeta hecho desde una cuenta, el dinero regresa a esa
-- cuenta. Antes solo se restauraba la deuda de la tarjeta y el saldo de la
-- cuenta quedaba más bajo de lo real. Solo cambia la función; no modifica datos.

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
  end if;

  delete from movimientos where id = p_movimiento_id and user_id = v_user_id;
end;
$function$;
