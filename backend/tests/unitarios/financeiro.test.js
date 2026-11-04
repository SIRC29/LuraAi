const financeiro = require('../../src/utils/financeiro');

describe('Regras financeiras (utils/financeiro)', () => {
  test('resultado = receitas - despesas', () => {
    expect(financeiro.calcularResultado(10000, 7500)).toBe(2500);
    expect(financeiro.calcularResultado(5000, 8000)).toBe(-3000);
    expect(financeiro.calcularResultado(0.1 + 0.2, 0)).toBe(0.3); // arredonda centavos
  });

  test('situação: lucro, prejuízo, equilíbrio e sem dados', () => {
    expect(financeiro.classificarSituacao(100, 50, 2)).toBe('lucro');
    expect(financeiro.classificarSituacao(50, 100, 2)).toBe('prejuizo');
    expect(financeiro.classificarSituacao(100, 100, 2)).toBe('equilibrio');
    expect(financeiro.classificarSituacao(0, 0, 0)).toBe('sem_dados');
  });

  test('margem = resultado / receitas × 100; sem receitas não divide por zero', () => {
    expect(financeiro.calcularMargem(10000, 7500)).toBe(25);
    expect(financeiro.calcularMargem(1000, 1250)).toBe(-25);
    expect(financeiro.calcularMargem(0, 500)).toBeNull();
    expect(financeiro.calcularMargem(0, 0)).toBeNull();
  });

  test('percentual por categoria; sem total não calcula', () => {
    const itens = [
      { nome: 'Fornecedores', total: 4500 },
      { nome: 'Aluguel', total: 3000 },
    ];
    const comPercentual = financeiro.calcularPercentuais(itens, 7500);
    expect(comPercentual[0].percentual).toBe(60);
    expect(comPercentual[1].percentual).toBe(40);
    expect(financeiro.calcularPercentuais(itens, 0)[0].percentual).toBeNull();
  });

  test('variação em relação ao período anterior', () => {
    expect(financeiro.calcularVariacao(1200, 1000)).toBe(20);
    expect(financeiro.calcularVariacao(800, 1000)).toBe(-20);
    expect(financeiro.calcularVariacao(500, 0)).toBeNull();
  });

  test('categorias em alta só com histórico anterior', () => {
    const atuais = [
      { id: 'a', nome: 'Fornecedores', total: 1210 },
      { id: 'b', nome: 'Aluguel', total: 1000 },
      { id: 'c', nome: 'Nova', total: 300 },
    ];
    const anteriores = [
      { id: 'a', nome: 'Fornecedores', total: 1100 },
      { id: 'b', nome: 'Aluguel', total: 1000 },
    ];
    const emAlta = financeiro.identificarCategoriasEmAlta(atuais, anteriores);
    expect(emAlta).toHaveLength(1);
    expect(emAlta[0]).toMatchObject({ nome: 'Fornecedores', totalAtual: 1210, totalAnterior: 1100, variacaoPercentual: 10 });
    expect(financeiro.identificarCategoriasEmAlta(atuais, [])).toEqual([]);
  });

  test('montarIndicadores agrupa tudo', () => {
    const indicadores = financeiro.montarIndicadores({ receitas: '10000', despesas: 7500, quantidadeMovimentacoes: 12 });
    expect(indicadores).toEqual({ receitas: 10000, despesas: 7500, resultado: 2500, margem: 25, situacao: 'lucro', quantidadeMovimentacoes: 12 });
  });

  describe('gerarInsights', () => {
    test('sem dados devolve orientação única', () => {
      const insights = financeiro.gerarInsights({ totais: financeiro.montarIndicadores({ receitas: 0, despesas: 0, quantidadeMovimentacoes: 0 }) });
      expect(insights).toHaveLength(1);
      expect(insights[0].texto).toMatch(/Nenhuma movimentação/);
    });

    test('lucro com maior categoria concentrada gera fato + alerta + sugestão', () => {
      const totais = financeiro.montarIndicadores({ receitas: 10000, despesas: 7500, quantidadeMovimentacoes: 10 });
      const despesasPorCategoria = financeiro.calcularPercentuais(
        [
          { id: '1', nome: 'Fornecedores', total: 4500 },
          { id: '2', nome: 'Aluguel', total: 2000 },
          { id: '3', nome: 'Energia', total: 1000 },
        ],
        7500
      );
      const insights = financeiro.gerarInsights({ totais, despesasPorCategoria });
      const textos = insights.map((i) => i.texto).join('\n');
      expect(textos).toMatch(/Lucro de R\$\s?2\.500,00/);
      expect(textos).toMatch(/Fornecedores é a maior despesa/);
      expect(insights.some((i) => i.tipo === 'alerta' && /concentrados em Fornecedores/.test(i.texto))).toBe(true);
      expect(insights.some((i) => i.tipo === 'sugestao')).toBe(true);
      expect(textos).not.toMatch(/undefined|NaN/);
    });

    test('prejuízo e despesas sem receitas', () => {
      const prejuizo = financeiro.gerarInsights({ totais: financeiro.montarIndicadores({ receitas: 1000, despesas: 1500, quantidadeMovimentacoes: 3 }) });
      expect(prejuizo[0].tipo).toBe('alerta');
      expect(prejuizo[0].texto).toMatch(/Prejuízo de R\$\s?500,00/);

      const semReceita = financeiro.gerarInsights({ totais: financeiro.montarIndicadores({ receitas: 0, despesas: 900, quantidadeMovimentacoes: 1 }) });
      expect(semReceita[0].texto).toMatch(/Não houve receitas/);
    });

    test('comparação com período anterior e categorias em alta', () => {
      const totais = financeiro.montarIndicadores({ receitas: 12000, despesas: 9000, quantidadeMovimentacoes: 8 });
      const comparacao = {
        anterior: financeiro.montarIndicadores({ receitas: 10000, despesas: 7500, quantidadeMovimentacoes: 8 }),
        variacao: { receitas: 20, despesas: 20 },
      };
      const categoriasEmAlta = [{ nome: 'Fornecedores', variacaoPercentual: 21 }];
      const textos = financeiro.gerarInsights({ totais, despesasPorCategoria: [], comparacao, categoriasEmAlta }).map((i) => i.texto).join('\n');
      expect(textos).toMatch(/receitas subiram 20,0% e despesas subiram 20,0%/);
      expect(textos).toMatch(/Gastos em alta.*Fornecedores \(\+21,0%\)/);
    });
  });
});
