const { Router } = require('express');
const relatoriosController = require('../controllers/relatoriosController');

const router = Router();

router.get('/relatorios/vendas-por-categoria', relatoriosController.vendasPorCategoria);
router.get('/relatorios/top-produtos', relatoriosController.topProdutos);
router.get('/relatorios/faturamento', relatoriosController.faturamento);

module.exports = router;
