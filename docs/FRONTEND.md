# Frontend (HTML + CSS + JavaScript puro)

Sem framework e sem build: os arquivos são servidos como estão. Por padrão o
próprio backend serve a pasta `frontend/` em `http://localhost:3000/`.

## Telas

| Arquivo | Script | O que faz |
|---|---|---|
| `login.html` | `auth.js` | e-mail + senha (com botão mostrar/ocultar), mensagens de validação, link para cadastro; já logado → dashboard |
| `cadastro.html` | `auth.js` | nome, e-mail, senha e confirmação (ambas com botão mostrar/ocultar); sucesso → login com aviso |
| `index.html` | `dashboard.js` + `graficos.js` | 4 indicadores, análise financeira (fatos/alertas/sugestões), gráfico de rosca por categoria, barras por mês, tabela de participação, comparação com período anterior (gráfico + lista + categorias em alta), recentes, filtro de período (este mês, 30 dias, 3 meses, ano, todo o histórico, personalizado) |
| `movimentacoes.html` | `movimentacoes.js` | formulário (tipo → categorias do tipo), lista com filtros (tipo, categoria, período), resumo da lista, editar (mesmo formulário), excluir com confirmação |
| `categorias.html` | `categorias.js` | formulário, duas tabelas (receita/despesa) com quantidade de movimentações, editar, excluir (desabilitado quando em uso) |
| `assistente.html` | `assistente.js` | chat com histórico da sessão (sessionStorage), período analisado, perguntas sugeridas, indicador "digitando", erros em balão, limpar conversa |

Todas as páginas privadas têm `<body data-privada="true">`: `auth.js`
redireciona ao login quando não há token e monta o cabeçalho (nome do usuário,
link ativo, botão Sair).

## Arquivos JavaScript (ordem de carregamento)

| Arquivo | Responsabilidade |
|---|---|
| `js/tema.js` | carregado sem `defer` no `<head>`: aplica o tema salvo (`lucrai_tema` no localStorage: `claro`, `escuro` ou `sistema`) antes da primeira pintura, via `data-tema` no `<html>`; expõe `tema.definir/preferencia/atual` e dispara o evento `lucrai:tema` |
| `js/config.js` | `API_URL` (detecta se a página é servida pelo backend ou por Live Server/http-server) e nomes das chaves do localStorage. Sem segredos. |
| `js/api.js` | `api.get/post/put/del`: monta URL e query, envia o Bearer, interpreta `{ success, data, error }`, lança `Error` com `message`, `status` e `detalhes`; 401 em rota privada → limpa a sessão e volta ao login |
| `js/ui.js` | formatação (moeda, percentual, data, mês), `escapeHtml` (toda string da API passa por aqui antes de virar HTML), mensagens, estados vazio/carregando, `intervaloPeriodo`, `botaoCarregando` |
| `js/auth.js` | login, cadastro, logout, proteção das páginas, capa/abas (nome, inicial do avatar, aba ativa), botão mostrar/ocultar senha (`[data-alternar-senha]`) |
| `js/configuracoes.js` | botão de engrenagem (`[data-config]`, na capa e nas telas de acesso): monta o menu "Configurações" com o controle Claro / Escuro / Sistema; fecha com Esc ou clique fora |
| `js/chat.js` | `chatIA.criar(...)`: lógica do chat compartilhada pela tela Assistente e pelo flutuante — conversa no sessionStorage, envio com período/tela/últimas falas, indicador "digitando", formatação segura da resposta (parágrafos, listas, negrito) e balão de erro com "Tentar novamente" |
| `js/assistente-flutuante.js` | botão fixo no canto inferior direito das telas internas que abre um mini chat com a IA (via `chat.js`); mesma conversa da tela Assistente, envia a tela atual (`tela`) ao backend; fica aberto ao trocar de página; não é carregado em `assistente.html` |
| `js/graficos.js` | Chart.js: `categorias` (rosca), `historico` (barras), `comparacao` (barras horizontais); lê as cores dos tokens do CSS (`--cat-1..6`, `--grafico-*`) na hora de desenhar e redesenha ao mudar o período ou o tema |
| `js/dashboard.js`, `movimentacoes.js`, `categorias.js`, `assistente.js` | lógica de cada tela |

## CSS

| Arquivo | Conteúdo |
|---|---|
| `css/style.css` | tokens (cores, fonte, raios) e o tema escuro (`:root[data-tema='escuro']` redefine os tokens), menu de configurações, capa do fichário com as abas (navegação lateral; no celular vira faixa de abas no alto), página/folhas, formulários, botões, tabelas, responsivo |
| `css/login.css` | telas de acesso: capa com demonstrativo ilustrativo + folha do formulário |
| `css/dashboard.css` | demonstrativo do período (receitas − despesas = resultado, margem), gráficos, análise financeira, barras de participação, comparação |
| `css/componentes.css` | mensagens, badges, estados vazio/carregando, chips, chat, assistente flutuante |

Conceito visual ("a pasta do contador") e tokens estão em `DESIGN.md` na raiz.
Tema claro e escuro: a preferência fica no navegador (`localStorage`), o padrão
acompanha o sistema e a troca cruza as cores em 220 ms; a paleta das categorias
tem uma versão por tema, as duas validadas para daltonismo.
Verde = receita/positivo, vermelho = despesa/negativo, âmbar = alerta.
Fonte Hanken Grotesk (Google Fonts, liberada na CSP do backend), com numerais
tabulares nos valores. Responsivo em 860 px (abas no alto, uma coluna) e
600 px (abas com ícone sobre o texto, formulários em coluna única).

## Contrato com o backend

Os nomes dos campos são os mesmos da API (`categoria_id`, `descricao`,
`valor`, `data`...). Valores chegam como número e datas como `AAAA-MM-DD`;
a formatação para `R$` e `DD/MM/AAAA` é feita no `ui.js`.

A data "hoje" dos filtros é calculada no fuso do navegador (`ui.hojeLocal`),
sem `toISOString()` (que usa UTC e erraria perto da meia-noite).

## Como servir de outra forma

- **Live Server (VS Code)** em `frontend/`: abre na porta 5500; `config.js` aponta para `localhost:3000`.
- **http-server**: `npx http-server frontend -p 8080`.
- Outra porta: adicione a origem em `FRONTEND_ORIGIN` no `backend/.env`.

Abrir os arquivos direto do disco (`file://`) também funciona para as telas,
mas alguns navegadores bloqueiam `fetch` a partir de `file://`; prefira um
servidor.
