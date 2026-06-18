create extension if not exists pgcrypto;

create type appointment_status as enum ('pendiente', 'confirmada', 'atendida', 'cancelada');

create table services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10, 2) not null check (price >= 0),
  duration integer not null check (duration > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table barbers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  photo_url text,
  commission_rate numeric(5, 2) not null default 40,
  base_salary numeric(10, 2) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table barber_services (
  barber_id uuid not null references barbers(id) on delete cascade,
  service_id uuid not null references services(id) on delete cascade,
  primary key (barber_id, service_id)
);

create table clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  notes text,
  created_at timestamptz not null default now()
);

create table business_hours (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid references barbers(id) on delete cascade,
  weekday integer not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  unique (barber_id, weekday)
);

create table blocked_times (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references barbers(id) on delete cascade,
  block_date date not null,
  start_time time not null,
  end_time time not null,
  reason text not null default 'Bloqueo manual',
  created_at timestamptz not null default now()
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id),
  service_id uuid not null references services(id),
  barber_id uuid not null references barbers(id),
  appointment_date date not null,
  appointment_time time not null,
  notes text,
  status appointment_status not null default 'pendiente',
  created_at timestamptz not null default now()
);

create index appointments_barber_date_idx on appointments(barber_id, appointment_date);
create index appointments_client_idx on appointments(client_id);
create index blocked_times_barber_date_idx on blocked_times(barber_id, block_date);
create index business_hours_barber_weekday_idx on business_hours(barber_id, weekday);

alter table services enable row level security;
alter table barbers enable row level security;
alter table barber_services enable row level security;
alter table clients enable row level security;
alter table appointments enable row level security;
alter table business_hours enable row level security;
alter table blocked_times enable row level security;

create policy "Public can read active services" on services
  for select using (active = true);

create policy "Public can read active barbers" on barbers
  for select using (active = true);

create policy "Public can read barber services" on barber_services
  for select using (true);

create policy "Public can read business hours" on business_hours
  for select using (is_open = true);

create policy "Public can read blocked times" on blocked_times
  for select using (true);

create policy "Public can create clients" on clients
  for insert with check (true);

create policy "Public can create appointments" on appointments
  for insert with check (status = 'pendiente');

create policy "Admins can manage services" on services
  for all to authenticated using (true) with check (true);

create policy "Admins can manage barbers" on barbers
  for all to authenticated using (true) with check (true);

create policy "Admins can manage barber services" on barber_services
  for all to authenticated using (true) with check (true);

create policy "Admins can manage clients" on clients
  for all to authenticated using (true) with check (true);

create policy "Admins can manage appointments" on appointments
  for all to authenticated using (true) with check (true);

create policy "Admins can manage business hours" on business_hours
  for all to authenticated using (true) with check (true);

create policy "Admins can manage blocked times" on blocked_times
  for all to authenticated using (true) with check (true);

insert into services (id, name, price, duration, active) values
  ('11111111-1111-4111-8111-111111111111', 'Corte', 250, 45, true),
  ('22222222-2222-4222-8222-222222222222', 'Corte + barba', 350, 60, true);

insert into barbers (id, name, active) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Ramón', true),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'César', true),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Luis', true);

insert into barber_services (barber_id, service_id) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '22222222-2222-4222-8222-222222222222'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '22222222-2222-4222-8222-222222222222'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '11111111-1111-4111-8111-111111111111');

insert into business_hours (barber_id, weekday, start_time, end_time, is_open)
select barber_id, weekday, start_time, end_time, true
from (
  values
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid, '10:00'::time, '20:00'::time),
    ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid, '11:00'::time, '19:00'::time),
    ('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, '10:00'::time, '18:00'::time)
) as barber_hours(barber_id, start_time, end_time)
cross join generate_series(1, 6) as weekday;
