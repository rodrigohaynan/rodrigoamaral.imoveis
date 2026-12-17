# Rodrigo Amaral | CRM Imobiliário Inteligente

[Versão de demonstração no Netlify](https://rodrigoamaral-imoveis.netlify.app/)

O painel destaca conversas pendentes, agenda, funil e imóveis disponíveis. A busca global aceita nomes, telefones, trechos de conversa, imóveis e bairros. Use Ctrl + K no computador ou a lupa no celular.

## Primeiro teste

1. Em **Assistente LIA**, escolha **Testar agora**. No celular, abra **Mais** para encontrar a assistente.
2. Confira o texto de exemplo e pressione **Simular recebimento**. Abra a ficha e confira o que a assistente identificou.
3. Na mesma conversa, escolha **Simular cliente**, troque para Instagram Direct e escreva “Quero visitar o primeiro sábado de manhã. É para morar.”. Escolha um dos números oferecidos.
4. Confira o compromisso em **Agenda → Agendadas**. A visita fica pendente de confirmação do corretor. O botão de cópia abre o Google Agenda com os dados para revisão.
5. Para receber outra mensagem do mesmo cliente em um canal diferente, selecione o cadastro existente em **Simular entrada**. Essa associação é manual. O sistema não une pessoas só pelo nome.

## Alcance desta versão

O aplicativo é uma demonstração pública com dados fictícios. As edições ficam no navegador e no endereço em que foram feitas. A versão anterior continua usando a mesma chave de armazenamento. Para obter uma cópia, abra **Configurações → Exportar dados em JSON**. A limpeza dos dados do navegador pode apagar os cadastros. Não insira dados pessoais reais ou credenciais.

A LIA usa regras locais de português, pode interpretar mensagens de forma incompleta e não envia respostas a clientes. A opção de atendimento manual interrompe as respostas automáticas da conversa. O agendamento consulta o calendário interno. A cópia para Google Agenda é manual e não sincroniza mudanças futuras.

Em **Fontes de imóveis**, Imovon, InfoImóveis, Newhous e o perfil profissional no Instagram são referências para vinculação manual por URL. Marque a data da conferência e o estado do imóvel. A simulação só recomenda um imóvel externo se a fonte estiver ativa e a disponibilidade tiver sido conferida nos últimos sete dias. As fotos de exemplo não representam anúncios verificados.

O uso operacional requer autenticação, banco de dados separado por usuário, credenciais no servidor, integrações autorizadas dos canais, sincronização de calendários, validação dos catálogos e um provedor de IA. O painel **Integrações** lista as pendências.

## Desenvolvimento

Sirva a pasta `dist` com um servidor HTTP estático. O Netlify publica essa pasta sem etapa de compilação.

```sh
python3 -m http.server 3000 --directory dist
```

Abra http://localhost:3000. Execute os testes a partir da raiz com Node.js 24.

```sh
node tests/fluxos.mjs
```

As regras e o armazenamento ficam em `dist/core.js`. A interface usa `dist/app.js`, `dist/style.css` e `dist/icons.js`. Os recursos visuais e as licenças estão descritos em [VISUAL.md](VISUAL.md).
