# Guia de testes

## Automatizados
No diretório `backend`, execute `npm test`. Os testes cobrem health check, 404 e proteção sem token. Eles não substituem testes de integração com banco real.

## Testes manuais sugeridos
1. Cadastrar conta; tentar repetir e-mail.
2. Entrar com senha correta e incorreta.
3. Criar categorias de receita e despesa.
4. Criar, editar e excluir movimentações.
5. Tentar valor zero/negativo e categoria de tipo incorreto.
6. Conferir totais do dashboard com uma soma manual.
7. Testar dois usuários e confirmar isolamento.
8. Configurar IA e perguntar sobre maior despesa; comparar números com o dashboard.
