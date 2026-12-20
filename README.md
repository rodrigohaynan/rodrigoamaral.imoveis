# Rodrigo Amaral | CRM Imobiliário

CRM de atendimento, funil, imóveis e agenda de visitas, para celular e computador.
[Abrir o site](https://rodrigoamaralimoveis.com.br/) · [CRM](https://rodrigoamaralimoveis.com.br/painel)

O mesmo site funciona de dois jeitos:

| | Demonstração | Modo real |
|---|---|---|
| Quando | Sem as variáveis do Supabase | Com as variáveis definidas no Netlify |
| Acesso | Aberto | Login e senha (o mesmo do Cotidiana Atende) |
| Dados | Fictícios, só no navegador | No banco, separados por empresa |
| WhatsApp | Simulado | Conversas do robô ao vivo; resposta pelo CRM ou pelo seu WhatsApp |

## Como o modo real funciona

O CRM usa o mesmo banco do [Cotidiana Atende](https://github.com/rodrigohaynan/coti). O robô de
lá recebe as mensagens e faz a triagem; aqui ficam ficha, funil, agenda, retornos e catálogo.

- Quem chama no WhatsApp do robô vira cliente no CRM, com a ficha preenchida pelas respostas.
  CPF, renda e nascimento não são copiados.
- **Responder** segue o melhor caminho: pelo número do robô, se a janela de 24 horas da Meta
  estiver aberta; senão, abre o seu WhatsApp com o texto pronto e registra no histórico.
- **Registrar contato** serve para Instagram, Facebook, e-mail e ligação: cole o que o cliente
  disse e o CRM extrai cidade, valor, quartos, tipo e finalidade.
- Imóveis cadastrados no CRM ficam disponíveis para o robô pelo código ("cód. 102").
- Excluir um cliente do WhatsApp apaga também as conversas dele no Cotidiana Atende.

## Importar imóvel por link

Em **Imóveis → Importar por link**, cole o endereço do anúncio. O CRM preenche a ficha, mostra as
fotos para escolher e copia as marcadas para o seu banco. Nada é salvo antes da sua revisão.

| Origem | Como funciona |
|---|---|
| InfoImóveis, Chaves na Mão e sites parecidos | Pelo link, com os dados e as fotos que a página mostra |
| IMOVON | Pelo link, direto da consulta pública do anúncio |
| Instagram e Facebook | Não permitem leitura automática: cole a legenda e escolha as fotos da galeria |
| Sites que recusam leitura automática | O CRM avisa e abre a opção de colar o texto |

Telefone, e-mail, CRECI e links de quem anunciou saem da descrição, porque o robô a envia ao
cliente. O imóvel entra como "A confirmar": mude para "Disponível" para o robô oferecer. Importe
só anúncios seus ou de parceiros que autorizaram o uso das fotos.

A leitura roda na função `importar-imovel` do Supabase, que exige login. Depois de mudar
`dist/extrair.js`, copie o arquivo para a pasta da função e publique-a de novo.

## Ativar o modo real

1. No [SQL Editor do Supabase](https://supabase.com/dashboard/project/snfncyzisndrvlftiywy/sql/new),
   cole o conteúdo de [supabase/crm.sql](supabase/crm.sql) e execute. Só acrescenta tabelas.
2. Nas [variáveis do Netlify](https://app.netlify.com/projects/rodrigoamaral-imoveis/configuration/env),
   crie `SUPABASE_URL` e `SUPABASE_ANON_KEY` com os mesmos valores do site `cotidiana-atende`.
   Use a chave pública; o build recusa a chave secreta.
3. Publique de novo e entre com o login do Cotidiana Atende.

Para voltar à demonstração, remova as duas variáveis e publique.

## Limites atuais

- Instagram, Facebook e e-mail são registrados à mão.
- O Google Agenda recebe uma cópia; mudanças feitas lá não voltam.
- Fora da janela de 24 horas, o envio pelo número do robô exige modelo aprovado pela Meta.
- As fontes externas (portais) exigem conferência manual a cada sete dias.

## Desenvolvimento

Sem dependências nem compilação. Requer Node.js 22 ou mais novo para os testes.

```sh
python3 -m http.server 3000 --directory dist
node tests/fluxos.mjs && node tests/nuvem.mjs && node tests/importar.mjs
```

| Arquivo | Conteúdo |
|---|---|
| `dist/core.js` | Regras, extração de dados das mensagens, armazenamento da demonstração |
| `dist/cloud.js` | Login, leitura, gravação e tempo real no Supabase |
| `dist/app.js` | Telas |
| `dist/extrair.js` | Lê características e fotos de uma página ou texto de anúncio |
| `supabase/functions/importar-imovel` | Abre o link com segurança e copia as fotos |
| `dist/vendor/supabase.js` | supabase-js 2.120.1, hospedado no próprio site |
| `scripts/config.mjs` | Build: leva as variáveis do Netlify para `dist/config.js` |
| `supabase/crm.sql` | Tabelas e regras de acesso do CRM |

Os recursos visuais e as licenças estão em [VISUAL.md](VISUAL.md).

## Robô com IA

A página **Robô do WhatsApp** usa a função `robo-ia` do repositório Coti: mostra se a chave está ligada, o
gasto estimado, permite testar a conversa sem enviar nada, define o que o robô precisa saber e liga os avisos
no celular (`dist/sw.js`). A chave `ANTHROPIC_API_KEY` fica só nos segredos do Supabase.

## Instagram Direct

Em **Integrações**, cole o token da conta profissional. As mensagens novas entram em Conversas em até 30
segundos (função `instagram-sincronizar` do repositório Coti) e a resposta sai pelo CRM, dentro de 24 horas
da última mensagem do cliente. O robô só responde no Direct se a chave do cartão estiver ligada.
