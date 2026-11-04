// -----------------------------------------------------------------------------
// Categorias criadas automaticamente para cada usuário novo.
// O usuário pode renomear, excluir (se não estiverem em uso) ou criar outras.
// -----------------------------------------------------------------------------
const CATEGORIAS_PADRAO = [
  // Receitas
  { nome: 'Vendas', tipo: 'receita' },
  { nome: 'Serviços', tipo: 'receita' },
  { nome: 'Produtos', tipo: 'receita' },
  { nome: 'Investimentos', tipo: 'receita' },
  { nome: 'Outros', tipo: 'receita' },

  // Despesas
  { nome: 'Aluguel', tipo: 'despesa' },
  { nome: 'Energia', tipo: 'despesa' },
  { nome: 'Água', tipo: 'despesa' },
  { nome: 'Internet', tipo: 'despesa' },
  { nome: 'Funcionários', tipo: 'despesa' },
  { nome: 'Fornecedores', tipo: 'despesa' },
  { nome: 'Transporte', tipo: 'despesa' },
  { nome: 'Marketing', tipo: 'despesa' },
  { nome: 'Impostos', tipo: 'despesa' },
  { nome: 'Manutenção', tipo: 'despesa' },
  { nome: 'Outros', tipo: 'despesa' },
];

module.exports = { CATEGORIAS_PADRAO };
