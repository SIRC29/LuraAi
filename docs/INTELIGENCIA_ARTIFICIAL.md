# Assistente de IA

Configure `AI_API_KEY`, `AI_BASE_URL` e `AI_MODEL` no `.env`. A implementação utiliza endpoint compatível com OpenAI Chat Completions. O backend monta contexto com totais e agrupamentos financeiros do usuário autenticado e envia instruções para não inventar valores.

A chave nunca vai ao navegador. Sem configuração, o endpoint retorna erro 503 amigável. As respostas da IA devem ser conferidas pelo usuário; não constituem garantia de resultado financeiro.
