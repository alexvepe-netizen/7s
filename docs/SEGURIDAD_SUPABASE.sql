-- ============================================================
-- SEGURIDAD SUPABASE - PavLex SaaS Beta
-- Ejecutar en Supabase SQL Editor.
-- Recomendado después de subir el ZIP seguro y configurar SERVICE ROLE en Vercel.
-- ============================================================

-- 1) RLS obligatorio
alter table core.base_juridica enable row level security;
alter table core.historial_consultas enable row level security;
alter table core.suscripciones enable row level security;

-- 2) Base jurídica: cerrar lectura directa desde frontend.
-- Las rutas /api usan service role; el cliente ya no necesita leer esta tabla directamente.
drop policy if exists "Usuarios autenticados pueden leer" on core.base_juridica;
drop policy if exists "Bloqueo total" on core.base_juridica;

create policy "base_juridica bloqueada para clientes"
on core.base_juridica
for all
to public
using (false)
with check (false);

-- 3) Historial: cada usuario solo ve e inserta lo propio.
drop policy if exists "select historial propio" on core.historial_consultas;
drop policy if exists "insert historial propio" on core.historial_consultas;

create policy "select historial propio"
on core.historial_consultas
for select
to authenticated
using (auth.uid() = user_id);

create policy "insert historial propio"
on core.historial_consultas
for insert
to authenticated
with check (auth.uid() = user_id);

-- 4) Suscripciones: usuario puede leer solo la propia.
-- Las escrituras de plan/estado/contadores deben hacerse por backend con service role.
drop policy if exists "read own subscription" on core.suscripciones;

create policy "read own subscription"
on core.suscripciones
for select
to authenticated
using (auth.uid() = user_id);

-- 5) Índices para seguridad/rendimiento.
create index if not exists idx_historial_user_tipo_created
on core.historial_consultas (user_id, tipo, created_at desc);

create index if not exists idx_historial_user_created
on core.historial_consultas (user_id, created_at desc);

create index if not exists idx_suscripciones_user_id
on core.suscripciones (user_id);

create index if not exists idx_base_juridica_mapa
on core.base_juridica (mapa)
where mapa is not null;

-- 6) Verificación: debe quedar solo una función match_documents.
select
  n.nspname as schema,
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as argumentos
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'core'
  and p.proname = 'match_documents'
order by argumentos;

notify pgrst, 'reload schema';
