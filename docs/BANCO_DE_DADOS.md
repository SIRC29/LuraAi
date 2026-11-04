# Banco de dados

Execute `database/schema.sql` no PostgreSQL. `usuarios` guarda o hash bcrypt, nunca a senha original. `categorias` pertence a um usuário e possui tipo. `movimentacoes` referencia categoria, usuário e tipo em conjunto, impedindo associação cruzada ou tipo incompatível.

Valores usam `NUMERIC(14,2)`, datas usam `DATE`, identificadores usam UUID. Índices favorecem consultas por usuário e data. O banco também valida valor positivo e tipos permitidos.
