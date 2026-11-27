const db = require('../database/connection');

const listar = async (req, res) => {
  try {
    const { categoria, ativo } = req.query;

    const query = db('produtos').select(
      'id',
      'nome',
      'categoria',
      'preco',
      'estoque',
      'ativo'
    );

    if (categoria) {
      query.where('categoria', categoria);
    }
    if (ativo !== undefined) {
      // aceita "true" ou "false" como texto na query string
      query.where('ativo', ativo === 'true');
    }

    const produtos = await query;
    return res.status(200).json(produtos);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao listar produtos.' });
  }
};

const buscarPorId = async (req, res) => {
  try {
    const { id } = req.params;

    const produto = await db('produtos')
      .where('id', id)
      .first();

    if (!produto) {
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }

    return res.status(200).json(produto);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao buscar produto.' });
  }
};

const criar = async (req, res) => {
  try {
    const { nome, categoria, preco, estoque, ativo } = req.body;

    if (!nome || !categoria || preco === undefined || estoque === undefined) {
      return res.status(400).json({
        erro: 'Campos obrigatórios: nome, categoria, preco e estoque.'
      });
    }

    if (estoque < 0) {
      return res.status(400).json({ erro: 'O estoque não pode ser negativo.' });
    }

    const existente = await db('produtos')
      .where('nome', nome)
      .first();

    if (existente) {
      return res.status(409).json({ erro: 'Já existe um produto com esse nome.' });
    }

    const [produto] = await db('produtos')
      .insert({ nome, categoria, preco, estoque, ativo: ativo !== false })
      .returning('*');

    return res.status(201).json(produto);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao criar produto.' });
  }
};

const atualizar = async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, categoria, preco, estoque, ativo } = req.body;

    const produto = await db('produtos').where('id', id).first();
    if (!produto) {
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }

    if (estoque !== undefined && estoque < 0) {
      return res.status(400).json({ erro: 'O estoque não pode ser negativo.' });
    }

    // nome duplicado não pode ser usado por outro produto
    if (nome) {
      const outro = await db('produtos')
        .where('nome', nome)
        .whereNot('id', id)
        .first();
      if (outro) {
        return res.status(409).json({ erro: 'Já existe um produto com esse nome.' });
      }
    }

    const dadosAtualizados = {
      nome: nome !== undefined ? nome : produto.nome,
      categoria: categoria !== undefined ? categoria : produto.categoria,
      preco: preco !== undefined ? preco : produto.preco,
      estoque: estoque !== undefined ? estoque : produto.estoque,
      ativo: ativo !== undefined ? ativo : produto.ativo
    };

    const [atualizado] = await db('produtos')
      .where('id', id)
      .update(dadosAtualizados)
      .returning('*');

    return res.status(200).json(atualizado);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao atualizar produto.' });
  }
};

const deletar = async (req, res) => {
  try {
    const { id } = req.params;

    const produto = await db('produtos').where('id', id).first();
    if (!produto) {
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }

    // regra R5: não permite deletar produto que tem pedidos vinculados
    const [contagem] = await db('pedidos')
      .where('produto_id', id)
      .count('id as total');

    if (Number(contagem.total) > 0) {
      return res.status(409).json({
        erro: 'Não é possível deletar: existem pedidos vinculados a este produto.'
      });
    }

    await db('produtos').where('id', id).del();
    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao deletar produto.' });
  }
};

module.exports = {
  listar,
  buscarPorId,
  criar,
  atualizar,
  deletar
};
