-- Una meta es una cuenta de ahorro con monto objetivo y fecha opcional.
-- Las cuentas que ya existen quedan igual (sin meta).
alter table public.cuentas
  add column if not exists meta_monto numeric check (meta_monto > 0),
  add column if not exists meta_fecha date;
