------------------------------------------------------------------
-- measured_at passa a guardar o fuso horário (timestamptz)
------------------------------------------------------------------
-- Antes a coluna era "timestamp without time zone" com default now(), que grava em UTC.
-- O app lia esse valor como hora local, então uma medição feita às 07:00 aparecia como 10:00.
-- Os valores já gravados estão em UTC (vieram do default now()), por isso a conversão usa 'UTC'.

alter table public.glucose_logs
  alter column measured_at type timestamptz using measured_at at time zone 'UTC',
  alter column measured_at set default now();

alter table public.blood_pressure_logs
  alter column measured_at type timestamptz using measured_at at time zone 'UTC',
  alter column measured_at set default now();
