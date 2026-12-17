# Rodrigo Amaral | CRM Imobiliário Inteligente

Central demonstrativa de atendimento e relacionamento imobiliário, com catálogo de múltiplas fontes, funil, agenda e assistente LIA.

## Executar localmente

O aplicativo não depende de build ou instalação de pacotes. Sirva a pasta `dist` com um servidor HTTP estático:

```sh
python3 -m http.server 3000 --directory dist
```

Abra http://localhost:3000.

## Netlify

O arquivo `netlify.toml` define `dist` como diretório de publicação; não há comando de build necessário.

## Estado das integrações

Esta é uma versão demonstrativa, com registros fictícios e armazenamento local no navegador. A LIA usa regras de simulação, sem conexão com modelos de IA, WhatsApp Business, Instagram, Messenger ou e-mail. As fontes externas são referências cadastradas, não estoque sincronizado. A agenda interna permite abrir um evento no Google Agenda para revisão manual; não existe sincronização automática. Não cadastre dados reais de clientes nesta versão pública.

## Próximas etapas

Autenticação, banco de dados seguro, IA com memória, webhooks e APIs oficiais, sincronização de agenda e conectores de catálogo autorizados.
