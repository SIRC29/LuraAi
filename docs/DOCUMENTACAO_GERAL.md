# Documentação geral — LucrAI

## Objetivo
Apoiar pequenos negócios na organização e interpretação de receitas e despesas.

## Arquitetura
Navegador → API REST Express → PostgreSQL. Para perguntas financeiras: API → serviço de contexto → provedor de IA → API → navegador.

## Regras
Resultado = receitas - despesas. Margem = resultado / receitas × 100; sem receitas, margem é `null`. Participação por categoria = total da categoria / despesas × 100; sem despesas, percentual é `null`.

## Limitações conhecidas
- Não há recuperação de senha, exportação, anexos ou multiempresa nesta versão.
- O assistente exige chave/modelo compatível configurados.
- A aplicação não possui provisionamento automático do Supabase; use a connection string PostgreSQL.
- Datas e filtros seguem a data informada no banco; configure timezone do ambiente de acordo com a operação.
