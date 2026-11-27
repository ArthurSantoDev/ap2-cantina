exports.seed = async function (knex) {
  // limpa as tabelas antes de inserir para evitar duplicidade
  await knex('pedidos').del();
  await knex('produtos').del();

  const produtos = await knex('produtos')
    .returning('id')
    .insert([
      { nome: 'Café Expresso', categoria: 'Bebidas', preco: 4.5, estoque: 50, ativo: true },
      { nome: 'Cappuccino', categoria: 'Bebidas', preco: 7.0, estoque: 40, ativo: true },
      { nome: 'Suco de Laranja', categoria: 'Bebidas', preco: 6.0, estoque: 30, ativo: true },
      { nome: 'Coxinha', categoria: 'Salgados', preco: 5.5, estoque: 60, ativo: true },
      { nome: 'Pão de Queijo', categoria: 'Salgados', preco: 3.5, estoque: 80, ativo: true },
      { nome: 'Bolo de Chocolate', categoria: 'Doces', preco: 8.0, estoque: 20, ativo: false }
    ]);

  const ids = produtos.map((p) => (typeof p === 'object' ? p.id : p));

  await knex('pedidos').insert([
    { aluno_nome: 'Maria', produto_id: ids[0], quantidade: 2, valor_total: 9.0, created_at: '2026-11-20 10:00:00', updated_at: '2026-11-20 10:00:00' },
    { aluno_nome: 'João', produto_id: ids[1], quantidade: 1, valor_total: 7.0, created_at: '2026-11-22 14:30:00', updated_at: '2026-11-22 14:30:00' },
    { aluno_nome: 'Ana', produto_id: ids[3], quantidade: 3, valor_total: 16.5, created_at: '2026-11-24 09:15:00', updated_at: '2026-11-24 09:15:00' },
    { aluno_nome: 'Maria', produto_id: ids[4], quantidade: 5, valor_total: 17.5, created_at: '2026-11-26 16:45:00', updated_at: '2026-11-26 16:45:00' },
    { aluno_nome: 'Pedro', produto_id: ids[2], quantidade: 2, valor_total: 12.0, created_at: '2026-11-28 11:20:00', updated_at: '2026-11-28 11:20:00' }
  ]);
};
