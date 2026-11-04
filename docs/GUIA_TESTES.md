# Guia de testes

## 1. Testes automatizados (Jest + Supertest)

```bash
cd backend
npm test                 # unitários + API com banco simulado — não precisa de banco nem rede
npm run test:integracao  # fluxo completo contra o banco do backend/.env
```

| Suíte | Arquivo | Cobre |
|---|---|---|
| Regras financeiras | `tests/unitarios/financeiro.test.js` | resultado, situação, margem (sem divisão por zero), percentuais, variação, categorias em alta, insights |
| Períodos | `tests/unitarios/periodo.test.js` | dias entre datas, período anterior, descrição |
| Validação | `tests/unitarios/validacao.test.js` | datas reais, valores, cadastro, movimentação, período, filtros, pergunta |
| Autenticação | `tests/api/auth.test.js` | cadastro válido/duplicado, hash nunca exposto, 16 categorias criadas, login certo/errado, sem token, token inválido/expirado, usuário apagado, 404 padronizado, JSON malformado, CORS |
| Movimentações e categorias | `tests/api/movimentacoes.test.js` | valor negativo/zero/texto, categoria inválida, data inexistente, categoria de outro usuário (422), tipo diferente (422), criação, isolamento (404), filtros, edição, categoria duplicada, em uso (409) |
| Dashboard | `tests/api/dashboard.test.js` | lucro/prejuízo/equilíbrio, margem null, percentuais, comparação e categorias em alta, período inválido, todo o histórico |
| Assistente | `tests/api/assistente.test.js` | sem dados (não chama a IA), IA não configurada (503), contexto enviado com os totais certos, provedor com erro (502), chave recusada/rede (503), resposta vazia; formatação do contexto |
| Integração | `tests/integracao/fluxo.integracao.test.js` | cadastro → login → categorias padrão → receita/despesa → dashboard → isolamento entre dois usuários → edição → exclusões → assistente |

O banco simulado (`tests/api/dbFalso.js`) responde por trecho do SQL e falha
se uma consulta não tiver resposta registrada, para nenhum teste passar por
acaso. O teste de integração cria usuários com e-mail único e os apaga no fim.

Resultado esperado hoje: **71 testes** no `npm test` e **9** no `test:integracao`.

## 2. Postman / Thunder Client

Importe [`docs/LucrAI.postman_collection.json`](LucrAI.postman_collection.json)
(Thunder Client: *Import → Postman*). A coleção tem a variável `baseUrl`
(`http://localhost:3000/api`) e salva o `token` automaticamente após o login.

Ordem sugerida: Health → Register → Login → Me → Categorias (listar) →
Movimentações (criar, listar, editar, excluir) → Dashboard → Assistente →
casos de erro (valor negativo, sem token, token inválido).

## 3. Roteiro de testes manuais no navegador

Pré-requisito: backend rodando e `schema.sql` aplicado (seed opcional).

### Autenticação
1. `cadastro.html`: cadastrar com senhas diferentes → "As senhas não coincidem".
2. Cadastrar com senha curta → mensagem de 8 caracteres.
3. Cadastrar válido → vai ao login com "Cadastro realizado!".
4. Cadastrar de novo com o mesmo e-mail (maiúsculas diferentes) → "Este e-mail já está cadastrado".
5. Login com senha errada → "E-mail ou senha incorretos".
6. Login correto → dashboard; o nome aparece no cabeçalho.
7. Abrir `index.html` em aba anônima (sem token) → volta ao login.
8. Alterar o token no localStorage para lixo e recarregar → volta ao login com "Sua sessão expirou".
9. Sair → login; voltar com o botão do navegador não reabre o dashboard.

### Categorias
10. Usuário novo tem 16 categorias (5 receita, 11 despesa).
11. Criar "Embalagens" (despesa); tentar "embalagens" de novo → 409.
12. Editar nome; categoria em uso tem o botão Excluir desabilitado e o tipo travado.
13. Excluir categoria sem uso → some da lista.

### Movimentações
14. Trocar o tipo no formulário → o select de categoria mostra só as do tipo.
15. Valor 0 ou negativo → "O valor deve ser maior que zero" (não envia).
16. Cadastrar receita e despesa → aparecem no topo da lista com badge e cor.
17. Editar → formulário preenchido, botão "Salvar alterações", "Cancelar edição".
18. Excluir → confirmação → some; o resumo da lista atualiza.
19. Filtros por tipo, categoria e período; "Limpar" volta à lista completa.

### Dashboard
20. Somar à mão receitas e despesas do período e conferir os 4 cartões (resultado = receitas − despesas; margem = resultado ÷ receitas).
21. Período sem receitas → margem "Não disponível".
22. Período sem movimentações → cartões zerados, estados vazios, análise com orientação.
23. Trocar o período (mês, 30 dias, 3 meses, ano, histórico, personalizado) → tudo recalcula; personalizado com início > fim → mensagem de erro.
24. Gráfico de rosca = tabela "Onde o dinheiro está indo" (mesmos valores e %).
25. Com dois meses de dados, o painel de comparação mostra variações e categorias em alta.

### Assistente
26. Sem `AI_API_KEY`: pergunta → balão vermelho "não está configurada".
27. Com IA: "Qual é minha maior despesa?" → categoria e valor iguais ao dashboard do mesmo período.
28. "Como posso aumentar meu lucro?" → sugestões citando as categorias reais.
29. Período sem dados → resposta do sistema pedindo cadastro.
30. Chave inválida → mensagem de chave recusada; limpar conversa zera o chat.

### Isolamento
31. Dois usuários: o segundo não vê categorias nem movimentações do primeiro;
    usar o `categoria_id` do primeiro numa movimentação do segundo → 422;
    abrir `/api/movimentacoes/<id do primeiro>` com o token do segundo → 404.

### Responsividade
32. Largura de celular (375 px): cartões 2×2, navegação em linha própria,
    formulários em uma coluna, tabelas com rolagem horizontal, chat em coluna.

## 4. Banco

Execute `database/consultas_teste.sql` no SQL Editor: RLS ligado nas três
tabelas; totais do mês iguais aos do dashboard; consulta de isolamento com
0 linhas; os INSERTs de integridade (valor 0, tipo cruzado, e-mail repetido,
excluir categoria em uso) devem falhar.
