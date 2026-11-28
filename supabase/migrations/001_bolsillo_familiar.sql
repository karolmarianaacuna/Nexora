-- Bolsillo familiar · esquema para Supabase
-- Cada miembro aporta desde SU cuenta: la base solo registra aportes,
-- nadie maneja la plata de otro (evita "captación de recursos").

create table if not exists familias (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  created_at timestamptz not null default now()
);

create table if not exists miembros (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid not null references familias(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  nombre text not null,
  etiqueta text not null default 'Familiar',      -- "Hermano", "Primo"... (el usuario actual se muestra como "Tú")
  pais char(2) not null,                         -- CO, AR, ES...
  moneda char(3) not null,                       -- COP, ARS, EUR...
  color text,
  foto_url text,
  created_at timestamptz not null default now(),
  unique (familia_id, user_id)
);

create table if not exists metas (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid not null references familias(id) on delete cascade,
  nombre text not null,
  descripcion text,
  icono text not null default 'vivienda'
    check (icono in ('vivienda','educacion','viaje','emergencia','emprendimiento')),
  objetivo_usd numeric(14,2) not null check (objetivo_usd > 0),
  aporte_mensual_usd numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists aportes (
  id uuid primary key default gen_random_uuid(),
  meta_id uuid not null references metas(id) on delete cascade,
  miembro_id uuid not null references miembros(id) on delete cascade,
  monto_local numeric(18,2) not null check (monto_local > 0),
  moneda char(3) not null,
  monto_usd numeric(14,2) not null check (monto_usd > 0),
  tasa numeric(18,6) not null,                   -- unidades de moneda local por 1 USD
  created_at timestamptz not null default now()
);

create index if not exists aportes_meta_idx on aportes(meta_id);
create index if not exists miembros_user_idx on miembros(user_id);

-- ¿El usuario autenticado pertenece a esta familia?
create or replace function es_miembro_de(fam uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from miembros where familia_id = fam and user_id = auth.uid());
$$;

alter table familias enable row level security;
alter table miembros enable row level security;
alter table metas    enable row level security;
alter table aportes  enable row level security;

create policy "ver mi familia" on familias for select using (es_miembro_de(id));
create policy "ver miembros de mi familia" on miembros for select using (es_miembro_de(familia_id));
create policy "ver metas de mi familia" on metas for select using (es_miembro_de(familia_id));
create policy "crear metas en mi familia" on metas for insert with check (es_miembro_de(familia_id));

create policy "ver aportes de mi familia" on aportes for select
  using (exists (select 1 from metas m where m.id = meta_id and es_miembro_de(m.familia_id)));

-- Solo puedo registrar aportes a MI nombre y en metas de MI familia
create policy "aportar a nombre propio" on aportes for insert
  with check (
    exists (select 1 from miembros mi where mi.id = miembro_id and mi.user_id = auth.uid())
    and exists (
      select 1 from metas m join miembros mi on mi.familia_id = m.familia_id
      where m.id = meta_id and mi.id = miembro_id
    )
  );
