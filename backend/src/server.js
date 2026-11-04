require('dotenv').config();
if(!process.env.JWT_SECRET) throw new Error('JWT_SECRET não configurado.');
const app=require('./app');
const port=process.env.PORT||3000;
app.listen(port,()=>console.log(`LucrAI API executando na porta ${port}`));
