# Divisão da equipe e cronograma

O código-base está implementado e testado. As tarefas abaixo são o que cada
integrante assume para **dominar, revisar, configurar e apresentar** a sua
parte — sem duas pessoas mexendo no mesmo arquivo ao mesmo tempo.

## Tarefas por integrante

### Malcon — Líder e integração
- Criar o projeto no Supabase da equipe e distribuir a `DATABASE_URL` (Session pooler) por canal privado, nunca no grupo aberto.
- Manter o `backend/.env` de referência da equipe (fora do Git) e o `.env.example` atualizado.
- Rodar `npm test` e `npm run test:integracao` antes de cada entrega; abrir issue para quem quebrar.
- Revisar a integração frontend ↔ backend ↔ banco a cada etapa (checklist do GUIA_TESTES.md, seção 3).
- Acompanhar a configuração da IA (com Cristiano) e montar o roteiro da demonstração final.

### Petry — Banco de dados
- Dono de `database/schema.sql`: aplicar no Supabase, explicar cada tabela, restrição e índice.
- Executar e explicar a chave estrangeira composta (categoria do mesmo usuário e tipo) e o `ON DELETE RESTRICT`.
- Manter `database/seed.sql` (ajustar valores/descrições da demonstração, se a equipe quiser outro ramo de negócio).
- Documentar em BANCO_DE_DADOS.md qualquer mudança de modelo.

### Wesley — Design
- Dono de `frontend/css/*`: paleta, tipografia, espaçamentos, responsividade.
- Revisar contraste (WCAG AA) e estados de foco; conferir as 6 telas em 375 px, 768 px e 1280 px.
- Preparar os wireframes/slides da identidade visual para a apresentação.
- Ajustes visuais que exigirem mudança de HTML: combinar com Arthur/Robson antes.

### Cristiano — Backend (regras de negócio)
- Dono de `backend/src/services/*` e `backend/src/utils/financeiro.js`.
- Explicar e, se necessário, estender as regras: resultado, margem, percentuais, variação, categorias em alta, insights.
- Configurar o provedor de IA no `.env` e validar as respostas (INTELIGENCIA_ARTIFICIAL.md).
- Manter os testes unitários de `tests/unitarios/`.

### Arthur — Frontend (dashboard e gráficos)
- Dono de `index.html`, `js/dashboard.js`, `js/graficos.js`, `js/api.js`, `js/ui.js`.
- Garantir que todo texto vindo da API passe por `ui.escapeHtml`.
- Ajustar gráficos (cores, legendas, tooltips) com Wesley.
- Testar os filtros de período e o painel de comparação (itens 20–25 do roteiro).

### Robson — Frontend (formulários) e apresentação
- Dono de `movimentacoes.html`, `categorias.html`, `login.html`, `cadastro.html` e seus scripts.
- Validações de formulário, estados de carregamento e mensagens.
- Preparar e apresentar a demonstração das telas (fluxo: cadastro → categorias → movimentações → dashboard → assistente).

### Victor — Banco de dados e validação
- Executar `database/consultas_teste.sql` e documentar os resultados (prints) para a entrega.
- Testar integridade: inserir valor 0, categoria de outro tipo, excluir categoria em uso — tudo deve falhar.
- Validar o isolamento entre usuários (item 31 do roteiro) pela API e pelo SQL.
- Revisar BANCO_DE_DADOS.md com Petry.

### Yoran — Backend (endpoints e testes de API)
- Dono de `backend/src/routes/*`, `controllers/*`, `middlewares/*`.
- Manter a coleção `docs/LucrAI.postman_collection.json` e os testes de `tests/api/`.
- Garantir que todo endpoint devolve o formato padrão e os códigos da tabela em API.md.
- Apoiar Cristiano nas regras quando um endpoint novo for necessário.

## Cronograma

| Etapa | Entrega | Responsáveis | Situação |
|---|---|---|---|
| 1. Planejamento | arquitetura, telas, contratos da API, modelo do banco | todos | concluída (docs/) |
| 2. Banco + Backend | schema aplicado no Supabase; API completa | Petry, Victor, Cristiano, Yoran | código pronto; **aplicar no Supabase da equipe** |
| 3. Frontend | 6 telas conectadas à API | Arthur, Robson, Wesley | pronto; refinamento visual |
| 4. Integração | fluxo ponta a ponta no navegador | Malcon + todos | roteiro em GUIA_TESTES.md |
| 5. IA | chave configurada, respostas validadas | Cristiano, Malcon | **configurar provedor** |
| 6. Testes e ajustes | automatizados + manuais + responsividade | Yoran, Victor, Wesley | 80 testes passando |
| 7. Apresentação | roteiro, divisão de falas, explicação comercial | Robson, Malcon | a preparar |

## Regras de trabalho

- Branch por tarefa; nunca commitar `.env`.
- Antes de abrir PR: `npm test` verde.
- Mudou contrato da API? Atualize API.md e a coleção do Postman no mesmo PR.
- Dúvida de regra financeira: a fonte é `utils/financeiro.js` + seus testes.
