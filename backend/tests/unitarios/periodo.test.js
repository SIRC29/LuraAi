const periodo = require('../../src/utils/periodo');

describe('Períodos (utils/periodo)', () => {
  test('diasEntre conta inicio e fim', () => {
    expect(periodo.diasEntre('2026-10-01', '2026-10-31')).toBe(31);
    expect(periodo.diasEntre('2026-10-05', '2026-10-05')).toBe(1);
    expect(periodo.diasEntre('2026-02-01', '2026-02-28')).toBe(28);
  });

  test('somarDias atravessa meses e anos', () => {
    expect(periodo.somarDias('2026-01-01', -1)).toBe('2025-12-31');
    expect(periodo.somarDias('2026-02-28', 1)).toBe('2026-03-01');
  });

  test('periodoAnterior tem o mesmo tamanho e termina na véspera', () => {
    expect(periodo.periodoAnterior({ inicio: '2026-10-01', fim: '2026-10-31' })).toEqual({ inicio: '2026-08-31', fim: '2026-09-30' });
    expect(periodo.periodoAnterior({ inicio: '2026-10-06', fim: '2026-11-04' })).toEqual({ inicio: '2026-09-06', fim: '2026-10-05' });
    expect(periodo.periodoAnterior({ inicio: null, fim: null })).toBeNull();
    expect(periodo.periodoAnterior({ inicio: '2026-01-01', fim: null })).toBeNull();
  });

  test('descreverPeriodo', () => {
    expect(periodo.descreverPeriodo({ inicio: '2026-10-01', fim: '2026-10-31' })).toBe('de 01/10/2026 a 31/10/2026');
    expect(periodo.descreverPeriodo({})).toBe('todo o histórico cadastrado');
    expect(periodo.descreverPeriodo({ inicio: '2026-10-01' })).toBe('a partir de 01/10/2026');
  });
});
