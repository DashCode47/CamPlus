-- =====================================================================
-- CamPlus · Datos del auto en Viajes (A3 de docs/AUDITORIA_UX.md)
-- ---------------------------------------------------------------------
-- El auto y la placa van en su propia tabla porque los viajes los lee
-- cualquiera: estos datos solo los ven el conductor y quien fue aceptado.
-- Se puede ejecutar más de una vez.
-- =====================================================================
create table if not exists public.trip_vehicles (
  trip_id uuid primary key references public.trips(id) on delete cascade,
  model text not null check (char_length(btrim(model)) between 2 and 60),
  color text check (char_length(color) <= 30),
  plate text check (char_length(plate) <= 12),
  created_at timestamptz not null default now()
);
alter table public.trip_vehicles enable row level security;
revoke all on public.trip_vehicles from anon, authenticated;
grant select, insert, update on public.trip_vehicles to authenticated;

drop policy if exists "Driver and accepted passengers see the vehicle" on public.trip_vehicles;
create policy "Driver and accepted passengers see the vehicle" on public.trip_vehicles
  for select to authenticated using (
    exists (select 1 from public.trips t where t.id = trip_id and t.driver_id = (select auth.uid()))
    or exists (select 1 from public.trip_requests r
               where r.trip_id = trip_vehicles.trip_id
                 and r.passenger_id = (select auth.uid()) and r.status = 'ACCEPTED')
  );

drop policy if exists "Drivers add their vehicle" on public.trip_vehicles;
create policy "Drivers add their vehicle" on public.trip_vehicles
  for insert to authenticated with check (
    exists (select 1 from public.trips t where t.id = trip_id and t.driver_id = (select auth.uid()))
  );

drop policy if exists "Drivers update their vehicle" on public.trip_vehicles;
create policy "Drivers update their vehicle" on public.trip_vehicles
  for update to authenticated using (
    exists (select 1 from public.trips t where t.id = trip_id and t.driver_id = (select auth.uid()))
  ) with check (
    exists (select 1 from public.trips t where t.id = trip_id and t.driver_id = (select auth.uid()))
  );

-- Antes se podía crear una solicitud ya aceptada, sin pasar por el conductor.
alter policy "Authenticated users can create trip requests" on public.trip_requests
  with check (auth.uid() = passenger_id and status = 'PENDING');
