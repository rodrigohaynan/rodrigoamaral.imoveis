-- Página pública do imóvel com a ficha completa (atualiza a função de crm.sql)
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
