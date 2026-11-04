const v = require('../../src/utils/validacao');

const UUID = '3f2b7a2e-4c1d-4e6a-9b3f-1a2b3c4d5e6f';

describe('Validação (utils/validacao)', () => {
  test('ehDataIso aceita datas reais e rejeita inválidas', () => {
    expect(v.ehDataIso('2026-02-28')).toBe(true);
    expect(v.ehDataIso('2026-02-30')).toBe(false);
    expect(v.ehDataIso('2026-13-01')).toBe(false);
    expect(v.ehDataIso('01/10/2026')).toBe(false);
    expect(v.ehDataIso(20261001)).toBe(false);
  });

  test('ehValorPositivo', () => {
    expect(v.ehValorPositivo(10)).toBe(true);
    expect(v.ehValorPositivo('150.50')).toBe(true);
    expect(v.ehValorPositivo(0)).toBe(false);
    expect(v.ehValorPositivo(-5)).toBe(false);
    expect(v.ehValorPositivo('abc')).toBe(false);
    expect(v.ehValorPositivo('')).toBe(false);
    expect(v.ehValorPositivo(Infinity)).toBe(false);
  });

  test('validarCadastro normaliza e-mail e exige senha de 8', () => {
    const ok = v.validarCadastro({ nome: '  Maria ', email: 'MARIA@Exemplo.com', senha: 'Senha@123' });
    expect(ok.erros).toEqual([]);
    expect(ok.dados).toEqual({ nome: 'Maria', email: 'maria@exemplo.com', senha: 'Senha@123' });

    const ruim = v.validarCadastro({ nome: 'M', email: 'nao-e-email', senha: '123' });
    expect(ruim.erros).toHaveLength(3);
  });

  test('validarMovimentacao', () => {
    const ok = v.validarMovimentacao({ tipo: 'despesa', categoria_id: UUID, descricao: ' Luz ', valor: '89.999', data: '2026-10-10' });
    expect(ok.erros).toEqual([]);
    expect(ok.dados).toEqual({ tipo: 'despesa', categoria_id: UUID, descricao: 'Luz', valor: 90, data: '2026-10-10' });

    expect(v.validarMovimentacao({ tipo: 'gasto', categoria_id: 'x', descricao: '', valor: -1, data: 'ontem' }).erros).toHaveLength(5);
    expect(v.validarMovimentacao({ tipo: 'receita', categoria_id: UUID, descricao: 'Venda', valor: 0, data: '2026-10-10' }).erros).toEqual(['O valor deve ser um número maior que zero.']);
  });

  test('validarPeriodo', () => {
    expect(v.validarPeriodo({}).dados).toEqual({ inicio: null, fim: null });
    expect(v.validarPeriodo({ inicio: '2026-10-01', fim: '2026-10-31' }).erros).toEqual([]);
    expect(v.validarPeriodo({ inicio: '2026-11-01', fim: '2026-10-31' }).erros).toEqual(['A data inicial não pode ser maior que a final.']);
    expect(v.validarPeriodo({ inicio: '2026-10-99' }).erros).toHaveLength(1);
  });

  test('validarFiltrosMovimentacoes e validarPergunta', () => {
    expect(v.validarFiltrosMovimentacoes({ tipo: 'receita', categoria_id: UUID }).erros).toEqual([]);
    expect(v.validarFiltrosMovimentacoes({ tipo: 'outro' }).erros).toHaveLength(1);
    expect(v.validarFiltrosMovimentacoes({ categoria_id: '123' }).erros).toHaveLength(1);

    expect(v.validarPergunta({ pergunta: 'Qual é minha maior despesa?' }).erros).toEqual([]);
    expect(v.validarPergunta({ pergunta: '' }).erros).toEqual(['Digite uma pergunta.']);
    expect(v.validarPergunta({ pergunta: 'x'.repeat(1501) }).erros).toHaveLength(1);
  });
});
