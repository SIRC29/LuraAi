# Instalação e execução

1. PostgreSQL: crie um banco `lucrai` e execute `database/schema.sql`.
2. Backend:
   ```bash
   cd backend
   npm install
   # copie .env.example para .env e ajuste DATABASE_URL e JWT_SECRET
   npm run dev
   ```
3. Frontend, em outro terminal:
   ```bash
   npx http-server frontend -p 5500
   ```
   Execute o comando a partir da pasta raiz do projeto.
4. Abra `http://localhost:5500/cadastro.html`, crie usuário e categorias, e registre movimentações.

No Windows PowerShell, a cópia de configuração pode ser feita com `Copy-Item .env.example .env`.
