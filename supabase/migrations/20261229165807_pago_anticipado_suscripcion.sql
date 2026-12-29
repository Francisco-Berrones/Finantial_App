-- Al pagar una suscripción se marca como cubierto el ciclo que muestra el
-- recordatorio (fecha_referencia). Antes siempre se marcaba el del mes en
-- curso: pagar el 29 de diciembre la del 1 de enero registraba el gasto, pero
-- el recordatorio no avanzaba y se podía pagar dos veces.
-- Solo cambia funciones; no modifica datos.

create or replace function public.estado_ciclo(p_frecuencia text, p_dia integer, p_mes integer, p_fecha_ultima_confirmacion date)
 returns table(estado text, fecha_referencia date, dias integer)
 language plpgsql
 stable
 set search_path to 'public'
as $function$
declare
  v_fecha_ciclo date;
  v_fecha_ciclo_anterior date;
  v_fecha_siguiente date;
begin
  v_fecha_ciclo := fecha_cobro_ciclo_actual(p_frecuencia, p_dia, p_mes);

  if p_frecuencia = 'mensual' then
    v_fecha_ciclo_anterior := _dia_clamp(
      extract(year from (v_fecha_ciclo - interval '1 month'))::int,
      extract(month from (v_fecha_ciclo - interval '1 month'))::int,
      p_dia
    );
    v_fecha_siguiente := _dia_clamp(
      extract(year from (v_fecha_ciclo + interval '1 month'))::int,
      extract(month from (v_fecha_ciclo + interval '1 month'))::int,
      p_dia
    );
  else
    v_fecha_ciclo_anterior := _dia_clamp(extract(year from v_fecha_ciclo)::int - 1, p_mes, p_dia);
    v_fecha_siguiente := _dia_clamp(extract(year from v_fecha_ciclo)::int + 1, p_mes, p_dia);
  end if;

  -- el ciclo siguiente ya se pagó por adelantado: toca el que le sigue
  if p_fecha_ultima_confirmacion >= v_fecha_siguiente then
    if p_frecuencia = 'mensual' then
      v_fecha_siguiente := _dia_clamp(
        extract(year from (p_fecha_ultima_confirmacion + interval '1 month'))::int,
        extract(month from (p_fecha_ultima_confirmacion + interval '1 month'))::int,
        p_dia
      );
    else
      v_fecha_siguiente := _dia_clamp(extract(year from p_fecha_ultima_confirmacion)::int + 1, p_mes, p_dia);
    end if;
  end if;

  if p_fecha_ultima_confirmacion is not null and p_fecha_ultima_confirmacion > v_fecha_ciclo_anterior then
    -- cubre este ciclo, sin importar si se pagó antes o después de la fecha límite
    return query select 'al_dia'::text, v_fecha_siguiente, (v_fecha_siguiente - current_date)::int;

  elsif current_date >= v_fecha_ciclo then
    return query select 'atrasado'::text, v_fecha_ciclo, (current_date - v_fecha_ciclo)::int;

  else
    return query select 'al_dia'::text, v_fecha_ciclo, (v_fecha_ciclo - current_date)::int;
  end if;
end;
$function$;

create or replace function public.confirmar_cobro_suscripcion(p_suscripcion_id uuid, p_categoria_id uuid default null::uuid, p_target_id uuid default null::uuid)
 returns uuid
 language plpgsql
 security definer
as $function$
declare
  v_user_id uuid := auth.uid();
  v_sus suscripciones%rowtype;
  v_tipo_accion text;
  v_nombre_destino text;
  v_mov_id uuid;
  v_ciclo date;
  v_target_id uuid;
  v_categoria_id uuid;
begin
  select * into v_sus from suscripciones
    where id = p_suscripcion_id and user_id = v_user_id;

  if v_sus.id is null then
    raise exception 'Suscripción no encontrada, o no te pertenece';
  end if;

  v_target_id := coalesce(p_target_id, v_sus.target_id);
  v_categoria_id := coalesce(p_categoria_id, v_sus.categoria_id);

  v_tipo_accion := case when v_sus.target_tipo = 'tarjeta' then 'gasto_credito' else 'gasto_debito' end;

  if v_tipo_accion = 'gasto_credito' then
    update tarjetas set saldo_usado = saldo_usado + v_sus.monto
      where id = v_target_id and user_id = v_user_id
      returning nombre into v_nombre_destino;
  else
    update cuentas set saldo = saldo - v_sus.monto
      where id = v_target_id and user_id = v_user_id
      returning nombre into v_nombre_destino;
  end if;

  if v_nombre_destino is null then
    raise exception 'Cuenta o tarjeta de la suscripción no encontrada';
  end if;

  insert into movimientos (user_id, tipo_accion, target_tipo, target_id, target_nombre, monto, nota, categoria_id)
  values (v_user_id, v_tipo_accion, v_sus.target_tipo, v_target_id, v_nombre_destino, v_sus.monto, v_sus.nombre, v_categoria_id)
  returning id into v_mov_id;

  select e.fecha_referencia into v_ciclo
    from estado_ciclo(v_sus.frecuencia, v_sus.dia_cobro, v_sus.mes_cobro, v_sus.fecha_ultimo_cobro) e;
  update suscripciones set fecha_ultimo_cobro = v_ciclo where id = p_suscripcion_id;

  return v_mov_id;
end;
$function$;

create or replace function public.confirmar_cobro_suscripcion(p_suscripcion_id uuid)
 returns uuid
 language plpgsql
 security definer
as $function$
declare
  v_user_id uuid := auth.uid();
  v_sus suscripciones%rowtype;
  v_tipo_accion text;
  v_nombre_destino text;
  v_mov_id uuid;
  v_ciclo date;
begin
  select * into v_sus from suscripciones
    where id = p_suscripcion_id and user_id = v_user_id;

  if v_sus.id is null then
    raise exception 'Suscripción no encontrada, o no te pertenece';
  end if;

  v_tipo_accion := case when v_sus.target_tipo = 'tarjeta' then 'gasto_credito' else 'gasto_debito' end;

  if v_tipo_accion = 'gasto_credito' then
    update tarjetas set saldo_usado = saldo_usado + v_sus.monto
      where id = v_sus.target_id and user_id = v_user_id
      returning nombre into v_nombre_destino;
  else
    update cuentas set saldo = saldo - v_sus.monto
      where id = v_sus.target_id and user_id = v_user_id
      returning nombre into v_nombre_destino;
  end if;

  if v_nombre_destino is null then
    raise exception 'Cuenta o tarjeta de la suscripción no encontrada';
  end if;

  insert into movimientos (user_id, tipo_accion, target_tipo, target_id, target_nombre, monto, nota, categoria_id)
  values (v_user_id, v_tipo_accion, v_sus.target_tipo, v_sus.target_id, v_nombre_destino, v_sus.monto, v_sus.nombre, v_sus.categoria_id)
  returning id into v_mov_id;

  select e.fecha_referencia into v_ciclo
    from estado_ciclo(v_sus.frecuencia, v_sus.dia_cobro, v_sus.mes_cobro, v_sus.fecha_ultimo_cobro) e;
  update suscripciones set fecha_ultimo_cobro = v_ciclo where id = p_suscripcion_id;

  return v_mov_id;
end;
$function$;
