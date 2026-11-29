-- Bolsillo familiar · migración 002
-- 1) Mensaje opcional en los aportes
-- 2) "Usar la plata": solicitudes de pago que deben aprobar TODOS los miembros

alter table aportes add column if not exists mensaje text check (char_length(mensaje) <= 140);

create table if not exists solicitudes_pago (
  id uuid primary key default gen_random_uuid(),
  meta_id uuid not null references metas(id) on delete cascade,
  solicitante_id uuid not null references miembros(id) on delete cascade,
  monto_usd numeric(14,2) not null check (monto_usd > 0),
  motivo text not null check (char_length(motivo) between 3 and 80),
  destino text not null check (char_length(destino) between 3 and 80),
  estado text not null default 'pendiente' check (estado in ('pendiente','enviado')),
  enviado_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists aprobaciones_pago (
  id uuid primary key default gen_random_uuid(),
  solicitud_id uuid not null references solicitudes_pago(id) on delete cascade,
  miembro_id uuid not null references miembros(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (solicitud_id, miembro_id)             -- un voto por miembro
);

create index if not exists solicitudes_meta_idx on solicitudes_pago(meta_id);
create index if not exists aprobaciones_solicitud_idx on aprobaciones_pago(solicitud_id);

-- Familia a la que pertenece una meta
create or replace function familia_de_meta(meta uuid)
returns uuid
language sql stable security definer set search_path = public
as $$
  select familia_id from metas where id = meta;
$$;

-- Cuando aprueban todos los miembros de la familia, la solicitud pasa a "enviado".
-- Es security definer porque nadie (ni el solicitante) puede cambiar el estado a mano.
create or replace function cerrar_solicitud_si_completa()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  fam uuid;
  total int;
  votos int;
begin
  select familia_de_meta(s.meta_id) into fam from solicitudes_pago s where s.id = new.solicitud_id;
  select count(*) into total from miembros where familia_id = fam;
  select count(*) into votos from aprobaciones_pago where solicitud_id = new.solicitud_id;
  if votos >= total then
    update solicitudes_pago
       set estado = 'enviado', enviado_at = now()
     where id = new.solicitud_id and estado = 'pendiente';
  end if;
  return new;
end;
$$;

drop trigger if exists aprobacion_completa on aprobaciones_pago;
create trigger aprobacion_completa
  after insert on aprobaciones_pago
  for each row execute function cerrar_solicitud_si_completa();

alter table solicitudes_pago enable row level security;
alter table aprobaciones_pago enable row level security;

create policy "ver solicitudes de mi familia" on solicitudes_pago for select
  using (es_miembro_de(familia_de_meta(meta_id)));

-- Solo puedo pedir a MI nombre, en metas de MI familia, y siempre nace "pendiente"
create policy "pedir a nombre propio" on solicitudes_pago for insert
  with check (
    estado = 'pendiente'
    and enviado_at is null
    and exists (
      select 1 from miembros mi
      where mi.id = solicitante_id
        and mi.user_id = auth.uid()
        and mi.familia_id = familia_de_meta(meta_id)
    )
  );
-- Sin política de update/delete: el estado solo cambia por el trigger.

create policy "ver aprobaciones de mi familia" on aprobaciones_pago for select
  using (exists (
    select 1 from solicitudes_pago s
    where s.id = solicitud_id and es_miembro_de(familia_de_meta(s.meta_id))
  ));

-- Solo puedo aprobar con MI voto, en solicitudes de MI familia que sigan pendientes
create policy "aprobar con mi voto" on aprobaciones_pago for insert
  with check (
    exists (
      select 1
      from solicitudes_pago s
      join miembros mi on mi.familia_id = familia_de_meta(s.meta_id)
      where s.id = solicitud_id
        and s.estado = 'pendiente'
        and mi.id = miembro_id
        and mi.user_id = auth.uid()
    )
  );
