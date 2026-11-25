const express = require('express');
const produtosRoutes = require('./routes/produtos.routes');
const pedidosRoutes = require('./routes/pedidos.routes');
const relatoriosRoutes = require('./routes/relatorios.routes');

const app = express();
app.use(express.json());

app.use('/api', produtosRoutes);
app.use('/api', pedidosRoutes);
app.use('/api', relatoriosRoutes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Cantina ULBRA API rodando em http://localhost:${PORT}`);
});
