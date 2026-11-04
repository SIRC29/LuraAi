# Backend

O backend separa `routes`, `controllers`, `services`, `middlewares`, `config` e `utils`. Controllers validam entrada e formatam respostas; services executam regras e consultas parametrizadas; middleware JWT identifica o usuário antes das rotas privadas.

Todas as consultas de categorias e movimentações filtram pelo usuário autenticado. A API de IA é chamada exclusivamente no servidor.
