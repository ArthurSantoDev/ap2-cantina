# AP2 Cantina

Trabalho prático da disciplina de Desenvolvimento Back-End (AP2). O projeto é o back-end do sistema de pedidos da cantina do campus, com controle de produtos, pedidos e relatórios. As regras de negócio (estoque, preço, integridade referencial) são validadas pela API antes de qualquer operação no banco.

**Integrantes da dupla:**

- Arthur Do Espirito Santo
- Nicolas de Campos Severo

## Tecnologias utilizadas

- Node.js
- Express (rotas isoladas com `express.Router()`)
- Knex.js como Query Builder (migrations, seeds, transações e agregações)
- SQLite3

## Instalação

```bash
npm install
```

## Criar o banco (migrations)

```bash
npx knex migrate:latest
```

## Popular o banco (seeds)

```bash
npx knex seed:run
```

Os seeds limpam as tabelas antes de inserir para evitar duplicidade.

## Iniciar o servidor

```bash
npm start
```

O servidor sobe na porta 3000: `http://localhost:3000`

## Tabela de endpoints

| Método | Rota | Descrição | Exemplo de requisição | Exemplo de resposta |
|---|---|---|---|---|
| GET | `/api/produtos` | Lista produtos com filtros opcionais por categoria e ativo | `curl "http://localhost:3000/api/produtos?categoria=Bebidas&ativo=true"` | `[{"id":1,"nome":"Café Expresso","categoria":"Bebidas","preco":4.5,"estoque":50,"ativo":1}]` |
| GET | `/api/produtos/:id` | Retorna um produto específico (404 se não existir) | `curl http://localhost:3000/api/produtos/1` | `{"id":1,"nome":"Café Expresso","categoria":"Bebidas","preco":4.5,"estoque":50,"ativo":1}` |
| POST | `/api/produtos` | Cria produto. 400 se faltar campo, 409 se nome duplicado | `curl -X POST http://localhost:3000/api/produtos -H "Content-Type: application/json" -d '{"nome":"Misto Quente","categoria":"Salgados","preco":6.5,"estoque":15}'` | `{"id":7,"nome":"Misto Quente",...}` |
| PUT | `/api/produtos/:id` | Atualiza os dados do produto, incluindo `ativo` | `curl -X PUT http://localhost:3000/api/produtos/1 -H "Content-Type: application/json" -d '{"ativo":false}'` | `{"id":1,...,"ativo":0}` |
| DELETE | `/api/produtos/:id` | Remove o produto. 409 se houver pedidos vinculados (R5) | `curl -X DELETE http://localhost:3000/api/produtos/3` | `204 No Content` ou `{"erro":"Não é possível deletar: existem pedidos vinculados a este produto."}` |
| GET | `/api/pedidos` | Lista pedidos com paginação (`limit`/`offset`) e filtro por aluno | `curl "http://localhost:3000/api/pedidos?limit=10&offset=0&aluno_nome=Maria"` | `[{"id":1,"aluno_nome":"Maria","produto_id":1,...}]` |
| GET | `/api/pedidos/:id` | Retorna o pedido com o nome do produto via join | `curl http://localhost:3000/api/pedidos/1` | `{"id":1,"aluno_nome":"Maria","produto_nome":"Café Expresso","quantidade":2,"valor_total":9,...}` |
| POST | `/api/pedidos` | Cria pedido aplicando as regras R1, R2 e R4 dentro de uma transação | `curl -X POST http://localhost:3000/api/pedidos -H "Content-Type: application/json" -d '{"aluno_nome":"João","produto_id":1,"quantidade":2}'` | `{"id":6,"aluno_nome":"João","produto_id":1,"quantidade":2,"valor_total":9,...}` |
| DELETE | `/api/pedidos/:id` | Cancela o pedido devolvendo o estoque (R3) | `curl -X DELETE http://localhost:3000/api/pedidos/6` | `204 No Content` |
| GET | `/api/relatorios/vendas-por-categoria` | Total vendido e quantidade de itens por categoria (groupBy + sum + count) | `curl http://localhost:3000/api/relatorios/vendas-por-categoria` | `[{"categoria":"Bebidas","total_vendido":28,"quantidade_itens":5,"total_pedidos":3}]` |
| GET | `/api/relatorios/top-produtos` | Os 5 produtos mais vendidos | `curl http://localhost:3000/api/relatorios/top-produtos` | `[{"nome":"Pão de Queijo","quantidade_vendida":5,"total_vendido":17.5},...]` |
| GET | `/api/relatorios/faturamento` | Soma do `valor_total` no período informado (whereBetween) | `curl "http://localhost:3000/api/relatorios/faturamento?data_inicio=2026-11-20&data_fim=2026-11-25"` | `{"data_inicio":"2026-11-20","data_fim":"2026-11-25","faturamento":32.5}` |

## Regras de negócio implementadas

- **R1:** o `valor_total` é sempre calculado pela API (preço do banco × quantidade). Se o cliente enviar `valor_total` no corpo, o campo é ignorado.
- **R2:** o pedido só é criado se o estoque for suficiente, senão retorna `409 Conflict`.
- **R3:** criar pedido debita o estoque; deletar pedido devolve a quantidade ao estoque.
- **R4:** produto com `ativo = false` não pode ser vendido (retorna 400).
- **R5:** não é possível deletar um produto que tem pedidos vinculados (retorna 409).

## Onde e por que foi utilizada a transação do Knex

A transação (`db.transaction()` do Knex) foi usada em **dois lugares**:

### 1. POST /api/pedidos (criação de pedido)

Criar um pedido exige **duas operações no banco**: inserir o pedido e decrementar o estoque do produto (regras R2 e R3). Se essas duas operações fossem feitas separadamente e o servidor caísse no meio (por exemplo, depois do INSERT mas antes do UPDATE), o banco ficaria inconsistente: o pedido existiria mas o estoque não seria debitado, permitindo que o mesmo estoque fosse vendido duas vezes.

Dentro de `db.transaction(async (trx) => {...})` todas as consultas usam `trx` em vez de `db`, e só quando a função termina sem erro o Knex faz o `COMMIT` de tudo junto. Se qualquer etapa lançar erro, o Knex faz o `ROLLBACK` automaticamente e nenhuma operação é aplicada — ou as duas acontecem, ou nenhuma acontece.

### 2. DELETE /api/pedidos/:id (cancelamento de pedido)

Mesma ideia ao contrário: cancelar o pedido precisa devolver a quantidade ao estoque (`increment`) e remover o registro do pedido (`del`). Se a devolução do estoque fosse feita e a remoção falhasse, o produto teria estoque "fantasma" sem pedido correspondente. Com a transação, o estoque só volta se o pedido for realmente removido.

## Observações técnicas

- Todas as rotas usam `express.Router()` e são agrupadas com o prefixo `/api` no `server.js`.
- Todos os endpoints têm `try/catch` retornando 500 controlado em caso de falha.
- Os relatórios usam `select()` com campos específicos, sem `select('*')`.
- Nenhuma consulta usa concatenação de strings — tudo pelo Query Builder do Knex, evitando SQL Injection.
- Status HTTP utilizados: 200, 201, 204, 400, 404, 409 e 500.
