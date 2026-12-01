-- Luciano Burger — estrutura simples do cardápio (Supabase / PostgreSQL)
-- Execute no Supabase: SQL Editor > New query > cole e rode. Depois rode seed.sql.

create table if not exists public.products (
  id          text primary key,
  name        text not null,
  description text not null default '',
  category    text not null check (category in ('hamburgueres','especiais','files','porcoes','bebidas','adicionais')),
  price       numeric(10,2),             -- null = "Consultar valor"
  options     jsonb,                     -- ex.: [{"label":"Pequena","price":13}]
  image_url   text,                      -- caminho em /public (images/x.webp) ou URL completa
  art         text,                      -- ilustração usada quando não há foto
  available   boolean not null default true,
  featured    boolean not null default false,
  sort_order  integer not null default 0,
  updated_at  timestamptz not null default now()
);

-- Somente leitura pública do cardápio. Alterações são feitas pelo painel do Supabase (Table Editor).
alter table public.products enable row level security;

drop policy if exists "Cardápio público (leitura)" on public.products;
create policy "Cardápio público (leitura)" on public.products
  for select to anon, authenticated using (true);
