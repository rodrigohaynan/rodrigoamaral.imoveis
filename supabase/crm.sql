-- =====================================================================
-- CRM Rodrigo Amaral — tabelas próprias do CRM
--
-- Rode no MESMO projeto Supabase do Cotidiana Atende (SQL Editor → Run).
-- Só acrescenta: nada do Cotidiana Atende é apagado ou alterado.
-- Pode ser executado mais de uma vez.
-- =====================================================================
begin;

create table if not exists public.crm_clientes (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references public.empresas(id) on delete cascade,
  -- contato do WhatsApp; vazio quando o cliente veio de outro canal
  contato_id    uuid references public.contatos(id) on delete cascade,
  nome          text not null,
  telefone      text,
  etapa         text not null default 'Novo contato',
  dados         jsonb not null default '{}'::jsonb,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (empresa_id, contato_id)
);

create table if not exists public.crm_visitas (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references public.empresas(id) on delete cascade,
  cliente_id    uuid not null references public.crm_clientes(id) on delete cascade,
  imovel_id     uuid references public.imoveis(id) on delete set null,
  data          date not null,
  hora          time not null,
  duracao       integer not null default 60 check (duracao between 15 and 1440),
  status        text not null default 'A confirmar'
                check (status in ('A confirmar', 'Confirmada', 'Realizada', 'Cancelada')),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists crm_visitas_agenda_idx on public.crm_visitas(empresa_id, data);
create index if not exists crm_visitas_cliente_idx on public.crm_visitas(cliente_id);

create table if not exists public.crm_config (
  empresa_id    uuid primary key references public.empresas(id) on delete cascade,
  dados         jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

-- Campos do CRM que o robô não usa (banheiros, fonte, data da conferência...)
alter table public.imoveis add column if not exists crm jsonb not null default '{}'::jsonb;

-- ---------------------------------------------------------------------
-- Segurança: só membros da empresa, e só com login
-- ---------------------------------------------------------------------
alter table public.crm_clientes enable row level security;
alter table public.crm_visitas  enable row level security;
alter table public.crm_config   enable row level security;

drop policy if exists crm_clientes_membros on public.crm_clientes;
create policy crm_clientes_membros on public.crm_clientes for all to authenticated
  using (public.eh_membro(empresa_id))
  with check (
    public.eh_membro(empresa_id)
    and (contato_id is null or exists (
      select 1 from public.contatos c
      where c.id = crm_clientes.contato_id and c.empresa_id = crm_clientes.empresa_id))
  );

drop policy if exists crm_visitas_membros on public.crm_visitas;
create policy crm_visitas_membros on public.crm_visitas for all to authenticated
  using (public.eh_membro(empresa_id))
  with check (
    public.eh_membro(empresa_id)
    and exists (
      select 1 from public.crm_clientes c
      where c.id = crm_visitas.cliente_id and c.empresa_id = crm_visitas.empresa_id)
    and (imovel_id is null or exists (
      select 1 from public.imoveis i
      where i.id = crm_visitas.imovel_id and i.empresa_id = crm_visitas.empresa_id))
  );

drop policy if exists crm_config_membros on public.crm_config;
create policy crm_config_membros on public.crm_config for all to authenticated
  using (public.eh_membro(empresa_id))
  with check (public.eh_membro(empresa_id));

revoke all on public.crm_clientes, public.crm_visitas, public.crm_config from anon;
grant select, insert, update, delete
  on public.crm_clientes, public.crm_visitas, public.crm_config to authenticated;

-- ---------------------------------------------------------------------
-- Data de alteração e tempo real
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['crm_clientes', 'crm_visitas', 'crm_config'] loop
    execute format('drop trigger if exists %1$s_atualizado on public.%1$s', t);
    execute format(
      'create trigger %1$s_atualizado before update on public.%1$s
         for each row execute function public.tocar_atualizado_em()', t);
    if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
       and not exists (select 1 from pg_publication_tables
                       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t)
    then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

commit;

-- Faz a API reconhecer as tabelas novas na hora
notify pgrst, 'reload schema';

-- Página pública do imóvel. Só funciona para a empresa que tem um site em
-- config.site, só mostra imóvel disponível e nunca devolve o link de origem.
create or replace function public.imovel_publico(p_empresa uuid, p_codigo text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'codigo', i.codigo, 'titulo', i.titulo, 'tipo', i.tipo,
    'modalidade', coalesce(nullif(i.crm->>'intent', ''), case i.finalidade when 'venda' then 'Comprar' else 'Locação anual' end),
    'bairro', i.bairro, 'cidade', i.cidade, 'uf', i.uf, 'valor', i.valor,
    'quartos', i.quartos, 'banheiros', i.crm->'baths', 'area', i.area_m2, 'descricao', i.descricao,
    -- ficha completa: só estes campos saem. Proprietário, valor mínimo, documentação e endereço ficam de fora
    'detalhes', coalesce((select jsonb_object_agg(d.key, d.value) from jsonb_each(case when jsonb_typeof(i.crm->'details') = 'object' then i.crm->'details' else '{}' end) d
      where d.key in ('suites', 'lavabos', 'parking', 'parkingCovered', 'landArea', 'front', 'floor', 'yearBuilt', 'condition', 'furnished', 'sun', 'condoFee', 'iptu',
        'financing', 'mcmv', 'fgts', 'trade', 'pets', 'availableFrom', 'guarantee', 'condoName', 'reference', 'features')), '{}'::jsonb),
    'endereco', case when i.crm->'details'->>'showAddress' = 'true' then nullif(i.crm->>'address', '') end,
    -- sem autorização para mostrar o endereço, o ponto é arredondado para cerca de 500 m
    'ponto', case when i.crm->'details'->>'lat' ~ '^-?[0-9.]+$' and i.crm->'details'->>'lng' ~ '^-?[0-9.]+$' then
      case when i.crm->'details'->>'showAddress' = 'true'
        then jsonb_build_object('lat', (i.crm->'details'->>'lat')::numeric, 'lng', (i.crm->'details'->>'lng')::numeric, 'exato', true)
        else jsonb_build_object('lat', round((i.crm->'details'->>'lat')::numeric * 200) / 200, 'lng', round((i.crm->'details'->>'lng')::numeric * 200) / 200, 'exato', false) end end,
    'capa', i.foto_url, 'fotos', coalesce(i.crm->'photos', '[]'::jsonb),
    -- até 4 outros disponíveis: mesma modalidade primeiro, depois o preço mais próximo
    'outros', coalesce((
      select jsonb_agg(o.dados) from (
        select jsonb_build_object('codigo', x.codigo, 'titulo', x.titulo, 'bairro', x.bairro, 'cidade', x.cidade,
          'valor', x.valor, 'capa', x.foto_url, 'quartos', x.quartos, 'area', x.area_m2,
          'modalidade', case x.finalidade when 'venda' then 'Comprar' else 'Locação anual' end) as dados
        from public.imoveis x
        where x.empresa_id = i.empresa_id and x.id <> i.id and x.ativo and x.foto_url is not null
        order by (x.finalidade = i.finalidade) desc, abs(coalesce(x.valor, 0) - coalesce(i.valor, 0)) limit 4) o
    ), '[]'::jsonb))
  from public.imoveis i join public.empresas e on e.id = i.empresa_id
  where i.empresa_id = p_empresa and lower(i.codigo) = lower(trim(p_codigo))
    and coalesce(e.config->>'site', '') <> ''
    -- temporada fica com ativo = false para o robô, mas pode ter página
    and (i.ativo or (i.crm->>'intent' = 'Temporada' and i.crm->>'status' = 'Disponível'))
  limit 1;
$$;
revoke execute on function public.imovel_publico(uuid, text) from public;
grant execute on function public.imovel_publico(uuid, text) to anon, authenticated, service_role;

-- Catálogo público: a página inicial do site. Mesmas regras de imovel_publico:
-- só empresa com config.site, só imóvel disponível, sem link de origem nem descrição.
create or replace function public.catalogo_publico(p_empresa uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(c.dados order by c.criado_em desc), '[]'::jsonb) from (
    select i.criado_em, jsonb_build_object(
      'codigo', i.codigo, 'titulo', i.titulo, 'tipo', i.tipo,
      'modalidade', coalesce(nullif(i.crm->>'intent', ''), case i.finalidade when 'venda' then 'Comprar' else 'Locação anual' end),
      'bairro', i.bairro, 'cidade', i.cidade, 'uf', i.uf, 'valor', i.valor,
      'quartos', i.quartos, 'banheiros', i.crm->'baths', 'area', i.area_m2, 'capa', i.foto_url) as dados
    from public.imoveis i join public.empresas e on e.id = i.empresa_id
    where i.empresa_id = p_empresa and coalesce(e.config->>'site', '') <> ''
      and (i.ativo or (i.crm->>'intent' = 'Temporada' and i.crm->>'status' = 'Disponível'))
    order by i.criado_em desc limit 300) c;
$$;
revoke execute on function public.catalogo_publico(uuid) from public;
grant execute on function public.catalogo_publico(uuid) to anon, authenticated, service_role;
