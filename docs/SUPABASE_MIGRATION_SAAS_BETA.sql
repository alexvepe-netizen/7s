-- Migración sugerida para beta SaaS.
-- Ejecutar en Supabase SQL Editor.

alter table core.suscripciones
add column if not exists analisis_usados integer default 0,
add column if not exists auditorias_guiadas_usadas integer default 0,
add column if not exists stripe_customer_id text,
add column if not exists stripe_subscription_id text,
add column if not exists updated_at timestamptz default now();

create index if not exists idx_suscripciones_user_id on core.suscripciones(user_id);
create index if not exists idx_suscripciones_stripe_subscription_id on core.suscripciones(stripe_subscription_id);

alter table core.historial_consultas
add column if not exists tipo text,
add column if not exists score integer,
add column if not exists metadata jsonb default '{}'::jsonb;

create index if not exists idx_historial_user_id_created_at on core.historial_consultas(user_id, created_at desc);
create index if not exists idx_historial_tipo on core.historial_consultas(tipo);

-- Asegurar columnas enriquecidas en base jurídica.
alter table core.base_juridica
add column if not exists clasificacion text,
add column if not exists mecanismo_compra text,
add column if not exists suministro text,
add column if not exists adquisicion text,
add column if not exists obras text,
add column if not exists servicios text,
add column if not exists concesion text,
add column if not exists vector_base text,
add column if not exists tipo_norma text;

-- Recomendación RLS: validar según tus políticas actuales antes de activar en producción.
-- Las APIs con token anon + RLS deben permitir a cada usuario leer solo su propia información.

-- Columnas nuevas para filtrar RAG por marco de compra.
alter table core.base_juridica
add column if not exists modalidad_compra text,
add column if not exists tipo_contrato text;

-- Índices opcionales: puedes agregarlos después con pg_trgm si necesitas optimizar búsquedas ILIKE.

-- Función RAG con filtros opcionales por modalidad de compra y tipo de contrato.
create or replace function core.match_documents(
  query_embedding vector(1536),
  match_count int default 10,
  modalidad_filter text default null,
  tipo_contrato_filter text default null
)
returns table (
  id bigint,
  texto text,
  fuente text,
  tipo text,
  norma text,
  capitulo text,
  parrafo text,
  articulo text,
  tema text,
  subtema text,
  palabras_clave text,
  resumen text,
  url text,
  clasificacion text,
  mecanismo_compra text,
  modalidad_compra text,
  tipo_contrato text,
  suministro text,
  adquisicion text,
  obras text,
  servicios text,
  concesion text,
  vector_base text,
  tipo_norma text,
  similarity float
)
language sql
stable
as $$
  select
    bj.id,
    bj.texto,
    bj.fuente,
    bj.tipo,
    bj.norma,
    bj.capitulo,
    bj.parrafo,
    bj.articulo,
    bj.tema,
    bj.subtema,
    bj.palabras_clave,
    bj.resumen,
    bj.url,
    bj.clasificacion,
    bj.mecanismo_compra,
    bj.modalidad_compra,
    bj.tipo_contrato,
    bj.suministro,
    bj.adquisicion,
    bj.obras,
    bj.servicios,
    bj.concesion,
    bj.vector_base,
    bj.tipo_norma,
    1 - (bj.embedding <=> query_embedding) as similarity
  from core.base_juridica bj
  where bj.embedding is not null
    and (
      modalidad_filter is null
      or modalidad_filter = ''
      or coalesce(bj.modalidad_compra, '') ilike '%' || modalidad_filter || '%'
      or coalesce(bj.modalidad_compra, '') ilike '%Todos%'
      or coalesce(bj.modalidad_compra, '') ilike '%No directo%'
    )
    and (
      tipo_contrato_filter is null
      or tipo_contrato_filter = ''
      or coalesce(bj.tipo_contrato, '') ilike '%' || tipo_contrato_filter || '%'
      or coalesce(bj.tipo_contrato, '') ilike '%Todos%'
    )
  order by bj.embedding <=> query_embedding
  limit match_count;
$$;
