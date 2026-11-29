const db = require('../database/connection');

const STATUS_500 = 'Erro interno no servidor.';

const listar = async (req, res) => {
  try {
    const { aluno_nome } = req.query;

    // paginação obrigatória com limit e offset
    const limit = Number(req.query.limit) || 10;
    const offset = Number(req.query.offset) || 0;

    const query = db('pedidos').limit(limit).offset(offset);

    if (aluno_nome) {
      query.where('aluno_nome', 'like', `%${aluno_nome}%`);
    }

    const pedidos = await query;
    return res.status(200).json(pedidos);
  } catch (error) {
    return res.status(500).json({ erro: STATUS_500 });
  }
};

const buscarPorId = async (req, res) => {
  try {
    const { id } = req.params;

    // join para trazer também o nome do produto
    const pedido = await db('pedidos')
      .join('produtos', 'pedidos.produto_id', 'produtos.id')
      .select(
        'pedidos.id',
        'pedidos.aluno_nome',
        'pedidos.produto_id',
        'produtos.nome as produto_nome',
        'pedidos.quantidade',
        'pedidos.valor_total',
        'pedidos.created_at'
      )
      .where('pedidos.id', id)
      .first();

    if (!pedido) {
      return res.status(404).json({ erro: 'Pedido não encontrado.' });
    }

    return res.status(200).json(pedido);
  } catch (error) {
    return res.status(500).json({ erro: STATUS_500 });
  }
};

const criar = async (req, res) => {
  try {
    const { aluno_nome, produto_id, quantidade } = req.body;

    if (!aluno_nome || produto_id === undefined || quantidade === undefined) {
      return res.status(400).json({
        erro: 'Campos obrigatórios: aluno_nome, produto_id e quantidade.'
      });
    }

    if (Number(quantidade) < 1) {
      return res.status(400).json({ erro: 'A quantidade mínima é 1.' });
    }

    // regra R1: ignora qualquer valor_total enviado pelo cliente
    const pedidoCriado = await db.transaction(async (trx) => {
      const produto = await trx('produtos').where('id', produto_id).first();

      if (!produto) {
        return { status: 404, mensagem: 'Produto não encontrado.' };
      }

      // regra R4: produto inativo não vende
      if (!produto.ativo) {
        return { status: 400, mensagem: 'Produto inativo não pode ser vendido.' };
      }

      // regra R2: o estoque precisa ser suficiente
      if (produto.estoque < quantidade) {
        return {
          status: 409,
          mensagem: `Estoque insuficiente. Disponível: ${produto.estoque}, solicitado: ${quantidade}.`
        };
      }

      // regra R1: o valor total é calculado pela API com o preço do banco
      const valorTotal = produto.preco * quantidade;

      const [pedido] = await trx('pedidos')
        .insert({
          aluno_nome,
          produto_id,
          quantidade,
          valor_total: valorTotal
        })
        .returning('*');

      // regra R3: debita o estoque na criação
      await trx('produtos')
        .where('id', produto_id)
        .decrement('estoque', quantidade);

      return pedido;
    });

    // se a transação devolveu um erro de validação, responde com o status certo
    if (pedidoCriado.status && pedidoCriado.mensagem) {
      return res.status(pedidoCriado.status).json({ erro: pedidoCriado.mensagem });
    }

    return res.status(201).json(pedidoCriado);
  } catch (error) {
    return res.status(500).json({ erro: STATUS_500 });
  }
};

const deletar = async (req, res) => {
  try {
    const { id } = req.params;

    // a devolução do estoque e a remoção do pedido acontecem na mesma transação
    const resultado = await db.transaction(async (trx) => {
      const pedido = await trx('pedidos').where('id', id).first();

      if (!pedido) {
        return { status: 404 };
      }

      // regra R3: devolve a quantidade ao estoque
      await trx('produtos')
        .where('id', pedido.produto_id)
        .increment('estoque', pedido.quantidade);

      await trx('pedidos').where('id', id).del();

      return { status: 204 };
    });

    if (resultado.status === 404) {
      return res.status(404).json({ erro: 'Pedido não encontrado.' });
    }

    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({ erro: STATUS_500 });
  }
};

module.exports = {
  listar,
  buscarPorId,
  criar,
  deletar
};
