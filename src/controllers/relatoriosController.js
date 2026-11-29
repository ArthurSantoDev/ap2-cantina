const db = require('../database/connection');

const vendasPorCategoria = async (req, res) => {
  try {
    const relatorio = await db('pedidos')
      .join('produtos', 'pedidos.produto_id', 'produtos.id')
      .groupBy('produtos.categoria')
      .select('produtos.categoria')
      .sum('pedidos.valor_total as total_vendido')
      .sum('pedidos.quantidade as quantidade_itens')
      .count('pedidos.id as total_pedidos');

    return res.status(200).json(relatorio);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao gerar relatório.' });
  }
};

const topProdutos = async (req, res) => {
  try {
    const relatorio = await db('pedidos')
      .join('produtos', 'pedidos.produto_id', 'produtos.id')
      .groupBy('produtos.id', 'produtos.nome')
      .select('produtos.nome')
      .sum('pedidos.quantidade as quantidade_vendida')
      .sum('pedidos.valor_total as total_vendido')
      .orderBy('quantidade_vendida', 'desc')
      .limit(5);

    return res.status(200).json(relatorio);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao gerar relatório.' });
  }
};

const faturamento = async (req, res) => {
  try {
    const { data_inicio, data_fim } = req.query;

    if (!data_inicio || !data_fim) {
      return res.status(400).json({
        erro: 'Informe data_inicio e data_fim como parâmetros (ex: ?data_inicio=2026-11-01&data_fim=2026-11-30).'
      });
    }

    const [resultado] = await db('pedidos')
      .whereBetween('created_at', [data_inicio, data_fim + ' 23:59:59'])
      .sum('valor_total as faturamento');

    return res.status(200).json({
      data_inicio,
      data_fim,
      faturamento: Number(resultado.faturamento) || 0
    });
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao gerar relatório.' });
  }
};

module.exports = {
  vendasPorCategoria,
  topProdutos,
  faturamento
};
